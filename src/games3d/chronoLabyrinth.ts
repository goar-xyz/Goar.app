import type { Game3DBlueprint } from "../engine3d/types";

export const CHRONO_LABYRINTH_BLUEPRINT: Game3DBlueprint = {
  title: "Chrono Labyrinth",
  tagline: "Outmaneuver patrolling temple drones and claim every glowing core",
  genre: "maze",
  lighting: "alpine-twilight",
  creator: "ThreeForge Studio",
  heroName: "Chrono Runner",
  heroSpec:
    "Nimble twilight-blue articulated explorer with glowing amber visor, thruster pack, and phase-sprint aura",
  worldSpec:
    "Sculpted 3D architectural stone courtyard labyrinth with beveled monolith hedges, illuminated floor tiles, and surrounding alpine peaks",
  enemies: [
    {
      name: "Obsidian Warden",
      visual: "Hovering multi-fin sentinel drone with rotating crimson optic ring",
      behavior: "Patrols maze corridors and hunts nearby explorers unless overcharged",
    },
  ],
  collectible: "Chrono Energy Cores",
  signatureMechanic: "Overcharge Beacons turn wardens vulnerable · Shift: Phase Sprint",
  controlsSummary: "WASD / Arrows to navigate corridors · Shift for Phase Sprint",
  objective: "Clear all energy cores in the courtyard maze to advance to faster stages",
  accentColor: "#60a5fa",
  secondaryColor: "#fb923c",
};

export const CHRONO_LABYRINTH_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "alpine-twilight");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  // Maze layout (11x11 symmetric architectural courtyard)
  const GRID = [
    "###########",
    "#O...#...O#",
    "#.##.#.##.#",
    "#.........#",
    "#.##.#.##.#",
    "#....#....#",
    "#.###.###.#",
    "#.........#",
    "#.##.#.##.#",
    "#O.......O#",
    "###########",
  ];
  const CELL = 3.2;
  const ROWS = GRID.length;
  const COLS = GRID[0].length;
  const HALF_W = ((COLS - 1) * CELL) / 2;
  const HALF_H = ((ROWS - 1) * CELL) / 2;

  function gridToWorld(c, r) {
    return { x: c * CELL - HALF_W, z: r * CELL - HALF_H };
  }

  // Extended alpine courtyard terrain
  const floorTex = studio.textures.gridFloor(accent, "#162033", 14, 14);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.28 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Outer pine trees & crystal formations beyond courtyard
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rad = 28 + (i % 3) * 8;
    const prop = i % 3 === 0
      ? studio.prefabs.createCrystalCluster(accent)
      : studio.prefabs.createPineTree("#1f424f", "#3f3028");
    prop.scale.setScalar(1.6 + (i % 3) * 0.45);
    prop.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    scene.add(prop);
  }

  // Sculpted stone walls with glowing cap strips
  const wallTex = studio.textures.stoneTile(1, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.16 });
  const capMat = studio.materials.metal("#334155", 0.3, 0.78);
  const trimMat = studio.materials.emissive(accent, 0.9);
  const wallBoxes = [];

  const cores = [];
  const beacons = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = GRID[r][c];
      const pos = gridToWorld(c, r);
      if (ch === "#") {
        const grp = new THREE.Group();
        const block = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.16, 2.2, CELL - 0.16), wallMat);
        block.position.y = 1.1;
        block.castShadow = true;
        block.receiveShadow = true;
        grp.add(block);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.04, 0.22, CELL - 0.04), capMat);
        cap.position.y = 2.26;
        grp.add(cap);

        if ((r + c) % 3 === 0) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.5, 0.08, CELL - 0.5), trimMat);
          strip.position.y = 2.38;
          grp.add(strip);
        }
        grp.position.set(pos.x, 0, pos.z);
        scene.add(grp);
        wallBoxes.push({ x: pos.x, z: pos.z, half: CELL * 0.5 });
      } else if (ch === "O") {
        const b = studio.prefabs.createCrystalCluster(secondary);
        b.scale.setScalar(0.65);
        b.position.set(pos.x, 0, pos.z);
        scene.add(b);
        beacons.push({ mesh: b, x: pos.x, z: pos.z, collected: false });
      } else if (!(c === 5 && r === 7)) {
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          studio.materials.emissive(accent, 1.35)
        );
        core.position.set(pos.x, 0.85, pos.z);
        scene.add(core);
        cores.push({ mesh: core, x: pos.x, z: pos.z, collected: false });
      }
    }
  }

  // Hero Explorer
  const player = studio.prefabs.createExplorerBot(accent, secondary);
  player.add(studio.createContactShadow(0.85));
  scene.add(player);

  // Patrolling Warden Drones
  const spawns = [
    gridToWorld(1, 1),
    gridToWorld(9, 1),
    gridToWorld(5, 3),
  ];
  const wardens = spawns.map((sp, idx) => {
    const mesh = studio.prefabs.createGuardianDrone("#ef4444", secondary);
    mesh.add(studio.createContactShadow(1.0));
    mesh.position.set(sp.x, 0.1, sp.z);
    scene.add(mesh);
    return {
      mesh,
      x: sp.x,
      z: sp.z,
      dirX: idx % 2 === 0 ? 1 : -1,
      dirZ: 0,
      homeX: sp.x,
      homeZ: sp.z,
      respawnTimer: 0,
    };
  });

  const startPos = gridToWorld(5, 7);
  let px = startPos.x;
  let pz = startPos.z;
  let facing = 0;
  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let energy = 100;
  let invuln = 0;
  let overcharge = 0;

  const _camOffset = new THREE.Vector3(0, 15.5, 13.5);
  const _camLook = new THREE.Vector3(0, 0, -1.5);
  const _attractCenter = new THREE.Vector3(0, 1.2, 0);

  function collidesWall(nx, nz, radius) {
    for (const w of wallBoxes) {
      const dx = Math.abs(nx - w.x);
      const dz = Math.abs(nz - w.z);
      if (dx < w.half + radius && dz < w.half + radius) return true;
    }
    return false;
  }

  function resetItems() {
    cores.forEach((c) => { c.collected = false; c.mesh.visible = true; });
    beacons.forEach((b) => { b.collected = false; b.mesh.visible = true; });
  }

  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    energy = 100;
    invuln = 0;
    overcharge = 0;
    px = startPos.x;
    pz = startPos.z;
    resetItems();
    wardens.forEach((w) => {
      w.x = w.homeX;
      w.z = w.homeZ;
      w.respawnTimer = 0;
      w.mesh.visible = true;
    });
    studio.particles.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }

  const DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  function update(dt, input, mode) {
    const step = Math.min(dt, 0.05);
    elapsed += step;

    if (invuln > 0) invuln = Math.max(0, invuln - step);
    if (overcharge > 0) overcharge = Math.max(0, overcharge - step);

    const sprinting = mode === "playing" && input.special && energy > 6;
    if (sprinting) energy = Math.max(0, energy - 34 * step);
    else energy = Math.min(100, energy + 16 * step);

    let mx = 0;
    let mz = 0;
    if (mode === "playing") {
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.up) mz -= 1;
      if (input.down) mz += 1;
    } else if (mode === "attract") {
      mx = Math.cos(elapsed * 0.9);
      mz = Math.sin(elapsed * 0.65);
    }

    const mag = Math.hypot(mx, mz);
    if (mag > 0.01) {
      mx /= mag;
      mz /= mag;
      facing = Math.atan2(mx, mz);
      const spd = sprinting ? 12.2 : 7.8;
      const nx = px + mx * spd * step;
      const nz = pz + mz * spd * step;
      if (!collidesWall(nx, pz, 0.72)) px = nx;
      if (!collidesWall(px, nz, 0.72)) pz = nz;
    }

    player.position.set(px, 0, pz);
    player.rotation.y = THREE.MathUtils.damp(player.rotation.y, facing, 12, step);
    player.visible = invuln <= 0 || Math.floor(elapsed * 18) % 2 === 0;

    // Collectibles
    let remaining = 0;
    for (const c of cores) {
      if (c.collected) continue;
      remaining++;
      c.mesh.rotation.y += step * 2.4;
      c.mesh.position.y = 0.8 + Math.sin(elapsed * 3.5 + c.x) * 0.14;
      if (mode === "playing" && Math.hypot(px - c.x, pz - c.z) < 1.25) {
        c.collected = true;
        c.mesh.visible = false;
        score += 30;
        studio.audio.play("coin");
        studio.particles.burst(c.mesh.position, accent, 8, 6);
        hud.setScore(score);
      }
    }

    for (const b of beacons) {
      if (b.collected) continue;
      b.mesh.rotation.y += step * 1.8;
      if (mode === "playing" && Math.hypot(px - b.x, pz - b.z) < 1.55) {
        b.collected = true;
        b.mesh.visible = false;
        overcharge = 6.5;
        score += 120;
        studio.audio.play("shield");
        studio.particles.ring(b.mesh.position, secondary, 5.5);
        hud.setScore(score);
        hud.toast("Overcharge! Tag Wardens for +250");
      }
    }

    if (mode === "playing" && remaining === 0) {
      wave += 1;
      score += 400;
      studio.audio.play("win");
      hud.setScore(score);
      hud.setWave(wave);
      hud.toast("Courtyard Cleared! Stage " + wave);
      resetItems();
    }

    // Wardens AI
    const wSpeed = (4.2 + wave * 0.6) * (overcharge > 0 ? 0.72 : 1.0);
    for (const w of wardens) {
      if (w.respawnTimer > 0) {
        w.respawnTimer -= step;
        if (w.respawnTimer <= 0) {
          w.x = w.homeX;
          w.z = w.homeZ;
          w.mesh.visible = true;
        }
        continue;
      }

      const nx = w.x + w.dirX * wSpeed * step;
      const nz = w.z + w.dirZ * wSpeed * step;
      if (collidesWall(nx, nz, 0.78) || Math.random() < 0.015) {
        const valid = DIRS.filter(([dx, dz]) => !collidesWall(w.x + dx * 1.1, w.z + dz * 1.1, 0.78));
        if (valid.length > 0) {
          // Bias toward player when hunting, away when overcharged
          valid.sort((a, b) => {
            const da = Math.hypot(w.x + a[0] * 3 - px, w.z + a[1] * 3 - pz);
            const db = Math.hypot(w.x + b[0] * 3 - px, w.z + b[1] * 3 - pz);
            return overcharge > 0 ? db - da : da - db;
          });
          const pick = Math.random() < 0.65 ? valid[0] : valid[Math.floor(Math.random() * valid.length)];
          w.dirX = pick[0];
          w.dirZ = pick[1];
        }
      } else {
        w.x = nx;
        w.z = nz;
      }

      w.mesh.position.set(w.x, 0.1 + Math.sin(elapsed * 4 + w.homeX) * 0.12, w.z);
      w.mesh.scale.setScalar(overcharge > 0 ? 0.78 : 1.0);
      const gyro = w.mesh.getObjectByName("gyro");
      if (gyro) gyro.rotation.z += step * (overcharge > 0 ? 8 : 3.5);

      if (mode === "playing" && Math.hypot(w.x - px, w.z - pz) < 1.45) {
        if (overcharge > 0) {
          w.respawnTimer = 4.5;
          w.mesh.visible = false;
          score += 250;
          studio.audio.play("explosion");
          studio.particles.burst(w.mesh.position, secondary, 22, 10);
          hud.setScore(score);
          hud.toast("Warden Neutralized +250");
        } else if (invuln <= 0) {
          lives -= 1;
          invuln = 1.8;
          px = startPos.x;
          pz = startPos.z;
          studio.audio.play("hit");
          studio.cameraRig.shake(0.75);
          studio.particles.burst(player.position, "#ef4444", 18, 9);
          hud.setLives(lives);
          if (lives <= 0) {
            studio.audio.play("gameover");
            hud.gameOver("Caught by the Obsidian Wardens");
          }
        }
      }
    }

    if (mode === "playing") hud.setEnergy(energy);
    studio.particles.update(step);

    if (mode === "attract") {
      studio.cameraRig.orbitAttract(_attractCenter, 24, 16, 0.22, elapsed);
    } else {
      studio.cameraRig.follow(player.position, _camOffset, _camLook, step, 6);
    }
  }

  return { update, reset, dispose() {} };
}`;
