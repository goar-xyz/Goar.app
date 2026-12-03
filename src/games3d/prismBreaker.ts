import type { Game3DBlueprint } from "../engine3d/types";

export const PRISM_BREAKER_BLUEPRINT: Game3DBlueprint = {
  title: "Prism Breaker",
  tagline: "Chain 3-hit blade combos and golden parry shockwaves in a twilight crystal colosseum",
  genre: "arena",
  lighting: "alpine-twilight",
  creator: "Player One Studio",
  heroName: "Aegis Blade",
  heroSpec:
    "Brushed-titanium armored blade vanguard wielding an incandescent energy saber and golden parry aura",
  worldSpec:
    "Iridescent crystalline colosseum floating over mirror twilight water surrounded by prismatic crystal spires and aurora skies",
  enemies: [
    {
      name: "Prism Sentinels",
      visual: "Faceted amethyst-and-cyan crystal knights charging glowing strikes",
      behavior: "Telegraph luminous amber strikes — tap Shift to trigger a Perfect Parry Shockwave!",
    },
  ],
  collectible: "Shattered Prism Shards & Parry Overdrive",
  signatureMechanic: "3-Hit Melee Combo & Timed Golden Parry Shockwave",
  controlsSummary: "WASD / Arrows Move · Space 3-Hit Blade Combo · Shift Timed Golden Parry",
  objective: "Shatter crystal sentinel waves with perfect parries and 3-hit finishers",
  accentColor: "#38bdf8",
  secondaryColor: "#f59e0b",
};

export const PRISM_BREAKER_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("alpine-twilight");
  studio.postFx.configure({ grade: "twilight-bloom", bloomStrength: 0.54, vignette: 0.32 });
  studio.audio.setSoundscape("orbital-hum", 0.2);

  studio.shaders.createVolumetricSky({
    timeOfDay: 21.4,
    cloudDensity: 0.28,
    starIntensity: 0.92,
    auroraIntensity: 0.65,
    topColor: "#090d1f",
    horizonColor: "#1e1b4b",
    sunColor: "#38bdf8",
  });

  // Reflective twilight mirror water around the colosseum
  studio.shaders.createShaderWater({
    size: 260,
    waterLevel: -0.9,
    deepColor: "#09142b",
    shallowColor: "#1e3a8a",
    foamColor: "#7dd3fc",
    waveHeight: 0.16,
    waveSpeed: 0.85,
  });

  // Elevated crystal colosseum platform with iridescent GLSL trim
  const arenaMat = new THREE.MeshStandardMaterial({
    map: studio.textures.gridFloor("#38bdf8", "#0f172a", 12, 12),
    roughness: 0.24,
    metalness: 0.65,
  });
  const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(23, 24.5, 1.4, 32), arenaMat);
  arenaFloor.position.y = -0.7;
  arenaFloor.receiveShadow = true;
  scene.add(arenaFloor);

  const rimShaderMat = studio.shaders.createSurfaceShader("iridescent-chrome", {
    primaryColor: "#38bdf8",
    accentColor: "#a855f7",
    speed: 1.4,
  });
  const arenaRim = new THREE.Mesh(new THREE.TorusGeometry(23.1, 0.48, 12, 64), rimShaderMat);
  arenaRim.rotation.x = Math.PI / 2;
  arenaRim.position.y = 0.08;
  scene.add(arenaRim);

  // Towering refractive crystal spires around the arena edge
  const crystalMat = studio.shaders.createSurfaceShader("crystal-refraction", {
    primaryColor: "#a855f7",
    accentColor: "#38bdf8",
    speed: 1.2,
    opacity: 0.88,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(2.2 + (i % 3) * 0.9, 0), crystalMat);
    spire.scale.set(0.65, 2.8 + (i % 2) * 1.1, 0.65);
    spire.position.set(Math.cos(a) * 26.5, 2.6, Math.sin(a) * 26.5);
    spire.rotation.y = a;
    scene.add(spire);
  }

  studio.vfx.createGpuParticleField({
    kind: "plasma-sparks",
    count: 150,
    spread: 44,
    height: 16,
    color: "#38bdf8",
    speed: 1.5,
    size: 0.28,
  });

  // Articulated Blade Vanguard Hero with Energy Saber + Golden Parry Ring
  const hero = studio.prefabs.createTacticalTrooper("#1e293b", "#38bdf8");
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0.55, 1.15, 0.2);
  const bladeMat = studio.materials.emissive("#38bdf8", 2.4);
  const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.6), bladeMat);
  bladeMesh.position.z = 1.25;
  bladePivot.add(bladeMesh);
  hero.add(bladePivot);

  const parryAuraMat = studio.shaders.createSurfaceShader("energy-forcefield", {
    primaryColor: "#fbbf24",
    accentColor: "#38bdf8",
    speed: 3.0,
    opacity: 0.72,
  });
  const parrySphere = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), parryAuraMat);
  parrySphere.position.y = 1.15;
  parrySphere.visible = false;
  hero.add(parrySphere);

  const shadow = studio.createContactShadow(1.25);
  scene.add(hero, shadow);

  const motor = studio.behaviors.createTopDownMotor({
    maxSpeed: 15.5,
    accel: 68,
    drag: 12,
    dashSpeed: 30,
    dashDuration: 0.14,
    dashCooldown: 0.9,
  });
  const combat = studio.systems.createComboParryController({
    comboWindow: 0.72,
    attackDuration: 0.24,
    parryWindow: 0.32,
    parryCooldown: 0.48,
  });
  const knockback = studio.behaviors.createKnockbackSolver({ drag: 11 });
  const bladeTrail = studio.vfx.createMotionTrail({ maxPoints: 18, width: 0.36, color: "#38bdf8", opacity: 0.85 });

  // Enemy Crystal Sentinels with telegraphed parryable strikes
  const enemies = [];
  const waveDirector = studio.behaviors.createWaveDirector({ baseSpawnInterval: 2.3, waveDuration: 20, bossEvery: 3 });

  function spawnEnemy(isBoss) {
    const a = Math.random() * Math.PI * 2;
    const r = 19.5;
    const mesh = studio.prefabs.createGuardianDrone(isBoss ? "#a855f7" : "#4f46e5", "#f59e0b");
    mesh.scale.setScalar(isBoss ? 1.7 : 1.1);
    mesh.position.set(Math.cos(a) * r, 1.3, Math.sin(a) * r);
    const tellMat = studio.materials.emissive("#f59e0b", 2.4);
    const tellRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 24), tellMat);
    tellRing.rotation.x = Math.PI / 2;
    tellRing.visible = false;
    mesh.add(tellRing);
    scene.add(mesh);
    studio.motion.popIn(mesh, 0, isBoss ? 1.7 : 1.1);
    enemies.push({
      mesh,
      tellRing,
      hp: isBoss ? 6 : 2,
      isBoss,
      windup: 0,
      stunTimer: 0,
      attackCd: 1.4 + Math.random() * 1.2,
      speed: isBoss ? 6.0 : 8.2 + wave * 0.35,
    });
  }

  const vTip = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 2.5, 0);

  let score = 0;
  let lives = 4;
  let wave = 1;
  let combo = 1;
  let elapsed = 0;

  let px = 0;
  let pz = 4;
  let facingYaw = 0;

  function resetRun() {
    motor.reset();
    px = 0;
    pz = 4;
    facingYaw = 0;
    combat.reset();
    knockback.reset();
    bladeTrail.clear();
    waveDirector.reset();
    for (let i = enemies.length - 1; i >= 0; i--) {
      scene.remove(enemies[i].mesh);
    }
    enemies.length = 0;
    for (let i = 0; i < 4; i++) spawnEnemy(false);
    score = 0;
    lives = 4;
    wave = 1;
    combo = 1;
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
        : Math.sin(elapsed * 0.9);
      const iz = isPlaying
        ? Math.abs(analogY) > 0.02
          ? -analogY
          : (input.down ? 1 : 0) - (input.up ? 1 : 0)
        : Math.cos(elapsed * 0.9);

      const mStep = motor.step(step, ix, iz, false);
      const kb = knockback.step(step);
      px = THREE.MathUtils.clamp(px + mStep.dx + kb.dx, -21, 21);
      pz = THREE.MathUtils.clamp(pz + mStep.dz + kb.dz, -21, 21);
      if (mStep.speed > 0.4) {
        facingYaw = mStep.heading;
      }
      const mState = { x: px, z: pz, vx: motor.vx, vz: motor.vz, facingYaw };

      const cRes = combat.update(step, isPlaying ? input : { ...input, actionPressed: Math.sin(elapsed * 5) > 0.97, specialPressed: false });
      const cState = combat.getState();

      hero.position.set(mState.x, 0.05, mState.z);
      hero.rotation.y = mState.facingYaw;
      shadow.position.set(mState.x, 0.05, mState.z);

      // Animate 3-hit saber sweep + parry sphere
      bladePivot.rotation.y = (cState.comboStep === 2 ? -1 : 1) * (cState.swingArc - 0.55);
      parrySphere.visible = cState.isParrying;
      if (cState.isParrying) {
        parrySphere.rotation.y += step * 5;
      }

      vTip.set(0, 1.15, 2.6).applyAxisAngle(THREE.Object3D.DEFAULT_UP, mState.facingYaw + bladePivot.rotation.y).add(hero.position);
      bladeTrail.push(vTip);

      if (cRes.parryStarted && isPlaying) {
        studio.audio.play("shield");
        studio.motion.spring(parrySphere.scale, { x: [0.6, 1.15], y: [0.6, 1.15], z: [0.6, 1.15] }, { stiffness: 400, damping: 18 });
      }

      // Resolve melee slash arc hits
      if (cRes.struck) {
        if (isPlaying) studio.audio.play("dash");
        const reach = cRes.isFinisher ? 5.6 : 4.2;
        const dmg = cRes.isFinisher ? 2 : 1;
        if (cRes.isFinisher) {
          studio.particles.ring(hero.position, "#38bdf8", 5.8);
          studio.motion.spring(hero.scale, { y: [1.18, 1] }, { stiffness: 360, damping: 16 });
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          const dist = e.mesh.position.distanceTo(hero.position);
          if (dist <= reach) {
            e.hp -= dmg * (e.stunTimer > 0 ? 2 : 1);
            vDir.subVectors(e.mesh.position, hero.position).setY(0).normalize();
            e.mesh.position.addScaledVector(vDir, cRes.isFinisher ? 3.2 : 1.5);
            studio.particles.burst(e.mesh.position, cRes.isFinisher ? "#fbbf24" : "#38bdf8", 14, 10);
            if (e.hp <= 0) {
              const pts = (e.isBoss ? 600 : 180) * combo;
              score += pts;
              combo = Math.min(10, combo + 1);
              hud.setCombo(combo);
              studio.audio.play("explosion");
              studio.hitStop(cRes.isFinisher ? 0.06 : 0.035);
              studio.cameraRig.shake(0.28);
              studio.postFx.pulseChromatic(0.01);
              scene.remove(e.mesh);
              enemies.splice(i, 1);
            } else {
              studio.audio.play("hit");
            }
          }
        }
      }

      // Wave director
      if (isPlaying) {
        const wEvt = waveDirector.update(step);
        if (wEvt.waveChanged) {
          wave = wEvt.wave;
          hud.setWave(wave);
          sdk.levelComplete(wave - 1);
          hud.toast("COLOSSEUM WAVE " + wave);
          studio.audio.play("win");
        }
        if (wEvt.spawnBoss) spawnEnemy(true);
        if (wEvt.shouldSpawn && enemies.length < 7) spawnEnemy(false);
      }

      // Enemy pursuit + telegraphed parryable strike
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.stunTimer > 0) {
          e.stunTimer -= step;
          e.tellRing.visible = false;
          e.mesh.rotation.z = Math.sin(elapsed * 26) * 0.25;
          continue;
        }
        e.mesh.rotation.z = 0;
        vDir.subVectors(hero.position, e.mesh.position).setY(0);
        const dist = vDir.length() || 1;
        vDir.divideScalar(dist);

        if (e.windup > 0) {
          e.windup -= step;
          e.tellRing.visible = true;
          e.tellRing.scale.setScalar(1 + e.windup * 1.6);
          if (e.windup <= 0) {
            e.tellRing.visible = false;
            e.attackCd = 1.8;
            if (isPlaying && dist < 4.6) {
              if (combat.tryParryIncoming()) {
                // PERFECT GOLDEN PARRY SHOCKWAVE!
                e.stunTimer = 2.6;
                e.hp -= 2;
                combo = Math.min(10, combo + 2);
                const parryPts = 320 * combo;
                score += parryPts;
                hud.setCombo(combo);
                hud.toast("PERFECT PARRY SHOCKWAVE +" + parryPts);
                studio.audio.play("win");
                studio.hitStop(0.075);
                studio.cameraRig.shake(0.42);
                studio.postFx.pulseChromatic(0.015);
                studio.particles.ring(hero.position, "#fbbf24", 9.5);
                studio.particles.burst(e.mesh.position, "#fbbf24", 24, 14);
                e.mesh.position.addScaledVector(vDir, -4.5);
                if (e.hp <= 0) {
                  scene.remove(e.mesh);
                  enemies.splice(i, 1);
                }
              } else if (!kb.invulnerable) {
                lives -= 1;
                combo = 1;
                hud.setCombo(1);
                hud.setLives(lives);
                knockback.apply(vDir.x, vDir.z, 18, 1.4);
                studio.audio.play("hit");
                studio.hitStop(0.055);
                studio.cameraRig.shake(0.4);
                studio.postFx.pulseChromatic(0.013);
                if (lives <= 0) {
                  studio.audio.play("gameover");
                  hud.gameOver("Shattered in the Prism Colosseum");
                }
              }
            }
          }
        } else {
          e.tellRing.visible = false;
          e.attackCd = Math.max(0, e.attackCd - step);
          if (dist > 3.2) {
            e.mesh.position.x += vDir.x * e.speed * step;
            e.mesh.position.z += vDir.z * e.speed * step;
          } else if (e.attackCd <= 0) {
            e.windup = 0.55; // Golden parryable telegraph window
          }
          e.mesh.lookAt(hero.position.x, e.mesh.position.y, hero.position.z);
        }
      }

      if (isPlaying) {
        hud.setScore(Math.floor(score));
        hud.setEnergy(cState.comboStep * 33);
      }

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(vAttract, 30, 15, 0.28, elapsed);
      } else {
        studio.cameraRig.isometricAction(hero.position, mState.vx, mState.vz, step, { height: 15.5, backOffset: 14 });
      }

      studio.particles.update(step);
    },
    reset: resetRun,
    continueRun() {
      lives = 2;
      hud.setLives(lives);
    },
    dispose() {},
  };
}
`;
