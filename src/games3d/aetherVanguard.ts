import type { Game3DBlueprint } from "../engine3d/types";

export const AETHER_VANGUARD_BLUEPRINT: Game3DBlueprint = {
  title: "Aether Vanguard",
  tagline: "Pilot a delta-wing starfighter through an orbital trench assault",
  genre: "shooter",
  lighting: "deep-orbital",
  creator: "ThreeForge Studio",
  heroName: "VX-44 Interceptor",
  heroSpec:
    "Metallic silver delta-wing starfighter with twin wingtip plasma cannons, dark titanium fins, glass cockpit, and cyan afterburners",
  worldSpec:
    "Illuminated orbital megastructure canyon with glowing grid trench floor, monolith flank towers, drifting crystal asteroids, and starlit horizon",
  enemies: [
    {
      name: "Viper Drone",
      visual: "Spinning obsidian gyro-interceptor with glowing amber core",
      behavior: "Swoops in formation waves and fires red plasma bolts down the trench",
    },
    {
      name: "Dreadnought Core",
      visual: "Heavy multi-ring armored sentinel taking 4 hits",
      behavior: "Hovers in center lane firing tri-spread volleys for high bounty",
    },
  ],
  collectible: "Plasma Overcharge Cells",
  signatureMechanic: "Shift: Orbital Nova Shockwave clears enemy fire · Space: Twin Plasma Cannons",
  controlsSummary: "WASD / Arrows to maneuver · Space or Click to fire · Shift for Nova Pulse",
  objective: "Intercept enemy formations, protect your hull, and rack up aerial destruction combos",
  accentColor: "#38bdf8",
  secondaryColor: "#f97316",
};

export const AETHER_VANGUARD_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "deep-orbital");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  // Orbital trench floor
  const gridTex = studio.textures.gridFloor(accent, "#0c1324", 18, 28);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 320),
    new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.48, metalness: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -3.5, -100);
  floor.receiveShadow = true;
  scene.add(floor);

  // Flanking orbital monolith structures
  const towerMat = studio.materials.metal("#1e293b", 0.36, 0.78);
  const beaconMat = studio.materials.emissive(accent, 1.8);
  const towers = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const h = 10 + (i % 4) * 5;
    const grp = new THREE.Group();
    const col = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, 4.2), towerMat);
    col.position.y = h * 0.5;
    grp.add(col);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.35, h * 0.8, 0.35), beaconMat);
    strip.position.set(-side * 2.1, h * 0.5, 0);
    grp.add(strip);
    grp.position.set(side * (16 + (i % 3) * 5), -3.5, 16 - i * 11);
    scene.add(grp);
    towers.push(grp);
  }

  // Hero Starfighter
  const player = studio.prefabs.createStarfighter("#e2e8f0", accent);
  player.position.set(0, 1.5, 0);
  scene.add(player);

  // Projectiles
  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.6, 8);
  boltGeo.rotateX(Math.PI / 2);
  const playerBoltMat = studio.materials.emissive(accent, 2.4);
  const enemyBoltMat = studio.materials.emissive(secondary, 2.2);

  const playerBolts = [];
  const enemyBolts = [];
  const enemies = [];
  const cells = [];

  for (let i = 0; i < 10; i++) {
    const isHeavy = i % 4 === 0;
    const mesh = studio.prefabs.createGuardianDrone(
      isHeavy ? "#f97316" : "#ef4444",
      isHeavy ? "#38bdf8" : "#fbbf24"
    );
    if (isHeavy) mesh.scale.setScalar(1.42);
    mesh.position.set((i % 5 - 2) * 4.2, 1.4 + (i % 3) * 1.4, -45 - i * 18);
    scene.add(mesh);
    enemies.push({
      mesh,
      hp: isHeavy ? 3 : 1,
      maxHp: isHeavy ? 3 : 1,
      heavy: isHeavy,
      phase: i * 1.1,
      fireCd: 1.4 + (i % 4) * 0.6,
    });
  }

  for (let i = 0; i < 4; i++) {
    const cell = studio.prefabs.createCollectibleShard(accent);
    cell.position.set((i - 1.5) * 4.5, 1.2, -55 - i * 35);
    scene.add(cell);
    cells.push(cell);
  }

  const _camOffset = new THREE.Vector3(0, 5.2, 12.2);
  const _camLook = new THREE.Vector3(0, 1.4, -18);
  const _attractCenter = new THREE.Vector3(0, 1.6, -2);
  const _fxPos = new THREE.Vector3();

  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let energy = 100;
  let fireCooldown = 0;
  let invuln = 0;
  let px = 0;
  let py = 1.6;
  let vx = 0;
  let vy = 0;

  function spawnPlayerVolley() {
    for (const side of [-1.85, 1.85]) {
      const m = new THREE.Mesh(boltGeo, playerBoltMat);
      m.position.set(px + side, py + 0.55, -1.2);
      scene.add(m);
      playerBolts.push(m);
    }
    studio.audio.play("shoot");
  }

  function spawnEnemyBolt(origin) {
    const m = new THREE.Mesh(boltGeo, enemyBoltMat);
    m.position.copy(origin);
    scene.add(m);
    enemyBolts.push(m);
  }

  function respawnEnemy(e, zBase) {
    e.hp = e.heavy ? 3 + Math.floor(wave / 3) : 1;
    e.maxHp = e.hp;
    e.fireCd = 1.2 + Math.random() * 1.4;
    e.mesh.position.set((Math.random() - 0.5) * 18, 0.8 + Math.random() * 4.2, zBase - Math.random() * 35);
  }

  function clearProjectiles() {
    for (const b of playerBolts) scene.remove(b);
    for (const b of enemyBolts) scene.remove(b);
    playerBolts.length = 0;
    enemyBolts.length = 0;
  }

  function reset() {
    clearProjectiles();
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    energy = 100;
    invuln = 0;
    px = 0;
    py = 1.6;
    vx = 0;
    vy = 0;
    player.position.set(0, 1.6, 0);
    enemies.forEach((e, i) => respawnEnemy(e, -45 - i * 16));
    studio.particles.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }

  function update(dt, input, mode) {
    const step = Math.min(dt, 0.05);
    elapsed += step;

    gridTex.offset.y += step * 2.4;
    for (const t of towers) {
      t.position.z += 36 * step;
      if (t.position.z > 24) t.position.z -= 264;
    }

    if (invuln > 0) invuln = Math.max(0, invuln - step);
    if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - step);
    energy = Math.min(100, energy + 11 * step);

    // Nova Pulse special
    if (mode === "playing" && input.specialPressed && energy >= 60) {
      energy -= 60;
      studio.audio.play("shield");
      studio.particles.ring(player.position, accent, 14);
      studio.cameraRig.shake(0.5);
      hud.toast("Orbital Nova Pulse");
      for (const b of enemyBolts) scene.remove(b);
      enemyBolts.length = 0;
      for (const e of enemies) {
        if (e.mesh.position.z > -46 && e.mesh.position.z < 5) {
          studio.particles.burst(e.mesh.position, secondary, 18, 10);
          score += 100;
          respawnEnemy(e, -110);
        }
      }
      hud.setScore(score);
    }

    // Flight control
    let dx = 0;
    let dy = 0;
    if (mode === "playing") {
      if (input.left) dx -= 1;
      if (input.right) dx += 1;
      if (input.up) dy += 1;
      if (input.down) dy -= 1;
      if (input.action && fireCooldown <= 0) {
        fireCooldown = 0.16;
        spawnPlayerVolley();
      }
    } else if (mode === "attract") {
      dx = Math.cos(elapsed * 0.9) * 0.7;
      dy = Math.sin(elapsed * 1.3) * 0.4;
      if (fireCooldown <= 0) {
        fireCooldown = 0.45;
        spawnPlayerVolley();
      }
    }

    vx = THREE.MathUtils.damp(vx, dx * 18, 9, step);
    vy = THREE.MathUtils.damp(vy, dy * 11, 9, step);
    px = THREE.MathUtils.clamp(px + vx * step, -9.8, 9.8);
    py = THREE.MathUtils.clamp(py + vy * step, 0.2, 6.4);

    player.position.set(px, py, 0);
    player.rotation.z = THREE.MathUtils.damp(player.rotation.z, -vx * 0.042, 10, step);
    player.rotation.x = THREE.MathUtils.damp(player.rotation.x, vy * 0.032, 10, step);
    player.visible = invuln <= 0 || Math.floor(elapsed * 18) % 2 === 0;

    // Player bolts
    for (let i = playerBolts.length - 1; i >= 0; i--) {
      const b = playerBolts[i];
      b.position.z -= 95 * step;
      if (b.position.z < -115) {
        scene.remove(b);
        playerBolts.splice(i, 1);
      }
    }

    // Enemy bolts
    for (let i = enemyBolts.length - 1; i >= 0; i--) {
      const b = enemyBolts[i];
      b.position.z += (34 + wave * 2.5) * step;
      if (
        mode === "playing" &&
        invuln <= 0 &&
        Math.abs(b.position.z) < 1.6 &&
        Math.hypot(b.position.x - px, b.position.y - (py + 0.6)) < 1.65
      ) {
        scene.remove(b);
        enemyBolts.splice(i, 1);
        lives -= 1;
        combo = 1;
        invuln = 1.5;
        studio.audio.play("hit");
        studio.cameraRig.shake(0.75);
        studio.particles.burst(player.position, "#ef4444", 18, 9);
        hud.setLives(lives);
        hud.setCombo(1);
        if (lives <= 0) {
          studio.audio.play("gameover");
          hud.gameOver("Interceptor destroyed in orbital trench");
        }
        continue;
      }
      if (b.position.z > 18) {
        scene.remove(b);
        enemyBolts.splice(i, 1);
      }
    }

    // Enemies
    const enemySpeed = 19 + wave * 2.4;
    for (const e of enemies) {
      e.mesh.position.z += enemySpeed * step;
      e.mesh.position.x += Math.sin(elapsed * 2.2 + e.phase) * 4.5 * step;
      e.mesh.position.x = THREE.MathUtils.clamp(e.mesh.position.x, -10, 10);
      const gyro = e.mesh.getObjectByName("gyro");
      if (gyro) gyro.rotation.z += step * 4;

      if (mode === "playing" && e.mesh.position.z > -72 && e.mesh.position.z < -12) {
        e.fireCd -= step;
        if (e.fireCd <= 0) {
          e.fireCd = Math.max(0.95, 2.5 - wave * 0.14);
          _fxPos.copy(e.mesh.position).add(new THREE.Vector3(0, 0.9, 1));
          spawnEnemyBolt(_fxPos);
        }
      }

      // Check player bolts hitting enemy
      const hitR = e.heavy ? 2.25 : 1.55;
      for (let bi = playerBolts.length - 1; bi >= 0; bi--) {
        const b = playerBolts[bi];
        if (
          Math.abs(b.position.z - e.mesh.position.z) < 2.2 &&
          Math.hypot(b.position.x - e.mesh.position.x, b.position.y - (e.mesh.position.y + 0.9)) < hitR
        ) {
          scene.remove(b);
          playerBolts.splice(bi, 1);
          e.hp -= 1;
          studio.particles.burst(e.mesh.position, secondary, 12, 8);
          if (e.hp <= 0) {
            studio.particles.burst(e.mesh.position, "#fbbf24", 24, 12);
            studio.particles.ring(e.mesh.position, secondary, 4.0);
            if (mode === "playing") {
              studio.audio.play("explosion");
              combo = Math.min(10, combo + 1);
              score += (e.heavy ? 240 : 100) * combo;
              energy = Math.min(100, energy + 10);
              hud.setScore(score);
              hud.setCombo(combo);
            }
            respawnEnemy(e, -98);
          }
          break;
        }
      }

      // Collision with player hull
      if (
        mode === "playing" &&
        invuln <= 0 &&
        Math.abs(e.mesh.position.z) < 2.2 &&
        Math.hypot(e.mesh.position.x - px, e.mesh.position.y - py) < 2.1
      ) {
        lives -= 1;
        combo = 1;
        invuln = 1.6;
        studio.audio.play("hit");
        studio.cameraRig.shake(0.8);
        studio.particles.burst(player.position, "#ef4444", 22, 10);
        respawnEnemy(e, -100);
        hud.setLives(lives);
        hud.setCombo(1);
        if (lives <= 0) {
          studio.audio.play("gameover");
          hud.gameOver("Hull breached by interceptor squadron");
        }
      }

      if (e.mesh.position.z > 16) {
        respawnEnemy(e, -96);
      }
    }

    // Power cells
    for (const c of cells) {
      c.position.z += 24 * step;
      c.rotation.y += step * 3;
      if (
        Math.abs(c.position.z) < 2.1 &&
        Math.hypot(c.position.x - px, c.position.y - py) < 2.2
      ) {
        studio.particles.burst(c.position, accent, 16, 9);
        if (mode === "playing") {
          studio.audio.play("coin");
          energy = Math.min(100, energy + 35);
          score += 150;
          hud.setScore(score);
          hud.toast("Overcharge Cell +35% Nova");
        }
        c.position.set((Math.random() - 0.5) * 16, 0.8 + Math.random() * 4.2, -110);
      }
      if (c.position.z > 18) {
        c.position.set((Math.random() - 0.5) * 16, 0.8 + Math.random() * 4.2, -105);
      }
    }

    if (mode === "playing") {
      const nextWave = 1 + Math.floor(score / 1200);
      if (nextWave > wave) {
        wave = nextWave;
        hud.setWave(wave);
        hud.toast("Wave " + wave + " Incoming");
        studio.audio.play("win");
      }
      hud.setEnergy(energy);
    }

    studio.particles.update(step);

    if (mode === "attract") {
      _attractCenter.set(px * 0.4, 2.0, -4);
      studio.cameraRig.orbitAttract(_attractCenter, 12.5, 5.2, 0.28, elapsed);
    } else {
      studio.cameraRig.follow(player.position, _camOffset, _camLook, step, 6.5, -vx * 0.004);
    }
  }

  return { update, reset, dispose() {} };
}`;
