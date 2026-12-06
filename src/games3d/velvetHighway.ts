import type { Game3DBlueprint } from "../engine3d/types";

export const VELVET_HIGHWAY_BLUEPRINT: Game3DBlueprint = {
  title: "Velvet Highway",
  tagline: "Slice through a rain-drenched midnight mountain expressway lit by volumetric headlights and storm lightning",
  genre: "racer",
  lighting: "deep-orbital",
  creator: "Player One Studio",
  heroName: "Nocturne V12",
  heroSpec:
    "Gloss-obsidian midnight grand tourer with twin volumetric headlight cones, crimson LED lightbar, 5-spoke alloys, and drift suspension",
  worldSpec:
    "Rain-slick midnight mountain expressway with wet puddle reflections, sodium highway lamps, alpine ridges, overhead route gantries, and lightning",
  enemies: [
    {
      name: "Midnight Expressway Traffic",
      visual: "Fast highway coupes with blazing crimson taillights cutting through the storm",
      behavior: "Cruise the curving mountain lanes while daring razor-thin near-miss overtakes",
    },
  ],
  collectible: "Overhead Expressway Speed Gates & Slipstream Near-Misses",
  signatureMechanic: "Volumetric Headlight Rain Run & Near-Miss Nitro Combos",
  controlsSummary: "Analog Stick / Gyro Tilt / A-D Steer · Action Nitro · Special Drift",
  objective: "Thread midnight storm traffic and push past 340 km/h",
  accentColor: "#38bdf8",
  secondaryColor: "#f43f5e",
};

export const VELVET_HIGHWAY_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  const lightRefs = studio.setupLighting("deep-orbital");
  studio.postFx.configure({ grade: "noir-neon", bloomStrength: 0.48, vignette: 0.4, warmth: -0.08 });
  studio.audio.setSoundscape("rain-squall", 0.28);

  const atmo = studio.worldCraft.createAtmosphereController({
    keyLight: lightRefs.keyLight,
    hemiLight: lightRefs.hemiLight,
    rimLight: lightRefs.rimLight,
    initialTimeOfDay: 23.1,
    cycleSpeed: 0,
    weather: "rain",
    particleCount: 500,
  });

  // Dramatic branching storm lightning illuminating the mountain pass
  studio.systems.createStormLightning({
    radius: 90,
    interval: 5.8,
    boltColor: "#bae6fd",
    onFlash: () => {
      studio.postFx.pulseChromatic(0.008);
    },
  });

  // Wet-asphalt curving midnight mountain highway with rain-puddle specular reflections & sodium lamps
  const road = studio.worldCraft.createProceduralRoad({
    style: "highway",
    width: 17,
    length: 230,
    segments: 84,
    curveAmplitude: 14.0,
    accentHex: "#f59e0b",
    includeLamps: true,
  });

  // Sculpted dark alpine valley slopes flanking the curving pass
  const valleyGeo = new THREE.PlaneGeometry(180, 280, 26, 36);
  valleyGeo.rotateX(-Math.PI / 2);
  const vPos = valleyGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i);
    const vz = vPos.getZ(i);
    const distFromCenter = Math.max(0, Math.abs(vx) - 18);
    const ridge = Math.pow(distFromCenter * 0.14, 1.35) + Math.sin(vz * 0.04 + vx * 0.08) * 2.2;
    vPos.setY(i, -2.6 + ridge);
  }
  valleyGeo.computeVertexNormals();
  const valley = new THREE.Mesh(
    valleyGeo,
    new THREE.MeshStandardMaterial({ color: "#0b111c", roughness: 0.92, metalness: 0.06 })
  );
  valley.position.set(0, 0, -85);
  scene.add(valley);

  // Dense alpine conifers framing the rain-swept pass
  studio.shaders.createInstancedBiome({
    kind: "alpine-pines",
    count: 140,
    radius: 118,
    innerClearRadius: 21,
    heightAt: (x) => -2.2 + Math.pow(Math.max(0, Math.abs(x) - 18) * 0.14, 1.35),
    primaryColor: "#0c1824",
    accentColor: "#162638",
    windStrength: 0.22,
  });

  // Overhead highway expressway route gantries (authentic nightdrive aesthetic, zero sci-fi rings!)
  const gantries = [];
  const steelMat = new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.82, roughness: 0.35 });
  const routeSignMat = new THREE.MeshStandardMaterial({
    color: "#064e3b",
    emissive: "#10b981",
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  for (let i = 0; i < 3; i++) {
    const gg = new THREE.Group();
    for (const sx of [-9.5, 9.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.6, 0.45), steelMat);
      post.position.set(sx, 4.3, 0);
      gg.add(post);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.65, 0.5), steelMat);
    truss.position.y = 8.2;
    gg.add(truss);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.65, 0.25), routeSignMat);
    sign.position.set(-2.2, 8.2, 0.35);
    gg.add(sign);
    scene.add(gg);
    gantries.push({ mesh: gg, relZ: -58 - i * 76, cleared: false });
  }

  // Sculpted Midnight Supercar + Long Volumetric Rain Headlight Beams + Dynamic Headlight PointLight
  const hero = studio.prefabs.createSportsCar("#111622", blueprint.secondaryColor || "#f43f5e");
  const heroWheels = hero.getObjectByName("wheels");
  const coneGeo = new THREE.ConeGeometry(2.8, 26, 16, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamL = new THREE.Mesh(coneGeo, coneMat);
  beamL.position.set(-0.7, 0.56, -14.8);
  const beamR = new THREE.Mesh(coneGeo, coneMat);
  beamR.position.set(0.7, 0.56, -14.8);
  hero.add(beamL, beamR);

  const headLamp = new THREE.PointLight("#e0f2fe", 6, 32, 1.6);
  headLamp.position.set(0, 1.1, -6.5);
  hero.add(headLamp);

  const heroShadow = studio.createContactShadow(2.0);
  scene.add(hero, heroShadow);

  const trailL = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.16, color: "#ef4444", opacity: 0.78 });
  const trailR = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.16, color: "#ef4444", opacity: 0.78 });

  // Rival midnight highway traffic with blazing crimson taillights
  const trafficColors = [
    ["#1e293b", "#ef4444"],
    ["#312e81", "#38bdf8"],
    ["#18181b", "#f97316"],
    ["#27272a", "#f8fafc"],
    ["#1e1b4b", "#f43f5e"],
  ];
  const trafficEntries = trafficColors.map((pair, idx) => {
    const mesh = studio.prefabs.createSportsCar(pair[0], pair[1]);
    scene.add(mesh);
    return {
      mesh,
      laneOffset: (idx % 3 - 1) * 3.8,
      baseSpeed: 31 + idx * 3.1,
      zStart: -32 - idx * 40,
      nearMissCd: 0,
    };
  });
  const trafficAI = studio.systems.createPodRaceAI({
    racers: trafficEntries,
    roadWidth: road.width,
    loopLength: 220,
    curveX: (z) => road.curveX(z),
    elevationY: (z) => road.elevationY(z),
    tangentAngle: (z) => road.tangentAngle(z),
  });

  const vHeroPos = new THREE.Vector3();
  const vTrailL = new THREE.Vector3();
  const vTrailR = new THREE.Vector3();
  const vCamOff = new THREE.Vector3();
  const vCamLook = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 2.0, -18);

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
  let bodyRoll = 0;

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
    bodyRoll = 0;
    trafficAI.reset();
    trafficEntries.forEach((e) => { e.nearMissCd = 0; });
    trailL.clear();
    trailR.clear();
    gantries.forEach((g, i) => {
      g.relZ = -58 - i * 76;
      g.cleared = false;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(Math.round(speed * 5.0));
  }

  resetRun();

  return {
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;
      const isPlaying = mode === "playing";

      const analogX = typeof input.moveX === "number" ? input.moveX : 0;
      const analogY = typeof input.moveY === "number" ? input.moveY : 0;
      const steer = isPlaying
        ? Math.abs(analogX) > 0.02
          ? analogX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0)
        : Math.sin(elapsed * 0.82) * 0.45;
      const throttle = isPlaying
        ? Math.abs(analogY) > 0.05
          ? analogY
          : (input.up ? 1 : 0) - (input.down ? 1 : 0)
        : 0.45;

      const drifting = isPlaying && input.special && Math.abs(steer) > 0.14;
      const boosting = isPlaying && input.action && energy > 6;

      if (boosting) {
        energy = Math.max(0, energy - step * 34);
        if (input.actionPressed) {
          studio.audio.play("boost");
          studio.postFx.pulseChromatic(0.01);
        }
      } else {
        energy = Math.min(100, energy + step * (drifting ? 32 : 12));
      }

      const targetSpd = boosting ? 78 : Math.max(28, 48 + throttle * 13 + Math.min(20, wave * 2.2));
      speed = THREE.MathUtils.damp(speed, targetSpd, 4.4, step);
      scrollZ -= speed * step;
      road.update(scrollZ);

      const lateralGain = drifting ? 24 : 18.8;
      laneVel = THREE.MathUtils.damp(laneVel, steer * lateralGain, drifting ? 6.5 : 10, step);
      laneX = THREE.MathUtils.clamp(laneX + laneVel * step, -6.5, 6.5);

      const roadX = road.curveX(0);
      const roadY = road.elevationY(0);
      const roadYaw = road.tangentAngle(0);
      bodyRoll = THREE.MathUtils.damp(bodyRoll, -steer * (drifting ? 0.15 : 0.08), 9.5, step);

      hero.position.set(roadX + laneX, roadY + 0.04, 0);
      hero.rotation.set(0, roadYaw - steer * (drifting ? 0.25 : 0.11), bodyRoll);
      heroShadow.position.set(hero.position.x, roadY + 0.03, 0);
      if (heroWheels) {
        for (let wi = 0; wi < heroWheels.children.length; wi++) {
          heroWheels.children[wi].rotation.x -= speed * step * 1.15;
        }
      }
      if (invuln > 0) {
        invuln = Math.max(0, invuln - step);
        hero.visible = Math.floor(invuln * 18) % 2 === 0;
      } else {
        hero.visible = true;
      }

      atmo.update(step, hero.position);

      vTrailL.set(-0.74, 0.68, 2.38).applyEuler(hero.rotation).add(hero.position);
      vTrailR.set(0.74, 0.68, 2.38).applyEuler(hero.rotation).add(hero.position);
      trailL.push(vTrailL);
      trailR.push(vTrailR);

      trafficAI.update(step, speed * 0.88);
      for (const entry of trafficEntries) {
        if (entry.nearMissCd > 0) entry.nearMissCd = Math.max(0, entry.nearMissCd - step);
        const w = entry.mesh.getObjectByName("wheels");
        if (w) {
          for (let wi = 0; wi < w.children.length; wi++) {
            w.children[wi].rotation.x -= entry.baseSpeed * step * 0.85;
          }
        }
        if (isPlaying) {
          const dx = Math.abs(entry.mesh.position.x - hero.position.x);
          const dz = Math.abs(entry.mesh.position.z - hero.position.z);
          if (dx < 1.95 && dz < 3.6 && invuln <= 0) {
            lives -= 1;
            invuln = 1.6;
            combo = 1;
            studio.cameraRig.shake(0.8);
            studio.audio.play("hit");
            studio.hitStop(0.06);
            studio.particles.burst(hero.position, "#f43f5e", 24, 9);
            hud.setLives(lives);
            hud.setCombo(1);
            hud.toast("Impact!", 850);
            if (lives <= 0) {
              hud.gameOver("Wrecked on the midnight pass");
              return;
            }
          } else if (dx >= 1.95 && dx < 3.5 && dz < 2.2 && entry.nearMissCd <= 0) {
            entry.nearMissCd = 1.8;
            combo = Math.min(12, combo + 1);
            comboTimer = 4.6;
            energy = Math.min(100, energy + 20);
            score += 240 * combo;
            studio.audio.play("pickup");
            studio.postFx.pulseChromatic(0.006);
            hud.setCombo(combo);
            hud.toast("Midnight Slipstream x" + combo + "!", 800);
          }
        }
      }

      for (const g of gantries) {
        g.relZ += speed * step;
        if (g.relZ > 24) {
          g.relZ -= 228;
          g.cleared = false;
        }
        g.mesh.position.set(road.curveX(g.relZ), road.elevationY(g.relZ), g.relZ);
        g.mesh.rotation.y = road.tangentAngle(g.relZ);
        if (isPlaying && !g.cleared && g.relZ > -1.5 && g.relZ < 2.5) {
          g.cleared = true;
          const kmh = Math.round(speed * 5.0);
          score += kmh * combo;
          energy = Math.min(100, energy + 26);
          studio.audio.play("wave");
          hud.toast("Sector Gate · " + kmh + " km/h", 950);
        }
      }

      if (isPlaying) {
        score += step * speed * 1.45 * combo;
        wave = Math.max(1, 1 + Math.floor(score / 4600));
        if (comboTimer > 0) {
          comboTimer -= step;
          if (comboTimer <= 0) {
            combo = 1;
            hud.setCombo(1);
          }
        }
        hud.setScore(Math.floor(score));
        hud.setWave(wave);
        hud.setEnergy(Math.round(energy));
        hud.setSpeed(Math.round(speed * 5.0));
        studio.audio.setEngineRpm(THREE.MathUtils.clamp((speed - 22) / 58, 0.1, 1), boosting);

        vHeroPos.copy(hero.position);
        vCamOff.set(-Math.sin(roadYaw) * 0.5, 2.75, 7.3);
        vCamLook.set(-laneX * 0.45, 1.35, -20);
        studio.cameraRig.follow(vHeroPos, vCamOff, vCamLook, step, 8.8, -steer * 0.06);
        studio.cameraRig.setFov(boosting ? 74 : 63 + (speed - 42) * 0.16, step);
      } else {
        studio.audio.setEngineRpm(0, false);
        vAttract.set(roadX, roadY + 1.9, -15);
        studio.cameraRig.orbitAttract(vAttract, 15.5, 4.8, 0.25, elapsed);
      }
    },
    reset() {
      resetRun();
    },
  };
}`;
