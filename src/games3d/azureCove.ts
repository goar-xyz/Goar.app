import type { Game3DBlueprint } from "../engine3d/types";

export const AZURE_COVE_BLUEPRINT: Game3DBlueprint = {
  title: "Azure Cove",
  tagline: "Pilot a varnished mahogany coastal runabout across sunlit Gerstner bay swells past timber piers and a striped lighthouse",
  genre: "dodger",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "Sunburst Mahogany Runabout",
  heroSpec:
    "Curved V-hull mahogany runabout with wrapped glass windshield, chrome helm, spinning brass propeller, and wave-coupled planing",
  worldSpec:
    "Painterly coastal bay with timber fishing pier, stilt cabins, cliff waterfall, striped lighthouse, nautical channel buoys, and live sunset-to-moonlit cycle",
  enemies: [
    {
      name: "Harbor Reef Shoals",
      visual: "Weathered granite sea-stacks rising from the outer channel",
      behavior: "Challenge nimble boat handling between bobbing nautical channel buoys",
    },
  ],
  collectible: "Nautical Channel Buoys & Sunset Cove Runs",
  signatureMechanic: "Real-Time Gerstner Wave Planing & Live Day-to-Moonlight Bay Cycle",
  controlsSummary: "Analog Stick / Gyro Tilt / WASD Steer · Action Turbo · Special Flare",
  objective: "Navigate nautical channel buoys around the lighthouse bay without striking rocks",
  accentColor: "#0ea5e9",
  secondaryColor: "#fbbf24",
};

export const AZURE_COVE_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  const lightRefs = studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "painterly-pastel", bloomStrength: 0.34, vignette: 0.2, warmth: 0.14 });
  studio.audio.setSoundscape("ocean-surf", 0.3);

  const sky = studio.shaders.createVolumetricSky({
    timeOfDay: 16.4,
    cloudDensity: 0.42,
    starIntensity: 0.06,
    topColor: "#0c4a6e",
    horizonColor: "#fdba74",
    sunColor: "#fef08a",
  });

  // Gentle real-time late-afternoon -> golden sunset -> moonlit twilight cycle!
  const atmo = studio.worldCraft.createAtmosphereController({
    keyLight: lightRefs.keyLight,
    hemiLight: lightRefs.hemiLight,
    rimLight: lightRefs.rimLight,
    initialTimeOfDay: 16.6,
    cycleSpeed: 0.08,
    weather: "clear",
    particleCount: 160,
  });

  // Sculpted emerald headland island + sparkling Gerstner turquoise ocean bay
  const terrain = studio.worldCraft.createTerrainField({
    size: 168,
    segments: 56,
    maxHeight: 16.5,
    waterLevel: 0,
    seed: 14,
    style: "island",
    includeWater: false,
  });

  const water = studio.shaders.createShaderWater({
    size: 360,
    waterLevel: 0,
    deepColor: "#0369a1",
    shallowColor: "#14b8a6",
    foamColor: "#fff7ed",
    waveHeight: 0.4,
    waveSpeed: 1.25,
  });

  // Iconic Striped Island Lighthouse + Coastal Stilt Cabins + Timber Fishing Pier + Cliff Waterfall
  const lighthouse = studio.prefabs.createLighthouse("#f8fafc", "#dc2626");
  const lhY = Math.max(2.4, terrain.heightAt(0, 0));
  lighthouse.position.set(0, lhY - 0.3, 0);
  scene.add(lighthouse);
  const beaconBeam = lighthouse.getObjectByName("beam");

  // Wooden coastal fishing pier jutting from the sandy south cove into the turquoise bay
  const pierGroup = new THREE.Group();
  const pierWood = new THREE.MeshStandardMaterial({ map: studio.textures.woodPlank(1, 5), color: "#9c7248", roughness: 0.86 });
  const pilingMat = new THREE.MeshStandardMaterial({ color: "#4a3322", roughness: 0.92 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 18), pierWood);
  pierDeck.position.set(0, 1.05, 9);
  pierGroup.add(pierDeck);
  for (let pz = 1; pz <= 17; pz += 4) {
    for (const px of [-1.45, 1.45]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), pilingMat);
      post.position.set(px, 0.2, pz);
      pierGroup.add(post);
    }
  }
  const pierLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshStandardMaterial({ color: "#fef08a", emissive: "#f59e0b", emissiveIntensity: 3.0 })
  );
  pierLantern.position.set(1.45, 2.0, 17);
  pierGroup.add(pierLantern);
  pierGroup.position.set(6, 0, 22);
  scene.add(pierGroup);

  const cabinPositions = [
    [-16, 13, 0.6],
    [15, 11, -0.5],
    [-12, -16, 2.2],
  ];
  cabinPositions.forEach(([cx, cz, rot]) => {
    const cab = studio.prefabs.createCoastalCabin("#9a6338", "#b91c1c");
    cab.position.set(cx, Math.max(0.4, terrain.heightAt(cx, cz) - 0.2), cz);
    cab.rotation.y = rot;
    scene.add(cab);
  });

  const waterfall = studio.prefabs.createWaterfall(6.5, 13, "#7dd3fc");
  waterfall.position.set(11, 5.2, -13);
  waterfall.rotation.y = Math.PI * 0.25;
  scene.add(waterfall);

  studio.shaders.createInstancedBiome({
    kind: "alpine-pines",
    count: 105,
    radius: 31,
    innerClearRadius: 6,
    heightAt: (x, z) => Math.max(0.8, terrain.heightAt(x, z)),
    primaryColor: "#146c38",
    accentColor: "#22a055",
    windStrength: 0.16,
  });

  // Soaring seabird flock overhead
  studio.systems.createBoidFlock({
    count: 28,
    radius: 58,
    altitude: 22,
    color: "#ffffff",
    speed: 13,
  });

  // Lofted curved V-hull mahogany runabout + dual foam wake ribbons
  const boat = studio.prefabs.createMotorboat("#f8fafc", "#dc2626");
  scene.add(boat);
  const prop = boat.getObjectByName("prop");

  const wakeL = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.36, color: "#e0f2fe", opacity: 0.62 });
  const wakeR = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.36, color: "#e0f2fe", opacity: 0.62 });

  const boatCtl = studio.behaviors.createBoatController({
    maxSpeed: 26,
    boostSpeed: 38,
    accel: 22,
    turnRate: 2.1,
    boundsRadius: 84,
  });

  // Authentic bobbing maritime red-and-white channel bell buoys (zero sci-fi hoops!)
  function createChannelBuoy() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.4, metalness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.45 });
    const lampMat = new THREE.MeshStandardMaterial({ color: "#fef08a", emissive: "#fbbf24", emissiveIntensity: 3.0 });
    const floatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.85, 12), redMat);
    floatBase.position.y = 0.25;
    g.add(floatBase);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 2.2, 8), whiteMat);
    tower.position.y = 1.65;
    g.add(tower);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lampMat);
    beacon.position.y = 2.95;
    g.add(beacon);
    return g;
  }

  const buoys = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = 39 + (i % 2) * 14;
    const b = createChannelBuoy();
    b.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    scene.add(b);
    buoys.push({ mesh: b, x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, cooldown: 0 });
  }

  // Granite reef sea-stacks to weave around
  const rocks = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.24;
    const rad = 32 + (i % 3) * 15;
    const r = studio.prefabs.createMeteorRock("#475569");
    r.scale.setScalar(0.85 + (i % 2) * 0.4);
    r.position.set(Math.cos(ang) * rad, 0.15, Math.sin(ang) * rad);
    scene.add(r);
    rocks.push({ mesh: r, radius: 2.2 });
  }

  const vWakeL = new THREE.Vector3();
  const vWakeR = new THREE.Vector3();
  const vBoatPos = new THREE.Vector3();
  const vCamOff = new THREE.Vector3();
  const vCamLook = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 6, 0);

  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let energy = 100;
  let invuln = 0;
  let elapsed = 0;

  function resetRun() {
    boatCtl.reset(0, 48, 0);
    wakeL.clear();
    wakeR.clear();
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    energy = 100;
    invuln = 0;
    buoys.forEach((b) => {
      b.cooldown = 0;
      b.mesh.scale.setScalar(1);
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(0);
  }

  resetRun();

  return {
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;
      const isPlaying = mode === "playing";

      atmo.update(step, boat.position);
      sky.setTimeOfDay(atmo.getTimeOfDay());
      if (beaconBeam) beaconBeam.rotation.y += step * 0.9;

      const analogX = typeof input.moveX === "number" ? input.moveX : 0;
      const analogY = typeof input.moveY === "number" ? input.moveY : 0;
      const steer = isPlaying
        ? Math.abs(analogX) > 0.04
          ? analogX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0)
        : 0.34;
      const throttle = isPlaying
        ? Math.abs(analogY) > 0.05
          ? analogY
          : (input.up ? 1 : 0) - (input.down ? 1 : 0)
        : 0.72;
      const boosting = isPlaying && input.action && energy > 5;

      const state = boatCtl.step(
        step,
        elapsed,
        {
          steer,
          throttle: isPlaying ? Math.max(-0.4, throttle === 0 ? 0.55 : throttle) : 0.72,
          boost: boosting,
        },
        0
      );

      energy = state.boostEnergy;
      const wy = water.heightAt(state.x, state.z, elapsed);
      const wyFwd = water.heightAt(state.x - Math.sin(state.heading) * 2.2, state.z - Math.cos(state.heading) * 2.2, elapsed);
      const wavePitch = Math.atan2(wyFwd - wy, 2.2) * 0.65;

      boat.position.set(state.x, wy + 0.06, state.z);
      boat.rotation.set(wavePitch + Math.min(0.14, state.speed * 0.004), state.heading, state.roll);
      if (prop) prop.rotation.z += step * (8 + state.speed * 0.9);

      // Keep boat outside the central island shore
      const distCenter = Math.hypot(state.x, state.z);
      if (distCenter < 26.5) {
        const nx = state.x / Math.max(0.001, distCenter);
        const nz = state.z / Math.max(0.001, distCenter);
        boatCtl.reset(nx * 27, nz * 27, state.heading);
      }

      if (invuln > 0) {
        invuln = Math.max(0, invuln - step);
        boat.visible = Math.floor(invuln * 18) % 2 === 0;
      } else {
        boat.visible = true;
      }

      vWakeL.set(-0.78, 0.04, 2.25).applyEuler(boat.rotation).add(boat.position);
      vWakeR.set(0.78, 0.04, 2.25).applyEuler(boat.rotation).add(boat.position);
      wakeL.push(vWakeL);
      wakeR.push(vWakeR);

      if (isPlaying && input.specialPressed) {
        studio.audio.play("wave");
        studio.particles.burst(boat.position, "#fbbf24", 18, 9);
        hud.toast("Harbor Flare!", 750);
      }

      // Bobbing channel buoys synced with Gerstner water swells
      for (const b of buoys) {
        const by = water.heightAt(b.x, b.z, elapsed);
        b.mesh.position.y = by - 0.1;
        b.mesh.rotation.z = Math.sin(elapsed * 2.1 + b.x * 0.2) * 0.12;
        if (b.cooldown > 0) {
          b.cooldown = Math.max(0, b.cooldown - step);
          b.mesh.scale.setScalar(b.cooldown > 0 ? 0.84 : 1.0);
          continue;
        }
        if (isPlaying && Math.hypot(b.x - state.x, b.z - state.z) < 5.2) {
          b.cooldown = 6.5;
          combo = Math.min(12, combo + 1);
          score += 340 * combo;
          wave = Math.max(1, 1 + Math.floor(score / 2200));
          studio.audio.play("pickup");
          studio.particles.burst(b.mesh.position, "#fde047", 18, 8);
          hud.setCombo(combo);
          hud.toast("Channel Buoy x" + combo + "!", 800);
        }
      }

      // Reef rock collision
      if (isPlaying && invuln <= 0) {
        for (const r of rocks) {
          if (Math.hypot(r.mesh.position.x - state.x, r.mesh.position.z - state.z) < r.radius + 1.1) {
            lives -= 1;
            invuln = 1.8;
            combo = 1;
            studio.cameraRig.shake(0.72);
            studio.audio.play("hit");
            studio.particles.burst(boat.position, "#ffffff", 22, 8);
            hud.setLives(lives);
            hud.setCombo(1);
            hud.toast("Hull Scrape!", 850);
            if (lives <= 0) {
              hud.gameOver("Runabout hull damaged on the reef");
              return;
            }
          }
        }
      }

      if (isPlaying) {
        score += step * state.speed * 0.7;
        hud.setScore(Math.floor(score));
        hud.setWave(wave);
        hud.setEnergy(Math.round(energy));
        hud.setSpeed(Math.round(state.speed * 2.1));

        vBoatPos.set(state.x, wy + 0.06, state.z);
        vCamOff.set(Math.sin(state.heading) * 11.5, 4.4, Math.cos(state.heading) * 11.5);
        vCamLook.set(-Math.sin(state.heading) * 16, 1.35, -Math.cos(state.heading) * 16);
        studio.cameraRig.follow(vBoatPos, vCamOff, vCamLook, step, 6.5, -steer * 0.045);
        studio.cameraRig.setFov(boosting ? 70 : 61, step);
      } else {
        studio.cameraRig.orbitAttract(vAttract, 66, 22, 0.16, elapsed);
      }
    },
    reset() {
      resetRun();
    },
  };
}`;
