import * as THREE from "three";
import type {
  FestivalRigHandle,
  InstancedBiomeHandle,
  InstancedBiomeKind,
  ShaderWaterHandle,
  ShaderWorldKit,
  SurfaceShaderPreset,
  VolumetricSkyHandle,
} from "./types";

function seededRandom(seed: number): () => number {
  let s = Math.floor(seed * 9301 + 49297) % 233280;
  if (s <= 0) s += 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

interface FireworkRocket {
  active: boolean;
  phase: "launch" | "burst";
  age: number;
  maxAge: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  sparks: Array<{
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
  }>;
}

/**
 * First-Party Player One Shaders, Water, Volumetric Skies, Wind-Swayed Biomes
 * & Festival/Firework Systems.
 * Every module obeys one strict zero-GC lifecycle contract: mount -> update(dt) -> setParams -> dispose.
 */
export function createShaderWorldKit(params: {
  scene: THREE.Scene;
  isSoftwareGl: boolean;
}): ShaderWorldKit {
  const { scene, isSoftwareGl } = params;
  const trackedUpdaters: Array<(dt: number, focusPos?: THREE.Vector3) => void> = [];
  const trackedDisposers: Array<() => void> = [];
  const trackedTimeUniforms: Array<{ value: number; speed: number }> = [];

  const createShaderWater: ShaderWorldKit["createShaderWater"] = (opts = {}): ShaderWaterHandle => {
    const size = opts.size ?? 240;
    const segments = isSoftwareGl ? Math.min(opts.segments ?? 56, 48) : (opts.segments ?? 88);
    const waterLevel = opts.waterLevel ?? (opts as { yLevel?: number }).yLevel ?? 0;
    const deepColor = new THREE.Color(opts.deepColor ?? "#0b3b5c");
    const shallowColor = new THREE.Color(opts.shallowColor ?? "#14b8a6");
    const foamColor = new THREE.Color(opts.foamColor ?? "#e0f2fe");
    let waveHeight = opts.waveHeight ?? 0.34;
    let waveSpeed = opts.waveSpeed ?? 1.25;
    let elapsed = 0;

    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const uniforms = {
      uTime: { value: 0 },
      uWaveHeight: { value: waveHeight },
      uWaveSpeed: { value: waveSpeed },
      uDeepColor: { value: deepColor },
      uShallowColor: { value: shallowColor },
      uFoamColor: { value: foamColor },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, -0.52).normalize() },
      uFogColor: { value: new THREE.Color("#101a2a") },
      uFogDensity: { value: 0.008 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: true,
      vertexShader: `
        uniform float uTime;
        uniform float uWaveHeight;
        uniform float uWaveSpeed;
        varying vec3 vWorldPos;
        varying vec3 vNormalDir;
        varying float vWaveCrest;

        void main() {
          vec3 pos = position;
          float t = uTime * uWaveSpeed;
          float w1 = sin(pos.x * 0.18 + t * 1.4) * cos(pos.z * 0.14 + t * 1.1);
          float w2 = sin(pos.x * 0.37 - pos.z * 0.29 + t * 2.1) * 0.5;
          float w3 = cos(pos.x * 0.65 + pos.z * 0.52 - t * 2.8) * 0.22;
          float h = (w1 + w2 + w3) * uWaveHeight;
          pos.y += h;

          float dx = (0.18 * cos(pos.x * 0.18 + t * 1.4) * cos(pos.z * 0.14 + t * 1.1)
                    + 0.185 * cos(pos.x * 0.37 - pos.z * 0.29 + t * 2.1)) * uWaveHeight;
          float dz = (-0.14 * sin(pos.x * 0.18 + t * 1.4) * sin(pos.z * 0.14 + t * 1.1)
                    - 0.145 * cos(pos.x * 0.37 - pos.z * 0.29 + t * 2.1)) * uWaveHeight;

          vNormalDir = normalize(vec3(-dx, 1.0, -dz));
          vWaveCrest = clamp((h / max(0.05, uWaveHeight)) * 0.5 + 0.5, 0.0, 1.0);
          vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWaveSpeed;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec3 vWorldPos;
        varying vec3 vNormalDir;
        varying float vWaveCrest;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float t = uTime * uWaveSpeed;

          // High-frequency analytical capillary micro-ripples for realistic sparkling water texture
          float r1 = sin(vWorldPos.x * 1.9 + vWorldPos.z * 1.3 + t * 2.6);
          float r2 = cos(vWorldPos.x * 2.7 - vWorldPos.z * 2.1 - t * 3.1);
          float r3 = sin(vWorldPos.x * 5.2 + vWorldPos.z * 4.8 + t * 4.4) * 0.5;
          vec3 microN = normalize(vec3((r1 + r3) * 0.09, 1.0, (r2 - r3) * 0.09));
          vec3 n = normalize(mix(normalize(vNormalDir), microN, 0.34));

          float ndv = max(0.0, dot(viewDir, n));
          float fresnel = pow(1.0 - ndv, 3.6);

          // Deep-to-turquoise ocean body with warm subsurface wave-crest glow
          vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(vWaveCrest * 0.65 + (1.0 - ndv) * 0.32, 0.0, 1.0));
          float sss = pow(max(0.0, dot(viewDir, -uSunDir + n * 0.45)), 3.0) * vWaveCrest;
          waterBody += uShallowColor * sss * 0.48;

          // Sky & horizon Fresnel reflection + tight sun-glitter specular shimmer path
          vec3 skyRefl = mix(uFogColor * 1.15, uFoamColor * 0.92, clamp(fresnel * 1.2, 0.0, 1.0));
          vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.72, 0.0, 0.82));

          vec3 halfVec = normalize(uSunDir + viewDir);
          float specBroad = pow(max(0.0, dot(n, halfVec)), 36.0) * 0.42;
          float specSharp = pow(max(0.0, dot(n, halfVec)), 260.0) * 1.85;
          float whitecap = smoothstep(0.74, 0.96, vWaveCrest + r1 * 0.08) * 0.52;

          col += uFoamColor * (whitecap + specBroad + specSharp);

          // Exponential atmospheric horizon fog blend
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 0.95);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = waterLevel;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const heightAt = (x: number, z: number, customElapsed?: number): number => {
      const t = (customElapsed ?? elapsed) * waveSpeed;
      const w1 = Math.sin(x * 0.18 + t * 1.4) * Math.cos(z * 0.14 + t * 1.1);
      const w2 = Math.sin(x * 0.37 - z * 0.29 + t * 2.1) * 0.5;
      const w3 = Math.cos(x * 0.65 + z * 0.52 - t * 2.8) * 0.22;
      return waterLevel + (w1 + w2 + w3) * waveHeight;
    };

    const update = (dt: number, customElapsed?: number) => {
      elapsed = customElapsed !== undefined ? customElapsed : elapsed + dt;
      uniforms.uTime.value = elapsed;
      if (scene.fog instanceof THREE.FogExp2) {
        uniforms.uFogColor.value.copy(scene.fog.color);
        uniforms.uFogDensity.value = scene.fog.density;
      }
    };

    const dispose = () => {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    };

    trackedUpdaters.push((dt) => update(dt));
    trackedDisposers.push(dispose);

    return {
      mesh,
      waterLevel,
      heightAt,
      setParams(next) {
        if (next.deepColor !== undefined) uniforms.uDeepColor.value.set(next.deepColor);
        if (next.shallowColor !== undefined) uniforms.uShallowColor.value.set(next.shallowColor);
        if (next.foamColor !== undefined) uniforms.uFoamColor.value.set(next.foamColor);
        if (next.waveHeight !== undefined) {
          waveHeight = next.waveHeight;
          uniforms.uWaveHeight.value = waveHeight;
        }
        if (next.waveSpeed !== undefined) {
          waveSpeed = next.waveSpeed;
          uniforms.uWaveSpeed.value = waveSpeed;
        }
      },
      update,
      dispose,
    };
  };

  const createVolumetricSky: ShaderWorldKit["createVolumetricSky"] = (opts = {}): VolumetricSkyHandle => {
    const radius = opts.radius ?? 340;
    const geo = new THREE.SphereGeometry(radius, 36, 24);

    const uniforms = {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(opts.topColor ?? "#0f2042") },
      uHorizonColor: { value: new THREE.Color(opts.horizonColor ?? "#f59e0b") },
      uSunColor: { value: new THREE.Color(opts.sunColor ?? "#fde68a") },
      uSunDir: { value: new THREE.Vector3(0.45, 0.32, -0.82).normalize() },
      uCloudDensity: { value: opts.cloudDensity ?? 0.52 },
      uStarIntensity: { value: opts.starIntensity ?? 0.25 },
      uAuroraIntensity: { value: opts.auroraIntensity ?? 0.0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uCloudDensity;
        uniform float uStarIntensity;
        uniform float uAuroraIntensity;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = p * 2.04 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sunN = normalize(uSunDir);
          float sunDot = max(0.0, dot(dir, sunN));

          // Smooth atmospheric Rayleigh zenith-to-horizon gradient + warm golden Mie horizon band
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.48));
          float horizonBand = exp(-abs(dir.y) * 9.5);
          sky = mix(sky, mix(uHorizonColor, uSunColor, 0.42), horizonBand * 0.52);

          // Crisp solar disc + layered Mie forward-scattering golden corona
          float mieHalo = pow(sunDot, 6.0) * 0.34 + pow(sunDot, 42.0) * 0.55;
          float sunDisc = smoothstep(0.9965, 0.9992, sunDot) * 2.2;
          sky += uSunColor * (mieHalo + sunDisc);

          // Dual-layer backlit volumetric clouds with sunlit silver/gold rims & darker cloud bases
          if (dir.y > 0.015 && uCloudDensity > 0.01) {
            vec2 uv1 = dir.xz / (dir.y + 0.22) * 1.18 + vec2(uTime * 0.014, uTime * 0.006);
            vec2 uv2 = dir.xz / (dir.y + 0.32) * 2.25 - vec2(uTime * 0.009, -uTime * 0.004);
            float n1 = fbm(uv1);
            float n2 = fbm(uv2);
            float shape = n1 * 0.72 + n2 * 0.28;
            float cloudMask = smoothstep(0.42, 0.76, shape) * uCloudDensity * smoothstep(0.015, 0.22, dir.y);

            // Sunlit cloud rim lighting vs deep atmospheric shadow underside
            vec3 shadowTint = mix(uTopColor * 0.65, uHorizonColor * 0.72, 0.55);
            vec3 litTint = mix(uHorizonColor * 1.08, uSunColor * 1.24, pow(sunDot, 2.2) * 0.75 + 0.2);
            float edgeLight = smoothstep(0.45, 0.82, n2) * 0.55 + pow(sunDot, 3.0) * 0.45;
            vec3 cloudCol = mix(shadowTint, litTint, clamp(edgeLight, 0.0, 1.0));
            sky = mix(sky, cloudCol, clamp(cloudMask * 0.92, 0.0, 0.92));
          }

          // Crisp twinkling starfield in upper night sky
          if (uStarIntensity > 0.01 && dir.y > 0.06) {
            vec2 starCell = floor(dir.xz / (dir.y + 0.14) * 92.0);
            float s = hash(starCell);
            if (s > 0.991) {
              float twinkle = 0.62 + 0.38 * sin(uTime * 3.4 + s * 95.0);
              sky += vec3(0.94, 0.97, 1.0) * uStarIntensity * twinkle * smoothstep(0.06, 0.32, dir.y);
            }
          }

          // Aurora ribbons for alpine / twilight worlds
          if (uAuroraIntensity > 0.01 && dir.y > 0.1) {
            float wave = sin(dir.x * 6.0 + uTime * 0.45) * 0.25 + cos(dir.z * 4.0 - uTime * 0.3) * 0.2;
            float band = exp(-pow((dir.y - 0.36 - wave * 0.28) * 7.5, 2.0));
            vec3 auroraCol = mix(vec3(0.12, 0.95, 0.68), vec3(0.55, 0.32, 0.98), dir.x * 0.5 + 0.5);
            sky += auroraCol * band * uAuroraIntensity * 0.58;
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -90;
    mesh.frustumCulled = false;
    scene.add(mesh);

    const setTimeOfDay = (hours0to24: number) => {
      const h = ((hours0to24 % 24) + 24) % 24;
      const sunAngle = ((h - 6) / 24) * Math.PI * 2;
      const sunY = Math.sin(sunAngle);
      const sunX = Math.cos(sunAngle);
      uniforms.uSunDir.value.set(sunX * 0.85, Math.max(-0.2, sunY), -0.52).normalize();

      if (h >= 5.5 && h < 8.5) {
        // Dawn
        uniforms.uTopColor.value.set("#1e3a6d");
        uniforms.uHorizonColor.value.set("#f59e0b");
        uniforms.uSunColor.value.set("#fef08a");
        uniforms.uStarIntensity.value = 0.15;
      } else if (h >= 8.5 && h < 16.5) {
        // Daylight
        uniforms.uTopColor.value.set("#1d4ed8");
        uniforms.uHorizonColor.value.set("#93c5fd");
        uniforms.uSunColor.value.set("#fffbeb");
        uniforms.uStarIntensity.value = 0.0;
      } else if (h >= 16.5 && h < 20.0) {
        // Golden hour / dusk
        uniforms.uTopColor.value.set("#1e1b4b");
        uniforms.uHorizonColor.value.set("#f97316");
        uniforms.uSunColor.value.set("#fde047");
        uniforms.uStarIntensity.value = 0.3;
      } else {
        // Midnight / Twilight
        uniforms.uTopColor.value.set("#060b18");
        uniforms.uHorizonColor.value.set("#172554");
        uniforms.uSunColor.value.set("#bae6fd");
        uniforms.uStarIntensity.value = 0.92;
      }
    };

    if (opts.timeOfDay !== undefined) {
      setTimeOfDay(opts.timeOfDay);
      // Preserve any explicit creator-chosen sky palette overrides
      if (opts.topColor !== undefined) uniforms.uTopColor.value.set(opts.topColor);
      if (opts.horizonColor !== undefined) uniforms.uHorizonColor.value.set(opts.horizonColor);
      if (opts.sunColor !== undefined) uniforms.uSunColor.value.set(opts.sunColor);
      if (opts.starIntensity !== undefined) uniforms.uStarIntensity.value = opts.starIntensity;
    }

    const update = (dt: number) => {
      uniforms.uTime.value += dt;
    };

    const dispose = () => {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    };

    trackedUpdaters.push((dt, focusPos) => {
      update(dt);
      if (focusPos) {
        mesh.position.copy(focusPos);
      }
    });
    trackedDisposers.push(dispose);

    return {
      mesh,
      setTimeOfDay,
      setParams(next) {
        if (next.topColor !== undefined) uniforms.uTopColor.value.set(next.topColor);
        if (next.horizonColor !== undefined) uniforms.uHorizonColor.value.set(next.horizonColor);
        if (next.sunColor !== undefined) uniforms.uSunColor.value.set(next.sunColor);
        if (next.cloudDensity !== undefined) uniforms.uCloudDensity.value = next.cloudDensity;
        if (next.starIntensity !== undefined) uniforms.uStarIntensity.value = next.starIntensity;
        if (next.auroraIntensity !== undefined) uniforms.uAuroraIntensity.value = next.auroraIntensity;
      },
      update,
      dispose,
    };
  };

  const createSurfaceShader: ShaderWorldKit["createSurfaceShader"] = (
    preset: SurfaceShaderPreset,
    opts = {}
  ): THREE.ShaderMaterial => {
    const primary = new THREE.Color(opts.primaryColor ?? "#38bdf8");
    const accent = new THREE.Color(opts.accentColor ?? "#f59e0b");
    const speed = opts.speed ?? 1.0;
    const opacity = opts.opacity ?? (preset === "energy-forcefield" || preset === "hologram" ? 0.72 : 1.0);
    const timeUniform = { value: 0 };
    trackedTimeUniforms.push({ value: 0, speed });
    const timeSlot = trackedTimeUniforms[trackedTimeUniforms.length - 1];

    const uniforms = {
      uTime: timeUniform,
      uPrimary: { value: primary },
      uAccent: { value: accent },
      uOpacity: { value: opacity },
    };

    let fragmentShader = "";
    if (preset === "energy-forcefield") {
      fragmentShader = `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - abs(dot(viewDir, normalize(vNormalDir))), 2.6);
          float hexGrid = abs(sin(vUv.x * 28.0 + uTime) * sin(vUv.y * 28.0 - uTime * 0.7));
          float pulse = 0.5 + 0.5 * sin(vUv.y * 12.0 - uTime * 3.5);
          vec3 col = mix(uPrimary, uAccent, fresnel * 0.65 + pulse * 0.25);
          float alpha = clamp((fresnel * 0.9 + (1.0 - hexGrid) * 0.22) * uOpacity, 0.08, 0.95);
          gl_FragColor = vec4(col * (1.1 + fresnel * 0.8), alpha);
        }
      `;
    } else if (preset === "hologram") {
      fragmentShader = `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float rim = pow(1.0 - abs(dot(viewDir, normalize(vNormalDir))), 2.2);
          float scan = 0.55 + 0.45 * sin(vWorldPos.y * 26.0 - uTime * 6.0);
          vec3 col = mix(uPrimary, uAccent, rim) * (0.8 + scan * 0.55);
          gl_FragColor = vec4(col, clamp((0.28 + rim * 0.72) * scan * uOpacity, 0.1, 0.92));
        }
      `;
    } else if (preset === "lava-flow") {
      fragmentShader = `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv * 5.0;
          float f1 = sin(uv.x * 2.1 + uTime * 0.9) * cos(uv.y * 2.4 - uTime * 0.7);
          float f2 = sin(uv.x * 4.5 - uv.y * 3.8 + uTime * 1.4) * 0.5;
          float crust = smoothstep(-0.15, 0.65, f1 + f2);
          vec3 darkRock = vec3(0.11, 0.08, 0.09);
          vec3 magma = mix(uPrimary, uAccent, smoothstep(0.35, 0.95, f1 + f2));
          vec3 col = mix(darkRock, magma * 1.45, crust);
          gl_FragColor = vec4(col, 1.0);
        }
      `;
    } else if (preset === "crystal-refraction") {
      fragmentShader = `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 n = normalize(vNormalDir);
          float fresnel = pow(1.0 - max(0.0, dot(viewDir, n)), 2.8);
          float facet = 0.5 + 0.5 * sin(dot(n, vec3(6.0, 9.0, 4.0)) + uTime * 1.6);
          vec3 col = mix(uPrimary, uAccent, fresnel * 0.7 + facet * 0.3) * (0.95 + fresnel * 0.9);
          gl_FragColor = vec4(col, uOpacity);
        }
      `;
    } else {
      // iridescent-chrome
      fragmentShader = `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float angle = 1.0 - max(0.0, dot(viewDir, normalize(vNormalDir)));
          float shift = 0.5 + 0.5 * sin(angle * 7.0 + uTime * 1.4);
          vec3 col = mix(uPrimary, uAccent, shift) * (0.85 + pow(angle, 2.2) * 0.8);
          gl_FragColor = vec4(col, 1.0);
        }
      `;
    }

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: opacity < 0.99,
      side: preset === "energy-forcefield" || preset === "hologram" ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: opacity >= 0.99,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vNormalDir = normalize(mat3(modelMatrix) * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader,
    });

    trackedUpdaters.push((dt) => {
      timeSlot.value += dt * timeSlot.speed;
      uniforms.uTime.value = timeSlot.value;
    });
    trackedDisposers.push(() => mat.dispose());

    return mat;
  };

  /**
   * GPU Wind-Swayed Instanced Biome Generator (zero CPU per-instance loop!).
   * Renders hundreds of grass blades, wildflowers, pine trees, palms, basalt rocks,
   * crystal spires, or distant skyline towers in 1–2 draw calls with per-instance scale & tint variation.
   */
  const createInstancedBiome: ShaderWorldKit["createInstancedBiome"] = (
    opts
  ): InstancedBiomeHandle => {
    const kind: InstancedBiomeKind = opts.kind;
    const count = Math.min(isSoftwareGl ? 180 : 420, Math.max(12, opts.count ?? 180));
    const radius = opts.radius ?? 68;
    const innerClear = opts.innerClearRadius ?? 8;
    const heightAt = opts.heightAt ?? (() => 0);
    const rand = seededRandom(opts.seed ?? 3.71);
    const group = new THREE.Group();
    const windUniform = { value: 0 };
    const windStrengthUniform = { value: opts.windStrength ?? 0.24 };
    let windSpeed = 1.8;

    const primary = new THREE.Color(
      opts.primaryColor ??
        (kind === "grass-meadow" || kind === "alpine-pines" || kind === "tropical-palms"
          ? "#2f6b47"
          : kind === "wildflowers"
          ? "#f59e0b"
          : kind === "crystal-spires"
          ? "#38bdf8"
          : "#475569")
    );
    const accent = new THREE.Color(
      opts.accentColor ??
        (kind === "wildflowers"
          ? "#fb7185"
          : kind === "crystal-spires"
          ? "#a855f7"
          : "#5ea86b")
    );

    let geo: THREE.BufferGeometry;
    const isWindAffected =
      kind === "grass-meadow" ||
      kind === "wildflowers" ||
      kind === "alpine-pines" ||
      kind === "tropical-palms";

    if (kind === "grass-meadow") {
      geo = new THREE.ConeGeometry(0.14, 1.15, 4);
      geo.translate(0, 0.575, 0);
    } else if (kind === "wildflowers") {
      geo = new THREE.OctahedronGeometry(0.22, 0);
      geo.translate(0, 0.65, 0);
    } else if (kind === "alpine-pines") {
      geo = new THREE.ConeGeometry(1.35, 5.2, 6);
      geo.translate(0, 2.6, 0);
    } else if (kind === "tropical-palms") {
      geo = new THREE.ConeGeometry(1.7, 4.4, 5);
      geo.translate(0, 2.2, 0);
    } else if (kind === "crystal-spires") {
      geo = new THREE.OctahedronGeometry(0.9, 0);
      geo.scale(0.65, 2.8, 0.65);
      geo.translate(0, 2.1, 0);
    } else if (kind === "city-towers") {
      geo = new THREE.BoxGeometry(3.2, 14, 3.2);
      geo.translate(0, 7, 0);
    } else {
      geo = new THREE.DodecahedronGeometry(1.15, 0);
      geo.translate(0, 0.65, 0);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: kind === "crystal-spires" ? 0.18 : kind === "city-towers" ? 0.42 : 0.78,
      metalness: kind === "crystal-spires" ? 0.35 : kind === "city-towers" ? 0.55 : 0.05,
      emissive: kind === "crystal-spires" ? primary.clone().multiplyScalar(0.35) : new THREE.Color(0x000000),
    });

    if (isWindAffected) {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = windUniform;
        shader.uniforms.uWindStrength = windStrengthUniform;
        shader.vertexShader =
          "uniform float uWindTime;\nuniform float uWindStrength;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
            #include <begin_vertex>
            float bendFactor = clamp(position.y * 0.42, 0.0, 1.6);
            #ifdef USE_INSTANCING
            float phase = instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.13;
            #else
            float phase = position.x * 0.17 + position.z * 0.13;
            #endif
            transformed.x += sin(uWindTime + phase) * uWindStrength * bendFactor;
            transformed.z += cos(uWindTime * 0.8 + phase) * uWindStrength * 0.6 * bendFactor;
            `
          );
      };
    }

    const instMesh = new THREE.InstancedMesh(geo, mat, count);
    instMesh.castShadow = !isSoftwareGl && kind !== "grass-meadow" && kind !== "wildflowers";
    instMesh.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = innerClear + Math.sqrt(rand()) * Math.max(2, radius - innerClear);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = heightAt(x, z);

      dummy.position.set(x, y, z);
      dummy.rotation.set(
        (rand() - 0.5) * 0.08,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.08
      );
      const baseScale = 0.75 + rand() * 0.65;
      const yScale = kind === "city-towers" ? 0.6 + rand() * 1.9 : baseScale * (0.85 + rand() * 0.3);
      dummy.scale.set(baseScale, yScale, baseScale);
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);

      tint.copy(primary).lerp(accent, rand() * 0.55);
      tint.offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
      instMesh.setColorAt(i, tint);
    }
    instMesh.instanceMatrix.needsUpdate = true;
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    instMesh.computeBoundingSphere();

    group.add(instMesh);
    scene.add(group);

    const update = (dt: number) => {
      if (isWindAffected) {
        windUniform.value += dt * windSpeed;
      }
    };

    const dispose = () => {
      scene.remove(group);
      geo.dispose();
      mat.dispose();
    };

    trackedUpdaters.push((dt) => update(dt));
    trackedDisposers.push(dispose);

    return {
      group,
      count,
      setWind(strength: number, speed = 1.8) {
        windStrengthUniform.value = Math.max(0, Math.min(1.2, strength));
        windSpeed = speed;
      },
      update,
      dispose,
    };
  };

  /**
   * Summer Festival, Warm Lantern Garland, Firefly Swarm & Multi-Stage Sky Fireworks Rig.
   */
  const createFestivalRig: ShaderWorldKit["createFestivalRig"] = (opts = {}): FestivalRigHandle => {
    const radius = opts.radius ?? 34;
    const lanternCount = Math.min(48, Math.max(6, opts.lanternCount ?? 20));
    const fireflyCount = Math.min(isSoftwareGl ? 36 : 72, Math.max(8, opts.fireflyCount ?? 42));
    const autoFireworks = opts.autoFireworks ?? true;
    const fireworkInterval = opts.fireworkInterval ?? 3.6;
    const heightAt = opts.heightAt ?? (() => 0);
    const accentHex = opts.accentColor ?? "#f59e0b";

    const group = new THREE.Group();
    const disposables: Array<{ dispose(): void }> = [];

    // 1. Warm Glowing Paper Lanterns around a curved promenade ring
    const lanternGeo = new THREE.SphereGeometry(0.42, 10, 8);
    lanternGeo.scale(0.85, 1.25, 0.85);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.65,
      roughness: 0.35,
    });
    disposables.push(lanternGeo, lanternMat);

    const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
    const dummy = new THREE.Object3D();
    const lanternColors = ["#f59e0b", "#fb7185", "#fde047", "#38bdf8"];
    const c = new THREE.Color();
    for (let i = 0; i < lanternCount; i++) {
      const a = (i / lanternCount) * Math.PI * 2;
      const r = radius * (0.72 + Math.sin(i * 1.7) * 0.14);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const sag = Math.sin((i % 4) / 3 * Math.PI) * 0.6;
      const y = heightAt(x, z) + 4.4 - sag;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, a, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      lanternInst.setMatrixAt(i, dummy.matrix);
      c.set(lanternColors[i % lanternColors.length]);
      lanternInst.setColorAt(i, c);
    }
    lanternInst.instanceMatrix.needsUpdate = true;
    if (lanternInst.instanceColor) lanternInst.instanceColor.needsUpdate = true;
    lanternInst.computeBoundingSphere();
    group.add(lanternInst);

    // 2. Catchable Curl-Drift Fireflies
    const fireflyGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const fireflyMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
    disposables.push(fireflyGeo, fireflyMat);

    const fireflyMesh = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
    fireflyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fireflyMesh.frustumCulled = false;

    const fireflies = Array.from({ length: fireflyCount }, (_, idx) => {
      const a = (idx / fireflyCount) * Math.PI * 2 + (idx % 5) * 0.31;
      const r = 4 + ((idx * 17) % 100) / 100 * (radius * 0.85);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      return {
        pos: new THREE.Vector3(x, heightAt(x, z) + 1.2 + (idx % 5) * 0.45, z),
        caught: false,
        phase: idx * 0.73,
      };
    });
    group.add(fireflyMesh);

    // 3. Multi-Stage Sky Fireworks (Instanced Spark Pool)
    const MAX_FW_SPARKS = 220;
    const fwGeo = new THREE.OctahedronGeometry(0.24, 0);
    const fwMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    disposables.push(fwGeo, fwMat);
    const fwMesh = new THREE.InstancedMesh(fwGeo, fwMat, MAX_FW_SPARKS);
    fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fwMesh.frustumCulled = false;
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_FW_SPARKS; i++) {
      fwMesh.setMatrixAt(i, zeroMat);
      fwMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    group.add(fwMesh);

    const rockets: FireworkRocket[] = [];
    const fireworkPalette = ["#fb7185", "#f59e0b", "#38bdf8", "#a855f7", "#34d399", "#fde047"];
    let fwTimer = 0.8;
    let elapsed = 0;

    const launchFirework = (origin?: THREE.Vector3, colorHex?: string | number) => {
      if (rockets.length >= 4) return;
      const angle = Math.random() * Math.PI * 2;
      const dist = radius * (0.65 + Math.random() * 0.45);
      const start = origin
        ? origin.clone()
        : new THREE.Vector3(Math.cos(angle) * dist, 1.5, Math.sin(angle) * dist);
      const col = new THREE.Color(
        colorHex ?? fireworkPalette[Math.floor(Math.random() * fireworkPalette.length)]
      );
      rockets.push({
        active: true,
        phase: "launch",
        age: 0,
        maxAge: 0.85 + Math.random() * 0.35,
        pos: start,
        vel: new THREE.Vector3((Math.random() - 0.5) * 3, 24 + Math.random() * 7, (Math.random() - 0.5) * 3),
        color: col,
        sparks: [],
      });
    };

    const checkCatchFirefly = (playerPos: THREE.Vector3, catchRadius = 2.4): number => {
      let caughtNow = 0;
      const rSq = catchRadius * catchRadius;
      for (const ff of fireflies) {
        if (ff.caught) continue;
        if (ff.pos.distanceToSquared(playerPos) <= rSq) {
          ff.caught = true;
          caughtNow++;
        }
      }
      return caughtNow;
    };

    const update = (dt: number) => {
      elapsed += dt;
      // Animate fireflies with organic curl-like drift
      for (let i = 0; i < fireflies.length; i++) {
        const ff = fireflies[i];
        if (ff.caught) {
          fireflyMesh.setMatrixAt(i, zeroMat);
          continue;
        }
        ff.pos.x += Math.sin(elapsed * 1.1 + ff.phase) * dt * 1.1;
        ff.pos.z += Math.cos(elapsed * 0.9 + ff.phase * 1.3) * dt * 1.1;
        const ground = heightAt(ff.pos.x, ff.pos.z);
        ff.pos.y = ground + 1.15 + Math.sin(elapsed * 2.2 + ff.phase) * 0.55;
        const pulse = 0.72 + Math.sin(elapsed * 5.2 + ff.phase) * 0.38;
        dummy.position.copy(ff.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        fireflyMesh.setMatrixAt(i, dummy.matrix);
      }
      fireflyMesh.instanceMatrix.needsUpdate = true;

      // Auto launch fireworks over festival sky
      if (autoFireworks) {
        fwTimer -= dt;
        if (fwTimer <= 0) {
          fwTimer = fireworkInterval * (0.75 + Math.random() * 0.55);
          launchFirework();
        }
      }

      // Tick firework rockets & burst sparks
      let sparkCursor = 0;
      for (let r = rockets.length - 1; r >= 0; r--) {
        const rk = rockets[r];
        rk.age += dt;
        if (rk.phase === "launch") {
          rk.pos.addScaledVector(rk.vel, dt);
          rk.vel.y -= 8.5 * dt;
          if (sparkCursor < MAX_FW_SPARKS) {
            dummy.position.copy(rk.pos);
            dummy.scale.set(0.7, 2.2, 0.7);
            dummy.updateMatrix();
            fwMesh.setMatrixAt(sparkCursor, dummy.matrix);
            fwMesh.setColorAt(sparkCursor, rk.color);
            sparkCursor++;
          }
          if (rk.age >= rk.maxAge) {
            rk.phase = "burst";
            rk.age = 0;
            rk.maxAge = 1.65;
            opts.onFireworkBurst?.(rk.pos.clone());
            const count = 42;
            for (let k = 0; k < count; k++) {
              const theta = Math.random() * Math.PI * 2;
              const phi = Math.acos(2 * Math.random() - 1);
              const spd = 7 + Math.random() * 9;
              rk.sparks.push({
                pos: rk.pos.clone(),
                vel: new THREE.Vector3(
                  Math.sin(phi) * Math.cos(theta) * spd,
                  Math.cos(phi) * spd,
                  Math.sin(phi) * Math.sin(theta) * spd
                ),
                life: 1.1 + Math.random() * 0.55,
              });
            }
          }
        } else {
          for (const sp of rk.sparks) {
            sp.vel.multiplyScalar(Math.max(0.85, 1 - dt * 1.4));
            sp.vel.y -= 5.8 * dt;
            sp.pos.addScaledVector(sp.vel, dt);
            const t = Math.max(0, 1 - rk.age / sp.life);
            if (t > 0.02 && sparkCursor < MAX_FW_SPARKS) {
              dummy.position.copy(sp.pos);
              dummy.scale.setScalar(t * 1.15);
              dummy.updateMatrix();
              fwMesh.setMatrixAt(sparkCursor, dummy.matrix);
              fwMesh.setColorAt(sparkCursor, rk.color);
              sparkCursor++;
            }
          }
          if (rk.age >= rk.maxAge) {
            rockets.splice(r, 1);
          }
        }
      }
      for (let i = sparkCursor; i < MAX_FW_SPARKS; i++) {
        fwMesh.setMatrixAt(i, zeroMat);
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
    };

    scene.add(group);

    const dispose = () => {
      scene.remove(group);
      for (const d of disposables) d.dispose();
    };

    trackedUpdaters.push((dt) => update(dt));
    trackedDisposers.push(dispose);

    return {
      group,
      fireflies,
      launchFirework,
      checkCatchFirefly,
      update,
      dispose,
    };
  };

  return {
    createShaderWater,
    createVolumetricSky,
    createSurfaceShader,
    createInstancedBiome,
    createFestivalRig,
    updateAll(dt: number, focusPos?: THREE.Vector3) {
      for (const fn of trackedUpdaters) {
        fn(dt, focusPos);
      }
    },
    disposeAll() {
      for (const fn of trackedDisposers) {
        try {
          fn();
        } catch {
          // ignore
        }
      }
      trackedDisposers.length = 0;
      trackedUpdaters.length = 0;
      trackedTimeUniforms.length = 0;
    },
  };
}
