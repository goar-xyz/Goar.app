import type { Game3DBlueprint } from "../engine3d/types";

export const IRON_SECTOR_FPS_BLUEPRINT: Game3DBlueprint = {
  title: "Iron Sector FPS",
  tagline: "Breach a rain-slick industrial shipyard in tactical first-person combat with live container cover",
  genre: "shooter",
  lighting: "deep-orbital",
  creator: "Player One Studio",
  heroName: "Vanguard Carbine Rig",
  heroSpec:
    "Camera-mounted matte-carbon tactical rifle with cyan holographic optic, live recoil kick, and amber muzzle flash",
  worldSpec:
    "Rain-soaked shipping container yard with wet puddles, towering floodlights, AABB steel cover corridors, and storm rain",
  enemies: [
    {
      name: "Sector Flank Troopers",
      visual: "Armored crimson-visor industrial sentries advancing from container alleys",
      behavior: "Check line-of-sight around shipping containers, flank your position, and fire telegraphed plasma bursts",
    },
  ],
  collectible: "Tactical Med-Cells & Overcharge Ammo Packs",
  signatureMechanic: "True First-Person Twin-Stick / Swipe Aim with Real Cover Line-of-Sight",
  controlsSummary: "Left Stick Move · Right Swipe/Arrows Turn · Action Fire · Special Reload",
  objective: "Clear escalating tactical flank waves across the rainy container yard",
  accentColor: "#38bdf8",
  secondaryColor: "#f59e0b",
};

export const IRON_SECTOR_FPS_SOURCE = `function createGame(ctx) {
  const { THREE, scene, camera, studio, hud, blueprint, sdk } = ctx;
  const lightRefs = studio.setupLighting("deep-orbital");
  studio.postFx.configure({ grade: "noir-neon", bloomStrength: 0.45, vignette: 0.42, warmth: -0.06 });
  studio.audio.setSoundscape("rain-squall", 0.25);

  const atmo = studio.worldCraft.createAtmosphereController({
    keyLight: lightRefs.keyLight,
    hemiLight: lightRefs.hemiLight,
    rimLight: lightRefs.rimLight,
    initialTimeOfDay: 22.4,
    cycleSpeed: 0,
    weather: "rain",
    particleCount: 420,
  });

  // Procedural industrial container shipyard with real AABB collision & line-of-sight checks
  const yard = studio.worldCraft.createTacticalYard({
    size: 92,
    containerCount: 16,
    accentHex: blueprint.accentColor || "#38bdf8",
    seed: 19,
  });

  // Camera-mounted High-Detail First-Person Tactical Rifle Viewmodel + Dynamic Muzzle Flash PointLight
  const weaponRig = studio.prefabs.createFpsWeaponRig("#1a1e26", blueprint.accentColor || "#38bdf8");
  weaponRig.position.set(0.31, -0.27, -0.56);
  camera.add(weaponRig);

  const muzzleFlash = weaponRig.getObjectByName("muzzle") || new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    studio.materials.emissive("#fde047", 4.0)
  );
  const muzzleLight = new THREE.PointLight("#fde047", 0, 18, 1.5);
  muzzleLight.position.set(0, 0.04, -1.05);
  weaponRig.add(muzzleLight);

  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.011, 0.015, 20),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.9, depthTest: false })
  );
  reticle.position.set(0, 0, -1.1);
  camera.add(reticle);

  const fpsCtl = studio.behaviors.createFpsController({
    walkSpeed: 12.5,
    sprintSpeed: 18,
    turnSpeed: 2.3,
    fireInterval: 0.13,
    maxAmmo: 24,
    reloadTime: 1.0,
    boundsRadius: yard.boundsRadius - 2,
  });

  // Tracer bolt pools
  const playerTracers = [];
  const enemyTracers = [];
  const tracerGeo = new THREE.BoxGeometry(0.06, 0.06, 1.55);
  const playerTracerMat = studio.materials.emissive("#7dd3fc", 3.6);
  const enemyTracerMat = studio.materials.emissive("#f97316", 3.4);

  function spawnTracer(pool, mat, pos, dir, speed) {
    const mesh = new THREE.Mesh(tracerGeo, mat);
    mesh.position.copy(pos);
    mesh.lookAt(pos.x + dir.x, pos.y + dir.y, pos.z + dir.z);
    scene.add(mesh);
    pool.push({ mesh, dir: dir.clone().normalize(), speed, life: 1.3 });
  }

  // Tactical Troopers & Industrial Med-Supply Crates (replacing sci-fi shards)
  const troopers = [];
  const pickups = [];

  function spawnWave(waveNum) {
    const count = Math.min(10, 3 + waveNum * 2);
    for (let i = 0; i < count; i++) {
      const sp = yard.spawnPoints[(i + waveNum * 3) % yard.spawnPoints.length] || { x: (i - 2) * 8, z: -22 };
      const mesh = studio.prefabs.createTacticalTrooper("#232732", "#ef4444");
      mesh.position.set(sp.x, 0, sp.z);
      scene.add(mesh);
      studio.motion.popIn(mesh, i * 60, 1.05);
      troopers.push({
        mesh,
        hp: 2 + Math.floor(waveNum / 2),
        speed: 4.8 + Math.min(3.5, waveNum * 0.4),
        fireCd: 1.0 + Math.random() * 1.4,
        strafeDir: i % 2 === 0 ? 1 : -1,
      });
    }
  }

  function spawnPickup(pos) {
    const crate = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.44, 0.52),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4, metalness: 0.2 })
    );
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.54),
      new THREE.MeshStandardMaterial({ color: "#10b981", emissive: "#10b981", emissiveIntensity: 1.8 })
    );
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.32, 0.54),
      new THREE.MeshStandardMaterial({ color: "#10b981", emissive: "#10b981", emissiveIntensity: 1.8 })
    );
    crate.add(box, crossH, crossV);
    crate.position.set(pos.x, 0.45, pos.z);
    scene.add(crate);
    pickups.push({ mesh: crate, life: 14 });
  }

  const vEye = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vMuzzle = new THREE.Vector3();
  const vAttractCenter = new THREE.Vector3(0, 3.2, 0);

  let score = 0;
  let lives = 5;
  let wave = 1;
  let combo = 1;
  let comboTimer = 0;
  let flashTimer = 0;
  let invuln = 0;
  let elapsed = 0;

  function clearEntities() {
    while (troopers.length) scene.remove(troopers.pop().mesh);
    while (playerTracers.length) scene.remove(playerTracers.pop().mesh);
    while (enemyTracers.length) scene.remove(enemyTracers.pop().mesh);
    while (pickups.length) scene.remove(pickups.pop().mesh);
  }

  function resetRun() {
    clearEntities();
    fpsCtl.reset(0, 22, 0);
    score = 0;
    lives = 5;
    wave = 1;
    combo = 1;
    comboTimer = 0;
    flashTimer = 0;
    invuln = 0;
    spawnWave(1);
    hud.setScore(0);
    hud.setLives(5);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(100);
    hud.setSpeed(null);
  }

  resetRun();

  return {
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;
      const isPlaying = mode === "playing";
      weaponRig.visible = isPlaying;
      reticle.visible = isPlaying;

      atmo.update(step, camera.position);

      if (isPlaying) {
        const analogX = typeof input.moveX === "number" ? input.moveX : 0;
        const analogY = typeof input.moveY === "number" ? input.moveY : 0;
        const lookX = typeof input.lookX === "number" ? input.lookX : 0;

        const forward = Math.abs(analogY) > 0.05 ? analogY : (input.up ? 1 : 0) - (input.down ? 1 : 0);
        const turnAxis =
          Math.abs(lookX) > 0.002
            ? lookX * 14
            : Math.abs(analogX) > 0.05
            ? analogX
            : (input.right ? 1 : 0) - (input.left ? 1 : 0);

        const st = fpsCtl.step(
          step,
          {
            forward,
            turn: turnAxis,
            sprint: false,
            fire: Boolean(input.action),
            reloadPressed: Boolean(input.specialPressed),
            aimY: input.pointerY * 0.45,
          },
          0
        );

        // Enforce shipping container cover collisions
        const resolved = yard.resolveCollision(st.x, st.z, 1.05);
        fpsCtl.x = resolved.x;
        fpsCtl.z = resolved.z;

        vEye.set(fpsCtl.x, 1.72, fpsCtl.z);
        studio.cameraRig.tacticalFps(vEye, st.yaw, st.pitch, st.bobOffset, st.recoil, step);

        // Weapon bob + turning sway + recoil kickback animation
        weaponRig.position.set(
          0.31 + Math.cos(fpsCtl.bobPhase * 0.5) * 0.018 - turnAxis * 0.014,
          -0.27 + Math.abs(st.bobOffset) * 0.35,
          -0.56 + st.recoil * 0.11
        );
        weaponRig.rotation.set(st.recoil * 0.25, -turnAxis * 0.04, -turnAxis * 0.05);

        if (st.reloaded) {
          studio.audio.play("reload");
          hud.toast("Magazine Reloaded");
        }

        if (st.fired) {
          studio.audio.play("shoot");
          flashTimer = 0.055;
          muzzleFlash.visible = true;
          muzzleFlash.rotation.z = Math.random() * Math.PI;
          muzzleLight.intensity = 10;
          vDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
          vMuzzle.set(0.24, -0.14, -1.05).applyQuaternion(camera.quaternion).add(camera.position);
          spawnTracer(playerTracers, playerTracerMat, vMuzzle, vDir, 95);
        }

        if (flashTimer > 0) {
          flashTimer -= step;
          muzzleLight.intensity = Math.max(0, (flashTimer / 0.055) * 10);
          if (flashTimer <= 0) {
            muzzleFlash.visible = false;
            muzzleLight.intensity = 0;
          }
        }

        hud.setEnergy(Math.round((st.ammo / fpsCtl.maxAmmo) * 100));
      } else {
        studio.cameraRig.orbitAttract(vAttractCenter, 28, 12, 0.22, elapsed);
      }

      if (invuln > 0) invuln -= step;
      if (comboTimer > 0) {
        comboTimer -= step;
        if (comboTimer <= 0) {
          combo = 1;
          hud.setCombo(1);
        }
      }

      // Update player tracer bolts
      for (let i = playerTracers.length - 1; i >= 0; i--) {
        const b = playerTracers[i];
        b.mesh.position.addScaledVector(b.dir, b.speed * step);
        b.life -= step;
        let remove = b.life <= 0 || yard.resolveCollision(b.mesh.position.x, b.mesh.position.z, 0.12).hit;

        if (!remove) {
          for (let j = troopers.length - 1; j >= 0; j--) {
            const t = troopers[j];
            const dx = b.mesh.position.x - t.mesh.position.x;
            const dz = b.mesh.position.z - t.mesh.position.z;
            const dy = b.mesh.position.y - 1.35;
            if (dx * dx + dz * dz < 1.1 && Math.abs(dy) < 1.4) {
              t.hp--;
              remove = true;
              studio.particles.burst(b.mesh.position, "#38bdf8", 10, 8);
              if (t.hp <= 0) {
                combo = Math.min(10, combo + 1);
                comboTimer = 4.5;
                score += 150 * combo;
                hud.setScore(score);
                hud.setCombo(combo);
                studio.audio.play("explosion");
                studio.particles.ring(t.mesh.position, "#f59e0b", 3.5);
                if (Math.random() < 0.32) spawnPickup(t.mesh.position);
                scene.remove(t.mesh);
                troopers.splice(j, 1);
              } else {
                studio.audio.play("hit");
              }
              break;
            }
          }
        }

        if (remove) {
          scene.remove(b.mesh);
          playerTracers.splice(i, 1);
        }
      }

      // Update troopers AI with line-of-sight tactical flanking
      for (let i = 0; i < troopers.length; i++) {
        const t = troopers[i];
        const dx = fpsCtl.x - t.mesh.position.x;
        const dz = fpsCtl.z - t.mesh.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        t.mesh.rotation.y = Math.atan2(dx, dz);

        if (isPlaying) {
          const los = yard.hasLineOfSight(t.mesh.position.x, t.mesh.position.z, fpsCtl.x, fpsCtl.z);
          const nx =
            t.mesh.position.x +
            ((dx / dist) * (dist > 11 ? 1 : 0.15) - (dz / dist) * 0.45 * t.strafeDir) * t.speed * step;
          const nz =
            t.mesh.position.z +
            ((dz / dist) * (dist > 11 ? 1 : 0.15) + (dx / dist) * 0.45 * t.strafeDir) * t.speed * step;
          const res = yard.resolveCollision(nx, nz, 0.9);
          t.mesh.position.x = res.x;
          t.mesh.position.z = res.z;
          if (res.hit) t.strafeDir *= -1;

          t.fireCd -= step;
          if (los && dist < 34 && t.fireCd <= 0) {
            t.fireCd = Math.max(0.9, 2.2 - wave * 0.12) + Math.random() * 0.6;
            vDir.set(dx / dist, (1.55 - 1.45) / dist, dz / dist).normalize();
            vMuzzle.set(t.mesh.position.x, 1.45, t.mesh.position.z);
            spawnTracer(enemyTracers, enemyTracerMat, vMuzzle, vDir, 30);
          }
        }
      }

      // Enemy plasma tracers
      for (let i = enemyTracers.length - 1; i >= 0; i--) {
        const b = enemyTracers[i];
        b.mesh.position.addScaledVector(b.dir, b.speed * step);
        b.life -= step;
        let remove = b.life <= 0 || yard.resolveCollision(b.mesh.position.x, b.mesh.position.z, 0.12).hit;
        if (!remove && isPlaying && invuln <= 0) {
          const d2 =
            (b.mesh.position.x - fpsCtl.x) ** 2 + (b.mesh.position.z - fpsCtl.z) ** 2;
          if (d2 < 1.15) {
            remove = true;
            lives--;
            invuln = 1.0;
            combo = 1;
            hud.setLives(lives);
            hud.setCombo(1);
            studio.audio.play("hit");
            studio.cameraRig.shake(0.45);
            studio.postFx.pulseChromatic(0.012);
            if (lives <= 0) {
              studio.audio.play("gameover");
              hud.gameOver("Overrun inside Iron Sector shipyard");
            }
          }
        }
        if (remove) {
          scene.remove(b.mesh);
          enemyTracers.splice(i, 1);
        }
      }

      // Med-cells
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.life -= step;
        const d2 = (p.mesh.position.x - fpsCtl.x) ** 2 + (p.mesh.position.z - fpsCtl.z) ** 2;
        if (isPlaying && d2 < 3.2) {
          lives = Math.min(6, lives + 1);
          fpsCtl.ammo = fpsCtl.maxAmmo;
          hud.setLives(lives);
          hud.toast("Med-Cell +1 & Full Mag");
          studio.audio.play("coin");
          scene.remove(p.mesh);
          pickups.splice(i, 1);
        } else if (p.life <= 0) {
          scene.remove(p.mesh);
          pickups.splice(i, 1);
        }
      }

      // Next tactical wave
      if (isPlaying && troopers.length === 0) {
        wave++;
        hud.setWave(wave);
        sdk.levelComplete(wave - 1);
        studio.audio.play("win");
        hud.toast("Sector Wave " + wave + " Inbound");
        spawnWave(wave);
      }

      studio.particles.update(step);
    },
    reset: resetRun,
    continueRun() {
      lives = 3;
      invuln = 2.0;
      fpsCtl.ammo = fpsCtl.maxAmmo;
      hud.setLives(lives);
    },
    dispose() {
      camera.remove(weaponRig);
      camera.remove(reticle);
      atmo.dispose();
    },
  };
}`;
