import type { Game3DBlueprint } from "../engine3d/types";

export const MONOLITH_ASCEND_BLUEPRINT: Game3DBlueprint = {
  title: "Monolith Ascend",
  tagline: "Leap across misty floating jade temples above a sunlit cloud sea",
  genre: "platformer",
  lighting: "emerald-ruins",
  creator: "ThreeForge Studio",
  heroName: "Kestrel Automaton",
  heroSpec:
    "Articulated emerald-and-gold explorer automaton with glowing visor, flowing golden scarf, thruster pack, and nimble double-jump boots",
  worldSpec:
    "Ascending archipelago of moss-veined carved stone islands, ancient temple pillars, floating crystal clusters, and endless atmospheric mist",
  enemies: [
    {
      name: "Sanctum Sentinel",
      visual: "Spinning obsidian-and-bronze temple guardian patrolling stone terraces",
      behavior: "Sweeps back and forth across wider platforms, guarding relic clusters",
    },
  ],
  collectible: "Golden Relic Shards",
  signatureMechanic: "Space: Double Jump · Shift: Mid-Air Scarf Dash across wide gaps",
  controlsSummary: "WASD / Arrows to move · Space to Jump & Double Jump · Shift to Air Dash",
  objective: "Ascend the floating monolith course, collect relic shards, and never slip into the abyss",
  accentColor: "#10b981",
  secondaryColor: "#fbbf24",
};

export const MONOLITH_ASCEND_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "emerald-ruins");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  // Distant sunlit mist sea below the floating archipelago
  const seaMat = new THREE.MeshStandardMaterial({
    color: "#224640",
    roughness: 0.9,
    metalness: 0.05,
  });
  const mistSea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), seaMat);
  mistSea.rotation.x = -Math.PI / 2;
  mistSea.position.y = -18;
  scene.add(mistSea);

  // Decorative floating crystal spires in outer perimeter
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const dist = 28 + (i % 3) * 14;
    const spire = studio.prefabs.createCrystalCluster(i % 2 === 0 ? accent : secondary);
    spire.scale.setScalar(2.4 + (i % 3) * 0.9);
    spire.position.set(Math.cos(ang) * dist, -6 + (i % 4) * 5, -i * 6 + Math.sin(ang) * dist * 0.5);
    scene.add(spire);
  }

  const stoneTex = studio.textures.stoneTile(2, 2);
  const platTopMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const platTrimMat = studio.materials.emissive(accent, 0.75);
  const platUnderMat = studio.materials.matte("#293632", 0.92);

  // Build floating temple platforms along -Z with gentle height ascent
  const platforms = [];
  const shards = [];
  const sentinels = [];

  function makePlatform(x, y, z, w, d, movingAxis, range, hasSentinel) {
    const grp = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), platTopMat);
    slab.position.y = -0.45;
    slab.receiveShadow = true;
    slab.castShadow = true;
    grp.add(slab);

    const under = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.45, 0.4, 2.2, 6), platUnderMat);
    under.position.y = -1.95;
    grp.add(under);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.14), platTrimMat);
    rim.position.y = -0.1;
    grp.add(rim);

    if (w >= 6.5) {
      const pillar = studio.prefabs.createTemplePillar("#7f8b84", accent);
      pillar.scale.setScalar(0.75);
      pillar.position.set(w * 0.36, 0, -d * 0.32);
      grp.add(pillar);
    }

    grp.position.set(x, y, z);
    scene.add(grp);

    const plat = {
      mesh: grp,
      baseX: x,
      baseY: y,
      baseZ: z,
      w,
      d,
      movingAxis,
      range,
      phase: platforms.length * 1.15,
    };
    platforms.push(plat);

    // Add collectible shard
    if (platforms.length > 1) {
      const sh = studio.prefabs.createCollectibleShard(secondary);
      sh.position.set(x, y + 0.3, z);
      scene.add(sh);
      shards.push({ mesh: sh, plat, collected: false });
    }

    if (hasSentinel) {
      const sen = studio.prefabs.createGuardianDrone("#ef4444", secondary);
      sen.scale.setScalar(0.85);
      sen.position.set(x, y + 0.1, z);
      scene.add(sen);
      sentinels.push({ mesh: sen, plat, phase: platforms.length * 1.7 });
    }
  }

  function buildCourse() {
    makePlatform(0, 0, 0, 8, 8, null, 0, false);
    let cz = -9.5;
    let cy = 0.6;
    let cx = 0;
    for (let i = 1; i <= 26; i++) {
      const shiftX = Math.sin(i * 0.9) * 5.2;
      cx = THREE.MathUtils.clamp(shiftX, -8, 8);
      const w = i % 5 === 0 ? 7.2 : 4.8;
      const d = i % 4 === 0 ? 5.8 : 4.6;
      const moving = i % 3 === 0 ? "x" : null;
      const hasSen = i > 2 && i % 4 === 0;
      makePlatform(cx, cy, cz, w, d, moving, moving ? 2.8 : 0, hasSen);
      cz -= 7.4 + (i % 2) * 1.1;
      cy += 0.65;
    }
  }
  buildCourse();

  // Hero Explorer Automaton
  const player = studio.prefabs.createExplorerBot(accent, secondary);
  const shadow = studio.createContactShadow(0.9);
  scene.add(shadow);
  scene.add(player);

  const _camOffset = new THREE.Vector3(0, 6.2, 11.4);
  const _camLook = new THREE.Vector3(0, 1.4, -3.5);
  const _attractCenter = new THREE.Vector3(0, 1.6, -4);

  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let energy = 100;
  let invuln = 0;

  let px = 0, py = 0.1, pz = 0;
  let vx = 0, vy = 0, vz = 0;
  let grounded = true;
  let jumpsLeft = 2;
  let dashTimer = 0;
  let facingYaw = Math.PI;
  let bestDepth = 0;
  let safeX = 0, safeY = 0.5, safeZ = 0;

  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    energy = 100;
    invuln = 0;
    px = 0; py = 0.2; pz = 0;
    vx = 0; vy = 0; vz = 0;
    grounded = true;
    jumpsLeft = 2;
    dashTimer = 0;
    bestDepth = 0;
    safeX = 0; safeY = 0.5; safeZ = 0;
    shards.forEach((s) => {
      s.collected = false;
      s.mesh.visible = true;
    });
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

    if (invuln > 0) invuln = Math.max(0, invuln - step);
    if (dashTimer > 0) dashTimer = Math.max(0, dashTimer - step);
    energy = Math.min(100, energy + 18 * step);

    // Move platforms
    for (const p of platforms) {
      if (p.movingAxis === "x") {
        p.mesh.position.x = p.baseX + Math.sin(elapsed * 1.4 + p.phase) * p.range;
      }
    }

    // Player movement
    let mx = 0;
    let mz = 0;
    if (mode === "playing") {
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.up) mz -= 1;
      if (input.down) mz += 1;
    } else if (mode === "attract") {
      mx = Math.cos(elapsed * 1.1) * 0.45;
      mz = Math.sin(elapsed * 1.1) * 0.45;
    }

    const len = Math.hypot(mx, mz);
    if (len > 0.01) {
      mx /= len;
      mz /= len;
      facingYaw = Math.atan2(mx, mz);
    }

    // Air Dash
    if (mode === "playing" && input.specialPressed && energy >= 40 && dashTimer <= 0) {
      energy -= 40;
      dashTimer = 0.22;
      const dx = len > 0.01 ? mx : Math.sin(facingYaw);
      const dz = len > 0.01 ? mz : Math.cos(facingYaw);
      vx = dx * 22;
      vz = dz * 22;
      vy = Math.max(vy, 2.5);
      studio.audio.play("dash");
      studio.particles.burst(player.position, secondary, 16, 8);
      studio.particles.ring(player.position, accent, 3.0);
    }

    if (dashTimer <= 0) {
      const moveSpeed = 10.5;
      vx = THREE.MathUtils.damp(vx, mx * moveSpeed, grounded ? 14 : 6, step);
      vz = THREE.MathUtils.damp(vz, mz * moveSpeed, grounded ? 14 : 6, step);
    }

    // Jump & Double Jump
    if (mode === "playing" && input.actionPressed && jumpsLeft > 0) {
      vy = jumpsLeft === 2 ? 12.2 : 11.0;
      grounded = false;
      jumpsLeft -= 1;
      studio.audio.play("jump");
      studio.particles.burst(player.position, accent, 10, 6);
    }

    // Gravity
    if (dashTimer <= 0) {
      vy -= 28 * step;
    }

    const prevY = py;
    px += vx * step;
    py += vy * step;
    pz += vz * step;

    // Platform landing check
    grounded = false;
    let shadowY = -17.9;
    for (const p of platforms) {
      const halfW = p.w * 0.5 + 0.35;
      const halfD = p.d * 0.5 + 0.35;
      const px0 = p.mesh.position.x;
      const py0 = p.mesh.position.y;
      const pz0 = p.mesh.position.z;

      if (Math.abs(px - px0) <= halfW && Math.abs(pz - pz0) <= halfD) {
        if (py0 <= py + 0.4 && py0 > shadowY) shadowY = py0 + 0.03;
        if (vy <= 0 && prevY >= py0 - 0.35 && py <= py0 + 0.12) {
          py = py0;
          vy = 0;
          grounded = true;
          jumpsLeft = 2;
          safeX = px0;
          safeY = py0 + 0.4;
          safeZ = pz0;
        }
      }
    }

    // Abyss fall check
    if (py < safeY - 12) {
      if (mode === "playing") {
        lives -= 1;
        studio.audio.play("hit");
        studio.cameraRig.shake(0.6);
        hud.setLives(lives);
        if (lives <= 0) {
          studio.audio.play("gameover");
          hud.gameOver("Fell into the misty abyss");
        } else {
          px = safeX;
          py = safeY + 1.5;
          pz = safeZ;
          vx = 0; vy = 0; vz = 0;
          invuln = 1.4;
          hud.toast("Respawned on Last Sanctuary");
        }
      } else {
        px = 0; py = 0.2; pz = 0;
      }
    }

    // Loop course seamlessly when reaching the summit
    const lastPlat = platforms[platforms.length - 1];
    if (mode === "playing" && pz < lastPlat.baseZ + 2 && grounded) {
      wave += 1;
      score += 500;
      hud.setScore(score);
      hud.setWave(wave);
      hud.toast("Summit Cleared! +500 · Ascent " + wave);
      studio.audio.play("win");
      px = 0; py = 0.5; pz = 0;
      safeX = 0; safeY = 0.5; safeZ = 0;
      bestDepth = 0;
      shards.forEach((s) => { s.collected = false; s.mesh.visible = true; });
    }

    // Distance progress points
    if (mode === "playing" && -pz > bestDepth + 3) {
      bestDepth = -pz;
      score += 25;
      hud.setScore(score);
    }

    // Animate ExplorerBot
    player.position.set(px, py, pz);
    player.rotation.y = THREE.MathUtils.damp(player.rotation.y, facingYaw, 10, step);
    player.visible = invuln <= 0 || Math.floor(elapsed * 18) % 2 === 0;
    const speedHoriz = Math.hypot(vx, vz);
    const lLeg = player.getObjectByName("leftLeg");
    const rLeg = player.getObjectByName("rightLeg");
    const scarf = player.getObjectByName("scarf");
    if (lLeg && rLeg) {
      const swing = grounded && speedHoriz > 0.6 ? Math.sin(elapsed * 14) * 0.6 : 0.2;
      lLeg.rotation.x = swing;
      rLeg.rotation.x = -swing;
    }
    if (scarf) {
      scarf.rotation.x = -0.35 - Math.min(0.7, speedHoriz * 0.04) + Math.sin(elapsed * 10) * 0.12;
    }
    shadow.position.set(px, shadowY, pz);
    const heightGap = Math.max(0, py - shadowY);
    shadow.scale.setScalar(Math.max(0.35, 1.0 - heightGap * 0.08));

    // Shards
    for (const s of shards) {
      s.mesh.position.x = s.plat.mesh.position.x;
      s.mesh.position.y = s.plat.mesh.position.y + 0.35 + Math.sin(elapsed * 3.5 + s.plat.phase) * 0.18;
      s.mesh.rotation.y += step * 2.5;
      if (
        !s.collected &&
        mode === "playing" &&
        s.mesh.position.distanceTo(player.position) < 1.65
      ) {
        s.collected = true;
        s.mesh.visible = false;
        score += 100;
        energy = Math.min(100, energy + 25);
        studio.audio.play("coin");
        studio.particles.burst(s.mesh.position, secondary, 16, 8);
        hud.setScore(score);
      }
    }

    // Sentinels
    for (const sen of sentinels) {
      const patrol = Math.sin(elapsed * (1.5 + wave * 0.2) + sen.phase) * (sen.plat.w * 0.34);
      sen.mesh.position.set(
        sen.plat.mesh.position.x + patrol,
        sen.plat.mesh.position.y + 0.12,
        sen.plat.mesh.position.z
      );
      const gyro = sen.mesh.getObjectByName("gyro");
      if (gyro) gyro.rotation.z += step * 4;

      if (
        mode === "playing" &&
        invuln <= 0 &&
        sen.mesh.position.distanceTo(player.position) < 1.45
      ) {
        lives -= 1;
        invuln = 1.5;
        vy = 8.5;
        studio.audio.play("hit");
        studio.cameraRig.shake(0.65);
        studio.particles.burst(player.position, "#ef4444", 18, 9);
        hud.setLives(lives);
        if (lives <= 0) {
          studio.audio.play("gameover");
          hud.gameOver("Defeated by Sanctum Sentinel");
        }
      }
    }

    if (mode === "playing") hud.setEnergy(energy);
    studio.particles.update(step);

    if (mode === "attract") {
      _attractCenter.set(0, 1.5, -5);
      studio.cameraRig.orbitAttract(_attractCenter, 13.5, 6.2, 0.28, elapsed);
    } else {
      studio.cameraRig.follow(player.position, _camOffset, _camLook, step, 6.5);
    }
  }

  return { update, reset, dispose() {} };
}`;
