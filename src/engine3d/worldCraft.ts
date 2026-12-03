import * as THREE from "three";
import type {
  AtmosphereControllerHandle,
  ProceduralRoadHandle,
  RoadStyleId,
  TacticalBoxCollider,
  TacticalYardHandle,
  TerrainFieldHandle,
  TerrainStyleId,
  WeatherMode,
  WorldCraftKit,
} from "./types";
import {
  getContainerMaps,
  getRoadAsphaltMaps,
  getShipyardConcreteMaps,
} from "./proceduralTextures";

/**
 * StarKnightt World-Craft Engine Module
 *
 * Inspired by StarKnightt's 100% procedural Three.js worlds (island, jungle-trail,
 * bay-ride, skate-park, world-taste): zero external assets, deterministic terrain
 * heightfields with biome vertex coloring, shimmering ocean water, autonomous
 * day/night atmospheric lighting cycles, and GPU-instanced dynamic weather.
 */

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function fbm2D(x: number, z: number, seed: number): number {
  const s1 = Math.sin(x * 0.042 + seed * 1.7) * Math.cos(z * 0.039 - seed * 1.1);
  const s2 =
    Math.sin(x * 0.089 - z * 0.071 + seed * 3.1) *
    Math.cos(x * 0.062 + z * 0.095 + seed * 0.7) *
    0.5;
  const s3 =
    Math.sin(x * 0.19 + z * 0.16 - seed * 2.3) *
    Math.cos(x * 0.14 - z * 0.21 + seed * 4.2) *
    0.22;
  const s4 = Math.sin(x * 0.36 - seed * 0.9) * Math.cos(z * 0.34 + seed * 1.9) * 0.1;
  return (s1 + s2 + s3 + s4) / 1.82;
}

function createHeightEvaluator(
  style: TerrainStyleId,
  size: number,
  maxHeight: number,
  waterLevel: number,
  seed: number
): (x: number, z: number) => number {
  const half = size * 0.5;

  if (style === "skate-plaza") {
    return (x: number, z: number) => {
      const dist = Math.hypot(x, z);
      // Flat coastal concrete skate plaza in the center, rolling dune bank outside
      const plazaMask = smoothstep(half * 0.42, half * 0.58, dist);
      const rolling = (fbm2D(x * 1.2, z * 1.2, seed) * 0.5 + 0.5) * maxHeight * 0.45;
      const coastalDrop = smoothstep(half * 0.72, half * 0.96, dist) * (maxHeight * 0.65);
      return plazaMask * rolling - coastalDrop;
    };
  }

  if (style === "jungle-trail") {
    return (x: number, z: number) => {
      // Winding walkable rainforest trail down the Z axis with lush valley hills on either side
      const trailCenter = Math.sin(z * 0.048 + seed) * 11 + Math.cos(z * 0.022) * 5;
      const distFromTrail = Math.abs(x - trailCenter);
      const valleyFactor = smoothstep(4.5, 22, distFromTrail);
      const ridge = (fbm2D(x * 1.15, z * 1.15, seed) * 0.5 + 0.5) * maxHeight;
      const trailUndulation = Math.sin(z * 0.035 + seed) * 0.75 + 0.9;
      return trailUndulation + valleyFactor * ridge * 0.95;
    };
  }

  if (style === "coastal-bay") {
    return (x: number, z: number) => {
      // Scenic coastal cliffside road along x ~ 0, ocean bay to the right (+x), cliffs to the left (-x)
      const curve = Math.sin(z * 0.038 + seed) * 9;
      const relX = x - curve;
      const roadFlat = 1 - smoothstep(4.5, 11.5, Math.abs(relX));
      const cliffRise = smoothstep(-5, -28, relX) * maxHeight * 1.15;
      const bayDrop = smoothstep(6, 26, relX) * (waterLevel - 2.6 - 1.2);
      const detail = fbm2D(x * 1.1, z * 1.1, seed) * maxHeight * 0.25;
      return 1.2 + (1 - roadFlat) * (cliffRise + bayDrop + detail);
    };
  }

  // Default: "island" — StarKnightt/island signature tropical island with central volcanic/lighthouse peak,
  // sheltered sandy cove on the south (+z), waterfall ridge on the north (-z), and gentle beaches.
  return (x: number, z: number) => {
    const r = Math.hypot(x, z) / (half * 0.86);
    const islandMask = Math.max(0, 1 - Math.pow(r, 2.2));
    const noise = fbm2D(x * 1.05, z * 1.05, seed) * 0.5 + 0.5;
    // Summit plateau slightly north-west for the lighthouse & waterfall cliff
    const summitDist = Math.hypot(x + half * 0.08, z + half * 0.16) / (half * 0.42);
    const summitPeak = Math.max(0, 1 - summitDist * summitDist) * maxHeight * 0.68;
    // Calm sandy harbor cove in south-east (+z)
    const coveDist = Math.hypot(x - half * 0.18, z - half * 0.34) / (half * 0.28);
    const coveCarve = Math.max(0, 1 - coveDist * coveDist) * maxHeight * 0.38;

    const baseElevation = islandMask * (noise * maxHeight * 0.65 + maxHeight * 0.28) + summitPeak - coveCarve;
    const seaFloor = waterLevel - 2.4;
    return seaFloor + (baseElevation - seaFloor) * smoothstep(0.0, 0.22, islandMask);
  };
}

export function createWorldCraftKit(params: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  getLightingRefs: () => {
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    skyDome: THREE.Mesh;
    baseFogDensity: number;
  } | null;
}): WorldCraftKit {
  const { scene, camera, isSoftwareGl, getLightingRefs } = params;

  const createTerrainField: WorldCraftKit["createTerrainField"] = (opts = {}): TerrainFieldHandle => {
    const size = opts.size ?? 150;
    const segments = Math.min(isSoftwareGl ? 64 : 112, opts.segments ?? 96);
    const maxHeight = opts.maxHeight ?? 14;
    const waterLevel = opts.waterLevel ?? 0;
    const seed = opts.seed ?? 1.42;
    const style: TerrainStyleId = opts.style ?? "island";
    const includeWater = opts.includeWater ?? true;

    const heightAt = createHeightEvaluator(style, size, maxHeight, waterLevel, seed);
    const group = new THREE.Group();
    group.name = "worldCraftTerrain";

    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cDeepSand = new THREE.Color("#8f7856");
    const cWarmSand = new THREE.Color("#d9be8b");
    const cLushGrass = new THREE.Color("#2e7d47");
    const cJungleMoss = new THREE.Color("#1f5a38");
    const cBasalt = new THREE.Color("#4a4f5a");
    const cSummit = new THREE.Color("#8a8f96");
    const cPlaza = new THREE.Color("#686d78");
    const scratchColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = heightAt(vx, vz);
      pos.setY(i, vy);

      // Estimate local slope for rocky cliff coloring
      const hX = heightAt(vx + 0.9, vz);
      const hZ = heightAt(vx, vz + 0.9);
      const slope = Math.hypot(hX - vy, hZ - vy);

      if (style === "skate-plaza") {
        const dist = Math.hypot(vx, vz);
        if (dist < size * 0.25) {
          scratchColor.copy(cPlaza).lerp(cWarmSand, 0.06);
        } else if (vy < waterLevel + 0.8) {
          scratchColor.copy(cWarmSand);
        } else {
          scratchColor.copy(cLushGrass).lerp(cWarmSand, 0.28);
        }
      } else {
        const hRel = vy - waterLevel;
        if (hRel < -0.3) {
          scratchColor.copy(cDeepSand);
        } else if (hRel < 1.15) {
          scratchColor.copy(cDeepSand).lerp(cWarmSand, smoothstep(-0.3, 1.15, hRel));
        } else if (hRel < maxHeight * 0.55) {
          const t = smoothstep(1.15, maxHeight * 0.55, hRel);
          scratchColor.copy(cWarmSand).lerp(cLushGrass, Math.min(1, t * 2.1));
          if (t > 0.45) {
            scratchColor.lerp(cJungleMoss, (t - 0.45) * 1.1);
          }
        } else {
          const t = smoothstep(maxHeight * 0.55, maxHeight * 0.95, hRel);
          scratchColor.copy(cJungleMoss).lerp(cBasalt, Math.min(1, t * 1.3));
          if (t > 0.7) {
            scratchColor.lerp(cSummit, (t - 0.7) * 1.6);
          }
        }

        // Steep cliff faces become dark volcanic basalt
        if (slope > 0.42) {
          scratchColor.lerp(cBasalt, smoothstep(0.42, 1.05, slope) * 0.85);
        }
      }

      colors[i * 3] = scratchColor.r;
      colors[i * 3 + 1] = scratchColor.g;
      colors[i * 3 + 2] = scratchColor.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: false,
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = !isSoftwareGl;
    terrainMesh.castShadow = false;
    group.add(terrainMesh);

    let waterMesh: THREE.Mesh | null = null;
    if (includeWater) {
      const waterSize = size * 3.4;
      const waterGeo = new THREE.PlaneGeometry(waterSize, waterSize, 32, 32);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.waterHex ?? "#0e7490"),
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        transparent: true,
        opacity: 0.86,
      });
      waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.y = waterLevel;
      waterMesh.receiveShadow = !isSoftwareGl;
      group.add(waterMesh);
    }

    scene.add(group);

    return {
      group,
      terrainMesh,
      waterMesh,
      waterLevel,
      size,
      heightAt,
      update(_dt: number, elapsed: number) {
        if (waterMesh) {
          waterMesh.position.y = waterLevel + Math.sin(elapsed * 1.35) * 0.085;
          const mat = waterMesh.material as THREE.MeshPhysicalMaterial;
          mat.roughness = 0.14 + Math.sin(elapsed * 0.9) * 0.04;
        }
      },
    };
  };

  const createAtmosphereController: WorldCraftKit["createAtmosphereController"] = (
    opts = {}
  ): AtmosphereControllerHandle => {
    let timeOfDay = opts.initialTimeOfDay ?? 15.5; // Afternoon golden tropical light
    let cycleSpeed = opts.cycleSpeed ?? 0.25; // hours per second (0 = static)
    let weather: WeatherMode = opts.weather ?? "clear";

    const count = Math.min(isSoftwareGl ? 140 : 320, opts.particleCount ?? 260);
    const pGeo = new THREE.BoxGeometry(0.055, 0.72, 0.055);
    const pMat = new THREE.MeshBasicMaterial({
      color: "#c7e9ff",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const weatherMesh = new THREE.InstancedMesh(pGeo, pMat, count);
    weatherMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    weatherMesh.frustumCulled = false;
    weatherMesh.visible = weather !== "clear";
    scene.add(weatherMesh);

    // Per-particle offsets relative to focus
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const pz = new Float32Array(count);
    const pSpeed = new Float32Array(count);
    const pPhase = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      px[i] = (Math.random() - 0.5) * 52;
      py[i] = Math.random() * 26;
      pz[i] = (Math.random() - 0.5) * 52;
      pSpeed[i] = 0.75 + Math.random() * 0.65;
      pPhase[i] = Math.random() * Math.PI * 2;
    }

    const dummy = new THREE.Object3D();
    const cDawn = new THREE.Color("#ff9e64");
    const cNoon = new THREE.Color("#fff5df");
    const cDusk = new THREE.Color("#ff6b4a");
    const cNight = new THREE.Color("#60a5fa");

    const fogDawn = new THREE.Color("#2b2135");
    const fogNoon = new THREE.Color("#3b82a6");
    const fogDusk = new THREE.Color("#2d1b2e");
    const fogNight = new THREE.Color("#070b16");
    const fogRain = new THREE.Color("#182530");

    const scratchSun = new THREE.Color();
    const scratchFog = new THREE.Color();
    const scratchHemi = new THREE.Color();
    let elapsed = 0;

    const applyWeatherVisuals = () => {
      weatherMesh.visible = weather !== "clear";
      if (weather === "rain") {
        pMat.color.set("#bae6fd");
        pMat.opacity = 0.52;
      } else if (weather === "fireflies") {
        pMat.color.set("#fde047");
        pMat.opacity = 0.92;
      } else if (weather === "mist") {
        pMat.color.set("#cbd5e1");
        pMat.opacity = 0.09;
      }
    };
    applyWeatherVisuals();

    const applyTimeLighting = () => {
      const refs = getLightingRefs();
      const keyLight = opts.keyLight ?? refs?.keyLight;
      const hemiLight = opts.hemiLight ?? refs?.hemiLight;
      const rimLight = opts.rimLight ?? refs?.rimLight;

      // Normalize hour to [0..24)
      const h = ((timeOfDay % 24) + 24) % 24;
      const sunAngle = ((h - 6) / 24) * Math.PI * 2; // 6am = 0, noon = PI/2, 6pm = PI
      const sunElev = Math.sin(sunAngle);
      const sunAzim = Math.cos(sunAngle);

      if (h >= 5 && h < 9) {
        const t = (h - 5) / 4;
        scratchSun.copy(cDawn).lerp(cNoon, t);
        scratchFog.copy(fogDawn).lerp(fogNoon, t);
      } else if (h >= 9 && h < 16) {
        scratchSun.copy(cNoon);
        scratchFog.copy(fogNoon);
      } else if (h >= 16 && h < 20) {
        const t = (h - 16) / 4;
        scratchSun.copy(cNoon).lerp(cDusk, Math.min(1, t * 1.4));
        if (t > 0.65) scratchSun.lerp(cNight, (t - 0.65) / 0.35);
        scratchFog.copy(fogNoon).lerp(fogDusk, Math.min(1, t * 1.25));
        if (t > 0.7) scratchFog.lerp(fogNight, (t - 0.7) / 0.3);
      } else {
        scratchSun.copy(cNight);
        scratchFog.copy(fogNight);
      }

      if (weather === "rain") {
        scratchFog.lerp(fogRain, 0.58);
      } else if (weather === "mist") {
        scratchFog.lerp(new THREE.Color("#94a3b8"), 0.38);
      }

      const dayStrength = smoothstep(-0.18, 0.28, sunElev);
      const rainDim = weather === "rain" ? 0.65 : 1.0;

      if (keyLight) {
        keyLight.position.set(sunAzim * 36, Math.max(8, Math.abs(sunElev) * 34 + 6), 18);
        keyLight.color.copy(scratchSun);
        keyLight.intensity = (0.55 + dayStrength * 1.95) * rainDim;
      }

      if (hemiLight) {
        scratchHemi.copy(scratchFog).lerp(new THREE.Color("#ffffff"), 0.35 * dayStrength);
        hemiLight.color.copy(scratchHemi);
        hemiLight.intensity = (0.48 + dayStrength * 0.52) * rainDim;
      }

      if (rimLight) {
        rimLight.intensity = 0.65 + (1 - dayStrength) * 0.55;
      }

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scratchFog);
        const baseDensity = refs?.baseFogDensity ?? 0.008;
        const weatherFogMult = weather === "rain" ? 1.55 : weather === "mist" ? 1.8 : 1.0;
        scene.fog.density = Math.max(0.003, Math.min(0.028, baseDensity * weatherFogMult));
      }
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(scratchFog);
      }

      // Synchronize skyDome gradient uniforms so Dawn / Noon / Sunset / Midnight truly transform the sky!
      const skyMat = refs?.skyDome?.material as THREE.ShaderMaterial | undefined;
      if (skyMat?.uniforms?.uHorizon && skyMat.uniforms.uTop && skyMat.uniforms.uBottom) {
        (skyMat.uniforms.uHorizon.value as THREE.Color).copy(scratchFog).lerp(scratchSun, 0.28 * dayStrength);
        (skyMat.uniforms.uTop.value as THREE.Color)
          .copy(scratchFog)
          .multiplyScalar(0.35 + 0.35 * dayStrength)
          .lerp(new THREE.Color("#020617"), (1 - dayStrength) * 0.72);
        (skyMat.uniforms.uBottom.value as THREE.Color)
          .copy(scratchFog)
          .multiplyScalar(0.45);
      }
    };

    if (opts.cycleSpeed !== undefined || opts.initialTimeOfDay !== undefined) {
      applyTimeLighting();
    }

    return {
      getTimeOfDay: () => timeOfDay,
      setTimeOfDay(hours: number) {
        timeOfDay = ((hours % 24) + 24) % 24;
        applyTimeLighting();
      },
      getWeather: () => weather,
      setWeather(mode: WeatherMode) {
        weather = mode;
        applyWeatherVisuals();
        applyTimeLighting();
      },
      setCycleSpeed(speed: number) {
        cycleSpeed = Math.max(0, speed);
      },
      update(dt: number, focusPos?: THREE.Vector3) {
        elapsed += dt;
        if (cycleSpeed > 0) {
          timeOfDay = (timeOfDay + dt * cycleSpeed) % 24;
          applyTimeLighting();
        }

        if (weather === "clear") return;

        const fx = focusPos ? focusPos.x : camera.position.x;
        const fy = focusPos ? focusPos.y : Math.max(0, camera.position.y - 6);
        const fz = focusPos ? focusPos.z : camera.position.z;

        for (let i = 0; i < count; i++) {
          if (weather === "rain") {
            py[i] -= dt * 34 * pSpeed[i];
            px[i] += dt * 4.5;
            if (py[i] < -2) {
              py[i] = 24 + Math.random() * 6;
              px[i] = (Math.random() - 0.5) * 52;
              pz[i] = (Math.random() - 0.5) * 52;
            }
            dummy.position.set(fx + px[i], fy + py[i], fz + pz[i]);
            dummy.rotation.set(0, 0, -0.14);
            dummy.scale.set(0.85, 2.2, 0.85);
          } else if (weather === "fireflies") {
            const ph = pPhase[i] + elapsed * 1.4 * pSpeed[i];
            const driftX = Math.sin(ph) * 1.8;
            const driftY = Math.sin(ph * 1.3 + 1.1) * 0.9;
            const driftZ = Math.cos(ph * 0.85) * 1.8;
            const pulse = 0.55 + Math.sin(ph * 2.7) * 0.45;
            dummy.position.set(
              fx + px[i] * 0.72 + driftX,
              fy + (py[i] % 11) + 0.8 + driftY,
              fz + pz[i] * 0.72 + driftZ
            );
            dummy.rotation.set(0, ph, 0);
            dummy.scale.set(2.2 * pulse, 0.19 * pulse, 2.2 * pulse);
          } else {
            // Soft ground-hugging coastal mist wisps (subtle translucent atmosphere)
            px[i] += dt * 1.8 * pSpeed[i];
            if (px[i] > 28) px[i] = -28;
            const ph = pPhase[i] + elapsed * 0.45;
            dummy.position.set(
              fx + px[i],
              Math.max(0.35, (py[i] % 3.4) + 0.45 + Math.sin(ph) * 0.25),
              fz + pz[i]
            );
            dummy.rotation.set(0, ph * 0.25, 0);
            dummy.scale.set(24, 0.22, 24);
          }
          dummy.updateMatrix();
          weatherMesh.setMatrixAt(i, dummy.matrix);
        }
        weatherMesh.instanceMatrix.needsUpdate = true;
      },
      dispose() {
        scene.remove(weatherMesh);
        pGeo.dispose();
        pMat.dispose();
      },
    };
  };

  /**
   * StarKnightt nightdrive / ocean-drive / golden-line endless spline road & railway engine:
   * Deterministic curveX(z) and elevationY(z) with dynamic ribbon scrolling, lane dividers or
   * twin steel rails + wooden ties, and optional glowing roadside streetlamps.
   */
  const createProceduralRoad: WorldCraftKit["createProceduralRoad"] = (
    opts = {}
  ): ProceduralRoadHandle => {
    const style: RoadStyleId = opts.style ?? "highway";
    const width = opts.width ?? (style === "railway" ? 7.4 : 14);
    const length = opts.length ?? 220;
    const segments = Math.min(isSoftwareGl ? 48 : 88, opts.segments ?? 72);
    const curveAmp = opts.curveAmplitude ?? (style === "coastal-boulevard" ? 8 : 13);
    const accentHex = opts.accentHex ?? (style === "railway" ? "#f59e0b" : "#ef4444");
    const includeLamps = opts.includeLamps ?? true;

    let activeScrollZ = 0;

    const rawCurveX = (wz: number) =>
      Math.sin(wz * 0.017) * curveAmp + Math.cos(wz * 0.0085) * (curveAmp * 0.45);
    const rawElevationY = (wz: number) =>
      style === "coastal-boulevard"
        ? 0.25 + Math.sin(wz * 0.012) * 0.35
        : Math.sin(wz * 0.014) * 1.45 + Math.cos(wz * 0.009) * 0.85;

    const curveX = (localZ: number) => rawCurveX(localZ + activeScrollZ);
    const elevationY = (localZ: number) => rawElevationY(localZ + activeScrollZ);
    const tangentAngle = (localZ: number) => {
      const dx = curveX(localZ - 1.5) - curveX(localZ + 1.5);
      return Math.atan2(-dx, 3.0);
    };

    const group = new THREE.Group();
    group.name = "worldCraftRoad";

    const roadGeo = new THREE.PlaneGeometry(width, length, 6, segments);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMaps = getRoadAsphaltMaps(style);
    const roadMat = new THREE.MeshStandardMaterial({
      color: roadMaps ? "#ffffff" : style === "railway" ? "#3b352f" : "#181920",
      map: roadMaps?.map ?? null,
      roughnessMap: roadMaps?.roughnessMap ?? null,
      bumpMap: roadMaps?.bumpMap ?? null,
      bumpScale: style === "railway" ? 0.14 : 0.05,
      roughness: style === "highway" ? 0.52 : style === "railway" ? 0.92 : 0.72,
      metalness: style === "highway" ? 0.18 : 0.06,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = !isSoftwareGl;
    roadMesh.frustumCulled = false;
    group.add(roadMesh);

    // Center sleepers (for railway) or subtle highway reflector cat's-eyes (zero tacky neon blocks on coastal roads!)
    const markerCount = Math.floor(length / 7);
    const markerGeo =
      style === "railway"
        ? new THREE.BoxGeometry(width * 0.62, 0.16, 0.44)
        : new THREE.BoxGeometry(0.18, 0.05, 0.55);
    const markerMat =
      style === "railway"
        ? new THREE.MeshStandardMaterial({ color: "#4e3422", roughness: 0.92 })
        : new THREE.MeshStandardMaterial({
            color: "#fef3c7",
            emissive: style === "coastal-boulevard" ? "#fbbf24" : accentHex,
            emissiveIntensity: style === "coastal-boulevard" ? 1.15 : 1.8,
            roughness: 0.25,
          });
    const markerInst = new THREE.InstancedMesh(markerGeo, markerMat, markerCount);
    markerInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    markerInst.frustumCulled = false;
    group.add(markerInst);

    // Edge curbs / steel railway rails / brushed highway guardrails
    const edgeGeo =
      style === "railway"
        ? new THREE.BoxGeometry(0.16, 0.18, length / segments + 0.35)
        : style === "coastal-boulevard"
        ? new THREE.BoxGeometry(0.45, 0.22, length / segments + 0.35)
        : new THREE.BoxGeometry(0.24, 0.52, length / segments + 0.35);
    const edgeMat =
      style === "railway"
        ? new THREE.MeshStandardMaterial({ color: "#e4e4e7", metalness: 0.92, roughness: 0.2 })
        : style === "coastal-boulevard"
        ? new THREE.MeshStandardMaterial({ color: "#ded6c8", roughness: 0.78, metalness: 0.05 })
        : new THREE.MeshStandardMaterial({
            color: "#cbd5e1",
            metalness: 0.78,
            roughness: 0.32,
          });
    const edgeCount = segments * 2;
    const edgeInst = new THREE.InstancedMesh(edgeGeo, edgeMat, edgeCount);
    edgeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    edgeInst.frustumCulled = false;
    group.add(edgeInst);

    // Architectural roadside streetlamps with warm glowing glass lanterns & soft downward light halos
    const lampCount = includeLamps ? Math.floor(length / 18) * 2 : 0;
    let poleInst: THREE.InstancedMesh | null = null;
    let bulbInst: THREE.InstancedMesh | null = null;
    let haloInst: THREE.InstancedMesh | null = null;
    if (lampCount > 0) {
      poleInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.09, 0.14, 6.6, 8),
        new THREE.MeshStandardMaterial({ color: "#1e2430", metalness: 0.82, roughness: 0.28 }),
        lampCount
      );
      bulbInst = new THREE.InstancedMesh(
        style === "coastal-boulevard"
          ? new THREE.SphereGeometry(0.32, 10, 10)
          : new THREE.BoxGeometry(1.1, 0.16, 0.32),
        new THREE.MeshStandardMaterial({
          color: "#fff7ed",
          emissive: style === "highway" ? "#fbbf24" : "#fde68a",
          emissiveIntensity: 3.0,
        }),
        lampCount
      );
      haloInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.4, 5.8, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: style === "highway" ? "#f59e0b" : "#fde68a",
          transparent: true,
          opacity: style === "highway" ? 0.09 : 0.06,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
        lampCount
      );
      poleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      bulbInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      haloInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      poleInst.frustumCulled = false;
      bulbInst.frustumCulled = false;
      haloInst.frustumCulled = false;
      group.add(poleInst, bulbInst, haloInst);
    }

    const posAttr = roadGeo.attributes.position as THREE.BufferAttribute;
    const origX = new Float32Array(posAttr.count);
    const origZ = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      origX[i] = posAttr.getX(i);
      origZ[i] = posAttr.getZ(i);
    }
    const dummy = new THREE.Object3D();

    const update = (scrollZ: number) => {
      activeScrollZ = scrollZ;

      // Scroll road PBR texture UVs smoothly in sync with world travel!
      if (roadMaps) {
        const uvShift = -(scrollZ / length) * 16;
        roadMaps.map.offset.y = uvShift;
        if (roadMaps.roughnessMap) roadMaps.roughnessMap.offset.y = uvShift;
        if (roadMaps.bumpMap) roadMaps.bumpMap.offset.y = uvShift;
      }

      // Keep road ribbon permanently anchored around z = 0 (+length*0.15 behind hero to -length*0.85 ahead)
      const zLocalCenter = -length * 0.35;
      for (let i = 0; i < posAttr.count; i++) {
        const localZ = zLocalCenter + origZ[i];
        const wz = localZ + activeScrollZ;
        posAttr.setXYZ(i, origX[i] + rawCurveX(wz), rawElevationY(wz), localZ);
      }
      posAttr.needsUpdate = true;
      roadGeo.computeVertexNormals();

      // Snap cat's-eye reflectors / railroad ties to world Z intervals mapped back into camera-local Z
      const spacing = 7;
      const baseIndex = Math.floor((activeScrollZ + length * 0.15) / spacing);
      for (let i = 0; i < markerCount; i++) {
        const wz = (baseIndex - i) * spacing;
        const localZ = wz - activeScrollZ;
        dummy.position.set(rawCurveX(wz), rawElevationY(wz) + 0.06, localZ);
        dummy.rotation.set(0, tangentAngle(localZ), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        markerInst.setMatrixAt(i, dummy.matrix);
      }
      markerInst.instanceMatrix.needsUpdate = true;

      // Twin edge strips or steel railway rails anchored in camera-local Z
      const railHalf = style === "railway" ? 1.25 : width * 0.47;
      const segLen = length / segments;
      let ei = 0;
      for (let s = 0; s < segments; s++) {
        const localZ = length * 0.15 - s * segLen;
        const wz = localZ + activeScrollZ;
        const cx = rawCurveX(wz);
        const cy = rawElevationY(wz) + 0.1;
        const ang = tangentAngle(localZ);
        for (const side of [-1, 1]) {
          dummy.position.set(cx + side * railHalf, cy, localZ);
          dummy.rotation.set(0, ang, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          edgeInst.setMatrixAt(ei++, dummy.matrix);
        }
      }
      edgeInst.instanceMatrix.needsUpdate = true;

      // Roadside lamps snapped to world Z intervals mapped into camera-local Z
      if (poleInst && bulbInst) {
        const lampStep = 18;
        const lampBase = Math.floor((activeScrollZ + length * 0.15) / lampStep);
        let li = 0;
        const pairs = Math.floor(lampCount / 2);
        for (let i = 0; i < pairs; i++) {
          const wz = (lampBase - i) * lampStep;
          const localZ = wz - activeScrollZ;
          const cx = rawCurveX(wz);
          const cy = rawElevationY(wz);
          const ang = tangentAngle(localZ);
          for (const side of [-1, 1]) {
            const ox = side * (width * 0.56);
            dummy.position.set(cx + ox, cy + 3.1, localZ);
            dummy.rotation.set(0, ang, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            poleInst.setMatrixAt(li, dummy.matrix);

            dummy.position.set(cx + ox - side * 0.45, cy + 6.35, localZ);
            dummy.updateMatrix();
            bulbInst.setMatrixAt(li, dummy.matrix);

            if (haloInst) {
              dummy.position.set(cx + ox - side * 0.45, cy + 3.4, localZ);
              dummy.updateMatrix();
              haloInst.setMatrixAt(li, dummy.matrix);
            }
            li++;
          }
        }
        poleInst.instanceMatrix.needsUpdate = true;
        bulbInst.instanceMatrix.needsUpdate = true;
        if (haloInst) haloInst.instanceMatrix.needsUpdate = true;
      }
    };

    update(0);
    scene.add(group);

    return {
      group,
      width,
      length,
      curveX,
      elevationY,
      tangentAngle,
      update,
    };
  };

  /**
   * Industrial rain-slick shipping container shipyard FPS arena:
   * Real PBR puddle concrete, weathered corrugated shipping containers, volumetric floodlight towers,
   * distant silhouetted port cranes, concrete jersey barriers, AABB collisions & line-of-sight occlusion.
   */
  const createTacticalYard: WorldCraftKit["createTacticalYard"] = (
    opts = {}
  ): TacticalYardHandle => {
    const size = opts.size ?? 74;
    const half = size * 0.5;
    const containerCount = Math.min(20, Math.max(6, opts.containerCount ?? 12));
    const accentHex = opts.accentHex ?? "#ef4444";
    const seed = opts.seed ?? 7.13;

    const group = new THREE.Group();
    group.name = "worldCraftTacticalYard";

    // Rain-slick reflective PBR poured concrete tarmac slab with expansion joints & puddles
    const concreteMaps = getShipyardConcreteMaps();
    const tarmac = new THREE.Mesh(
      new THREE.PlaneGeometry(size + 36, size + 36),
      new THREE.MeshStandardMaterial({
        color: concreteMaps ? "#ffffff" : "#1c1f26",
        map: concreteMaps?.map ?? null,
        roughnessMap: concreteMaps?.roughnessMap ?? null,
        bumpMap: concreteMaps?.bumpMap ?? null,
        bumpScale: 0.08,
        roughness: 0.86,
        metalness: 0.16,
      })
    );
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.receiveShadow = !isSoftwareGl;
    group.add(tarmac);

    // Concrete perimeter seawalls, steel floodlight lattice towers + volumetric light shafts + port gantry cranes
    const wallMat = new THREE.MeshStandardMaterial({ color: "#272c36", roughness: 0.82, metalness: 0.25 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: "#151820", roughness: 0.45, metalness: 0.78 });
    const lightMat = new THREE.MeshStandardMaterial({
      color: "#fffbeb",
      emissive: "#fde68a",
      emissiveIntensity: 3.4,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#bae6fd",
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: "#f59e0b",
      emissive: "#f59e0b",
      emissiveIntensity: 1.6,
    });

    // Low concrete jersey perimeter walls around the shipyard
    for (const side of [-1, 1]) {
      const wallX = new THREE.Mesh(new THREE.BoxGeometry(size + 2, 2.2, 0.9), wallMat);
      wallX.position.set(0, 1.1, side * (half + 0.6));
      group.add(wallX);
      const wallZ = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, size + 2), wallMat);
      wallZ.position.set(side * (half + 0.6), 1.1, 0);
      group.add(wallZ);
    }

    // 4 towering shipyard floodlight gantries casting atmospheric volumetric cones into the rain
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * (half + 1.5);
        const tz = sz * (half + 1.5);
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 16, 8), darkSteel);
        tower.position.set(tx, 8, tz);
        group.add(tower);

        const crossBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 0.4), darkSteel);
        crossBar.position.set(tx, 15.6, tz);
        crossBar.lookAt(0, 15.6, 0);
        group.add(crossBar);

        const flood = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.52), lightMat);
        flood.position.set(sx * (half + 0.7), 15.6, sz * (half + 0.7));
        flood.lookAt(0, 0, 0);
        group.add(flood);

        // Volumetric storm light cone angled inward across the yard
        const cone = new THREE.Mesh(new THREE.ConeGeometry(11.5, 24, 14, 1, true), beamMat);
        cone.position.set(sx * (half * 0.56), 6.4, sz * (half * 0.56));
        cone.lookAt(sx * (half + 0.7), 15.6, sz * (half + 0.7));
        cone.rotateX(Math.PI / 2);
        group.add(cone);

        // Red/amber aviation beacon atop mast
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), hazardMat);
        beacon.position.set(tx, 16.4, tz);
        group.add(beacon);
      }
    }

    // Silhouetted colossal port cargo cranes looming outside the northern quay
    for (const cx of [-26, 22]) {
      const craneGroup = new THREE.Group();
      craneGroup.position.set(cx, 0, -(half + 16));
      for (const lx of [-5, 5]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 28, 1.1), darkSteel);
        leg.position.set(lx, 14, 0);
        craneGroup.add(leg);
      }
      const boom = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 36), darkSteel);
      boom.position.set(0, 26, 8);
      craneGroup.add(boom);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 4.2), hazardMat);
      cab.position.set(0, 23.6, 4);
      craneGroup.add(cab);
      group.add(craneGroup);
    }

    const palette = ["#8b1e1e", "#1e3a5f", "#3b434f", "#8a3a18", "#1c4a32"];
    const colliders: TacticalBoxCollider[] = [];
    const spawnPoints: Array<{ x: number; z: number }> = [];

    const frameMat = new THREE.MeshStandardMaterial({
      color: "#14171f",
      roughness: 0.45,
      metalness: 0.78,
    });

    for (let i = 0; i < containerCount; i++) {
      const ring = i < 6 ? 12.5 : 23.5;
      const angle =
        (i / (i < 6 ? 6 : Math.max(1, containerCount - 6))) * Math.PI * 2 +
        seed * 0.4 +
        (i >= 6 ? 0.5 : 0);
      const cx = Math.cos(angle) * ring;
      const cz = Math.sin(angle) * ring;
      const rotated = i % 2 === 1;
      const w = rotated ? 7.6 : 3.2;
      const d = rotated ? 3.2 : 7.6;
      const h = i % 4 === 0 ? 6.1 : 3.1; // occasional double-stacked cover!

      const cHex = palette[i % palette.length];
      const cMaps = getContainerMaps(cHex);
      const cMat = new THREE.MeshStandardMaterial({
        color: cMaps ? "#ffffff" : cHex,
        map: cMaps?.map ?? null,
        bumpMap: cMaps?.bumpMap ?? null,
        bumpScale: 0.14,
        roughnessMap: cMaps?.roughnessMap ?? null,
        roughness: 0.72,
        metalness: 0.48,
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cMat);
      box.position.set(cx, h * 0.5, cz);
      box.castShadow = !isSoftwareGl;
      box.receiveShadow = !isSoftwareGl;
      group.add(box);

      // Heavy steel ISO top frame beam (realistic steel, no tacky neon rim)
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), frameMat);
      trim.position.set(cx, h + 0.04, cz);
      group.add(trim);

      // Subtle amber corner safety lamp on select stacked containers
      if (i % 3 === 0) {
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.14, 0.14),
          new THREE.MeshStandardMaterial({
            color: accentHex,
            emissive: accentHex,
            emissiveIntensity: 2.2,
          })
        );
        lamp.position.set(cx, h + 0.16, cz + d * 0.45);
        group.add(lamp);
      }

      colliders.push({
        minX: cx - w * 0.5,
        maxX: cx + w * 0.5,
        minZ: cz - d * 0.5,
        maxZ: cz + d * 0.5,
        height: h,
      });
    }

    // Generate clean enemy flank spawn points around outer lane
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.28;
      spawnPoints.push({
        x: Math.cos(a) * (half - 5),
        z: Math.sin(a) * (half - 5),
      });
    }

    const resolveCollision = (x: number, z: number, radius = 0.75) => {
      let rx = THREE.MathUtils.clamp(x, -half + radius, half - radius);
      let rz = THREE.MathUtils.clamp(z, -half + radius, half - radius);
      let hit = rx !== x || rz !== z;

      for (const c of colliders) {
        const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          hit = true;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            rx += radius;
          }
        }
      }
      return { x: rx, z: rz, hit };
    };

    const hasLineOfSight = (ax: number, az: number, bx: number, bz: number) => {
      const steps = 16;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        for (const c of colliders) {
          if (px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ) {
            return false;
          }
        }
      }
      return true;
    };

    scene.add(group);
    return {
      group,
      boundsRadius: half - 1.5,
      colliders,
      spawnPoints,
      resolveCollision,
      hasLineOfSight,
    };
  };

  return {
    createTerrainField,
    createAtmosphereController,
    createProceduralRoad,
    createTacticalYard,
  };
}
