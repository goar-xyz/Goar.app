import * as THREE from "three";
import { getLightingPreset } from "./lightingPresets";
import { createTextureFactory, createSkyDomeMesh } from "./proceduralTextures";
import { createPrefabFactory } from "./prefabs";
import { createStudioBehaviors } from "./behaviors";
import { createWorldCraftKit } from "./worldCraft";
import { proceduralAudio } from "./proceduralAudio";
import type { CameraMode, LightingPresetId, StudioKit } from "./types";

export interface StudioLightingRefs {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  skyDome: THREE.Mesh;
  baseFogDensity: number;
}

interface ActiveParticle {
  alive: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  color: THREE.Color;
}

interface ActiveRing {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  maxScale: number;
}

const MAX_PARTICLES = 180;

export function createStudioKit(opts: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  getCameraMode: () => CameraMode;
  getFovOffset?: () => number;
  trackTexture: (t: THREE.Texture) => void;
  onHitStop?: (seconds: number) => void;
  onLightingSetup?: (refs: StudioLightingRefs) => void;
}): StudioKit {
  const {
    scene,
    camera,
    renderer,
    isSoftwareGl,
    getCameraMode,
    getFovOffset,
    trackTexture,
    onHitStop,
    onLightingSetup,
  } = opts;

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createTextureFactory(maxAniso, trackTexture);
  const prefabs = createPrefabFactory(isSoftwareGl);
  const behaviors = createStudioBehaviors(scene);
  let localLightingRefs: StudioLightingRefs | null = null;
  const worldCraft = createWorldCraftKit({
    scene,
    camera,
    isSoftwareGl,
    getLightingRefs: () => localLightingRefs,
  });

  // Pooled GPU InstancedMesh particle system (zero per-frame GC)
  const particleGeo = new THREE.OctahedronGeometry(0.16, 0);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleMesh.frustumCulled = false;

  const particles: ActiveParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    alive: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    age: 0,
    life: 0.5,
    scale: 1,
    color: new THREE.Color(0xffffff),
  }));

  const _dummy = new THREE.Object3D();
  const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particleMesh.setMatrixAt(i, _zeroMat);
    particleMesh.setColorAt(i, new THREE.Color(0xffffff));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

  let particlePoolAttached = false;
  const ensureParticlePoolAttached = () => {
    if (!particlePoolAttached) {
      scene.add(particleMesh);
      particlePoolAttached = true;
    }
  };

  const activeRings: ActiveRing[] = [];
  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 28);
  ringGeo.rotateX(-Math.PI / 2);

  // Pre-allocated camera helpers (zero per-frame GC)
  const _desiredCamPos = new THREE.Vector3();
  const _desiredLook = new THREE.Vector3();
  const _currentLook = new THREE.Vector3();
  const _shakeOffset = new THREE.Vector3();
  let shakeIntensity = 0;
  let lookInitialized = false;
  let contactShadowTex: THREE.CanvasTexture | null = null;

  return {
    setupLighting(presetId?: LightingPresetId) {
      const palette = getLightingPreset(presetId);

      scene.background = new THREE.Color(palette.fogColor);
      scene.fog = new THREE.FogExp2(palette.fogColor, palette.fogDensity);

      const sky = createSkyDomeMesh(palette.skyTop, palette.skyHorizon, palette.skyBottom);
      scene.add(sky);

      const hemiLight = new THREE.HemisphereLight(
        palette.hemiSky,
        palette.hemiGround,
        palette.hemiIntensity
      );
      hemiLight.position.set(0, 60, 0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(palette.keyColor, palette.keyIntensity);
      keyLight.position.set(...palette.keyPosition);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 140;
      const d = 36;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimIntensity);
      rimLight.position.set(...palette.rimPosition);
      scene.add(rimLight);

      const refs: StudioLightingRefs = {
        keyLight,
        hemiLight,
        rimLight,
        skyDome: sky,
        baseFogDensity: palette.fogDensity,
      };
      localLightingRefs = refs;
      onLightingSetup?.(refs);

      return { keyLight, hemiLight, rimLight, palette };
    },

    textures,

    materials: {
      metal(hex, roughness = 0.22, metalness = 0.88) {
        if (!isSoftwareGl) {
          return new THREE.MeshPhysicalMaterial({
            color: hex,
            roughness,
            metalness,
            anisotropy: 0.65,
            clearcoat: 0.25,
            clearcoatRoughness: 0.22,
          });
        }
        return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
      },
      painted(hex, clearcoat = 0.85, roughness = 0.26) {
        return new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness,
          metalness: 0.35,
          clearcoat,
          clearcoatRoughness: 0.14,
        });
      },
      emissive(hex, intensity = 1.6) {
        return new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: intensity,
          roughness: 0.2,
          metalness: 0.1,
        });
      },
      glass(hex, opacity = 0.45) {
        return new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness: 0.08,
          metalness: 0.05,
          clearcoat: 1,
          transmission: isSoftwareGl ? 0 : 0.78,
          transparent: true,
          opacity: isSoftwareGl ? opacity : 0.94,
          depthWrite: false,
        });
      },
      matte(hex, roughness = 0.84) {
        return new THREE.MeshStandardMaterial({
          color: hex,
          roughness,
          metalness: 0.06,
        });
      },
    },

    prefabs,
    worldCraft,
    behaviors,

    createContactShadow(radius = 1.25) {
      if (!contactShadowTex) {
        contactShadowTex = textures.contactShadow();
      }
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 2, radius * 2),
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.03;
      return mesh;
    },

    hitStop(seconds = 0.055) {
      onHitStop?.(Math.max(0.015, Math.min(0.18, seconds)));
    },

    particles: {
      burst(position, colorHex = "#f59e0b", count = 14, speed = 8) {
        ensureParticlePoolAttached();
        let spawned = 0;
        for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
          const p = particles[i];
          if (p.alive) continue;
          p.alive = true;
          p.pos.copy(position);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI * 0.75;
          const spd = speed * (0.45 + Math.random() * 0.75);
          p.vel.set(
            Math.cos(theta) * Math.sin(phi) * spd,
            Math.cos(phi) * spd * 0.85 + 2.2,
            Math.sin(theta) * Math.sin(phi) * spd
          );
          p.age = 0;
          p.life = 0.35 + Math.random() * 0.38;
          p.scale = 0.7 + Math.random() * 0.9;
          p.color.set(colorHex);
          particleMesh.setColorAt(i, p.color);
          spawned++;
        }
        if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
      },

      ring(position, colorHex = "#38bdf8", maxScale = 4.2) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(ringGeo, mat);
        mesh.position.copy(position);
        mesh.position.y = Math.max(0.08, position.y);
        scene.add(mesh);
        activeRings.push({ mesh, age: 0, life: 0.45, maxScale });
      },

      update(dt: number) {
        if (particlePoolAttached) {
          let dirty = false;
          for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = particles[i];
            if (!p.alive) continue;
            dirty = true;
            p.age += dt;
            if (p.age >= p.life) {
              p.alive = false;
              particleMesh.setMatrixAt(i, _zeroMat);
              continue;
            }
            p.vel.y -= 14 * dt;
            p.pos.addScaledVector(p.vel, dt);
            const t = 1 - p.age / p.life;
            const s = p.scale * t;
            _dummy.position.copy(p.pos);
            _dummy.rotation.set(p.age * 5, p.age * 7, 0);
            _dummy.scale.setScalar(Math.max(0.001, s));
            _dummy.updateMatrix();
            particleMesh.setMatrixAt(i, _dummy.matrix);
          }
          if (dirty) {
            particleMesh.instanceMatrix.needsUpdate = true;
          }
        }

        for (let i = activeRings.length - 1; i >= 0; i--) {
          const r = activeRings[i];
          r.age += dt;
          const p = r.age / r.life;
          if (p >= 1) {
            scene.remove(r.mesh);
            (r.mesh.material as THREE.Material).dispose();
            activeRings.splice(i, 1);
          } else {
            const ease = 1 - Math.pow(1 - p, 3);
            r.mesh.scale.setScalar(0.35 + ease * r.maxScale);
            (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
          }
        }
      },

      clear() {
        for (let i = 0; i < MAX_PARTICLES; i++) {
          particles[i].alive = false;
          particleMesh.setMatrixAt(i, _zeroMat);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
        for (const r of activeRings) {
          scene.remove(r.mesh);
          (r.mesh.material as THREE.Material).dispose();
        }
        activeRings.length = 0;
        lookInitialized = false;
      },
    },

    audio: {
      play: (name) => proceduralAudio.play(name),
      setMuted: (m) => proceduralAudio.setMuted(m),
      isMuted: () => proceduralAudio.isMuted(),
    },

    cameraRig: {
      follow(targetPos, offset, lookAhead, dt, smooth = 6, bankAngle = 0) {
        const mode = getCameraMode();
        const mult = mode === "wide" ? 1.38 : mode === "cinematic" ? 0.88 : 1.0;
        const heightBoost = mode === "wide" ? 1.35 : mode === "cinematic" ? 0.72 : 1.0;

        _desiredCamPos.set(
          targetPos.x + offset.x * mult,
          targetPos.y + offset.y * heightBoost,
          targetPos.z + offset.z * mult
        );
        _desiredLook.copy(targetPos).add(lookAhead);

        if (!lookInitialized) {
          camera.position.copy(_desiredCamPos);
          _currentLook.copy(_desiredLook);
          lookInitialized = true;
        } else {
          const alpha = 1 - Math.exp(-smooth * dt);
          camera.position.lerp(_desiredCamPos, alpha);
          _currentLook.lerp(_desiredLook, alpha);
        }

        if (shakeIntensity > 0.002) {
          _shakeOffset.set(
            (Math.random() - 0.5) * shakeIntensity,
            (Math.random() - 0.5) * shakeIntensity,
            (Math.random() - 0.5) * shakeIntensity * 0.5
          );
          camera.position.add(_shakeOffset);
          shakeIntensity = THREE.MathUtils.damp(shakeIntensity, 0, 10, dt);
        } else {
          shakeIntensity = 0;
        }

        camera.lookAt(_currentLook);
        if (bankAngle !== 0) {
          camera.rotation.z = THREE.MathUtils.damp(camera.rotation.z, bankAngle, 6, dt);
        }
      },

      orbitAttract(center, radius, height, speed, elapsed) {
        const angle = elapsed * speed;
        camera.position.set(
          center.x + Math.cos(angle) * radius,
          center.y + height + Math.sin(elapsed * 0.6) * 1.1,
          center.z + Math.sin(angle) * radius
        );
        camera.lookAt(center);
        lookInitialized = false;
      },

      shake(intensity: number) {
        shakeIntensity = Math.min(1.6, Math.max(shakeIntensity, intensity));
      },

      setFov(targetFov: number, dt: number) {
        const offset = getFovOffset ? getFovOffset() : 0;
        const clamped = THREE.MathUtils.clamp(targetFov + offset, 42, 92);
        const next = THREE.MathUtils.damp(camera.fov, clamped, 7, dt);
        if (Math.abs(next - camera.fov) > 0.02) {
          camera.fov = next;
          camera.updateProjectionMatrix();
        }
      },

      getCameraMode,
    },
  };
}
