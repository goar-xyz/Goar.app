import type { Game3DBlueprint } from "../engine3d/types";

export const SOLSTICE_EXPRESS_BLUEPRINT: Game3DBlueprint = {
  title: "Solstice Express",
  tagline: "Pilot a crimson-and-brass steam locomotive through alpine sunset valleys and twilight firefly rails",
  genre: "racer",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "No. 9 Solstice",
  heroSpec:
    "Crimson and burnished-brass express steam engine towing a warmly lit observation coach with billowing steam plumes",
  worldSpec:
    "Curving mountain timber-and-steel railway winding through alpine pines, glowing golden stations, and drifting twilight fireflies",
  enemies: [
    {
      name: "Trackside Landslide Boulders & Signal Switches",
      visual: "Split-track hazard gates and fallen timber barricades across parallel express lines",
      behavior: "Force crisp rail-switching timing between left, center, and right viaduct tracks",
    },
  ],
  collectible: "Golden Brass Ticket Signals & Steam Overdrive Coils",
  signatureMechanic: "3-Track Viaduct Rail Switching, Steam Whistle Overdrive & Dynamic Sunset-to-Firefly Cycle",
  controlsSummary: "Analog Stick / Gyro Tilt / A-D Switch Rail · Action Steam Overdrive · Special Whistle & Time Shift",
  objective: "Switch viaduct tracks smoothly, hit golden signal rings, and keep the boiler humming at express speed",
  accentColor: "#f59e0b",
  secondaryColor: "#ef4444",
};

export const SOLSTICE_EXPRESS_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  const { keyLight, hemiLight, rimLight } = studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "golden-cinema", bloomStrength: 0.46, vignette: 0.28, warmth: 0.14 });
  studio.audio.setSoundscape("jungle-breeze", 0.16);

  const sky = studio.shaders.createVolumetricSky({
    timeOfDay: 17.6,
    cloudDensity: 0.44,
    starIntensity: 0.25,
    topColor: "#1b2848",
    horizonColor: "#fb923c",
    sunColor: "#fde047",
  });

  const atmo = studio.worldCraft.createAtmosphereController({
    keyLight,
    hemiLight,
    rimLight,
    initialTimeOfDay: 17.6,
    cycleSpeed: 0.18,
    weather: "fireflies",
    particleCount: 180,
  });

  // Curving alpine railway bed
  const road = studio.worldCraft.createProceduralRoad({
    style: "railway",
    width: 15,
    length: 230,
    segments: 84,
    curveAmplitude: 13,
    accentHex: "#f59e0b",
    includeLamps: true,
  });

  // Alpine pine meadows flanking the railway embankment
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 290),
    new THREE.MeshStandardMaterial({
      color: "#1e3a2f",
      roughness: 0.94,
    })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, -0.8, -85);
  scene.add(meadow);

  // Scenery pines & glowing golden lantern stations streaming past
  const scenery = [];
  for (let i = 0; i < 22; i++) {
    const zBase = -10 - i * 10.5;
    const treeL = studio.prefabs.createPineTree(i % 2 === 0 ? "#166534" : "#15803d", "#5c3a21");
    const treeR = studio.prefabs.createPineTree(i % 2 === 0 ? "#14532d" : "#166534", "#5c3a21");
    treeL.scale.setScalar(1.0 + (i % 3) * 0.28);
    treeR.scale.setScalar(1.1 + ((i + 1) % 3) * 0.25);
    scene.add(treeL, treeR);
    scenery.push({ mesh: treeL, relZ: zBase, side: -1, offset: 11.5 + (i % 3) * 3.2 });
    scenery.push({ mesh: treeR, relZ: zBase - 4, side: 1, offset: 11.5 + ((i + 2) % 3) * 3.2 });

    if (i % 5 === 0) {
      const cabin = studio.prefabs.createCoastalCabin("#7c2d12", "#f59e0b");
      cabin.scale.setScalar(0.85);
      scene.add(cabin);
      scenery.push({ mesh: cabin, relZ: zBase - 2, side: i % 10 === 0 ? -1 : 1, offset: 14.8 });
    }
  }

  // Hero Steam Locomotive + Glowing Observation Coach
  const loco = studio.prefabs.createSteamTrain(blueprint.secondaryColor || "#dc2626", blueprint.accentColor || "#f59e0b");
  const coach = new THREE.Group();
  const coachBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.85, 5.2),
    studio.materials.painted("#991b1b", 0.5, 0.34)
  );
  coachBody.position.y = 1.45;
  coach.add(coachBody);
  const coachRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.24, 5.4, 12, 1, false, 0, Math.PI),
    studio.materials.metal("#334155", 0.45, 0.65)
  );
  coachRoof.rotation.z = Math.PI / 2;
  coachRoof.rotation.y = Math.PI / 2;
  coachRoof.position.y = 2.38;
  coach.add(coachRoof);
  const windowStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.56, 4.3),
    studio.materials.emissive("#fef08a", 2.0)
  );
  windowStrip.position.y = 1.65;
  coach.add(windowStrip);

  const heroShadow = studio.createContactShadow(2.4);
  scene.add(loco, coach, heroShadow);

  // Twin brass spark & steam trails
  const steamTrail = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.72, color: "#fef3c7", opacity: 0.58 });
  const emberTrail = studio.vfx.createMotionTrail({ maxPoints: 20, width: 0.25, color: "#f59e0b", opacity: 0.72 });
  const fireflyField = studio.vfx.createGpuParticleField({
    kind: "fireflies",
    count: 150,
    spread: 64,
    height: 14,
    color: "#fde047",
    speed: 1.5,
    size: 8.5,
  });

  // 3 parallel rail lanes: -4.2, 0, +4.2
  const laneOffsets = [-4.2, 0, 4.2];

  // Golden Signal Rings & Trackside Hazard Barriers
  const signals = [];
  for (let i = 0; i < 9; i++) {
    const gate = studio.prefabs.createEnergyGate("#f59e0b");
    gate.scale.setScalar(0.72);
    scene.add(gate);
    signals.push({
      mesh: gate,
      relZ: -32 - i * 24,
      laneIndex: i % 3,
      collected: false,
    });
  }

  const hazards = [];
  for (let i = 0; i < 6; i++) {
    const rock = studio.prefabs.createMeteorRock("#fb923c");
    rock.scale.setScalar(1.05);
    scene.add(rock);
    hazards.push({
      mesh: rock,
      relZ: -46 - i * 34,
      laneIndex: (i + 1) % 3,
      hit: false,
    });
  }

  // State
  let scrollZ = 0;
  let speed = 30;
  let lateralX = 0;
  let coachLateralX = 0;
  let score = 0;
  let combo = 1;
  let lives = 3;
  let steamEnergy = 70;
  let overdriveTimer = 0;
  let invulnTimer = 0;
  let steamBurstTimer = 0;
  let elapsed = 0;
  let nightMode = false;
  let dead = false;

  const focusVec = new THREE.Vector3();
  const steamOrigin = new THREE.Vector3();

  function resetRun() {
    scrollZ = 0;
    speed = 30;
    lateralX = 0;
    coachLateralX = 0;
    score = 0;
    combo = 1;
    lives = 3;
    steamEnergy = 70;
    overdriveTimer = 0;
    invulnTimer = 0;
    dead = false;

    signals.forEach((s, i) => {
      s.relZ = -32 - i * 24;
      s.laneIndex = i % 3;
      s.collected = false;
      s.mesh.visible = true;
    });
    hazards.forEach((h, i) => {
      h.relZ = -46 - i * 34;
      h.laneIndex = (i + 1) % 3;
      h.hit = false;
      h.mesh.visible = true;
    });

    steamTrail.clear();
    emberTrail.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(70);
    hud.setSpeed(110);
  }

  resetRun();

  return {
    reset: resetRun,
    continueRun() {
      dead = false;
      lives = 2;
      invulnTimer = 2.4;
      hud.setLives(lives);
      hud.toast("Boiler Restored — Full Steam Ahead!");
    },
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;

      if (mode === "gameover" || dead) {
        studio.cameraRig.orbitAttract(loco.position, 14, 6.2, 0.35, elapsed);
        return;
      }

      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - step);
      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - step);

      // Proportional analog stick / gyroscope / keyboard rail steering
      let steer = 0;
      let throttle = 0.25;
      if (mode === "playing") {
        steer = Math.abs(input.moveX) > 0.04 ? input.moveX : (input.right ? 1 : 0) - (input.left ? 1 : 0);
        throttle = Math.abs(input.moveY) > 0.04 ? input.moveY : (input.up ? 1 : 0) - (input.down ? 1 : 0);

        if (input.actionPressed && steamEnergy >= 25) {
          steamEnergy = Math.max(0, steamEnergy - 28);
          overdriveTimer = 2.2;
          studio.audio.play("boost");
          studio.cameraRig.shake(0.32);
          studio.postFx.pulseChromatic(0.005, 0.22);
          hud.toast("SOLSTICE OVERDRIVE!");
        }

        if (input.specialPressed) {
          nightMode = !nightMode;
          const targetHr = nightMode ? 20.8 : 17.6;
          sky.setTimeOfDay(targetHr);
          atmo.setTimeOfDay(targetHr);
          studio.audio.play("chime");
          hud.toast(nightMode ? "Twilight Firefly Express" : "Golden Solstice Valley");
        }
      } else {
        // Attract mode weaves cleanly around hazards toward golden signals
        const nextSig = signals.reduce((best, s) =>
          !s.collected && s.relZ < -3 && (!best || s.relZ > best.relZ) ? s : best, null);
        const targetX = nextSig ? laneOffsets[nextSig.laneIndex] : Math.sin(elapsed * 0.5) * 3.8;
        steer = THREE.MathUtils.clamp((targetX - lateralX) * 0.55, -0.8, 0.8);
      }

      const targetSpeed = overdriveTimer > 0 ? 58 : 30 + Math.max(-8, throttle * 16) + Math.min(14, score * 0.003);
      speed = THREE.MathUtils.damp(speed, targetSpeed, 4.5, step);
      scrollZ -= speed * step;
      steamEnergy = Math.min(100, steamEnergy + step * 11);

      lateralX = THREE.MathUtils.clamp(lateralX + steer * 13.5 * step, -4.6, 4.6);
      coachLateralX = THREE.MathUtils.damp(coachLateralX, lateralX, 5.5, step);

      road.update(scrollZ);
      const trackX = road.curveX(0);
      const trackY = road.elevationY(0);
      const trackYaw = road.tangentAngle(0);

      loco.position.set(trackX + lateralX, trackY + 0.12, 0);
      loco.rotation.set(0, trackYaw - steer * 0.1, -steer * 0.08);
      heroShadow.position.set(loco.position.x, trackY + 0.04, 0);

      // Trailing observation coach follows curving rail behind locomotive
      const coachZ = 6.9;
      const cTrackX = road.curveX(coachZ);
      const cTrackY = road.elevationY(coachZ);
      const cTrackYaw = road.tangentAngle(coachZ);
      coach.position.set(cTrackX + coachLateralX, cTrackY + 0.12, coachZ);
      coach.rotation.set(0, cTrackYaw + (lateralX - coachLateralX) * 0.08, -steer * 0.04);

      // Steam chimney trail
      steamOrigin.set(loco.position.x, loco.position.y + 3.15, loco.position.z - 1.2);
      steamTrail.push(steamOrigin);
      emberTrail.push(new THREE.Vector3(loco.position.x, loco.position.y + 0.3, loco.position.z + 2.2));

      steamBurstTimer -= step;
      if (steamBurstTimer <= 0) {
        steamBurstTimer = overdriveTimer > 0 ? 0.09 : 0.22;
        studio.particles.burst(steamOrigin, overdriveTimer > 0 ? "#fde047" : "#f8fafc", 4, 3.2);
      }

      // Stream roadside pines & cabins
      for (const item of scenery) {
        item.relZ += speed * step;
        if (item.relZ > 18) item.relZ -= 231;
        const rx = road.curveX(item.relZ);
        const ry = road.elevationY(item.relZ);
        item.mesh.position.set(rx + item.side * item.offset, ry - 0.5, item.relZ);
      }

      // Golden signal gates
      for (const s of signals) {
        s.relZ += speed * step;
        if (s.relZ > 14) {
          s.relZ -= 216;
          s.laneIndex = Math.floor(Math.random() * 3);
          s.collected = false;
          s.mesh.visible = true;
        }
        const sx = road.curveX(s.relZ) + laneOffsets[s.laneIndex];
        const sy = road.elevationY(s.relZ);
        s.mesh.position.set(sx, sy + 0.3, s.relZ);
        s.mesh.rotation.y = road.tangentAngle(s.relZ);

        if (mode === "playing" && !s.collected && Math.abs(s.relZ) < 2.6 && Math.abs(lateralX - laneOffsets[s.laneIndex]) < 2.25) {
          s.collected = true;
          s.mesh.visible = false;
          combo = Math.min(12, combo + 1);
          const pts = 120 * combo;
          score += pts;
          steamEnergy = Math.min(100, steamEnergy + 18);
          studio.audio.play("coin");
          studio.particles.ring(loco.position, "#f59e0b", 4.6);
          studio.motion.squashLanding(loco, 0.14);
          hud.addScore(pts);
          hud.setCombo(combo);
          hud.setWave(Math.max(1, 1 + Math.floor(score / 1800)));
        }
      }

      // Trackside landslide boulders
      for (const h of hazards) {
        h.relZ += speed * step;
        if (h.relZ > 14) {
          h.relZ -= 204;
          h.laneIndex = Math.floor(Math.random() * 3);
          h.hit = false;
          h.mesh.visible = true;
        }
        const hx = road.curveX(h.relZ) + laneOffsets[h.laneIndex];
        const hy = road.elevationY(h.relZ);
        h.mesh.position.set(hx, hy + 0.85, h.relZ);
        h.mesh.rotation.y += step * 1.1;

        if (mode === "playing" && !h.hit && invulnTimer <= 0 && Math.abs(h.relZ) < 2.4 && Math.abs(lateralX - laneOffsets[h.laneIndex]) < 1.9) {
          h.hit = true;
          h.mesh.visible = false;
          if (overdriveTimer > 0) {
            score += 250;
            studio.audio.play("explosion");
            studio.particles.burst(h.mesh.position, "#fb923c", 16, 8);
            hud.addScore(250);
            hud.toast("COWCATCHER SMASH! +250");
          } else {
            lives -= 1;
            combo = 1;
            invulnTimer = 1.6;
            studio.audio.play("hit");
            studio.cameraRig.shake(0.55);
            studio.hitStop(0.05);
            studio.particles.burst(loco.position, "#ef4444", 18, 7);
            hud.setLives(lives);
            hud.setCombo(1);
            if (lives <= 0) {
              dead = true;
              sdk.sendScore(Math.round(score));
              hud.gameOver("Derailment on the Solstice Viaduct");
            }
          }
        }
      }

      if (mode === "playing") {
        score += speed * step * 0.45;
        hud.setScore(Math.round(score));
        hud.setEnergy(Math.round(steamEnergy));
        hud.setSpeed(Math.round(speed * 3.6));
        studio.audio.setEngineRpm(THREE.MathUtils.clamp((speed - 18) / 42, 0.1, 1));
      }

      focusVec.copy(loco.position);
      atmo.update(step, focusVec);
      fireflyField.update(step, focusVec);

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(
          new THREE.Vector3(loco.position.x, loco.position.y + 1.8, 2.2),
          13.5,
          5.2,
          0.32,
          elapsed
        );
      } else {
        studio.cameraRig.follow(
          loco.position,
          new THREE.Vector3(steer * 2.2, 5.4, 13.8),
          new THREE.Vector3(0, 1.4, -14),
          step,
          6.8,
          -steer * 0.045
        );
        studio.cameraRig.setFov(overdriveTimer > 0 ? 73 : 60 + (speed - 28) * 0.2, step);
      }
    },
  };
}`;
