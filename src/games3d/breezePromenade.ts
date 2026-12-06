import type { Game3DBlueprint } from "../engine3d/types";

export const BREEZE_PROMENADE_BLUEPRINT: Game3DBlueprint = {
  title: "Breeze Promenade",
  tagline: "Glide along a twilight coastal village road catching glowing fireflies beneath floating paper lanterns and bay fireworks",
  genre: "racer",
  lighting: "alpine-twilight",
  creator: "Player One Studio",
  heroName: "Lantern Cruiser V2",
  heroSpec:
    "Sleek cream-and-coral coastal festival scooter cruiser with warm amber headlight beam and golden firefly ribbon wake",
  worldSpec:
    "Curving twilight coastal lane beside shimmering Gerstner water, warm glowing paper lanterns, phyllotaxis wildflower verges, and choreographed bay fireworks",
  enemies: [
    {
      name: "Twilight Festival Rickshaws & Lantern Floats",
      visual: "Warmly illuminated village floats drifting peacefully down alternate lanes",
      behavior: "Keep the scenic twilight rhythm alive while rewarding graceful slipstream weaves",
    },
  ],
  collectible: "Catchable Glowing Fireflies & Paper Lantern Arches",
  signatureMechanic: "Twilight Firefly Catching, On-Demand Sky Fireworks & Festival Lantern Slipstream",
  controlsSummary: "Analog Stick / Gyro Tilt / A-D Cruise · Action Breeze Boost · Special Launch Sky Fireworks",
  objective: "Glide down the lantern-lit promenade, catch glowing fireflies, and light up the night bay with fireworks",
  accentColor: "#f472b6",
  secondaryColor: "#fde047",
};

export const BREEZE_PROMENADE_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("alpine-twilight");
  studio.postFx.configure({ grade: "twilight-bloom", bloomStrength: 0.56, vignette: 0.28, warmth: 0.04 });
  studio.audio.setSoundscape("night-crickets", 0.24);

  studio.shaders.createVolumetricSky({
    timeOfDay: 20.6,
    cloudDensity: 0.28,
    starIntensity: 0.72,
    auroraIntensity: 0.22,
    topColor: "#0c1433",
    horizonColor: "#4c1d63",
    sunColor: "#f472b6",
  });

  // Curving twilight coastal village lane
  const road = studio.worldCraft.createProceduralRoad({
    style: "coastal-boulevard",
    width: 16,
    length: 230,
    segments: 80,
    curveAmplitude: 11,
    accentHex: "#f472b6",
    includeLamps: true,
  });

  // Moonlit shimmering Gerstner bay water
  studio.shaders.createShaderWater({
    size: 320,
    waterLevel: -1.1,
    deepColor: "#0f172a",
    shallowColor: "#1d4ed8",
    foamColor: "#f9a8d4",
    waveHeight: 0.25,
    waveSpeed: 1.15,
  });

  // Warm lantern-lit grass verge on the left
  const verge = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 300),
    new THREE.MeshStandardMaterial({ color: "#142e28", roughness: 0.94 })
  );
  verge.rotation.x = -Math.PI / 2;
  verge.position.set(-34, -0.5, -80);
  scene.add(verge);

  // Festival paper lanterns, catchable fireflies, and automatic bay fireworks
  const festival = studio.shaders.createFestivalRig({
    radius: 54,
    lanternCount: 32,
    fireflyCount: 38,
    autoFireworks: true,
    fireworkInterval: 4.5,
    accentColor: "#fde047",
    onFireworkBurst() {
      studio.audio.play("firework");
    },
  });

  // Village cottages, flowering trees & lantern posts streaming alongside
  const villageProps = [];
  for (let i = 0; i < 16; i++) {
    const zBase = -10 - i * 14.5;
    if (i % 2 === 0) {
      const cottage = studio.prefabs.createCoastalCabin("#7c2d12", "#f472b6");
      cottage.scale.setScalar(0.88);
      scene.add(cottage);
      villageProps.push({ mesh: cottage, relZ: zBase, side: -1, offset: 14.8 });
    } else {
      const pine = studio.prefabs.createPineTree("#115e59", "#451a03");
      pine.scale.setScalar(1.05);
      scene.add(pine);
      villageProps.push({ mesh: pine, relZ: zBase, side: -1, offset: 12.2 });
    }

    // Glowing hanging paper lantern arch pillar on the bayside
    const post = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 4.4, 8),
      studio.materials.metal("#334155", 0.5, 0.5)
    );
    pole.position.y = 2.2;
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 10),
      studio.materials.emissive(i % 2 === 0 ? "#fde047" : "#fb7185", 2.4)
    );
    lantern.scale.set(0.85, 1.25, 0.85);
    lantern.position.set(-0.55, 3.85, 0);
    post.add(pole, lantern);
    scene.add(post);
    villageProps.push({ mesh: post, relZ: zBase - 5, side: 1, offset: 9.2 });
  }

  // Hero Coastal Cruiser + Glowing Firefly Ribbon
  const hero = studio.prefabs.createSportsCar(blueprint.accentColor || "#f472b6", blueprint.secondaryColor || "#fde047");
  hero.scale.setScalar(0.86);
  const shadow = studio.createContactShadow(1.65);
  scene.add(hero, shadow);

  const trailL = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.24, color: "#fde047", opacity: 0.8 });
  const trailR = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.24, color: "#f472b6", opacity: 0.78 });

  // Catchable glowing firefly orbs drifting down the coastal road
  const fireflyOrbs = [];
  for (let i = 0; i < 12; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 10),
      studio.materials.emissive(i % 2 === 0 ? "#fde047" : "#f472b6", 2.6)
    );
    scene.add(orb);
    fireflyOrbs.push({
      mesh: orb,
      relZ: -18 - i * 18,
      laneOffset: ((i % 3) - 1) * 4.2,
      caught: false,
      phase: i * 1.1,
    });
  }

  // Gentle festival floats on alternate lanes
  const floats = [];
  for (let i = 0; i < 4; i++) {
    const car = studio.prefabs.createSportsCar(i % 2 === 0 ? "#38bdf8" : "#a855f7", "#fde047");
    car.scale.setScalar(0.9);
    scene.add(car);
    floats.push({
      mesh: car,
      relZ: -44 - i * 52,
      laneOffset: ((i % 3) - 1) * 4.4,
      speed: 14 + i * 2.2,
      passed: false,
    });
  }

  let scrollZ = 0;
  let speed = 26;
  let lateralX = 0;
  let score = 0;
  let combo = 1;
  let lives = 3;
  let breezeEnergy = 75;
  let boostTimer = 0;
  let invulnTimer = 0;
  let elapsed = 0;
  let dead = false;

  const focusPos = new THREE.Vector3();

  function resetRun() {
    scrollZ = 0;
    speed = 26;
    lateralX = 0;
    score = 0;
    combo = 1;
    lives = 3;
    breezeEnergy = 75;
    boostTimer = 0;
    invulnTimer = 0;
    dead = false;
    trailL.clear();
    trailR.clear();
    fireflyOrbs.forEach((f, i) => {
      f.relZ = -18 - i * 18;
      f.laneOffset = ((i % 3) - 1) * 4.2;
      f.caught = false;
      f.mesh.visible = true;
    });
    floats.forEach((fl, i) => {
      fl.relZ = -44 - i * 52;
      fl.laneOffset = ((i % 3) - 1) * 4.4;
      fl.passed = false;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(75);
    hud.setSpeed(92);
  }

  resetRun();

  return {
    reset: resetRun,
    continueRun() {
      dead = false;
      lives = 2;
      invulnTimer = 2.4;
      hud.setLives(lives);
      hud.toast("Festival Breeze Restored!");
    },
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;

      if (mode === "gameover" || dead) {
        studio.cameraRig.orbitAttract(hero.position, 12.5, 5.2, 0.34, elapsed);
        return;
      }

      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - step);
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - step);

      let steer = 0;
      let throttle = 0.2;
      if (mode === "playing") {
        steer = Math.abs(input.moveX) > 0.04 ? input.moveX : (input.right ? 1 : 0) - (input.left ? 1 : 0);
        throttle = Math.abs(input.moveY) > 0.04 ? input.moveY : (input.up ? 1 : 0) - (input.down ? 1 : 0);

        if (input.actionPressed && breezeEnergy >= 24) {
          breezeEnergy = Math.max(0, breezeEnergy - 26);
          boostTimer = 2.0;
          studio.audio.play("boost");
          studio.postFx.pulseChromatic(0.004, 0.22);
          hud.toast("TWILIGHT BREEZE BOOST!");
        }

        if (input.specialPressed) {
          const fwPos = new THREE.Vector3(hero.position.x + 10, 14, -26);
          festival.launchFirework(fwPos, Math.random() > 0.5 ? "#fde047" : "#f472b6");
          studio.audio.play("firework");
          score += 150;
          hud.addScore(150);
          hud.toast("BAY FIREWORKS LAUNCHED! +150");
        }
      } else {
        steer = Math.sin(elapsed * 0.7) * 0.45;
      }

      const targetSpeed = boostTimer > 0 ? 52 : 26 + Math.max(-8, throttle * 14) + Math.min(12, score * 0.0025);
      speed = THREE.MathUtils.damp(speed, targetSpeed, 4.5, step);
      scrollZ -= speed * step;
      breezeEnergy = Math.min(100, breezeEnergy + step * 10);

      lateralX = THREE.MathUtils.clamp(lateralX + steer * 13.5 * step, -6.2, 6.2);

      road.update(scrollZ);
      const rx = road.curveX(0);
      const ry = road.elevationY(0);
      const rYaw = road.tangentAngle(0);

      hero.position.set(rx + lateralX, ry + 0.14, 0);
      hero.rotation.set(0, rYaw - steer * 0.18, -steer * 0.12);
      shadow.position.set(hero.position.x, ry + 0.04, 0);

      trailL.push(new THREE.Vector3(hero.position.x - 0.68, hero.position.y + 0.3, hero.position.z + 1.5));
      trailR.push(new THREE.Vector3(hero.position.x + 0.68, hero.position.y + 0.3, hero.position.z + 1.5));

      // Stream village cottages & bay lanterns
      for (const p of villageProps) {
        p.relZ += speed * step;
        if (p.relZ > 16) p.relZ -= 232;
        const px = road.curveX(p.relZ);
        const py = road.elevationY(p.relZ);
        p.mesh.position.set(px + p.side * p.offset, py - 0.35, p.relZ);
      }

      // Catchable firefly orbs
      for (const f of fireflyOrbs) {
        f.relZ += speed * step;
        if (f.relZ > 12) {
          f.relZ -= 216;
          f.laneOffset = (Math.floor(Math.random() * 3) - 1) * 4.4;
          f.caught = false;
          f.mesh.visible = true;
        }
        const fx = road.curveX(f.relZ) + f.laneOffset + Math.sin(elapsed * 2.5 + f.phase) * 0.6;
        const fy = road.elevationY(f.relZ) + 1.2 + Math.sin(elapsed * 3.8 + f.phase) * 0.45;
        f.mesh.position.set(fx, fy, f.relZ);

        if (mode === "playing" && !f.caught && Math.abs(f.relZ) < 2.5 && Math.abs(hero.position.x - fx) < 2.2) {
          f.caught = true;
          f.mesh.visible = false;
          combo = Math.min(12, combo + 1);
          const pts = 140 * combo;
          score += pts;
          breezeEnergy = Math.min(100, breezeEnergy + 14);
          studio.audio.play("chime");
          studio.particles.burst(f.mesh.position, "#fde047", 12, 5.5);
          hud.addScore(pts);
          hud.setCombo(combo);
          hud.setWave(Math.max(1, 1 + Math.floor(score / 2000)));
        }
      }

      // Also catch ambient festival fireflies around the cruiser
      if (mode === "playing") {
        const ambientCaught = festival.checkCatchFirefly(hero.position, 3.2);
        if (ambientCaught > 0) {
          const pts = ambientCaught * 80 * combo;
          score += pts;
          studio.audio.play("coin");
          hud.addScore(pts);
        }
      }

      // Twilight festival floats
      for (const fl of floats) {
        fl.relZ += (speed - fl.speed) * step;
        if (fl.relZ > 18) {
          fl.relZ -= 215;
          fl.laneOffset = (Math.floor(Math.random() * 3) - 1) * 4.5;
          fl.passed = false;
        }
        const cx = road.curveX(fl.relZ) + fl.laneOffset;
        const cy = road.elevationY(fl.relZ);
        fl.mesh.position.set(cx, cy + 0.14, fl.relZ);
        fl.mesh.rotation.y = road.tangentAngle(fl.relZ);

        if (mode === "playing" && !fl.passed && fl.relZ > 1.5 && Math.abs(lateralX - fl.laneOffset) < 4.5) {
          fl.passed = true;
          score += 120;
          breezeEnergy = Math.min(100, breezeEnergy + 10);
          hud.addScore(120);
          hud.toast("SLIPSTREAM GLIDE! +120");
        }

        if (mode === "playing" && invulnTimer <= 0 && Math.abs(fl.relZ) < 2.6 && Math.abs(lateralX - fl.laneOffset) < 1.8) {
          lives -= 1;
          combo = 1;
          invulnTimer = 1.6;
          studio.audio.play("hit");
          studio.cameraRig.shake(0.5);
          studio.particles.burst(hero.position, "#f472b6", 16, 6);
          hud.setLives(lives);
          hud.setCombo(1);
          if (lives <= 0) {
            dead = true;
            sdk.sendScore(Math.round(score));
            hud.gameOver("Festival Float Fender-Bender");
          }
        }
      }

      if (mode === "playing") {
        score += speed * step * 0.4;
        hud.setScore(Math.round(score));
        hud.setEnergy(Math.round(breezeEnergy));
        hud.setSpeed(Math.round(speed * 3.4));
        studio.audio.setEngineRpm(THREE.MathUtils.clamp((speed - 16) / 38, 0.1, 1));
      }

      focusPos.copy(hero.position);
      festival.update(step, focusPos);

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(new THREE.Vector3(hero.position.x, hero.position.y + 1.4, 0), 12, 4.6, 0.34, elapsed);
      } else {
        studio.cameraRig.follow(
          hero.position,
          new THREE.Vector3(steer * 2.1, 4.4, 10.6),
          new THREE.Vector3(0, 1.3, -14),
          step,
          7.2,
          -steer * 0.055
        );
        studio.cameraRig.setFov(boostTimer > 0 ? 73 : 60 + (speed - 24) * 0.2, step);
      }
    },
  };
}`;
