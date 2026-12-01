import type { Game3DBlueprint } from "../engine3d/types";

export const PRISM_BREAKER_BLUEPRINT: Game3DBlueprint = {
  title: "Prism Breaker 3D",
  tagline: "Shatter crystalline fortresses across a kinetic titanium arena",
  genre: "arena",
  lighting: "deep-orbital",
  creator: "ThreeForge Studio",
  heroName: "Aegis Striker",
  heroSpec:
    "Curved brushed-titanium kinetic paddle with dual plasma emitter tips and clearcoat amber bumper face",
  worldSpec:
    "Suspended kinetic 3D arena table with beveled metallic rails, illuminated dark glass deck, and multi-tier crystalline prism rows",
  enemies: [
    {
      name: "Armored Gold Prism",
      visual: "2-hit metallic gold beveled crystal monolith",
      behavior: "Requires two strikes to shatter and releases energy burst shards",
    },
    {
      name: "Nova Core Brick",
      visual: "Pulsing cyan energy crystal block",
      behavior: "Triggers an area shockwave that damages adjacent prisms when destroyed",
    },
  ],
  collectible: "Energy Shards",
  signatureMechanic: "Space: Magnetic Smash Pulse accelerates orb into piercing overdrive",
  controlsSummary: "A / D, Arrows, or Mouse to glide paddle · Space to Smash Pulse",
  objective: "Keep the plasma orb in play and shatter every crystal fortress tier",
  accentColor: "#f59e0b",
  secondaryColor: "#38bdf8",
};

export const PRISM_BREAKER_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting || "deep-orbital");
  const accent = blueprint.accentColor || palette.accentHex;
  const secondary = blueprint.secondaryColor || palette.secondaryHex;

  const ARENA_W = 20;
  const ARENA_D = 26;
  const HALF_W = ARENA_W * 0.5;
  const HALF_D = ARENA_D * 0.5;

  // Arena deck
  const deckTex = studio.textures.gridFloor(secondary, "#0d1424", 10, 13);
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA_W, 0.8, ARENA_D),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.32, metalness: 0.55 })
  );
  deck.position.y = -0.4;
  deck.receiveShadow = true;
  scene.add(deck);

  // Beveled titanium arena border rails (left, right, back)
  const railMat = studio.materials.metal("#334155", 0.25, 0.85);
  const glowMat = studio.materials.emissive(secondary, 1.4);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.15, ARENA_D + 0.8), railMat);
    rail.position.set(side * (HALF_W + 0.35), 0.35, 0);
    rail.castShadow = true;
    scene.add(rail);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, ARENA_D), glowMat);
    strip.position.set(side * (HALF_W + 0.02), 0.85, 0);
    scene.add(strip);
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(ARENA_W + 1.4, 1.15, 0.7), railMat);
  backRail.position.set(0, 0.35, -HALF_D - 0.35);
  scene.add(backRail);

  // Composite 6-part Paddle
  const paddle = new THREE.Group();
  const pBodyMat = studio.materials.metal("#cbd5e1", 0.18, 0.9);
  const pFaceMat = studio.materials.painted(accent, 0.95, 0.2);
  const pGlowMat = studio.materials.emissive(secondary, 2.0);

  const pCore = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 0.75), pBodyMat);
  pCore.position.y = 0.35;
  paddle.add(pCore);
  const pBumper = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.38, 0.2), pFaceMat);
  pBumper.position.set(0, 0.38, -0.42);
  paddle.add(pBumper);
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.58, 12), pGlowMat);
    cap.position.set(side * 1.95, 0.35, 0);
    paddle.add(cap);
  }
  paddle.position.set(0, 0, HALF_D - 2.2);
  paddle.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  scene.add(paddle);

  // Plasma Orb + inner core + contact shadow
  const orb = new THREE.Group();
  const orbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 20, 16),
    studio.materials.emissive("#ffffff", 1.8)
  );
  orbCore.position.y = 0.52;
  orb.add(orbCore);
  const orbShell = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.06, 8, 20),
    studio.materials.emissive(accent, 2.2)
  );
  orbShell.position.y = 0.52;
  orb.add(orbShell);
  orb.add(studio.createContactShadow(0.7));
  scene.add(orb);

  // Crystal Fortress Bricks
  const bricks = [];
  const brickGeo = new THREE.BoxGeometry(2.15, 0.78, 1.05);
  const rowColors = [accent, "#ef4444", secondary, "#10b981", "#a78bfa"];

  function buildBricks(stage) {
    for (const b of bricks) scene.remove(b.mesh);
    bricks.length = 0;

    const cols = 7;
    const rows = Math.min(6, 4 + Math.floor((stage - 1) / 2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isArmored = r === 0;
        const isNova = r === 2 && (c === 1 || c === 5);
        const color = isArmored ? "#fbbf24" : isNova ? secondary : rowColors[r % rowColors.length];
        const mat = isArmored
          ? studio.materials.metal(color, 0.16, 0.92)
          : studio.materials.painted(color, 0.9, 0.22);
        if (isNova) {
          mat.emissive = new THREE.Color(secondary);
          mat.emissiveIntensity = 0.75;
        }
        const mesh = new THREE.Mesh(brickGeo, mat);
        mesh.position.set((c - (cols - 1) / 2) * 2.55, 0.42, -HALF_D + 2.8 + r * 1.48);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        bricks.push({ mesh, hp: isArmored ? 2 : 1, nova: isNova, color, alive: true });
      }
    }
  }

  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let energy = 100;
  let paddleX = 0;
  let bx = 0, bz = 5;
  let bvx = 7.5, bvz = -13.5;
  let overdrive = 0;

  const _camPos = new THREE.Vector3(0, 17.5, 19.5);
  const _camLook = new THREE.Vector3(0, 0, -1.0);
  const _camLookOffset = new THREE.Vector3(0, 0, -1.0);
  const _attractCenter = new THREE.Vector3(0, 0.5, -1);

  function launchOrb() {
    bx = paddleX;
    bz = paddle.position.z - 1.25;
    const ang = (Math.random() - 0.5) * 0.75;
    const spd = 15 + wave * 1.4;
    bvx = Math.sin(ang) * spd;
    bvz = -Math.cos(ang) * spd;
  }

  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    energy = 100;
    overdrive = 0;
    paddleX = 0;
    buildBricks(1);
    launchOrb();
    studio.particles.clear();
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }
  buildBricks(1);
  launchOrb();

  function damageBrick(b) {
    if (!b.alive) return;
    b.hp -= 1;
    studio.particles.burst(b.mesh.position, b.color, 14, 8);
    if (b.hp <= 0) {
      b.alive = false;
      b.mesh.visible = false;
      combo = Math.min(12, combo + 1);
      score += 45 * combo;
      energy = Math.min(100, energy + 9);
      studio.audio.play("coin");
      hud.setScore(score);
      hud.setCombo(combo);

      if (b.nova) {
        studio.particles.ring(b.mesh.position, secondary, 5.0);
        studio.audio.play("explosion");
        studio.cameraRig.shake(0.45);
        for (const nb of bricks) {
          if (nb.alive && nb.mesh.position.distanceTo(b.mesh.position) < 3.4) {
            nb.alive = false;
            nb.mesh.visible = false;
            score += 60;
            studio.particles.burst(nb.mesh.position, nb.color, 10, 7);
          }
        }
        hud.setScore(score);
      }
    } else {
      b.mesh.scale.set(0.94, 0.85, 0.94);
      studio.audio.play("hit");
    }
  }

  function update(dt, input, mode) {
    const step = Math.min(dt, 0.05);
    elapsed += step;

    if (overdrive > 0) overdrive = Math.max(0, overdrive - step);
    energy = Math.min(100, energy + 8 * step);

    // Paddle control
    if (mode === "playing") {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) {
        paddleX += dir * 21 * step;
      } else if (Math.abs(input.pointerX) > 0.001) {
        paddleX = THREE.MathUtils.damp(paddleX, input.pointerX * (HALF_W - 2.1), 14, step);
      }
      if ((input.actionPressed || input.specialPressed) && energy >= 45) {
        energy -= 45;
        overdrive = 3.2;
        studio.audio.play("boost");
        studio.particles.ring(paddle.position, accent, 4.2);
        hud.toast("Piercing Overdrive Active");
      }
    } else if (mode === "attract") {
      paddleX = THREE.MathUtils.damp(paddleX, bx, 8, step);
    }

    paddleX = THREE.MathUtils.clamp(paddleX, -HALF_W + 2.25, HALF_W - 2.25);
    paddle.position.x = paddleX;

    // Move orb
    const mult = overdrive > 0 ? 1.24 : 1.0;
    bx += bvx * mult * step;
    bz += bvz * mult * step;

    // Wall bounces
    if (bx < -HALF_W + 0.55) {
      bx = -HALF_W + 0.55;
      bvx = Math.abs(bvx);
      studio.audio.play("click");
    } else if (bx > HALF_W - 0.55) {
      bx = HALF_W - 0.55;
      bvx = -Math.abs(bvx);
      studio.audio.play("click");
    }
    if (bz < -HALF_D + 0.55) {
      bz = -HALF_D + 0.55;
      bvz = Math.abs(bvz);
      studio.audio.play("click");
    }

    // Paddle bounce
    const pz = paddle.position.z;
    if (bvz > 0 && bz >= pz - 0.85 && bz <= pz + 0.55 && Math.abs(bx - paddleX) < 2.45) {
      bz = pz - 0.86;
      const offset = (bx - paddleX) / 2.3;
      const spd = Math.min(26, Math.hypot(bvx, bvz) + 0.25);
      const bounceAng = offset * 1.05;
      bvx = Math.sin(bounceAng) * spd;
      bvz = -Math.cos(bounceAng) * spd;
      combo = 1;
      hud.setCombo(1);
      studio.audio.play("jump");
      studio.particles.burst(orb.position, accent, 10, 6);
    }

    // Missed ball
    if (bz > HALF_D + 1.5) {
      if (mode === "playing") {
        lives -= 1;
        combo = 1;
        studio.audio.play("hit");
        studio.cameraRig.shake(0.7);
        hud.setLives(lives);
        hud.setCombo(1);
        if (lives <= 0) {
          studio.audio.play("gameover");
          hud.gameOver("All plasma orbs lost");
        } else {
          launchOrb();
        }
      } else {
        launchOrb();
      }
    }

    // Brick collisions
    let aliveCount = 0;
    for (const b of bricks) {
      if (!b.alive) continue;
      aliveCount++;
      const dx = bx - b.mesh.position.x;
      const dz = bz - b.mesh.position.z;
      if (Math.abs(dx) < 1.52 && Math.abs(dz) < 0.98) {
        if (overdrive <= 0) {
          if (Math.abs(dx) / 1.52 > Math.abs(dz) / 0.98) bvx = -bvx;
          else bvz = -bvz;
        }
        damageBrick(b);
        break;
      }
    }

    if (aliveCount === 0) {
      wave += 1;
      score += 500;
      studio.audio.play("win");
      hud.setScore(score);
      hud.setWave(wave);
      hud.toast("Fortress Cleared! Tier " + wave);
      buildBricks(wave);
      launchOrb();
    }

    orb.position.set(bx, 0, bz);
    orbShell.rotation.x += step * 5;
    orbShell.rotation.y += step * 7;

    if (mode === "playing") hud.setEnergy(energy);
    studio.particles.update(step);

    if (mode === "attract") {
      studio.cameraRig.orbitAttract(_attractCenter, 23, 15.5, 0.24, elapsed);
    } else {
      studio.cameraRig.follow(_camLook, _camPos, _camLookOffset, step, 6);
    }
  }

  return { update, reset, dispose() {} };
}`;
