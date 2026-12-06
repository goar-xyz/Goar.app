import type { Game3DBlueprint } from "../engine3d/types";

export const SOLARIS_DRIFT_BLUEPRINT: Game3DBlueprint = {
  title: "Solaris Drift",
  tagline: "Thread crimson hover-pods along a golden sandstone canyon viaduct at 320 km/h",
  genre: "racer",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "Helios MK-IV Pod",
  heroSpec:
    "Crimson and brushed-gold twin-nacelle hover-pod with glowing amber engine vents and dual plasma ribbon trails",
  worldSpec:
    "Curving elevated sandstone canyon viaduct with red-rock mesas, volumetric golden-hour sky, desert spires, and rival pod racers",
  enemies: [
    {
      name: "Apex Rival Pods",
      visual: "Obsidian-and-teal twin-thruster rival pods banking across overtaking lanes",
      behavior: "Follow spline look-ahead lanes and weave dynamically as you draft and overtake",
    },
    {
      name: "Canyon Laser Pylons",
      visual: "High-visibility industrial barrier drones guarding apex turns",
      behavior: "Telegraph lane hazards that shatter your shield unless dodged or blasted with Overdrive",
    },
  ],
  collectible: "Solar Overdrive Gates & Amber Boost Shards",
  signatureMechanic: "Apex Hover-Drift & Plasma Overdrive Boost",
  controlsSummary: "A/D or Left/Right Steer · Space or Shift Plasma Overdrive",
  objective: "Chain overtake combos and boost gates to push past 360 km/h",
  accentColor: "#ef4444",
  secondaryColor: "#f59e0b",
};

export const SOLARIS_DRIFT_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "golden-dusk");
  studio.postFx.configure({ grade: "golden-cinema", bloomStrength: 0.44, vignette: 0.34, warmth: 0.14 });
  studio.audio.setSoundscape("city-dusk", 0.2);

  studio.shaders.createVolumetricSky({
    timeOfDay: 17.6,
    cloudDensity: 0.46,
    starIntensity: 0.12,
    topColor: "#1d3557",
    horizonColor: "#fb923c",
    sunColor: "#fde047",
  });

  // Curving elevated canyon viaduct road
  const road = studio.worldCraft.createProceduralRoad({
    style: "highway",
    width: 16,
    length: 220,
    segments: 76,
    curveAmplitude: 13.5,
    accentHex: blueprint.accentColor || "#ef4444",
    includeLamps: true,
  });

  // Sculpted sandstone canyon floor & distant red-rock mesas
  const canyonFloorMat = new THREE.MeshStandardMaterial({
    map: studio.textures.sandstone(22, 22),
    color: "#c26d3a",
    roughness: 0.9,
    metalness: 0.04,
  });
  const canyonFloor = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), canyonFloorMat);
  canyonFloor.rotation.x = -Math.PI / 2;
  canyonFloor.position.y = -4.2;
  canyonFloor.receiveShadow = true;
  scene.add(canyonFloor);

  studio.shaders.createInstancedBiome({
    kind: "basalt-rocks",
    count: 95,
    radius: 115,
    innerClearRadius: 24,
    heightAt: () => -4.2,
    primaryColor: "#9a4b26",
    accentColor: "#d97742",
    windStrength: 0.02,
  });

  // Towering sandstone mesas framing the horizon
  const mesaMat = new THREE.MeshStandardMaterial({
    map: studio.textures.sandstone(4, 3),
    color: "#b4532a",
    roughness: 0.88,
    flatShading: true,
  });
  const mesaSpecs = [
    [-46, -55, 16, 26], [52, -72, 19, 32], [-64, -110, 24, 38],
    [60, -125, 22, 34], [-42, -165, 18, 28], [48, -170, 20, 30],
  ];
  const mesas = [];
  for (let i = 0; i < mesaSpecs.length; i++) {
    const [mx, mz, mr, mh] = mesaSpecs[i];
    const m = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.65, mr, mh, 7), mesaMat);
    m.position.set(mx, mh * 0.5 - 4.2, mz);
    scene.add(m);
    mesas.push(m);
  }

  studio.vfx.createGpuParticleField({
    kind: "embers",
    count: 160,
    spread: 64,
    height: 20,
    color: "#fbbf24",
    speed: 2.2,
    size: 0.34,
  });

  // Hero twin-nacelle hover-pod + spring suspension + dual plasma ribbon trails
  const hero = studio.prefabs.createHoverRacer(blueprint.accentColor || "#ef4444", blueprint.secondaryColor || "#f59e0b");
  const heroShadow = studio.createContactShadow(1.65);
  scene.add(hero, heroShadow);
  const hoverRig = studio.behaviors.createHoverSpringRig({ restHeight: 1.05, stiffness: 40, damping: 7.5, maxBank: 0.48, maxPitch: 0.18 });
  const trailL = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.38, color: blueprint.secondaryColor || "#f59e0b", opacity: 0.82 });
  const trailR = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.38, color: blueprint.accentColor || "#ef4444", opacity: 0.82 });

  // Rival AI Pod Racing Pack
  const rivalColors = [
    ["#0f172a", "#38bdf8"],
    ["#f8fafc", "#f97316"],
    ["#1e293b", "#a855f7"],
    ["#064e3b", "#34d399"],
  ];
  const rivalEntries = rivalColors.map((pair, idx) => {
    const mesh = studio.prefabs.createHoverRacer(pair[0], pair[1]);
    scene.add(mesh);
    studio.motion.popIn(mesh, idx * 80, 1);
    return {
      mesh,
      laneOffset: (idx % 2 === 0 ? -1 : 1) * (2.6 + (idx % 3) * 1.4),
      baseSpeed: 33 + idx * 3.2,
      zStart: -36 - idx * 42,
    };
  });
  const podAI = studio.systems.createPodRaceAI({
    racers: rivalEntries,
    roadWidth: road.width,
    loopLength: 210,
    curveX: (z) => road.curveX(z),
    elevationY: (z) => road.elevationY(z),
    tangentAngle: (z) => road.tangentAngle(z),
  });

  // Boost Energy Gates & Collectible Shards
  const gates = [];
  for (let i = 0; i < 4; i++) {
    const g = studio.prefabs.createEnergyGate(blueprint.secondaryColor || "#f59e0b");
    scene.add(g);
    gates.push({ mesh: g, relZ: -45 - i * 54, lane: (i % 2 === 0 ? -3.4 : 3.4), cleared: false });
  }

  const shards = [];
  for (let i = 0; i < 10; i++) {
    const s = studio.prefabs.createCollectibleShard(blueprint.secondaryColor || "#fbbf24");
    studio.animator.attach(s, "hoverBob", { amplitude: 0.25, speed: 3.6, phase: i });
    scene.add(s);
    shards.push({ mesh: s, relZ: -20 - i * 20, lane: Math.sin(i * 1.7) * 5.2, active: true });
  }

  // Reusable scratch vectors (zero GC in update)
  const vHeroPos = new THREE.Vector3();
  const vTrailL = new THREE.Vector3();
  const vTrailR = new THREE.Vector3();
  const vAttractCenter = new THREE.Vector3(0, 1.5, -18);

  let laneX = 0;
  let laneVel = 0;
  let speed = 46;
  let scrollZ = 0;
  let energy = 100;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let comboTimer = 0;
  let invuln = 0;
  let elapsed = 0;

  function resetRun() {
    laneX = 0;
    laneVel = 0;
    speed = 46;
    scrollZ = 0;
    energy = 100;
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    comboTimer = 0;
    invuln = 0;
    podAI.reset();
    trailL.clear();
    trailR.clear();
    gates.forEach((g, i) => {
      g.relZ = -45 - i * 54;
      g.cleared = false;
    });
    shards.forEach((s, i) => {
      s.relZ = -20 - i * 20;
      s.active = true;
      s.mesh.visible = true;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(Math.round(speed * 5.6));
  }

  resetRun();

  return {
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;

      const isPlaying = mode === "playing";
      const analogX = typeof input.moveX === "number" ? input.moveX : 0;
      const steerInput = isPlaying
        ? Math.abs(analogX) > 0.02
          ? analogX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0)
        : Math.sin(elapsed * 0.95) * 0.55;
      const boosting = isPlaying ? Boolean((input.action || input.special) && energy > 5) : false;

      if (boosting) {
        energy = Math.max(0, energy - step * 34);
        if (input.actionPressed || input.specialPressed) {
          studio.audio.play("boost");
          studio.postFx.pulseChromatic(0.008);
          studio.motion.spring(hero.scale, { z: [1.14, 1], x: [0.92, 1] }, { stiffness: 320, damping: 16 });
        }
      } else {
        energy = Math.min(100, energy + step * 14);
      }

      const targetSpeed = (boosting ? 76 : 48 + Math.min(20, wave * 2.4));
      speed = THREE.MathUtils.damp(speed, targetSpeed, 4.5, step);
      scrollZ -= speed * step;
      road.update(scrollZ);

      laneVel = THREE.MathUtils.damp(laneVel, steerInput * 19.5, 9.5, step);
      laneX = THREE.MathUtils.clamp(laneX + laneVel * step, -6.2, 6.2);

      const roadX = road.curveX(0);
      const roadY = road.elevationY(0);
      const roadYaw = road.tangentAngle(0);
      const hover = hoverRig.step(step, roadY, steerInput, boosting ? 1 : 0, Math.min(1, speed / 76));

      hero.position.set(roadX + laneX, hover.height, 0);
      hero.rotation.set(hover.pitch, roadYaw - steerInput * 0.12, hover.roll);
      heroShadow.position.set(hero.position.x, roadY + 0.06, 0);

      vTrailL.set(hero.position.x - 0.85, hero.position.y + 0.25, 1.8);
      vTrailR.set(hero.position.x + 0.85, hero.position.y + 0.25, 1.8);
      trailL.push(vTrailL);
      trailR.push(vTrailR);

      // Update Rival AI Pods
      podAI.update(step, speed, laneX);
      const rivalPositions = podAI.getPositions();

      if (invuln > 0) {
        invuln -= step;
        hero.visible = Math.floor(invuln * 18) % 2 === 0;
      } else {
        hero.visible = true;
      }

      if (comboTimer > 0) {
        comboTimer -= step;
        if (comboTimer <= 0) {
          combo = 1;
          hud.setCombo(1);
        }
      }

      // Check Rival Overtakes & Collisions
      for (let i = 0; i < rivalPositions.length; i++) {
        const rp = rivalPositions[i];
        const dx = Math.abs(rp.x - hero.position.x);
        const dz = Math.abs(rp.z - hero.position.z);
        if (isPlaying && invuln <= 0 && dx < 1.9 && dz < 2.6) {
          if (boosting) {
            score += 180 * combo;
            studio.particles.burst(rp, "#fbbf24", 18, 12);
            studio.audio.play("explosion");
            studio.hitStop(0.05);
            studio.cameraRig.shake(0.32);
            studio.postFx.pulseChromatic(0.011);
            hud.toast("OVERDRIVE SLAM +" + 180 * combo);
            rp.z -= 95;
          } else {
            lives -= 1;
            invuln = 1.65;
            combo = 1;
            hud.setCombo(1);
            hud.setLives(lives);
            studio.audio.play("hit");
            studio.hitStop(0.06);
            studio.cameraRig.shake(0.45);
            studio.postFx.pulseChromatic(0.014);
            studio.particles.burst(hero.position, "#ef4444", 16, 10);
            if (lives <= 0) {
              studio.audio.play("gameover");
              hud.gameOver("Hull integrity lost on the Solaris Viaduct");
            }
          }
        }
      }

      // Update Gates
      for (let i = 0; i < gates.length; i++) {
        const g = gates[i];
        g.relZ += speed * step;
        if (g.relZ > 18) {
          g.relZ -= 216;
          g.lane = (Math.sin(elapsed + i * 2.3) * 4.2);
          g.cleared = false;
        }
        g.mesh.position.set(road.curveX(g.relZ) + g.lane, road.elevationY(g.relZ), g.relZ);
        g.mesh.rotation.y = road.tangentAngle(g.relZ);
        if (isPlaying && !g.cleared && Math.abs(g.relZ) < 2.2 && Math.abs(g.mesh.position.x - hero.position.x) < 3.4) {
          g.cleared = true;
          combo = Math.min(8, combo + 1);
          comboTimer = 4.2;
          energy = Math.min(100, energy + 26);
          const pts = 150 * combo;
          score += pts;
          hud.setCombo(combo);
          hud.toast("BOOST GATE x" + combo);
          studio.audio.play("boost");
          studio.particles.ring(hero.position, "#f59e0b", 5.2);
        }
      }

      // Update Collectible Shards
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        s.relZ += speed * step;
        if (s.relZ > 16) {
          s.relZ -= 200;
          s.lane = Math.sin(elapsed * 0.7 + i * 1.9) * 5.6;
          s.active = true;
          s.mesh.visible = true;
        }
        s.mesh.position.set(road.curveX(s.relZ) + s.lane, road.elevationY(s.relZ) + 1.25, s.relZ);
        s.mesh.rotation.y += step * 2.6;
        if (isPlaying && s.active && Math.abs(s.relZ) < 1.9 && Math.abs(s.mesh.position.x - hero.position.x) < 2.1) {
          s.active = false;
          s.mesh.visible = false;
          score += 50 * combo;
          energy = Math.min(100, energy + 8);
          studio.audio.play("coin");
          studio.particles.burst(s.mesh.position, "#fbbf24", 10, 7);
        }
      }

      if (isPlaying) {
        score += step * speed * 0.45 * combo;
        const nextWave = 1 + Math.floor(score / 1800);
        if (nextWave > wave) {
          wave = nextWave;
          hud.setWave(wave);
          sdk.levelComplete(wave - 1);
          hud.toast("SECTOR " + wave + " — PACE UP!");
          studio.audio.play("win");
        }
        hud.setScore(Math.floor(score));
        hud.setEnergy(Math.round(energy));
        hud.setSpeed(Math.round(speed * 5.6));
        studio.audio.setEngineRpm(THREE.MathUtils.clamp((speed - 36) / 42, 0.1, 1));
      } else {
        studio.audio.setEngineRpm(0);
      }

      vHeroPos.copy(hero.position);
      if (mode === "attract") {
        vAttractCenter.set(hero.position.x, hero.position.y + 1.2, -10);
        studio.cameraRig.orbitAttract(vAttractCenter, 16, 6.2, 0.28, elapsed);
      } else {
        studio.cameraRig.chaseDrift(
          vHeroPos,
          roadYaw,
          THREE.MathUtils.clamp((speed - 44) / 34, 0, 1),
          steerInput,
          step,
          { distance: 9.2, height: 4.1, baseFov: 60, boostFov: 76 }
        );
      }

      studio.particles.update(step);
    },
    reset: resetRun,
    continueRun() {
      lives = 2;
      invuln = 2.4;
      energy = 100;
      hud.setLives(lives);
      hud.setEnergy(100);
    },
    dispose() {
      studio.audio.setEngineRpm(0);
    },
  };
}
`;
