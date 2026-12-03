import * as THREE from "three";
import { animate, engine, spring as createSpring } from "animejs";
import type { MotionHandle, MotionStudioKit } from "./types";

let engineLoopConfigured = false;

/**
 * Configures Anime.js to run inside Player One's single ThreeGameHost RAF/afterDraw loop
 * so there are zero competing animation loops and deterministic frame-locked timing.
 */
export function ensureMotionEngineSynced(): void {
  if (engineLoopConfigured) return;
  engineLoopConfigured = true;
  try {
    engine.useDefaultMainLoop = false;
  } catch {
    // Fallback gracefully if environment restricts engine config
  }
}

export function tickMotionEngine(): void {
  if (!engineLoopConfigured) ensureMotionEngineSynced();
  try {
    engine.update();
  } catch {
    // Ignore edge-case tick errors during teardown
  }
}

interface RawAnimeControl {
  pause?: () => unknown;
  play?: () => unknown;
  cancel?: () => unknown;
}

function wrapHandle(anim: RawAnimeControl | null, registry: Set<RawAnimeControl>): MotionHandle {
  if (anim) registry.add(anim);
  return {
    pause() {
      try {
        anim?.pause?.();
      } catch {
        // ignore
      }
    },
    play() {
      try {
        anim?.play?.();
      } catch {
        // ignore
      }
    },
    cancel() {
      try {
        anim?.cancel?.();
        anim?.pause?.();
      } catch {
        // ignore
      }
      if (anim) registry.delete(anim);
    },
  };
}

/**
 * First-Party Player One Anime.js Motion & Choreography Kit (`ctx.studio.motion`).
 * Powers spring impacts, elastic pop-ins, landing squash/stretch, camera sweeps,
 * staggered world reveals, and emissive pulses—automatically cancelled on game switch.
 */
export function createMotionStudioKit(params: {
  camera: THREE.PerspectiveCamera;
}): MotionStudioKit {
  ensureMotionEngineSynced();
  const { camera } = params;
  const activeAnims = new Set<RawAnimeControl>();

  const runAnimate = (
    target: Record<string, unknown> | THREE.Object3D,
    config: Record<string, unknown>
  ): MotionHandle => {
    try {
      const anim = animate(
        target as unknown as Parameters<typeof animate>[0],
        config as unknown as Parameters<typeof animate>[1]
      ) as unknown as RawAnimeControl;
      return wrapHandle(anim, activeAnims);
    } catch {
      return wrapHandle(null, activeAnims);
    }
  };

  return {
    spring(target, props, opts = {}) {
      const ease = createSpring({
        mass: opts.mass ?? 1,
        stiffness: opts.stiffness ?? 190,
        damping: opts.damping ?? 15,
        velocity: opts.velocity ?? 0,
      });
      return runAnimate(target, {
        ...props,
        ease,
        delay: opts.delay ?? 0,
        onComplete: opts.onComplete,
      });
    },

    tween(target, props, opts = {}) {
      return runAnimate(target, {
        ...props,
        duration: opts.duration ?? 520,
        ease: opts.ease ?? "outQuad",
        delay: opts.delay ?? 0,
        loop: opts.loop ?? false,
        alternate: opts.alternate ?? false,
        onComplete: opts.onComplete,
      });
    },

    popIn(obj: THREE.Object3D, delayMs = 0, targetScale = 1): MotionHandle {
      obj.scale.set(0.01, 0.01, 0.01);
      const ease = createSpring({ mass: 0.9, stiffness: 220, damping: 14, velocity: 0 });
      return runAnimate(obj.scale as unknown as Record<string, unknown>, {
        x: targetScale,
        y: targetScale,
        z: targetScale,
        delay: delayMs,
        ease,
      });
    },

    squashLanding(obj: THREE.Object3D, intensity = 0.24): MotionHandle {
      const clamp = Math.max(0.06, Math.min(0.45, intensity));
      const sx = 1 + clamp;
      const sy = 1 - clamp;
      obj.scale.set(sx, sy, sx);
      const ease = createSpring({ mass: 0.85, stiffness: 260, damping: 13, velocity: 0 });
      return runAnimate(obj.scale as unknown as Record<string, unknown>, {
        x: 1,
        y: 1,
        z: 1,
        ease,
      });
    },

    cameraSweep(
      fromPos: THREE.Vector3,
      toPos: THREE.Vector3,
      lookTarget: THREE.Vector3,
      durationMs = 1100,
      onComplete?: () => void
    ): MotionHandle {
      const state = { t: 0 };
      const start = fromPos.clone();
      const end = toPos.clone();
      const look = lookTarget.clone();
      camera.position.copy(start);
      camera.lookAt(look);

      return runAnimate(state, {
        t: 1,
        duration: Math.max(180, durationMs),
        ease: "inOutCubic",
        onUpdate: () => {
          camera.position.lerpVectors(start, end, state.t);
          camera.lookAt(look);
        },
        onComplete,
      });
    },

    pulseEmissive(
      material: THREE.MeshStandardMaterial,
      peakIntensity = 2.8,
      durationMs = 340
    ): MotionHandle {
      const base = material.emissiveIntensity || 1.0;
      const proxy = { v: peakIntensity };
      material.emissiveIntensity = peakIntensity;
      return runAnimate(proxy, {
        v: base,
        duration: Math.max(100, durationMs),
        ease: "outExpo",
        onUpdate: () => {
          material.emissiveIntensity = proxy.v;
        },
      });
    },

    staggerReveal(objects: THREE.Object3D[], staggerMs = 55): MotionHandle[] {
      const handles: MotionHandle[] = [];
      for (let i = 0; i < objects.length; i++) {
        const obj = objects[i];
        obj.scale.set(0.01, 0.01, 0.01);
        const ease = createSpring({ mass: 0.9, stiffness: 210, damping: 15, velocity: 0 });
        handles.push(
          runAnimate(obj.scale as unknown as Record<string, unknown>, {
            x: 1,
            y: 1,
            z: 1,
            delay: i * staggerMs,
            ease,
          })
        );
      }
      return handles;
    },

    disposeAll() {
      for (const anim of activeAnims) {
        try {
          anim.cancel?.();
          anim.pause?.();
        } catch {
          // ignore
        }
      }
      activeAnims.clear();
    },
  };
}
