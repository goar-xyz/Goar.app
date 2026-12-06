import type { Game3DBlueprint } from "../engine3d/types";

export const CORAL_BOULEVARD_BLUEPRINT: Game3DBlueprint = {
  title: "Coral Boulevard",
  tagline: "Carve golden-hour Miami Beach Ocean Drive past Art Deco hotels, swaying palms, and shimmering surf",
  genre: "racer",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "Solstice GT-88",
  heroSpec:
    "Sculpted coral-red grand tourer with fastback glasshouse, 5-spoke alloy rims, projector headlights, and dynamic drift suspension",
  worldSpec:
    "Golden-hour Miami Beach Art Deco boulevard with lit hotel storefronts, wooden ocean boardwalk, lifeguard towers, serrated palms, and sunlit Gerstner surf",
  enemies: [
    {
      name: "Ocean Drive Traffic",
      visual: "Sculpted coastal grand tourers cruising the sunset beachfront lanes",
      behavior: "Cruise the boulevard while rewarding razor-close near-miss slipstream overtakes",
    },
  ],
  collectible: "Ocean Drive Speed-Trap Overheads & Slipstream Near-Misses",
  signatureMechanic: "Proportional Analog/Gyro Drift Slipstream & Coastal Nitro",
  controlsSummary: "Analog Stick / Gyro Tilt / A-D Steer · Action Nitro · Special Drift",
  objective: "Thread Ocean Drive traffic at 280+ km/h and chain near-miss drift combos",
  accentColor: "#fb7185",
  secondaryColor: "#2dd4bf",
};

export const CORAL_BOULEVARD_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "golden-cinema", bloomStrength: 0.36, vignette: 0.24, warmth: 0.14 });
  studio.audio.setSoundscape("ocean-surf", 0.24);

  // Photoreal golden-hour Miami sunrise/sunset sky with backlit clouds & glowing sun disc
  studio.shaders.createVolumetricSky({
    timeOfDay: 17.6,
    cloudDensity: 0.46,
    starIntensity: 0.05,
    topColor: "#1b365d",
    horizonColor: "#fb923c",
    sunColor: "#fef08a",
  });

  // Curving beachfront coastal boulevard with textured asphalt, curbs & warm globe streetlamps
  const road = studio.worldCraft.createProceduralRoad({
    style: "coastal-boulevard",
    width: 17.5,
    length: 230,
    segments: 84,
    curveAmplitude: 10.5,
    accentHex: "#fbbf24",
    includeLamps: true,
  });

  // Sparkling Gerstner Atlantic surf with micro-ripples & golden sun-glitter path
  studio.shaders.createShaderWater({
    size: 360,
    waterLevel: -1.15,
    deepColor: "#0c4a6e",
    shallowColor: "#14b8a6",
    foamColor: "#fff7ed",
    waveHeight: 0.36,
    waveSpeed: 1.35,
  });

  // Sculpted undulating beach sand shelf + wooden promenade boardwalk bordering the ocean
  const sandGeo = new THREE.PlaneGeometry(54, 280, 14, 32);
  sandGeo.rotateX(-Math.PI / 2);
  const sPos = sandGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sz = sPos.getZ(i);
    const shoreSlope = Math.max(0, (sx + 10) / 36);
    const dune = Math.sin(sz * 0.055 + sx * 0.12) * 0.32;
    sPos.setY(i, -0.25 - shoreSlope * 1.15 + dune * (1 - shoreSlope));
  }
  sandGeo.computeVertexNormals();
  const sand = new THREE.Mesh(
    sandGeo,
    new THREE.MeshStandardMaterial({
      map: studio.textures.sandstone(6, 26),
      color: "#e6c38c",
      roughness: 0.94,
    })
  );
  sand.position.set(27, 0, -82);
  sand.receiveShadow = true;
  scene.add(sand);

  // Inland terrazzo promenade plaza beneath the Art Deco hotels
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 280),
    new THREE.MeshStandardMaterial({
      map: studio.textures.stoneTile(8, 28),
      color: "#c8bfb2",
      roughness: 0.86,
    })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-34, -0.35, -82);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Helper: Miami Beach pastel lifeguard tower & striped beach umbrella for authentic coastal life
  function createLifeguardTower(accentHex) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#e7dfd3", roughness: 0.8 });
    const paint = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });
    const roofM = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.5 });
    for (const lx of [-0.95, 0.95]) {
      for (const lz of [-0.95, 0.95]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), wood);
        leg.position.set(lx, 1.25, lz);
        g.add(leg);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.6), wood);
    deck.position.y = 2.45;
    g.add(deck);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.75, 1.9), paint);
    cabin.position.y = 3.4;
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.85, 4), roofM);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.65;
    g.add(roof);
    return g;
  }

  function createBeachUmbrella(hex) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.7, roughness: 0.3 })
    );
    pole.position.y = 1.2;
    g.add(pole);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75 })
    );
    canopy.position.y = 2.3;
    g.add(canopy);
    return g;
  }

  // Authentic Ocean Drive Art Deco hotel row on the left + serrated palms + beach lifeguard towers & umbrellas on the right
  const decoPalettes = [
    ["#f6efe4", "#fb7185"],
    ["#fdf2df", "#14b8a6"],
    ["#e8f3f8", "#f472b6"],
    ["#f9ebe4", "#38bdf8"],
  ];
  const roadsideProps = [];
  for (let i = 0; i < 14; i++) {
    const zBase = -14 - i * 16.5;
    const pal = decoPalettes[i % decoPalettes.length];
    const tower = studio.prefabs.createArtDecoTower(pal[0], pal[1]);
    tower.scale.setScalar(0.95 + (i % 3) * 0.18);
    scene.add(tower);
    roadsideProps.push({ mesh: tower, relZ: zBase, side: -1, offset: 18.8 + (i % 2) * 2.4, yOff: -0.25, rotY: Math.PI * 0.5 });

    const palmL = studio.prefabs.createPalmTree("#2d8a4e", "#78533a");
    const palmR = studio.prefabs.createPalmTree("#247a43", "#704d36");
    palmL.scale.setScalar(0.95 + (i % 3) * 0.14);
    palmR.scale.setScalar(1.0 + ((i + 1) % 3) * 0.14);
    scene.add(palmL, palmR);
    roadsideProps.push({ mesh: palmL, relZ: zBase - 3.5, side: -1, offset: 10.9, yOff: -0.1, rotY: i * 1.1 });
    roadsideProps.push({ mesh: palmR, relZ: zBase - 8.5, side: 1, offset: 11.2, yOff: -0.2, rotY: i * 1.7 + 1.2 });

    if (i % 3 === 0) {
      const lg = createLifeguardTower(pal[1]);
      scene.add(lg);
      roadsideProps.push({ mesh: lg, relZ: zBase - 5, side: 1, offset: 22.5, yOff: -0.75, rotY: -Math.PI * 0.45 });
    } else {
      const umb = createBeachUmbrella(pal[1]);
      scene.add(umb);
      roadsideProps.push({ mesh: umb, relZ: zBase - 2, side: 1, offset: 17.5 + (i % 3) * 2.5, yOff: -0.65, rotY: i });
    }
  }

  // World-authentic Overhead Boulevard Speed-Trap Gantries (replacing tacky sci-fi hoops!)
  const gantries = [];
  const gantrySteel = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.85, roughness: 0.25 });
  const signMat = new THREE.MeshStandardMaterial({
    color: "#0f766e",
    emissive: "#14b8a6",
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  for (let i = 0; i < 3; i++) {
    const gg = new THREE.Group();
    for (const sx of [-9.4, 9.4]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.2, 10), gantrySteel);
      leg.position.set(sx, 4.1, 0);
      gg.add(leg);
    }
    const span = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.55, 0.55), gantrySteel);
    span.position.y = 7.9;
    gg.add(span);
    const board = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 0.35), signMat);
    board.position.set(0, 7.9, 0.3);
    gg.add(board);
    scene.add(gg);
    gantries.push({ mesh: gg, relZ: -64 - i * 76, cleared: false });
  }

  // Sculpted Hero Grand Tourer + Subtle Exhaust Nitro Trails
  const hero = studio.prefabs.createSportsCar(blueprint.accentColor || "#fb7185", blueprint.secondaryColor || "#f8fafc");
  const heroWheels = hero.getObjectByName("wheels");
  const heroShadow = studio.createContactShadow(2.0);
  scene.add(hero, heroShadow);

  const trailL = studio.vfx.createMotionTrail({ maxPoints: 18, width: 0.16, color: "#fb923c", opacity: 0.55 });
  const trailR = studio.vfx.createMotionTrail({ maxPoints: 18, width: 0.16, color: "#fb923c", opacity: 0.55 });

  // Sculpted Ocean Drive Traffic Pack (realistic coastal luxury colors)
  const trafficColors = [
    ["#f8fafc", "#0f172a"],
    ["#0284c7", "#f8fafc"],
    ["#eab308", "#18181b"],
    ["#1e293b", "#fb7185"],
    ["#0f766e", "#fef3c7"],
  ];
  const trafficEntries = trafficColors.map((pair, idx) => {
    const mesh = studio.prefabs.createSportsCar(pair[0], pair[1]);
    scene.add(mesh);
    return {
      mesh,
      laneOffset: (idx % 2 === 0 ? -1 : 1) * (2.6 + (idx % 3) * 1.45),
      baseSpeed: 27 + idx * 3.2,
      zStart: -34 - idx * 42,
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
  const vAttract = new THREE.Vector3(0, 2.2, -16);

  let laneX = 0;
  let laneVel = 0;
  let speed = 42;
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
  let pitchTilt = 0;

  function resetRun() {
    laneX = 0;
    laneVel = 0;
    speed = 42;
    scrollZ = 0;
    energy = 100;
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    comboTimer = 0;
    invuln = 0;
    bodyRoll = 0;
    pitchTilt = 0;
    trafficAI.reset();
    trafficEntries.forEach((e) => { e.nearMissCd = 0; });
    trailL.clear();
    trailR.clear();
    gantries.forEach((g, i) => {
      g.relZ = -64 - i * 76;
      g.cleared = false;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(Math.round(speed * 4.8));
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
        : Math.sin(elapsed * 0.72) * 0.44;
      const throttle = isPlaying
        ? Math.abs(analogY) > 0.05
          ? analogY
          : (input.up ? 1 : 0) - (input.down ? 1 : 0)
        : 0.35;

      const drifting = isPlaying && input.special && Math.abs(steer) > 0.14;
      const boosting = isPlaying && input.action && energy > 6;

      if (boosting) {
        energy = Math.max(0, energy - step * 32);
        if (input.actionPressed) {
          studio.audio.play("boost");
          studio.postFx.pulseChromatic(0.007);
        }
      } else {
        energy = Math.min(100, energy + step * (drifting ? 30 : 12));
      }

      const targetSpd = boosting ? 74 : Math.max(26, 44 + throttle * 12 + Math.min(18, wave * 2.0));
      const prevSpd = speed;
      speed = THREE.MathUtils.damp(speed, targetSpd, 4.0, step);
      scrollZ -= speed * step;
      road.update(scrollZ);

      const lateralGain = drifting ? 23.5 : 18.0;
      laneVel = THREE.MathUtils.damp(laneVel, steer * lateralGain, drifting ? 6.2 : 9.8, step);
      laneX = THREE.MathUtils.clamp(laneX + laneVel * step, -6.8, 6.8);

      const roadX = road.curveX(0);
      const roadY = road.elevationY(0);
      const roadYaw = road.tangentAngle(0);
      const targetRoll = -steer * (drifting ? 0.14 : 0.08);
      bodyRoll = THREE.MathUtils.damp(bodyRoll, targetRoll, 9.0, step);
      pitchTilt = THREE.MathUtils.damp(pitchTilt, THREE.MathUtils.clamp((speed - prevSpd) * 0.25, -0.05, 0.05), 8, step);

      hero.position.set(roadX + laneX, roadY + 0.04, 0);
      hero.rotation.set(pitchTilt, roadYaw - steer * (drifting ? 0.24 : 0.11), bodyRoll);
      heroShadow.position.set(hero.position.x, roadY + 0.03, 0);
      if (heroWheels) {
        for (let wi = 0; wi < heroWheels.children.length; wi++) {
          heroWheels.children[wi].rotation.x -= speed * step * 1.1;
        }
      }
      if (invuln > 0) {
        invuln = Math.max(0, invuln - step);
        hero.visible = Math.floor(invuln * 18) % 2 === 0;
      } else {
        hero.visible = true;
      }

      // Twin warm exhaust ribbons during boost or drift
      vTrailL.set(-0.56, 0.34, 2.38).applyEuler(hero.rotation).add(hero.position);
      vTrailR.set(0.56, 0.34, 2.38).applyEuler(hero.rotation).add(hero.position);
      trailL.push(vTrailL);
      trailR.push(vTrailR);

      // Stream Art Deco hotels, palms, lifeguard towers & beach umbrellas along the curving boulevard
      for (const p of roadsideProps) {
        p.relZ += speed * step;
        if (p.relZ > 28) p.relZ -= 231;
        const cx = road.curveX(p.relZ);
        const cy = road.elevationY(p.relZ);
        const yaw = road.tangentAngle(p.relZ);
        p.mesh.position.set(cx + p.side * p.offset, cy + p.yOff, p.relZ);
        p.mesh.rotation.y = yaw + p.rotY;
      }

      // Stream Ocean Drive traffic & award adrenaline Near-Miss Slipstream combos!
      trafficAI.update(step, speed * 0.86);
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
            studio.cameraRig.shake(0.75);
            studio.audio.play("hit");
            studio.hitStop(0.055);
            studio.particles.burst(hero.position, "#fb7185", 22, 8);
            hud.setLives(lives);
            hud.setCombo(1);
            hud.toast("Fender Scrape!", 900);
            if (lives <= 0) {
              hud.gameOver("Ocean Drive run ended");
              return;
            }
          } else if (dx >= 1.95 && dx < 3.6 && dz < 2.2 && entry.nearMissCd <= 0) {
            entry.nearMissCd = 1.8;
            combo = Math.min(12, combo + 1);
            comboTimer = 4.5;
            energy = Math.min(100, energy + 18);
            score += 220 * combo;
            studio.audio.play("pickup");
            studio.postFx.pulseChromatic(0.005);
            hud.setCombo(combo);
            hud.toast("Near Miss x" + combo + "!", 800);
          }
        }
      }

      // Overhead Speed-Trap Gantries
      for (const g of gantries) {
        g.relZ += speed * step;
        if (g.relZ > 24) {
          g.relZ -= 228;
          g.cleared = false;
        }
        const gx = road.curveX(g.relZ);
        const gy = road.elevationY(g.relZ);
        g.mesh.position.set(gx, gy, g.relZ);
        g.mesh.rotation.y = road.tangentAngle(g.relZ);
        if (isPlaying && !g.cleared && g.relZ > -1.5 && g.relZ < 2.5) {
          g.cleared = true;
          const kmh = Math.round(speed * 4.8);
          score += kmh * combo;
          energy = Math.min(100, energy + 24);
          studio.audio.play("wave");
          hud.toast("Speed Trap · " + kmh + " km/h", 950);
        }
      }

      if (isPlaying) {
        score += step * speed * 1.4 * combo;
        wave = Math.max(1, 1 + Math.floor(score / 4200));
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
        hud.setSpeed(Math.round(speed * 4.8));
        studio.audio.setEngineRpm(THREE.MathUtils.clamp((speed - 20) / 56, 0.08, 1), boosting);

        vHeroPos.copy(hero.position);
        vCamOff.set(-Math.sin(roadYaw) * 0.6, 2.85, 7.4);
        vCamLook.set(-laneX * 0.45, 1.35, -18);
        studio.cameraRig.follow(vHeroPos, vCamOff, vCamLook, step, 8.5, -steer * 0.055);
        studio.cameraRig.setFov(boosting ? 71 : 61 + (speed - 38) * 0.16, step);
      } else {
        studio.audio.setEngineRpm(0, false);
        vAttract.set(roadX, roadY + 2.0, -14);
        studio.cameraRig.orbitAttract(vAttract, 15.5, 4.8, 0.24, elapsed);
      }
    },
    reset() {
      resetRun();
    },
  };
}`;
