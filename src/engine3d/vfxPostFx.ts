import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import type {
  GpuParticleFieldHandle,
  GpuParticleFieldKind,
  MotionTrailHandle,
  PostFxConfig,
  PostFxGradeId,
  VfxKit,
} from "./types";

/**
 * Unified single-pass Stylized & Cinematic Post-FX Shader.
 * Supports crisp realistic, golden-hour cinema, painterly/anime color warmth,
 * twilight bloom lift, and retro warmth with zero extra render passes.
 */
export const StylizedGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uVignette: { value: 0.24 },
    uChromatic: { value: 0.0012 },
    uSaturation: { value: 1.08 },
    uWarmth: { value: 0.04 },
    uPainterly: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uSaturation;
    uniform float uWarmth;
    uniform float uPainterly;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle speed/impact chromatic aberration near screen edges
      vec2 caOffset = centered * uChromatic * dist * 2.2;
      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Optional painterly anime soft quantization & bright highlight warmth
      if (uPainterly > 0.01) {
        vec3 poster = floor(col * 18.0 + 0.5) / 18.0;
        col = mix(col, poster, uPainterly * 0.28);
        col += vec3(0.03, 0.015, 0.04) * uPainterly * (1.0 - dist);
      }

      // Color temperature warmth / twilight coolness
      col.r += uWarmth * 0.55;
      col.g += uWarmth * 0.16;
      col.b -= uWarmth * 0.42;

      // Vibrance / saturation lift
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Soft cinema vignette
      float vig = smoothstep(0.92, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export const POST_FX_GRADE_PRESETS: Record<
  PostFxGradeId,
  { vignette: number; chromatic: number; saturation: number; warmth: number; painterly: number; bloom: number }
> = {
  crisp: { vignette: 0.18, chromatic: 0.0006, saturation: 1.06, warmth: 0.01, painterly: 0.0, bloom: 0.3 },
  "golden-cinema": { vignette: 0.28, chromatic: 0.0014, saturation: 1.14, warmth: 0.08, painterly: 0.1, bloom: 0.42 },
  "painterly-anime": { vignette: 0.2, chromatic: 0.001, saturation: 1.22, warmth: 0.06, painterly: 0.75, bloom: 0.36 },
  "twilight-bloom": { vignette: 0.32, chromatic: 0.0018, saturation: 1.16, warmth: -0.05, painterly: 0.18, bloom: 0.54 },
  "retro-warmth": { vignette: 0.36, chromatic: 0.0024, saturation: 1.12, warmth: 0.09, painterly: 0.35, bloom: 0.4 },
};

export function createStylizedGradePass(): ShaderPass {
  const pass = new ShaderPass(StylizedGradeShader);
  return pass;
}

export function applyPostFxGradeToPass(
  pass: ShaderPass | null,
  config: PostFxConfig
): { grade: PostFxGradeId; bloomStrength?: number } {
  const rawGrade = String(config.grade ?? "crisp");
  const aliasMap: Record<string, PostFxGradeId> = {
    "noir-neon": "twilight-bloom",
    "painterly-pastel": "painterly-anime",
  };
  const grade: PostFxGradeId =
    aliasMap[rawGrade] ??
    (rawGrade in POST_FX_GRADE_PRESETS ? (rawGrade as PostFxGradeId) : "crisp");
  const preset = POST_FX_GRADE_PRESETS[grade] ?? POST_FX_GRADE_PRESETS.crisp;
  if (pass) {
    pass.uniforms.uVignette.value = config.vignette ?? preset.vignette;
    pass.uniforms.uChromatic.value = config.chromaticAberration ?? preset.chromatic;
    pass.uniforms.uSaturation.value = config.saturation ?? preset.saturation;
    pass.uniforms.uWarmth.value = config.warmth ?? preset.warmth;
    pass.uniforms.uPainterly.value = preset.painterly;
  }
  return {
    grade,
    bloomStrength: config.bloomStrength ?? preset.bloom,
  };
}

/**
 * First-Party Player One GPU VFX Kit:
 * Zero-GC vertex-streamed Ribbon Motion Trails + Vertex-Shader GPU Particle Fields.
 */
export function createVfxKit(params: {
  scene: THREE.Scene;
  isSoftwareGl: boolean;
}): VfxKit {
  const { scene, isSoftwareGl } = params;
  const updaters: Array<(dt: number, focusPos?: THREE.Vector3) => void> = [];
  const disposers: Array<() => void> = [];

  const createMotionTrail: VfxKit["createMotionTrail"] = (opts = {}): MotionTrailHandle => {
    const maxPoints = Math.max(8, Math.min(48, opts.maxPoints ?? 24));
    const width = opts.width ?? 0.45;
    const opacity = opts.opacity ?? 0.78;
    const color = new THREE.Color(opts.color ?? "#38bdf8");

    const points: THREE.Vector3[] = Array.from({ length: maxPoints }, () => new THREE.Vector3());
    let count = 0;

    const positions = new Float32Array(maxPoints * 2 * 3);
    const alphas = new Float32Array(maxPoints * 2);
    const indices: number[] = [];
    for (let i = 0; i < maxPoints - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(alphas, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", posAttr);
    geo.setAttribute("aAlpha", alphaAttr);
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: color },
        uOpacity: { value: opacity },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(uColor * 1.35, vAlpha * uOpacity);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const _tangent = new THREE.Vector3();
    const _side = new THREE.Vector3();
    const _up = new THREE.Vector3(0, 1, 0);

    const rebuild = () => {
      if (count < 2) {
        geo.setDrawRange(0, 0);
        return;
      }
      for (let i = 0; i < count; i++) {
        const curr = points[i];
        const next = points[Math.min(count - 1, i + 1)];
        const prev = points[Math.max(0, i - 1)];
        _tangent.subVectors(next, prev);
        if (_tangent.lengthSq() < 0.00001) _tangent.set(0, 0, -1);
        else _tangent.normalize();

        _side.crossVectors(_tangent, _up);
        if (_side.lengthSq() < 0.0001) _side.set(1, 0, 0);
        else _side.normalize();

        const t = 1 - i / Math.max(1, count - 1);
        const halfW = width * 0.5 * t;
        const vIdx = i * 2;
        positions[vIdx * 3] = curr.x - _side.x * halfW;
        positions[vIdx * 3 + 1] = curr.y - _side.y * halfW;
        positions[vIdx * 3 + 2] = curr.z - _side.z * halfW;
        positions[(vIdx + 1) * 3] = curr.x + _side.x * halfW;
        positions[(vIdx + 1) * 3 + 1] = curr.y + _side.y * halfW;
        positions[(vIdx + 1) * 3 + 2] = curr.z + _side.z * halfW;

        alphas[vIdx] = t * t;
        alphas[vIdx + 1] = t * t;
      }
      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
      geo.setDrawRange(0, (count - 1) * 6);
    };

    const push = (position: THREE.Vector3) => {
      if (count > 0 && points[0].distanceToSquared(position) < 0.04) {
        return;
      }
      const nextCount = Math.min(maxPoints, count + 1);
      for (let i = nextCount - 1; i > 0; i--) {
        points[i].copy(points[i - 1]);
      }
      points[0].copy(position);
      count = nextCount;
      rebuild();
    };

    const clear = () => {
      count = 0;
      geo.setDrawRange(0, 0);
    };

    const dispose = () => {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    };

    disposers.push(dispose);

    return {
      mesh,
      push,
      setColor(hex) {
        mat.uniforms.uColor.value.set(hex);
      },
      clear,
      dispose,
    };
  };

  const createGpuParticleField: VfxKit["createGpuParticleField"] = (
    opts = {}
  ): GpuParticleFieldHandle => {
    const kind: GpuParticleFieldKind = opts.kind ?? "embers";
    const count = Math.min(isSoftwareGl ? 140 : 420, Math.max(24, opts.count ?? 220));
    const spread = opts.spread ?? 58;
    const height = opts.height ?? 24;
    const speed = opts.speed ?? (kind === "warp-stars" ? 18 : kind === "snow" ? 3.2 : 2.1);
    const size = opts.size ?? (kind === "fireflies" ? 10 : kind === "petals" ? 9 : 7);

    const defaultColor =
      kind === "snow"
        ? "#e0f2fe"
        : kind === "warp-stars"
        ? "#bae6fd"
        : kind === "fireflies"
        ? "#fef08a"
        : kind === "petals"
        ? "#fda4af"
        : kind === "plasma-sparks"
        ? "#38bdf8"
        : "#fb923c";

    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = Math.random() * height;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
      seeds[i * 3] = Math.random() * 6.283;
      seeds[i * 3 + 1] = 0.6 + Math.random() * 0.8;
      seeds[i * 3 + 2] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));

    const modeIndex =
      kind === "snow"
        ? 1.0
        : kind === "warp-stars"
        ? 2.0
        : kind === "fireflies"
        ? 3.0
        : kind === "petals"
        ? 4.0
        : 0.0;

    const uniforms = {
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uSize: { value: size },
      uSpread: { value: spread },
      uHeight: { value: height },
      uMode: { value: modeIndex },
      uCenter: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Color(opts.color ?? defaultColor) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: kind === "petals" || kind === "snow" ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSize;
        uniform float uSpread;
        uniform float uHeight;
        uniform float uMode;
        uniform vec3 uCenter;
        varying float vPulse;

        void main() {
          vec3 p = position;
          float t = uTime * uSpeed * aSeed.y;
          if (uMode < 0.5) {
            // Rising embers / plasma sparks
            p.y = mod(p.y + t, uHeight);
            p.x += sin(uTime * 1.4 + aSeed.x) * 1.1;
            p.z += cos(uTime * 1.1 + aSeed.x) * 1.1;
          } else if (uMode < 1.5) {
            // Falling snow
            p.y = mod(p.y - t, uHeight);
            p.x += sin(uTime * 0.9 + aSeed.x) * 1.5;
          } else if (uMode < 2.5) {
            // Warp star streaks along +Z
            p.z = mod(p.z + t + uSpread * 0.5, uSpread) - uSpread * 0.5;
          } else if (uMode < 3.5) {
            // Floating fireflies
            p.x += sin(uTime * 0.8 + aSeed.x) * 2.2;
            p.y += cos(uTime * 1.2 + aSeed.x) * 1.1;
            p.z += sin(uTime * 0.7 + aSeed.x * 1.7) * 2.2;
          } else {
            // Drifting blossom petals
            p.y = mod(p.y - t * 0.75, uHeight);
            p.x += sin(uTime * 1.6 + aSeed.x) * 2.4;
            p.z += cos(uTime * 1.3 + aSeed.x) * 1.6;
          }

          vec3 worldP = p + vec3(uCenter.x, 0.0, uCenter.z);
          vPulse = 0.55 + 0.45 * sin(uTime * 4.0 + aSeed.x * 3.0);
          vec4 mvPos = modelViewMatrix * vec4(worldP, 1.0);
          gl_PointSize = clamp(uSize * (18.0 / max(1.0, -mvPos.z)), 2.0, 26.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vPulse;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.08, d) * vPulse;
          gl_FragColor = vec4(uColor * 1.3, alpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);

    const update = (dt: number, focusPos?: THREE.Vector3) => {
      uniforms.uTime.value += dt;
      if (focusPos) {
        uniforms.uCenter.value.copy(focusPos);
      }
    };

    const dispose = () => {
      scene.remove(points);
      geo.dispose();
      mat.dispose();
    };

    updaters.push(update);
    disposers.push(dispose);

    return {
      points,
      setParams(next) {
        if (next.speed !== undefined) uniforms.uSpeed.value = next.speed;
        if (next.size !== undefined) uniforms.uSize.value = next.size;
        if (next.color !== undefined) uniforms.uColor.value.set(next.color);
      },
      update,
      dispose,
    };
  };

  return {
    createMotionTrail,
    createGpuParticleField,
    updateAll(dt: number, focusPos?: THREE.Vector3) {
      for (const fn of updaters) fn(dt, focusPos);
    },
    disposeAll() {
      for (const fn of disposers) {
        try {
          fn();
        } catch {
          // ignore
        }
      }
      disposers.length = 0;
      updaters.length = 0;
    },
  };
}
