import type { Game3DBlueprint } from "../engine3d/types";

export const VERDANT_DRIFTWOOD_BLUEPRINT: Game3DBlueprint = {
  title: "Verdant Driftwood",
  tagline: "Explore a sunlit tropical jungle island, leaping across waterfall cliffs, wildflower meadows & ancient rune shrines",
  genre: "platformer",
  lighting: "emerald-ruins",
  creator: "Player One Studio",
  heroName: "Koa Wayfinder",
  heroSpec:
    "Agile emerald-and-gold island explorer bot with spring jump jets, glowing compass pack, and flowing trail ribbon",
  worldSpec:
    "Sculpted sunlit island plateau ringed by shimmering Gerstner turquoise waves, cascading cliff waterfalls, swaying palms, phyllotaxis wildflowers, and dynamic weather",
  enemies: [
    {
      name: "Ancient Relic Guardians",
      visual: "Floating obsidian-and-gold temple sentinel orbs orbiting the highland shrines",
      behavior: "Patrol the island ruins and release pulse waves you can vault cleanly over",
    },
  ],
  collectible: "Sunlit Driftwood Relic Shards & Ancient Island Shrines",
  signatureMechanic: "Dynamic Weather Cycling (Sun · Rain · Fireflies · Mist), Waterfall Exploration & Island Shrine Awakening",
  controlsSummary: "Analog Stick / Gyro Tilt Move · Action Jump · Special Cycle Weather & Sprint Pulse",
  objective: "Awaken all ancient island shrines across the waterfall cliffs and gather glowing driftwood relics",
  accentColor: "#10b981",
  secondaryColor: "#fbbf24",
};

export const VERDANT_DRIFTWOOD_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  const { keyLight, hemiLight, rimLight } = studio.setupLighting("emerald-ruins");
  studio.postFx.configure({ grade: "painterly-anime", bloomStrength: 0.36, vignette: 0.18, warmth: 0.08 });
  studio.audio.setSoundscape("jungle-breeze", 0.24);

  const sky = studio.shaders.createVolumetricSky({
    timeOfDay: 11.4,
    cloudDensity: 0.45,
    starIntensity: 0.02,
    topColor: "#0284c7",
    horizonColor: "#bae6fd",
    sunColor: "#fef08a",
  });

  const atmo = studio.worldCraft.createAtmosphereController({
    keyLight,
    hemiLight,
    rimLight,
    initialTimeOfDay: 11.4,
    cycleSpeed: 0.08,
    weather: "clear",
    particleCount: 160,
  });

  // Sculpted emerald jungle island terrain
  const terrain = studio.worldCraft.createTerrainField({
    size: 132,
    segments: 68,
    maxHeight: 11.5,
    waterLevel: -0.6,
    style: "jungle-trail",
    includeWater: false,
  });

  // Sparkling turquoise Gerstner lagoon encircling the island
  studio.shaders.createShaderWater({
    size: 320,
    waterLevel: -0.55,
    deepColor: "#0e7490",
    shallowColor: "#2dd4bf",
    foamColor: "#ecfeff",
    waveHeight: 0.28,
    waveSpeed: 1.25,
  });

  // GPU wind-swayed tropical palms + spiral phyllotaxis wildflowers
  studio.shaders.createInstancedBiome({
    kind: "tropical-palms",
    count: 64,
    radius: 50,
    innerClearRadius: 9,
    heightAt: (x, z) => Math.max(0.2, terrain.heightAt(x, z)),
    primaryColor: "#10b981",
    accentColor: "#78350f",
    windStrength: 0.9,
  });

  studio.systems.createPhyllotaxisFlora({
    count: 130,
    radius: 42,
    innerClearRadius: 6,
    heightAt: (x, z) => Math.max(0.2, terrain.heightAt(x, z)),
    petalColors: ["#fde047", "#fb7185", "#f97316", "#38bdf8"],
    stemColor: "#16a34a",
    windStrength: 0.85,
  });

  // Cascading jungle waterfall + cliff temple pillars + coastal lighthouse landmark
  const waterfall = studio.prefabs.createWaterfall(6.5, 11.5, "#38bdf8");
  waterfall.position.set(0, terrain.heightAt(0, -26) - 1.5, -26);
  scene.add(waterfall);

  const lighthouse = studio.prefabs.createLighthouse("#f8fafc", "#10b981");
  lighthouse.position.set(28, terrain.heightAt(28, -22) - 0.5, -22);
  lighthouse.scale.setScalar(0.85);
  scene.add(lighthouse);

  const cabin = studio.prefabs.createCoastalCabin("#92400e", "#10b981");
  cabin.position.set(-24, terrain.heightAt(-24, 16) - 0.2, 16);
  scene.add(cabin);

  // Soaring tropical sky birds
  const birds = studio.systems.createBoidFlock({
    count: 26,
    radius: 36,
    altitude: 16,
    color: "#fef08a",
    speed: 9.5,
  });

  // Hero Explorer Bot + Ribbon Trail
  const hero = studio.prefabs.createExplorerBot(blueprint.accentColor || "#10b981", blueprint.secondaryColor || "#fbbf24");
  const shadow = studio.createContactShadow(1.1);
  scene.add(hero, shadow);
  const trail = studio.vfx.createMotionTrail({ maxPoints: 22, width: 0.3, color: "#34d399", opacity: 0.68 });

  const explorer = studio.behaviors.createExplorerController({
    walkSpeed: 12.5,
    sprintSpeed: 19.5,
    turnSpeed: 2.6,
    jumpSpeed: 13.8,
    gravity: 27,
    boundsRadius: 50,
    minHeight: -0.1,
  });

  // 12 Sunlit Relic Shards & Temple Shrines distributed along the island trails
  const relics = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const dist = 14 + (i % 3) * 11;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    const ry = Math.max(0.5, terrain.heightAt(rx, rz));

    const pillar = studio.prefabs.createTemplePillar("#d6d3d1", "#10b981");
    pillar.scale.setScalar(0.55);
    pillar.position.set(rx, ry - 0.3, rz);
    scene.add(pillar);

    const shard = studio.prefabs.createCollectibleShard(i % 2 === 0 ? "#fbbf24" : "#34d399");
    shard.position.set(rx, ry + 2.5, rz);
    scene.add(shard);
    relics.push({ mesh: shard, x: rx, y: ry + 2.5, z: rz, collected: false, respawn: 0 });
  }

  // Patrolling Temple Sentinel Orbs
  const guardians = [];
  for (let i = 0; i < 4; i++) {
    const drone = studio.prefabs.createGuardianDrone("#0f172a", "#f59e0b");
    scene.add(drone);
    guardians.push({
      mesh: drone,
      orbitR: 16 + i * 7,
      angle: i * 1.57,
      speed: 0.42 + i * 0.1,
    });
  }

  const weatherCycle = ["clear", "fireflies", "rain", "mist"];
  const weatherLabels = ["Sunlit Island", "Twilight Fireflies", "Tropical Rain", "Emerald Mist"];
  const weatherHours = [11.4, 20.2, 15.8, 7.6];
  let weatherIdx = 0;

  let score = 0;
  let combo = 1;
  let lives = 3;
  let wave = 1;
  let invulnTimer = 0;
  let sprintEnergy = 100;
  let elapsed = 0;
  let dead = false;

  function resetRun() {
    explorer.reset(0, 14, 0);
    score = 0;
    combo = 1;
    lives = 3;
    wave = 1;
    invulnTimer = 0;
    sprintEnergy = 100;
    dead = false;
    trail.clear();
    relics.forEach((r) => {
      r.collected = false;
      r.respawn = 0;
      r.mesh.visible = true;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }

  resetRun();

  return {
    reset: resetRun,
    continueRun() {
      dead = false;
      lives = 2;
      invulnTimer = 2.4;
      hud.setLives(lives);
      hud.toast("Island Spirit Restored!");
    },
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;

      if (mode === "gameover" || dead) {
        studio.cameraRig.orbitAttract(hero.position, 14, 6.2, 0.3, elapsed);
        return;
      }

      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - step);

      let forward = 0;
      let strafe = 0;
      let sprint = false;
      let jumpPressed = false;

      if (mode === "playing") {
        strafe = Math.abs(input.moveX) > 0.04 ? input.moveX : (input.right ? 1 : 0) - (input.left ? 1 : 0);
        forward = Math.abs(input.moveY) > 0.04 ? input.moveY : (input.up ? 1 : 0) - (input.down ? 1 : 0);
        if (Math.abs(input.lookX) > 0.01) strafe += input.lookX * 1.4;
        jumpPressed = input.actionPressed;
        sprint = input.special && sprintEnergy > 5;

        if (input.specialPressed) {
          weatherIdx = (weatherIdx + 1) % weatherCycle.length;
          const wMode = weatherCycle[weatherIdx];
          atmo.setWeather(wMode);
          atmo.setTimeOfDay(weatherHours[weatherIdx]);
          sky.setTimeOfDay(weatherHours[weatherIdx]);
          studio.audio.setSoundscape(wMode === "rain" ? "rain-squall" : wMode === "fireflies" ? "night-crickets" : "jungle-breeze", 0.24);
          studio.audio.play("chime");
          hud.toast("Weather: " + weatherLabels[weatherIdx]);
        }
      } else {
        // Attract mode explores the island rim smoothly
        forward = 0.72;
        strafe = Math.sin(elapsed * 0.55) * 0.38;
        jumpPressed = Math.sin(elapsed * 1.8) > 0.97;
      }

      const res = explorer.step(step, { forward, strafe, sprint, jumpPressed }, (x, z) => terrain.heightAt(x, z));

      if (res.jumped && mode === "playing") {
        studio.audio.play("jump");
        studio.particles.ring(new THREE.Vector3(res.x, res.y + 0.1, res.z), "#34d399", 2.8);
      }

      hero.position.set(res.x, res.y + 0.85 + res.bobOffset, res.z);
      hero.rotation.set(res.grounded ? forward * 0.1 : -0.18, res.yaw, -strafe * 0.14);
      shadow.position.set(res.x, Math.max(-0.4, terrain.heightAt(res.x, res.z)) + 0.05, res.z);

      if (res.speed > 2) {
        trail.push(new THREE.Vector3(res.x, res.y + 0.9, res.z));
      }

      // Collect glowing relic shards
      let remaining = 0;
      for (const r of relics) {
        if (r.collected) {
          r.respawn -= step;
          if (r.respawn <= 0) {
            r.collected = false;
            r.mesh.visible = true;
          }
          continue;
        }
        remaining += 1;
        r.mesh.rotation.y += step * 2.2;
        r.mesh.position.y = r.y + Math.sin(elapsed * 2.8 + r.x) * 0.35;

        if (mode === "playing" && Math.hypot(res.x - r.x, res.z - r.z) < 2.4 && Math.abs(res.y + 1.0 - r.mesh.position.y) < 3.0) {
          r.collected = true;
          r.respawn = 12;
          r.mesh.visible = false;
          combo = Math.min(12, combo + 1);
          const pts = 200 * combo;
          score += pts;
          sprintEnergy = Math.min(100, sprintEnergy + 20);
          studio.audio.play("coin");
          studio.particles.burst(r.mesh.position, "#fbbf24", 16, 6.5);
          studio.motion.squashLanding(hero, 0.16);
          hud.addScore(pts);
          hud.setCombo(combo);
          sdk.sendScore(Math.round(score));
        }
      }

      if (mode === "playing" && remaining === 0) {
        wave += 1;
        score += 1000;
        studio.audio.play("win");
        hud.addScore(1000);
        hud.setWave(wave);
        hud.toast("ISLAND SHRINES AWAKENED! +1000");
        relics.forEach((r) => {
          r.collected = false;
          r.respawn = 0;
          r.mesh.visible = true;
        });
      }

      // Patrolling guardian drones
      for (const g of guardians) {
        g.angle += step * g.speed;
        const gx = Math.cos(g.angle) * g.orbitR;
        const gz = Math.sin(g.angle) * g.orbitR;
        const gy = Math.max(1.4, terrain.heightAt(gx, gz) + 2.2 + Math.sin(elapsed * 3 + g.angle) * 0.5);
        g.mesh.position.set(gx, gy, gz);
        g.mesh.rotation.y = -g.angle;

        if (mode === "playing" && invulnTimer <= 0 && Math.hypot(res.x - gx, res.z - gz) < 2.1 && Math.abs(res.y + 1.0 - gy) < 2.0) {
          lives -= 1;
          combo = 1;
          invulnTimer = 1.7;
          studio.audio.play("hit");
          studio.cameraRig.shake(0.45);
          studio.particles.burst(hero.position, "#f59e0b", 16, 6);
          hud.setLives(lives);
          hud.setCombo(1);
          if (lives <= 0) {
            dead = true;
            sdk.sendScore(Math.round(score));
            hud.gameOver("Overwhelmed by the Temple Guardians");
          }
        }
      }

      if (mode === "playing") {
        sprintEnergy = sprint ? Math.max(0, sprintEnergy - step * 26) : Math.min(100, sprintEnergy + step * 14);
        hud.setEnergy(Math.round(sprintEnergy));
        hud.setSpeed(Math.round(res.speed * 3.4));
      }

      birds.setTarget(new THREE.Vector3(res.x, 16, res.z));
      atmo.update(step, hero.position);

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(new THREE.Vector3(res.x, res.y + 2.2, res.z), 15, 6.4, 0.3, elapsed);
      } else {
        studio.cameraRig.chaseDrift(
          new THREE.Vector3(res.x, res.y + 1.8, res.z),
          res.yaw,
          THREE.MathUtils.clamp(res.speed / 19.5, 0, 1),
          strafe,
          step,
          { distance: 10.5, height: 4.8, baseFov: 60, boostFov: 70 }
        );
      }
    },
  };
}`;
