import type { Game3DBlueprint } from "../engine3d/types";

export const CHRONO_LABYRINTH_BLUEPRINT: Game3DBlueprint = {
  title: "Chrono Labyrinth",
  tagline: "Paint glowing rune turf and trigger fire-frost spell reactions beneath a bronze astrolabe",
  genre: "maze",
  lighting: "alpine-twilight",
  creator: "Player One Studio",
  heroName: "Arcane Conduit",
  heroSpec:
    "Carved obsidian-and-amber spellwalker leaving glowing cyan-and-gold painted rune trails across temple stone",
  worldSpec:
    "Twilight temple courtyard crowned by giant rotating antique bronze astrolabe rings, live paintable rune floor, lantern garlands, and carved stone pillars",
  enemies: [
    {
      name: "Chrono Sentinels",
      visual: "Gilded stone guardian drones orbiting the bronze astrolabe",
      behavior: "Prime them with Frost or Fire and trigger elemental Overload/Steam-Burst chain explosions",
    },
  ],
  collectible: "Astrolabe Sigils & Painted Turf Control",
  signatureMechanic: "Live Turf Painting & Elemental Spell Reactions",
  controlsSummary: "WASD / Arrows Move & Paint Turf · Space Cast Fire/Frost · Shift Elemental Dash",
  objective: "Detonate elemental combo reactions and claim the twilight temple floor",
  accentColor: "#f59e0b",
  secondaryColor: "#38bdf8",
};

export const CHRONO_LABYRINTH_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("alpine-twilight");
  studio.postFx.configure({ grade: "twilight-bloom", bloomStrength: 0.5, vignette: 0.36 });
  studio.audio.setSoundscape("night-crickets", 0.24);

  studio.shaders.createVolumetricSky({
    timeOfDay: 20.6,
    cloudDensity: 0.34,
    starIntensity: 0.88,
    auroraIntensity: 0.45,
    topColor: "#0c1228",
    horizonColor: "#312e81",
    sunColor: "#f59e0b",
  });

  // Live paintable turf courtyard (INKWAVE technique)
  const paintGrid = studio.systems.createSurfacePaintGrid({
    size: 54,
    resolution: 512,
    baseColor: "#141927",
    yLevel: 0.03,
  });

  // Surrounding stone temple rim & carved pillars
  const rimMat = new THREE.MeshStandardMaterial({
    map: studio.textures.stoneTile(10, 10),
    color: "#334155",
    roughness: 0.85,
  });
  const outerBase = new THREE.Mesh(new THREE.CylinderGeometry(42, 44, 1.8, 12), rimMat);
  outerBase.position.y = -0.92;
  outerBase.receiveShadow = true;
  scene.add(outerBase);

  const pillars = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = i % 2 === 0 ? 28.5 : 15.5;
    const p = studio.prefabs.createTemplePillar("#64748b", i % 2 === 0 ? "#f59e0b" : "#38bdf8");
    p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    scene.add(p);
    if (i % 2 !== 0) {
      pillars.push({ x: p.position.x, z: p.position.z, r: 1.8 });
    }
  }

  // Giant rotating antique bronze astrolabe mechanism suspended above the courtyard (Antikythera technique)
  const astrolabe = studio.systems.createAstrolabeMechanism({
    radius: 8.6,
    bronzeColor: "#d97706",
    glowColor: "#38bdf8",
    yLevel: 10.5,
  });

  // Warm festival lanterns & floating fireflies
  studio.shaders.createFestivalRig({
    radius: 26,
    lanternCount: 16,
    fireflyCount: 34,
    autoFireworks: false,
    accentColor: "#f59e0b",
  });

  // Hero Spellwalker + Top-Down Motor + Ribbon Trail
  const hero = studio.prefabs.createExplorerBot(blueprint.accentColor || "#f59e0b", blueprint.secondaryColor || "#38bdf8");
  const shadow = studio.createContactShadow(1.15);
  scene.add(hero, shadow);
  const motor = studio.behaviors.createTopDownMotor({
    maxSpeed: 16.5,
    accel: 64,
    drag: 11,
    dashSpeed: 34,
    dashDuration: 0.19,
    dashCooldown: 1.15,
  });
  const spellTrail = studio.vfx.createMotionTrail({ maxPoints: 22, width: 0.34, color: "#38bdf8", opacity: 0.78 });

  // Elemental Spell System (fire / frost / lightning reactions)
  const spellCycle = ["fire", "frost", "lightning"];
  let spellIndex = 0;

  let score = 0;
  let lives = 4;
  let wave = 1;
  let combo = 1;
  let invuln = 0;
  let elapsed = 0;
  let paintTimer = 0;
  let fireCd = 0;

  const spells = studio.systems.createSpellSystem({
    maxSpells: 40,
    onReaction: (evt) => {
      const label = evt.reaction.toUpperCase();
      const bonus = Math.round(300 * evt.bonusMultiplier * combo);
      score += bonus;
      combo = Math.min(10, combo + 1);
      hud.setCombo(combo);
      hud.toast(label + " REACTION +" + bonus);
      studio.audio.play("explosion");
      studio.hitStop(0.055);
      studio.cameraRig.shake(0.36);
      studio.postFx.pulseChromatic(0.012);
      studio.particles.burst(evt.position, evt.reaction === "superconduct" ? "#a855f7" : "#fbbf24", 24, 14);
      studio.particles.ring(evt.position, "#38bdf8", 7.2);
      paintGrid.paintSplash(evt.position.x, evt.position.z, 5.2, evt.reaction === "steam-burst" ? "#f97316" : "#38bdf8");
      astrolabe.pulseSpeed(2.6);
    },
  });

  // Patrolling Temple Sentinels
  const sentinels = [];
  const waveDirector = studio.behaviors.createWaveDirector({ baseSpawnInterval: 2.5, waveDuration: 20, bossEvery: 3 });

  function spawnSentinel(isBoss) {
    const a = Math.random() * Math.PI * 2;
    const r = 23.5;
    const mesh = studio.prefabs.createGuardianDrone(isBoss ? "#d97706" : "#475569", isBoss ? "#ef4444" : "#38bdf8");
    mesh.scale.setScalar(isBoss ? 1.65 : 1.05);
    mesh.position.set(Math.cos(a) * r, 1.5, Math.sin(a) * r);
    scene.add(mesh);
    studio.motion.popIn(mesh, 0, isBoss ? 1.65 : 1.05);
    studio.animator.attach(mesh, "orbitHalo", { speed: 2.8 });
    sentinels.push({
      mesh,
      position: mesh.position,
      radius: isBoss ? 2.2 : 1.4,
      hp: isBoss ? 5 : 2,
      isBoss,
      primedElement: null,
      speed: isBoss ? 6.2 : 7.8 + wave * 0.4,
    });
  }

  // Scratch vectors
  const vDir = new THREE.Vector3();
  const vCastOrigin = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 4, 0);

  let px = 0;
  let pz = 12;
  let facingYaw = 0;

  function resetRun() {
    motor.reset();
    px = 0;
    pz = 12;
    facingYaw = 0;
    paintGrid.clear();
    spells.clear();
    spellTrail.clear();
    waveDirector.reset();
    for (let i = sentinels.length - 1; i >= 0; i--) {
      scene.remove(sentinels[i].mesh);
    }
    sentinels.length = 0;
    for (let i = 0; i < 4; i++) spawnSentinel(false);
    score = 0;
    lives = 4;
    wave = 1;
    combo = 1;
    invuln = 0;
    spellIndex = 0;
    hud.setScore(0);
    hud.setLives(lives);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
  }

  resetRun();

  return {
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;
      const isPlaying = mode === "playing";

      const analogX = typeof input.moveX === "number" ? input.moveX : 0;
      const analogY = typeof input.moveY === "number" ? input.moveY : 0;
      const ix = isPlaying
        ? Math.abs(analogX) > 0.02
          ? analogX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0)
        : Math.cos(elapsed * 0.85);
      const iz = isPlaying
        ? Math.abs(analogY) > 0.02
          ? -analogY
          : (input.down ? 1 : 0) - (input.up ? 1 : 0)
        : Math.sin(elapsed * 0.85);

      const mStep = motor.step(step, ix, iz, isPlaying && input.specialPressed);
      px += mStep.dx;
      pz += mStep.dz;
      const distSq = px * px + pz * pz;
      if (distSq > 24.5 * 24.5) {
        const d = Math.sqrt(distSq);
        px = (px / d) * 24.5;
        pz = (pz / d) * 24.5;
      }
      if (mStep.speed > 0.4) {
        facingYaw = mStep.heading;
      }

      // Pillar collisions
      for (let i = 0; i < pillars.length; i++) {
        const p = pillars[i];
        const dx = px - p.x;
        const dz = pz - p.z;
        const d = Math.hypot(dx, dz);
        if (d < p.r + 0.9 && d > 0.001) {
          px = p.x + (dx / d) * (p.r + 0.9);
          pz = p.z + (dz / d) * (p.r + 0.9);
        }
      }

      const mState = { x: px, z: pz, vx: motor.vx, vz: motor.vz, facingYaw, dashed: mStep.dashed, speed: mStep.speed };

      if (mState.dashed) {
        studio.audio.play("dash");
        paintGrid.paintSplash(mState.x, mState.z, 3.8, "#f59e0b");
        studio.particles.ring(hero.position, "#f59e0b", 4.4);
      }

      hero.position.set(mState.x, 0.25 + Math.sin(elapsed * 6) * 0.08, mState.z);
      hero.rotation.y = mState.facingYaw;
      shadow.position.set(mState.x, 0.06, mState.z);
      spellTrail.push(hero.position);

      // Paint glowing rune trail beneath player feet (faster speed on painted turf!)
      paintTimer -= step;
      if (paintTimer <= 0) {
        paintTimer = 0.09;
        paintGrid.paintSplash(mState.x, mState.z, 1.9, spellIndex % 2 === 0 ? "#0ea5e9" : "#f59e0b");
      }

      // Cast cycling elemental spells (Fire -> Frost -> Lightning) toward nearest sentinel or facing direction
      fireCd = Math.max(0, fireCd - step);
      const autoCast = !isPlaying && fireCd <= 0;
      if ((isPlaying && input.action && fireCd <= 0) || autoCast) {
        fireCd = isPlaying ? 0.24 : 0.7;
        const elem = spellCycle[spellIndex % spellCycle.length];
        spellIndex++;

        // Soft aim assist toward nearest sentinel
        let bestTarget = null;
        let bestD2 = 34 * 34;
        for (let i = 0; i < sentinels.length; i++) {
          const d2 = sentinels[i].mesh.position.distanceToSquared(hero.position);
          if (d2 < bestD2) {
            bestD2 = d2;
            bestTarget = sentinels[i];
          }
        }
        if (bestTarget) {
          vDir.subVectors(bestTarget.mesh.position, hero.position).setY(0).normalize();
        } else {
          vDir.set(Math.sin(mState.facingYaw), 0, Math.cos(mState.facingYaw)).normalize();
        }
        vCastOrigin.set(hero.position.x, 1.3, hero.position.z);
        spells.cast(vCastOrigin, vDir, elem, { speed: 34, owner: "player", life: 1.6 });
        if (isPlaying) studio.audio.play("shoot");
      }

      if (invuln > 0) {
        invuln -= step;
        hero.visible = Math.floor(invuln * 16) % 2 === 0;
      } else {
        hero.visible = true;
      }

      // Wave director & sentinel pursuit
      if (isPlaying) {
        const wEvt = waveDirector.update(step);
        if (wEvt.waveChanged) {
          wave = wEvt.wave;
          hud.setWave(wave);
          sdk.levelComplete(wave - 1);
          hud.toast("ASTROLABE PHASE " + wave);
          studio.audio.play("win");
        }
        if (wEvt.spawnBoss) spawnSentinel(true);
        if (wEvt.shouldSpawn && sentinels.length < 7) spawnSentinel(false);
      }

      for (let i = sentinels.length - 1; i >= 0; i--) {
        const s = sentinels[i];
        vDir.subVectors(hero.position, s.mesh.position).setY(0);
        const dist = vDir.length() || 1;
        vDir.divideScalar(dist);
        s.mesh.position.x += vDir.x * s.speed * step;
        s.mesh.position.z += vDir.z * s.speed * step;
        s.mesh.position.y = 1.45 + Math.sin(elapsed * 3.5 + i) * 0.25;
        s.mesh.lookAt(hero.position.x, s.mesh.position.y, hero.position.z);

        if (isPlaying && invuln <= 0 && dist < s.radius + 0.95) {
          lives -= 1;
          invuln = 1.65;
          combo = 1;
          hud.setCombo(1);
          hud.setLives(lives);
          studio.audio.play("hit");
          studio.cameraRig.shake(0.36);
          studio.postFx.pulseChromatic(0.012);
          if (lives <= 0) {
            studio.audio.play("gameover");
            hud.gameOver("Overwhelmed beneath the Chrono Astrolabe");
          }
        }
      }

      // Elemental spell hits & reaction checks
      const hits = spells.checkHits(sentinels, "player");
      for (let h = 0; h < hits.length; h++) {
        const idx = hits[h].targetIndex;
        const s = sentinels[idx];
        if (!s) continue;
        s.hp -= hits[h].reaction ? 3 : 1;
        studio.particles.burst(s.mesh.position, hits[h].element === "fire" ? "#f97316" : "#38bdf8", 12, 8);
        if (s.hp <= 0) {
          const pts = (s.isBoss ? 500 : 140) * combo;
          score += pts;
          studio.audio.play("explosion");
          studio.particles.burst(s.mesh.position, "#fbbf24", 18, 11);
          paintGrid.paintSplash(s.mesh.position.x, s.mesh.position.z, 3.2, "#a855f7");
          scene.remove(s.mesh);
          sentinels.splice(idx, 1);
        } else {
          studio.audio.play("hit");
        }
      }

      if (isPlaying) {
        const covPct = Math.round(paintGrid.getCoverageRatio() * 100);
        hud.setScore(Math.floor(score + covPct * 8));
        hud.setEnergy(Math.round(Math.max(0, 1 - motor.dashCooldown / 1.15) * 100));
      }

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(vAttract, 34, 18, 0.25, elapsed);
      } else {
        studio.cameraRig.isometricAction(hero.position, mState.vx, mState.vz, step, { height: 18, backOffset: 16 });
      }

      studio.particles.update(step);
    },
    reset: resetRun,
    continueRun() {
      lives = 2;
      invuln = 2.4;
      hud.setLives(lives);
    },
    dispose() {},
  };
}
`;
