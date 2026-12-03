import type { Game3DBlueprint } from "../engine3d/types";

export const AETHER_VANGUARD_BLUEPRINT: Game3DBlueprint = {
  title: "Aether Vanguard",
  tagline: "Soar above a sunlit volumetric cloud sea defending floating sky islands",
  genre: "shooter",
  lighting: "alpine-twilight",
  creator: "Player One Studio",
  heroName: "Aether Interceptor",
  heroSpec:
    "Ivory-and-cobalt swept-wing sky-fighter with luminous cyan energy wings and dual contrail ribbons",
  worldSpec:
    "Floating emerald sky archipelago suspended above a sunlit volumetric cloud sea with soaring bird flocks and aerial sentinel drones",
  enemies: [
    {
      name: "Storm Corsairs",
      visual: "Crimson-and-steel sentinel drones with spinning orbital halos",
      behavior: "Flank across the cloud sea firing plasma volleys while guarding sky-rings",
    },
  ],
  collectible: "Golden Aether Sky-Rings & Energy Cores",
  signatureMechanic: "6-DOF Sky-Island Flight & Plasma Volley",
  controlsSummary: "WASD / Arrows Bank & Climb · Space Fire Plasma · Shift Afterburner",
  objective: "Clear enemy sky squadrons and thread floating island sky-rings",
  accentColor: "#38bdf8",
  secondaryColor: "#f59e0b",
};

export const AETHER_VANGUARD_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "painterly-anime", bloomStrength: 0.42, saturation: 1.16, warmth: 0.06 });
  studio.audio.setSoundscape("jungle-breeze", 0.22);

  studio.shaders.createVolumetricSky({
    timeOfDay: 15.8,
    cloudDensity: 0.54,
    starIntensity: 0.06,
    topColor: "#0284c7",
    horizonColor: "#bae6fd",
    sunColor: "#fef08a",
  });

  // Volumetric multi-layer drifting GLSL cloud sea + floating sky archipelago + GPU boid bird flock
  studio.systems.createCloudSea({
    size: 380,
    yLevel: -8,
    sunColor: "#fef08a",
    cloudColor: "#f8fafc",
    shadowColor: "#64748b",
    speed: 0.72,
  });

  const archipelago = studio.systems.createFloatingIslands({
    count: 10,
    radius: 68,
    minY: 2,
    maxY: 22,
    grassColor: "#22c55e",
    rockColor: "#57534e",
    seed: 6.18,
  });

  // Decorate floating islands with pine trees and beacons
  for (let i = 0; i < archipelago.islands.length; i++) {
    const isl = archipelago.islands[i];
    const tree = studio.prefabs.createPineTree("#15803d", "#78350f");
    tree.position.set(0, 1.0, 0);
    tree.scale.setScalar(0.9 + (i % 3) * 0.25);
    isl.group.add(tree);
  }

  const flock = studio.systems.createBoidFlock({
    count: 34,
    radius: 46,
    altitude: 17,
    color: "#ffffff",
    speed: 14.5,
  });

  studio.vfx.createGpuParticleField({
    kind: "petals",
    count: 140,
    spread: 72,
    height: 30,
    color: "#e0f2fe",
    speed: 1.8,
    size: 0.28,
  });

  // Hero Sky-Fighter + 6-DOF Flight Controller + Wingtip Contrails
  const hero = studio.prefabs.createStarfighter("#f8fafc", blueprint.accentColor || "#38bdf8");
  scene.add(hero);
  const flight = studio.systems.createAirshipFlightController({
    cruiseSpeed: 23,
    boostSpeed: 40,
    turnRate: 2.15,
    climbRate: 15,
    minY: 2.5,
    maxY: 32,
    boundsRadius: 84,
  });
  const wingTrailL = studio.vfx.createMotionTrail({ maxPoints: 24, width: 0.26, color: "#38bdf8", opacity: 0.78 });
  const wingTrailR = studio.vfx.createMotionTrail({ maxPoints: 24, width: 0.26, color: "#38bdf8", opacity: 0.78 });

  // Aerial Sky-Rings
  const ringGeo = new THREE.TorusGeometry(3.4, 0.24, 10, 32);
  const ringMat = studio.materials.emissive(blueprint.secondaryColor || "#f59e0b", 1.7);
  const skyRings = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.set(Math.cos(a) * 42, 10 + (i % 3) * 5, Math.sin(a) * 42);
    mesh.lookAt(0, mesh.position.y, 0);
    scene.add(mesh);
    skyRings.push({ mesh, cooldown: 0 });
  }

  // Enemy Sky-Corsair Drones + Elemental/Plasma Projectiles
  const spells = studio.systems.createSpellSystem({
    maxSpells: 42,
    onReaction: (evt) => {
      studio.particles.burst(evt.position, "#38bdf8", 20, 12);
      studio.particles.ring(evt.position, "#fbbf24", 6);
    },
  });

  const enemies = [];
  const waveDirector = studio.behaviors.createWaveDirector({ baseSpawnInterval: 2.4, waveDuration: 22, bossEvery: 3 });

  function spawnEnemy(isBoss) {
    const a = Math.random() * Math.PI * 2;
    const r = 46 + Math.random() * 24;
    const mesh = studio.prefabs.createGuardianDrone(isBoss ? "#dc2626" : "#ef4444", isBoss ? "#fbbf24" : "#38bdf8");
    mesh.scale.setScalar(isBoss ? 1.85 : 1.15);
    mesh.position.set(Math.cos(a) * r, 8 + Math.random() * 14, Math.sin(a) * r);
    scene.add(mesh);
    studio.motion.popIn(mesh, 0, isBoss ? 1.85 : 1.15);
    studio.animator.attach(mesh, "orbitHalo", { speed: 2.4 });
    enemies.push({
      mesh,
      position: mesh.position,
      radius: isBoss ? 2.8 : 1.7,
      hp: isBoss ? 5 : 2,
      isBoss,
      fireCd: 1.6 + Math.random() * 1.4,
      primedElement: null,
    });
  }

  // Scratch vectors (zero GC)
  const vFwd = new THREE.Vector3();
  const vRight = new THREE.Vector3();
  const vWingL = new THREE.Vector3();
  const vWingR = new THREE.Vector3();
  const vCamOff = new THREE.Vector3();
  const vLook = new THREE.Vector3();
  const vToHero = new THREE.Vector3();
  const vCenter = new THREE.Vector3(0, 11, 0);

  let score = 0;
  let lives = 4;
  let wave = 1;
  let combo = 1;
  let fireCd = 0;
  let invuln = 0;
  let elapsed = 0;

  function resetRun() {
    flight.reset(0, 13, 36);
    score = 0;
    lives = 4;
    wave = 1;
    combo = 1;
    fireCd = 0;
    invuln = 0;
    spells.clear();
    wingTrailL.clear();
    wingTrailR.clear();
    waveDirector.reset();
    for (let i = enemies.length - 1; i >= 0; i--) {
      scene.remove(enemies[i].mesh);
    }
    enemies.length = 0;
    for (let i = 0; i < 4; i++) spawnEnemy(false);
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

      let fState;
      if (isPlaying) {
        fState = flight.update(step, input, 0);
      } else {
        // Scenic autopilot figure-8 around the sky archipelago
        const t = elapsed * 0.42;
        flight.state.x = Math.sin(t) * 34;
        flight.state.z = Math.cos(t) * 34;
        flight.state.y = 14 + Math.sin(t * 2) * 3.5;
        flight.state.yaw = -t - Math.PI * 0.5;
        flight.state.roll = -0.32;
        flight.state.pitch = Math.cos(t * 2) * 0.14;
        fState = flight.state;
      }

      hero.position.set(fState.x, fState.y, fState.z);
      hero.rotation.order = "YXZ";
      hero.rotation.y = fState.yaw;
      hero.rotation.x = fState.pitch;
      hero.rotation.z = fState.roll;

      vFwd.set(-Math.sin(fState.yaw), Math.sin(fState.pitch) * 0.65, -Math.cos(fState.yaw)).normalize();
      vRight.set(Math.cos(fState.yaw), 0, -Math.sin(fState.yaw)).normalize();

      vWingL.copy(hero.position).addScaledVector(vRight, -2.1).addScaledVector(vFwd, -0.8);
      vWingR.copy(hero.position).addScaledVector(vRight, 2.1).addScaledVector(vFwd, -0.8);
      wingTrailL.push(vWingL);
      wingTrailR.push(vWingR);
      flock.setTarget(hero.position);

      if (invuln > 0) {
        invuln -= step;
        hero.visible = Math.floor(invuln * 16) % 2 === 0;
      } else {
        hero.visible = true;
      }

      // Player fire plasma bolts
      fireCd = Math.max(0, fireCd - step);
      if (isPlaying && input.action && fireCd <= 0) {
        fireCd = 0.16;
        const elem = combo >= 3 ? "lightning" : "frost";
        spells.cast(vWingL, vFwd, elem, { speed: 78, owner: "player", life: 1.8 });
        spells.cast(vWingR, vFwd, elem, { speed: 78, owner: "player", life: 1.8 });
        studio.audio.play("shoot");
      }

      // Sky-Ring pickups
      for (let i = 0; i < skyRings.length; i++) {
        const sr = skyRings[i];
        sr.mesh.rotation.z += step * 1.4;
        if (sr.cooldown > 0) sr.cooldown -= step;
        if (isPlaying && sr.cooldown <= 0 && sr.mesh.position.distanceToSquared(hero.position) < 20) {
          sr.cooldown = 4.5;
          combo = Math.min(8, combo + 1);
          score += 200 * combo;
          fState.energy = Math.min(100, fState.energy + 35);
          hud.setCombo(combo);
          hud.toast("SKY-RING BOOST x" + combo);
          studio.audio.play("boost");
          studio.particles.ring(sr.mesh.position, "#fbbf24", 7);
        }
      }

      // Wave director & enemy AI
      if (isPlaying) {
        const wEvt = waveDirector.update(step);
        if (wEvt.waveChanged) {
          wave = wEvt.wave;
          hud.setWave(wave);
          sdk.levelComplete(wave - 1);
          hud.toast(wEvt.spawnBoss ? "SKY CORSAIR BOSS INBOUND!" : "WAVE " + wave);
          studio.audio.play("win");
        }
        if (wEvt.spawnBoss) spawnEnemy(true);
        if (wEvt.shouldSpawn && enemies.length < 7) spawnEnemy(false);
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        vToHero.subVectors(hero.position, e.mesh.position);
        const dist = vToHero.length() || 1;
        vToHero.divideScalar(dist);
        e.mesh.position.addScaledVector(vToHero, step * (e.isBoss ? 7.5 : 10.5));
        e.mesh.lookAt(hero.position);
        e.fireCd -= step;
        if (isPlaying && e.fireCd <= 0 && dist < 56) {
          e.fireCd = e.isBoss ? 1.2 : 2.5;
          spells.cast(e.mesh.position, vToHero, "fire", { speed: 34, owner: "enemy", life: 2.2 });
        }
      }

      // Player hits on enemies
      const hits = spells.checkHits(enemies, "player");
      for (let h = 0; h < hits.length; h++) {
        const idx = hits[h].targetIndex;
        const e = enemies[idx];
        if (!e) continue;
        e.hp -= hits[h].reaction ? 2 : 1;
        studio.particles.burst(e.mesh.position, "#38bdf8", 12, 9);
        if (e.hp <= 0) {
          const pts = (e.isBoss ? 650 : 180) * combo;
          score += pts;
          combo = Math.min(8, combo + 1);
          hud.setCombo(combo);
          studio.audio.play("explosion");
          studio.hitStop(e.isBoss ? 0.065 : 0.035);
          studio.cameraRig.shake(e.isBoss ? 0.42 : 0.2);
          studio.postFx.pulseChromatic(0.009);
          studio.particles.burst(e.mesh.position, "#fbbf24", 22, 13);
          scene.remove(e.mesh);
          enemies.splice(idx, 1);
        } else {
          studio.audio.play("hit");
        }
      }

      // Enemy shots hitting player
      if (isPlaying && invuln <= 0) {
        const playerHits = spells.checkHits([{ position: hero.position, radius: 1.6 }], "enemy");
        if (playerHits.length > 0) {
          lives -= 1;
          invuln = 1.6;
          combo = 1;
          hud.setCombo(1);
          hud.setLives(lives);
          studio.audio.play("hit");
          studio.cameraRig.shake(0.38);
          studio.postFx.pulseChromatic(0.012);
          if (lives <= 0) {
            studio.audio.play("gameover");
            hud.gameOver("Aether Interceptor downed over the cloud sea");
          }
        }
      }

      if (isPlaying) {
        hud.setScore(Math.floor(score));
        hud.setSpeed(Math.round(fState.speed * 7.5));
        hud.setEnergy(Math.round(fState.energy));
      }

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(vCenter, 46, 20, 0.22, elapsed);
      } else {
        vCamOff.set(Math.sin(fState.yaw) * 11.5, 4.2, Math.cos(fState.yaw) * 11.5);
        vLook.copy(vFwd).multiplyScalar(14);
        studio.cameraRig.follow(hero.position, vCamOff, vLook, step, 7.2, -fState.roll * 0.25);
        studio.cameraRig.setFov(fState.speed > 30 ? 73 : 62, step);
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
