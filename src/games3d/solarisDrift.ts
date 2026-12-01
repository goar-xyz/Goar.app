import type { Game3DBlueprint } from "../engine3d/types";

export const SOLARIS_DRIFT_BLUEPRINT: Game3DBlueprint = {
  title: "Solaris Drift",
  tagline: "Thread sunlit canyon arches at supersonic anti-gravity speeds",
  genre: "racer",
  lighting: "golden-dusk",
  creator: "ThreeForge Studio",
  heroName: "Valkyrie S-9",
  heroSpec:
    "Clearcoat amber-gold anti-gravity hover-racer with twin forward nacelles, tinted cockpit canopy, chrome intakes, and glowing cyan ion thrusters",
  worldSpec:
    "Endless sunset sandstone canyon highway lined with sculpted desert mesas, illuminated checkpoint arches, and horizon-faded mesa ridges",
  enemies: [
    {
      name: "Traffic Hauler",
      visual: "Armored obsidian hover-drone with amber hazard ring",
      behavior: "Cruises lanes ahead and forces high-speed chicane dodges",
    },
    {
      name: "Pylon Barrier",
      visual: "Twin metallic roadblock pylons with pulsing crimson beam",
      behavior: "Spans two lanes in higher waves, requiring precision lane weaving or phase shield",
    },
  ],
  collectible: "Solar Core Shards",
  signatureMechanic: "Shift: Phase Shield absorbs impact · Space: Ion Turbo Boost with FOV kick",
  controlsSummary: "A / D or Arrows to steer · Space / W for Turbo Boost · Shift for Phase Shield",
  objective: "Thread energy gates, collect solar shards, and push your speed multiplier to the limit",
  accentColor: "#f59e0b",
  secondaryColor: "#38bdf8",
};

export const SOLARIS_DRIFT_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "golden-dusk");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  // Endless desert floor extending to horizon fog
  const desertTex = studio.textures.sandstone(24, 24);
  const desertFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 420),
    new THREE.MeshStandardMaterial({ map: desertTex, roughness: 0.92, metalness: 0.04 })
  );
  desertFloor.rotation.x = -Math.PI / 2;
  desertFloor.position.set(0, -0.05, -80);
  desertFloor.receiveShadow = true;
  scene.add(desertFloor);

  // Elevated anti-gravity highway deck with scrolling asphalt texture
  const roadTex = studio.textures.asphalt(1, 14);
  const roadWidth = 17;
  const roadLen = 260;
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(roadWidth, roadLen),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.56, metalness: 0.12 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, -90);
  road.receiveShadow = true;
  scene.add(road);

  // Brushed titanium highway curbs with accent guide rails
  const railMat = studio.materials.metal("#2d3544", 0.35, 0.78);
  const glowRailMat = studio.materials.emissive(accent, 1.45);
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, roadLen), railMat);
    curb.position.set(side * (roadWidth * 0.5 + 0.32), 0.21, -90);
    curb.receiveShadow = true;
    scene.add(curb);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, roadLen), glowRailMat);
    rail.position.set(side * (roadWidth * 0.5 + 0.05), 0.46, -90);
    scene.add(rail);
  }

  // Natural sandstone canyon mesas flanking the highway (scrolling scenic perimeter)
  const mesaMat = new THREE.MeshStandardMaterial({
    map: studio.textures.sandstone(3, 2),
    color: "#b06844",
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });
  const mesas = [];
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const h = 8 + (i % 5) * 5.2;
    const rTop = 3.2 + (i % 4) * 1.4;
    const rBot = rTop + 3.8;
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 7), mesaMat);
    mesa.position.set(
      side * (16 + (i % 4) * 9.5),
      h * 0.5 - 0.5,
      20 - i * 10
    );
    mesa.rotation.y = i * 1.1;
    mesa.castShadow = true;
    mesa.receiveShadow = true;
    scene.add(mesa);
    mesas.push(mesa);
  }

  // Hero composite hover-racer
  const player = studio.prefabs.createHoverRacer(accent, secondary);
  const playerShadow = studio.createContactShadow(1.65);
  player.add(playerShadow);

  // Energy shield sphere around hero
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 20, 14),
    new THREE.MeshBasicMaterial({
      color: secondary,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
    })
  );
  shieldMesh.position.y = 0.72;
  player.add(shieldMesh);
  scene.add(player);

  // Pooled road entities: obstacles, shards, energy gates
  const lanes = [-5.6, -1.9, 1.9, 5.6];
  const obstacles = [];
  const shards = [];
  const gates = [];

  for (let i = 0; i < 10; i++) {
    const drone = studio.prefabs.createGuardianDrone("#ef4444", "#f97316");
    drone.add(studio.createContactShadow(1.2));
    drone.position.set(lanes[i % lanes.length], 0, -45 - i * 24);
    scene.add(drone);
    obstacles.push({ mesh: drone, hit: false, phase: i * 1.3 });
  }

  for (let i = 0; i < 12; i++) {
    const shard = studio.prefabs.createCollectibleShard(secondary);
    shard.position.set(lanes[(i * 3) % lanes.length], 0.1, -30 - i * 18);
    scene.add(shard);
    shards.push({ mesh: shard, collected: false });
  }

  for (let i = 0; i < 3; i++) {
    const gate = studio.prefabs.createEnergyGate(accent);
    gate.position.set(0, 0, -75 - i * 78);
    scene.add(gate);
    gates.push({ mesh: gate, passed: false });
  }

  // Pre-allocated vectors (zero GC in loop)
  const _camOffset = new THREE.Vector3(0, 4.4, 9.2);
  const _camLook = new THREE.Vector3(0, 1.2, -14);
  const _attractCenter = new THREE.Vector3(0, 1.1, 0);
  const _fxPos = new THREE.Vector3();

  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let energy = 100;
  let invulnTimer = 0;
  let shieldTimer = 0;
  let playerX = 0;
  let playerVx = 0;
  let speed = 42;
  let distAcc = 0;

  function respawnObstacle(o, minZ) {
    o.hit = false;
    o.mesh.visible = true;
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    o.mesh.position.set(lane, 0, minZ - 18 - Math.random() * 26);
  }

  function respawnShard(s, minZ) {
    s.collected = false;
    s.mesh.visible = true;
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    s.mesh.position.set(lane, 0.1, minZ - 14 - Math.random() * 22);
  }

  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    energy = 100;
    invulnTimer = 0;
    shieldTimer = 0;
    playerX = 0;
    playerVx = 0;
    speed = 42;
    distAcc = 0;
    player.position.set(0, 0, 0);
    player.rotation.set(0, 0, 0);
    obstacles.forEach((o, i) => {
      o.hit = false;
      o.mesh.visible = true;
      o.mesh.position.set(lanes[i % lanes.length], 0, -50 - i * 24);
    });
    shards.forEach((s, i) => {
      s.collected = false;
      s.mesh.visible = true;
      s.mesh.position.set(lanes[(i + 1) % lanes.length], 0.1, -34 - i * 19);
    });
    gates.forEach((g, i) => {
      g.passed = false;
      g.mesh.position.set(0, 0, -80 - i * 80);
    });
    studio.particles.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(180);
  }

  function update(dt, input, mode) {
    const step = Math.min(dt, 0.05);
    elapsed += step;

    const boosting = mode === "playing" && (input.action || input.up) && energy > 8;
    const braking = mode === "playing" && input.down;

    if (mode === "playing" && input.specialPressed && energy >= 45 && shieldTimer <= 0) {
      energy = Math.max(0, energy - 45);
      shieldTimer = 3.2;
      studio.audio.play("shield");
      studio.particles.ring(player.position, secondary, 4.5);
      hud.toast("Phase Shield Active");
    }

    if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - step);
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - step);

    const baseSpeed = 42 + (wave - 1) * 6.5;
    const targetSpeed =
      mode === "gameover"
        ? 6
        : boosting
        ? baseSpeed + 26
        : braking
        ? Math.max(24, baseSpeed - 14)
        : baseSpeed;

    speed = THREE.MathUtils.damp(speed, targetSpeed, 5, step);
    if (boosting) {
      energy = Math.max(0, energy - 26 * step);
    } else if (mode === "playing") {
      energy = Math.min(100, energy + 15 * step);
    }

    // Steering (autopilot weave during attract mode)
    let steerDir = 0;
    if (mode === "playing") {
      if (input.left) steerDir -= 1;
      if (input.right) steerDir += 1;
    } else if (mode === "attract") {
      let desiredX = Math.sin(elapsed * 0.75) * 4.5;
      for (const o of obstacles) {
        if (o.mesh.position.z > -32 && o.mesh.position.z < 2) {
          if (Math.abs(o.mesh.position.x - playerX) < 2.6) {
            desiredX = o.mesh.position.x > 0 ? -4.8 : 4.8;
          }
        }
      }
      steerDir = THREE.MathUtils.clamp((desiredX - playerX) * 0.45, -1, 1);
    }

    const targetVx = steerDir * 19.5;
    playerVx = THREE.MathUtils.damp(playerVx, targetVx, 11, step);
    playerX = THREE.MathUtils.clamp(playerX + playerVx * step, -6.9, 6.9);

    player.position.x = playerX;
    player.position.y = 0.22 + Math.sin(elapsed * 5.2) * 0.08;
    player.rotation.z = THREE.MathUtils.damp(player.rotation.z, -playerVx * 0.028, 10, step);
    player.rotation.y = THREE.MathUtils.damp(player.rotation.y, -playerVx * 0.012, 10, step);

    // Thruster scale pulse
    player.traverse((child) => {
      if (child.name === "thruster") {
        child.scale.z = boosting ? 1.85 + Math.sin(elapsed * 40) * 0.3 : 1.0 + Math.sin(elapsed * 20) * 0.12;
      }
    });

    // Shield visual
    shieldMesh.material.opacity = shieldTimer > 0 ? 0.35 + Math.sin(elapsed * 18) * 0.12 : 0;
    shieldMesh.rotation.y += step * 2.2;

    // Invulnerability blink
    player.visible = invulnTimer <= 0 || Math.floor(elapsed * 18) % 2 === 0;

    // Scroll textures and canyon mesas
    roadTex.offset.y += speed * step * 0.055;
    desertTex.offset.y += speed * step * 0.018;

    for (const mesa of mesas) {
      mesa.position.z += speed * step;
      if (mesa.position.z > 32) {
        mesa.position.z -= 280;
      }
    }

    // Update gates
    for (const g of gates) {
      g.mesh.position.z += speed * step;
      if (!g.passed && g.mesh.position.z > 0) {
        g.passed = true;
        if (mode === "playing") {
          score += 60 * combo;
          studio.audio.play("boost");
          studio.particles.ring(player.position, accent, 5.2);
          hud.setScore(score);
        }
      }
      if (g.mesh.position.z > 24) {
        g.passed = false;
        g.mesh.position.z -= 240;
      }
    }

    // Update collectible shards
    for (const s of shards) {
      s.mesh.position.z += speed * step;
      s.mesh.rotation.y += step * 2.6;
      if (!s.collected && Math.abs(s.mesh.position.z) < 2.1 && Math.abs(s.mesh.position.x - playerX) < 1.85) {
        s.collected = true;
        s.mesh.visible = false;
        _fxPos.copy(s.mesh.position).setY(1.0);
        studio.particles.burst(_fxPos, secondary, 14, 9);
        if (mode === "playing") {
          combo = Math.min(8, combo + 1);
          score += 50 * combo;
          energy = Math.min(100, energy + 14);
          studio.audio.play("coin");
          hud.setScore(score);
          hud.setCombo(combo);
        }
      }
      if (s.mesh.position.z > 20) {
        respawnShard(s, -195);
      }
    }

    // Update obstacle drones
    for (const o of obstacles) {
      o.mesh.position.z += (speed - 10) * step;
      o.mesh.position.y = Math.sin(elapsed * 4 + o.phase) * 0.16;
      const gyro = o.mesh.getObjectByName("gyro");
      if (gyro) gyro.rotation.z += step * 3.5;

      if (
        !o.hit &&
        mode === "playing" &&
        Math.abs(o.mesh.position.z) < 2.2 &&
        Math.abs(o.mesh.position.x - playerX) < 1.75
      ) {
        o.hit = true;
        o.mesh.visible = false;
        _fxPos.copy(o.mesh.position).setY(1.0);
        studio.particles.burst(_fxPos, "#ef4444", 24, 12);

        if (shieldTimer > 0) {
          score += 120;
          studio.audio.play("explosion");
          studio.cameraRig.shake(0.35);
          hud.setScore(score);
          hud.toast("Shield Shatter +120");
        } else if (invulnTimer <= 0) {
          lives -= 1;
          combo = 1;
          invulnTimer = 1.6;
          studio.audio.play("hit");
          studio.cameraRig.shake(0.75);
          hud.setLives(lives);
          hud.setCombo(1);
          if (lives <= 0) {
            studio.audio.play("gameover");
            hud.gameOver("Hull integrity depleted in Solaris Canyon");
          }
        }
      }
      if (o.mesh.position.z > 22) {
        respawnObstacle(o, -205);
      }
    }

    // Distance scoring & wave progression
    if (mode === "playing") {
      distAcc += speed * step * 0.35;
      if (distAcc >= 1) {
        const add = Math.floor(distAcc);
        distAcc -= add;
        score += add;
        hud.setScore(score);
      }
      const nextWave = 1 + Math.floor(score / 800);
      if (nextWave > wave) {
        wave = nextWave;
        hud.setWave(wave);
        hud.toast("Sector " + wave + " — Speed Surge");
        studio.audio.play("win");
      }
      hud.setSpeed(Math.round(speed * 5.2));
      hud.setEnergy(energy);
    }

    studio.particles.update(step);

    // Camera choreography
    if (mode === "attract") {
      _attractCenter.set(playerX * 0.4, 1.3, -2);
      studio.cameraRig.orbitAttract(_attractCenter, 10.5, 4.4, 0.34, elapsed);
      studio.cameraRig.setFov(58, step);
    } else {
      studio.cameraRig.follow(
        player.position,
        _camOffset,
        _camLook,
        step,
        7.5,
        -playerVx * 0.005
      );
      studio.cameraRig.setFov(boosting ? 72 : 60, step);
    }
  }

  return { update, reset, dispose() {} };
}`;
