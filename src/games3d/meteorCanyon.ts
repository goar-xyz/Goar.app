import type { Game3DBlueprint } from "../engine3d/types";

export const METEOR_CANYON_BLUEPRINT: Game3DBlueprint = {
  title: "Meteor Canyon",
  tagline: "Weave between blazing skyfalls on an alpine pine ridge",
  genre: "dodger",
  lighting: "golden-dusk",
  creator: "ThreeForge Studio",
  heroName: "Ember Scout",
  heroSpec:
    "Agile amber-and-slate cyber-scout automaton with glowing sky-blue visor, thruster boots, and kinetic dash trail",
  worldSpec:
    "Elevated alpine plateau ringed by layered pine groves, rocky horizon outcrops, and glowing ground impact warning rings",
  enemies: [
    {
      name: "Magma Meteor",
      visual: "Displaced basalt asteroid with glowing molten fissure ring",
      behavior: "Telegraphs landing zone on the plateau before smashing down with a shockwave",
    },
    {
      name: "Seeker Ember",
      visual: "Spinning fiery sentinel orb sweeping low across the ridge",
      behavior: "Drifts toward the scout's path to force crisp dodge dashes",
    },
  ],
  collectible: "Aegis Shield Orbs",
  signatureMechanic: "Space / Shift: Kinetic Phase Dash with brief invulnerability + Near-Miss Graze bonus",
  controlsSummary: "WASD / Arrows to weave · Space or Shift for Kinetic Dodge Dash",
  objective: "Survive escalating meteor barrages, snag shield orbs, and chain near-miss graze combos",
  accentColor: "#f59e0b",
  secondaryColor: "#38bdf8",
};

export const METEOR_CANYON_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "golden-dusk");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  // Expansive mountain valley terrain extending into horizon fog
  const groundTex = studio.textures.stoneTile(18, 18);
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ map: groundTex, color: "#76645a", roughness: 0.9, metalness: 0.04 })
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Subtle playable plateau stone ring inlay
  const ARENA_R = 13.5;
  const ringInlay = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_R - 0.35, ARENA_R, 48),
    studio.materials.emissive(accent, 0.85)
  );
  ringInlay.rotation.x = -Math.PI / 2;
  ringInlay.position.y = 0.03;
  scene.add(ringInlay);

  // Natural outdoor pine forest & boulder perimeter (zero boxy walls)
  for (let i = 0; i < 32; i++) {
    const ang = (i / 32) * Math.PI * 2;
    const rad = ARENA_R + 3.2 + (i % 4) * 4.5;
    const tree = studio.prefabs.createPineTree(i % 2 === 0 ? "#245440" : "#1f4539", "#523726");
    tree.scale.setScalar(1.0 + (i % 4) * 0.32);
    tree.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    scene.add(tree);
  }
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + 0.2;
    const rad = ARENA_R + 1.8 + (i % 3) * 2.5;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.5 + (i % 3) * 0.65, 0),
      studio.materials.matte("#574b44", 0.92)
    );
    boulder.scale.set(1.2, 0.75, 1.1);
    boulder.position.set(Math.cos(ang) * rad, 0.6, Math.sin(ang) * rad);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    scene.add(boulder);
  }

  // Hero Scout
  const player = studio.prefabs.createExplorerBot(accent, secondary);
  player.add(studio.createContactShadow(0.95));
  scene.add(player);

  // Pooled meteors with ground telegraph rings
  const meteors = [];
  const telegraphGeo = new THREE.RingGeometry(1.2, 1.55, 24);
  telegraphGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 12; i++) {
    const rock = studio.prefabs.createMeteorRock("#f97316");
    const ring = new THREE.Mesh(
      telegraphGeo,
      new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    ring.position.y = 0.05;
    scene.add(rock);
    scene.add(ring);
    meteors.push({ mesh: rock, ring, tx: 0, tz: 0, y: 26 + i * 6, speed: 14, scale: 1, grazed: false });
  }

  // Collectible Aegis Shards
  const shards = [];
  for (let i = 0; i < 3; i++) {
    const s = studio.prefabs.createCollectibleShard(secondary);
    scene.add(s);
    shards.push({ mesh: s, x: (i - 1) * 6, z: (i % 2 === 0 ? -5 : 5) });
  }

  const _camOffset = new THREE.Vector3(0, 15.5, 16.5);
  const _camLook = new THREE.Vector3(0, 0.8, 0);
  const _attractCenter = new THREE.Vector3(0, 1.2, 0);
  const _impactPos = new THREE.Vector3();

  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let energy = 100;
  let invuln = 0;
  let dashTimer = 0;
  let px = 0, pz = 0;
  let vx = 0, vz = 0;
  let facing = 0;
  let scoreAcc = 0;

  function respawnMeteor(m, extraHeight) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (ARENA_R - 1.5);
    m.tx = Math.cos(ang) * rad;
    m.tz = Math.sin(ang) * rad;
    m.y = 22 + extraHeight + Math.random() * 14;
    m.speed = 13 + wave * 1.9 + Math.random() * 5;
    m.scale = 0.85 + Math.random() * 0.55;
    m.grazed = false;
    m.mesh.scale.setScalar(m.scale);
    m.mesh.position.set(m.tx, m.y, m.tz);
    m.ring.position.set(m.tx, 0.05, m.tz);
    m.ring.scale.setScalar(m.scale);
  }

  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    energy = 100;
    invuln = 0;
    dashTimer = 0;
    px = 0; pz = 0;
    vx = 0; vz = 0;
    scoreAcc = 0;
    meteors.forEach((m, i) => respawnMeteor(m, i * 4.5));
    shards.forEach((s, i) => {
      const a = (i / 3) * Math.PI * 2;
      s.x = Math.cos(a) * 6.5;
      s.z = Math.sin(a) * 6.5;
      s.mesh.position.set(s.x, 0.1, s.z);
    });
    studio.particles.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }
  reset();

  function update(dt, input, mode) {
    const step = Math.min(dt, 0.05);
    elapsed += step;

    if (invuln > 0) invuln = Math.max(0, invuln - step);
    if (dashTimer > 0) dashTimer = Math.max(0, dashTimer - step);
    energy = Math.min(100, energy + 18 * step);

    let mx = 0;
    let mz = 0;
    if (mode === "playing") {
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.up) mz -= 1;
      if (input.down) mz += 1;
    } else if (mode === "attract") {
      mx = Math.cos(elapsed * 1.15);
      mz = Math.sin(elapsed * 0.9);
    }

    const len = Math.hypot(mx, mz);
    if (len > 0.01) {
      mx /= len;
      mz /= len;
      facing = Math.atan2(mx, mz);
    }

    // Kinetic Dodge Dash
    if (mode === "playing" && (input.actionPressed || input.specialPressed) && energy >= 35 && dashTimer <= 0) {
      energy -= 35;
      dashTimer = 0.22;
      invuln = Math.max(invuln, 0.3);
      const dx = len > 0.01 ? mx : Math.sin(facing);
      const dz = len > 0.01 ? mz : Math.cos(facing);
      vx = dx * 26;
      vz = dz * 26;
      studio.audio.play("dash");
      studio.particles.burst(player.position, secondary, 16, 9);
      studio.particles.ring(player.position, secondary, 3.2);
    }

    if (dashTimer <= 0) {
      vx = THREE.MathUtils.damp(vx, mx * 11.5, 12, step);
      vz = THREE.MathUtils.damp(vz, mz * 11.5, 12, step);
    }

    px += vx * step;
    pz += vz * step;
    const distFromCenter = Math.hypot(px, pz);
    if (distFromCenter > ARENA_R - 0.9) {
      const k = (ARENA_R - 0.9) / distFromCenter;
      px *= k;
      pz *= k;
    }

    player.position.set(px, 0, pz);
    player.rotation.y = THREE.MathUtils.damp(player.rotation.y, facing, 12, step);
    player.visible = invuln <= 0 || dashTimer > 0 || Math.floor(elapsed * 20) % 2 === 0;

    // Update meteors
    for (const m of meteors) {
      m.y -= m.speed * step;
      m.mesh.position.set(m.tx, Math.max(0, m.y), m.tz);
      m.mesh.rotation.x += step * 2.4;
      m.mesh.rotation.z += step * 1.9;

      const warnPct = THREE.MathUtils.clamp(1 - m.y / 28, 0.15, 1);
      m.ring.material.opacity = warnPct * 0.85;
      m.ring.scale.setScalar(m.scale * (0.55 + warnPct * 0.65));

      if (m.y <= 0.1) {
        _impactPos.set(m.tx, 0.4, m.tz);
        studio.particles.burst(_impactPos, "#f97316", 16, 10);
        studio.particles.ring(_impactPos, "#ef4444", 2.8 * m.scale);

        const d = Math.hypot(px - m.tx, pz - m.tz);
        if (mode === "playing") {
          if (d < 1.65 * m.scale && invuln <= 0) {
            lives -= 1;
            combo = 1;
            invuln = 1.6;
            studio.audio.play("explosion");
            studio.cameraRig.shake(0.85);
            hud.setLives(lives);
            hud.setCombo(1);
            if (lives <= 0) {
              studio.audio.play("gameover");
              hud.gameOver("Overwhelmed by the meteor storm");
            }
          } else if (d < 3.5 * m.scale && !m.grazed) {
            m.grazed = true;
            combo = Math.min(10, combo + 1);
            score += 45 * combo;
            hud.setScore(score);
            hud.setCombo(combo);
            hud.toast("Near-Miss Graze x" + combo);
            studio.audio.play("coin");
          }
        }
        respawnMeteor(m, 4);
      }
    }

    // Collectibles
    for (const s of shards) {
      s.mesh.rotation.y += step * 2.8;
      s.mesh.position.y = 0.25 + Math.sin(elapsed * 3.5 + s.x) * 0.16;
      if (mode === "playing" && Math.hypot(px - s.x, pz - s.z) < 1.55) {
        score += 100 * combo;
        energy = Math.min(100, energy + 35);
        studio.audio.play("coin");
        studio.particles.burst(s.mesh.position, secondary, 16, 8);
        hud.setScore(score);
        const ang = Math.random() * Math.PI * 2;
        const rad = 3 + Math.random() * (ARENA_R - 4.5);
        s.x = Math.cos(ang) * rad;
        s.z = Math.sin(ang) * rad;
        s.mesh.position.set(s.x, 0.2, s.z);
      }
    }

    if (mode === "playing") {
      scoreAcc += step * 22;
      if (scoreAcc >= 1) {
        const add = Math.floor(scoreAcc);
        scoreAcc -= add;
        score += add;
        hud.setScore(score);
      }
      const nextWave = 1 + Math.floor(score / 750);
      if (nextWave > wave) {
        wave = nextWave;
        hud.setWave(wave);
        hud.toast("Storm Intensity " + wave);
        studio.audio.play("win");
      }
      hud.setEnergy(energy);
    }

    studio.particles.update(step);

    if (mode === "attract") {
      studio.cameraRig.orbitAttract(_attractCenter, 21, 14, 0.24, elapsed);
    } else {
      studio.cameraRig.follow(player.position, _camOffset, _camLook, step, 6);
    }
  }

  return { update, reset, dispose() {} };
}`;
