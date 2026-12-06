import type { Game3DBlueprint } from "../engine3d/types";

export const MONOLITH_ASCEND_BLUEPRINT: Game3DBlueprint = {
  title: "Monolith Ascend",
  tagline: "Ride golden wind thermals across sculpted emerald waterfalls and wildflower meadows",
  genre: "platformer",
  lighting: "emerald-ruins",
  creator: "Player One Studio",
  heroName: "Zephyr Strider",
  heroSpec:
    "Agile emerald-and-brass explorer automaton trailing luminous golden wind ribbons through misty highlands",
  worldSpec:
    "Sculpted sunlit highland canyon with turquoise cliff waterfalls, golden-angle wildflower meadows, floating rune shrines, and updraft wind columns",
  enemies: [
    {
      name: "Stone Wardens",
      visual: "Spinning obsidian rune drones patrolling highland monoliths",
      behavior: "Orbit shrine summits — vault over them with double-jumps and wind glides",
    },
  ],
  collectible: "Golden Sun-Shrine Shards & Wind Thermals",
  signatureMechanic: "Updraft Wind-Gliding & Double-Jump Squash",
  controlsSummary: "WASD / Arrows Move · Space Double-Jump & Wind Glide · Shift Air Dash",
  objective: "Ascend the sculpted canyon waterfalls and awaken every sunlit shrine",
  accentColor: "#10b981",
  secondaryColor: "#fbbf24",
};

export const MONOLITH_ASCEND_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("emerald-ruins");
  studio.postFx.configure({ grade: "painterly-anime", bloomStrength: 0.4, saturation: 1.18, warmth: 0.08 });
  studio.audio.setSoundscape("jungle-breeze", 0.24);

  studio.shaders.createVolumetricSky({
    timeOfDay: 14.5,
    cloudDensity: 0.45,
    starIntensity: 0.04,
    topColor: "#0ea5e9",
    horizonColor: "#bef264",
    sunColor: "#fef08a",
  });

  // Sculpted emerald highland terrain + turquoise Gerstner cove water
  const terrain = studio.worldCraft.createTerrainField({
    size: 136,
    segments: 84,
    maxHeight: 13.5,
    waterLevel: -0.6,
    seed: 2.71,
    style: "jungle-trail",
    includeWater: false,
  });

  studio.shaders.createShaderWater({
    size: 165,
    waterLevel: -0.45,
    deepColor: "#0f766e",
    shallowColor: "#2dd4bf",
    foamColor: "#ecfeff",
    waveHeight: 0.24,
    waveSpeed: 1.1,
  });

  // Golden-angle (137.5 deg) phyllotaxis wildflower meadows + wind-swayed tropical palms
  studio.systems.createPhyllotaxisFlora({
    count: 240,
    radius: 48,
    innerClearRadius: 4,
    heightAt: (x, z) => terrain.heightAt(x, z),
    petalColors: ["#fbbf24", "#fb7185", "#a78bfa", "#fef08a", "#38bdf8"],
    stemColor: "#15803d",
    windStrength: 0.35,
  });

  studio.shaders.createInstancedBiome({
    kind: "tropical-palms",
    count: 58,
    radius: 56,
    innerClearRadius: 11,
    heightAt: (x, z) => Math.max(0.2, terrain.heightAt(x, z)),
    primaryColor: "#16a34a",
    accentColor: "#854d0e",
    windStrength: 0.3,
  });

  // Cliff waterfalls cascading into the turquoise cove
  const wf1 = studio.prefabs.createWaterfall(5.2, 11.5, "#38bdf8");
  wf1.position.set(-22, 0, -24);
  wf1.rotation.y = 0.65;
  scene.add(wf1);

  const wf2 = studio.prefabs.createWaterfall(4.4, 9.5, "#2dd4bf");
  wf2.position.set(26, 0, -18);
  wf2.rotation.y = -0.75;
  scene.add(wf2);

  studio.vfx.createGpuParticleField({
    kind: "petals",
    count: 150,
    spread: 56,
    height: 18,
    color: "#fef08a",
    speed: 1.6,
    size: 0.26,
  });

  // Floating stone monolith platforms & wind thermal updrafts
  const platGeo = new THREE.CylinderGeometry(3.4, 2.7, 1.3, 8);
  const platMat = new THREE.MeshStandardMaterial({
    map: studio.textures.stoneTile(2, 2),
    color: "#64748b",
    roughness: 0.78,
  });
  const platforms = [];
  const thermalMat = studio.shaders.createSurfaceShader("energy-forcefield", {
    primaryColor: "#2dd4bf",
    accentColor: "#fef08a",
    speed: 2.2,
    opacity: 0.32,
  });
  const thermals = [];

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 14 + (i % 3) * 10;
    const py = Math.max(terrain.heightAt(Math.cos(a) * r, Math.sin(a) * r) + 3.2, 4.5 + (i % 4) * 2.4);
    const plat = new THREE.Mesh(platGeo, platMat);
    plat.position.set(Math.cos(a) * r, py, Math.sin(a) * r);
    plat.castShadow = true;
    plat.receiveShadow = true;
    scene.add(plat);
    platforms.push({ x: plat.position.x, y: py + 0.65, z: plat.position.z, r: 3.4 });

    if (i % 2 === 0) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 11, 14, 1, true), thermalMat);
      col.position.set(Math.cos(a + 0.32) * (r - 4), py - 3.5, Math.sin(a + 0.32) * (r - 4));
      scene.add(col);
      thermals.push({ x: col.position.x, z: col.position.z, r: 2.6, topY: py + 5.5 });
    }
  }

  // Hero Explorer + Platformer Physics + Golden Wind Ribbon Trail
  const hero = studio.prefabs.createExplorerBot(blueprint.accentColor || "#10b981", blueprint.secondaryColor || "#fbbf24");
  const shadow = studio.createContactShadow(1.1);
  scene.add(hero, shadow);
  const body = studio.behaviors.createPlatformerBody({ gravity: 28, jumpSpeed: 14.2, maxJumps: 2, coyoteTime: 0.16, jumpBuffer: 0.16 });
  const windTrail = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.42, color: "#fbbf24", opacity: 0.78 });

  // Collectible Shrines & Patrolling Rune Drones
  const shrines = [];
  for (let i = 0; i < 10; i++) {
    const s = studio.prefabs.createCollectibleShard("#fbbf24");
    const p = platforms[i % platforms.length];
    const ang = i * 1.1;
    const sx = i < 8 ? p.x : Math.cos(ang) * 24;
    const sz = i < 8 ? p.z : Math.sin(ang) * 24;
    const sy = i < 8 ? p.y + 1.5 : terrain.heightAt(sx, sz) + 1.8;
    s.position.set(sx, sy, sz);
    scene.add(s);
    studio.motion.popIn(s, i * 45, 1);
    studio.animator.attach(s, "hoverBob", { amplitude: 0.3, speed: 3.4, phase: i });
    shrines.push({ mesh: s, collected: false });
  }

  const wardens = [];
  for (let i = 0; i < 4; i++) {
    const w = studio.prefabs.createGuardianDrone("#475569", "#f97316");
    scene.add(w);
    studio.animator.attach(w, "orbitHalo", { speed: 2.6 });
    wardens.push({ mesh: w, angle: (i / 4) * Math.PI * 2, radius: 16 + i * 6, height: 4.5 + i * 1.4 });
  }

  const vCamOff = new THREE.Vector3();
  const vLook = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 6, 0);

  let hx = 0;
  let hy = 0;
  let hz = 16;
  let vx = 0;
  let vz = 0;
  let yaw = 0;
  let energy = 100;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let invuln = 0;
  let wasGrounded = true;
  let elapsed = 0;

  function sampleFloor(x, z, curY) {
    let best = Math.max(-0.2, terrain.heightAt(x, z));
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz <= p.r * p.r && curY >= p.y - 1.2) {
        if (p.y > best) best = p.y;
      }
    }
    return best;
  }

  function resetRun() {
    hx = 0;
    hz = 16;
    vx = 0;
    vz = 0;
    yaw = 0;
    energy = 100;
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    invuln = 0;
    body.reset();
    hy = Math.max(0.2, terrain.heightAt(hx, hz));
    windTrail.clear();
    shrines.forEach((s) => {
      s.collected = false;
      s.mesh.visible = true;
    });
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
        : Math.cos(elapsed * 0.7) * 0.65;
      const iz = isPlaying
        ? Math.abs(analogY) > 0.02
          ? -analogY
          : (input.down ? 1 : 0) - (input.up ? 1 : 0)
        : Math.sin(elapsed * 0.7) * 0.65;

      // Air dash on special
      if (isPlaying && input.specialPressed && energy >= 30) {
        energy -= 30;
        const dashDirX = ix !== 0 || iz !== 0 ? ix : -Math.sin(yaw);
        const dashDirZ = ix !== 0 || iz !== 0 ? iz : -Math.cos(yaw);
        const len = Math.hypot(dashDirX, dashDirZ) || 1;
        vx = (dashDirX / len) * 28;
        vz = (dashDirZ / len) * 28;
        studio.audio.play("dash");
        studio.particles.burst(hero.position, "#fbbf24", 14, 9);
      } else {
        energy = Math.min(100, energy + step * 16);
      }

      vx = THREE.MathUtils.damp(vx, ix * 14.5, 8, step);
      vz = THREE.MathUtils.damp(vz, iz * 14.5, 8, step);
      hx = THREE.MathUtils.clamp(hx + vx * step, -48, 48);
      hz = THREE.MathUtils.clamp(hz + vz * step, -48, 48);
      if (Math.hypot(vx, vz) > 0.6) {
        yaw = Math.atan2(-vx, -vz);
      }

      const floorY = sampleFloor(hx, hz, hy);
      const jumpPressed = isPlaying ? input.actionPressed : Math.sin(elapsed * 2.2) > 0.96;
      const res = body.step(step, floorY, hy, jumpPressed, isPlaying && input.action);
      hy = res.y;

      // Wind updraft thermal lift & gliding slowdown
      let inThermal = false;
      for (let i = 0; i < thermals.length; i++) {
        const th = thermals[i];
        if (Math.hypot(hx - th.x, hz - th.z) < th.r && hy < th.topY) {
          body.vy = Math.max(body.vy, 11.5);
          body.grounded = false;
          inThermal = true;
        }
      }
      if (isPlaying && input.action && body.vy < -2.4 && !body.grounded) {
        body.vy = -2.2;
      }

      if (res.jumped) {
        studio.audio.play("jump");
        studio.motion.spring(hero.scale, { y: [1.26, 1], x: [0.82, 1], z: [0.82, 1] }, { stiffness: 360, damping: 16 });
      }
      if (res.landed && !wasGrounded) {
        studio.motion.squashLanding(hero, 0.28);
        studio.particles.ring(hero.position, "#2dd4bf", 2.8);
      }
      wasGrounded = body.grounded;

      hero.position.set(hx, hy, hz);
      hero.rotation.y = yaw;
      shadow.position.set(hx, floorY + 0.05, hz);
      windTrail.push(hero.position);

      if (invuln > 0) {
        invuln -= step;
        hero.visible = Math.floor(invuln * 16) % 2 === 0;
      } else {
        hero.visible = true;
      }

      // Shrines collection
      let remaining = 0;
      for (let i = 0; i < shrines.length; i++) {
        const s = shrines[i];
        if (s.collected) continue;
        remaining++;
        s.mesh.rotation.y += step * 2.2;
        if (isPlaying && s.mesh.position.distanceToSquared(hero.position) < 6.2) {
          s.collected = true;
          s.mesh.visible = false;
          combo = Math.min(8, combo + 1);
          score += 220 * combo;
          energy = Math.min(100, energy + 25);
          hud.setCombo(combo);
          hud.toast("SUN SHRINE +" + 220 * combo);
          studio.audio.play("chime");
          studio.particles.burst(s.mesh.position, "#fbbf24", 16, 10);
          studio.particles.ring(s.mesh.position, "#10b981", 4.5);
        }
      }

      if (isPlaying && remaining === 0) {
        wave += 1;
        hud.setWave(wave);
        sdk.levelComplete(wave - 1);
        hud.toast("HIGHLAND ASCENDED — WAVE " + wave);
        studio.audio.play("win");
        shrines.forEach((s, idx) => {
          s.collected = false;
          s.mesh.visible = true;
          studio.motion.popIn(s.mesh, idx * 40, 1);
        });
      }

      // Patrolling Rune Wardens
      for (let i = 0; i < wardens.length; i++) {
        const w = wardens[i];
        w.angle += step * (0.45 + wave * 0.08) * (i % 2 === 0 ? 1 : -1);
        const wx = Math.cos(w.angle) * w.radius;
        const wz = Math.sin(w.angle) * w.radius;
        w.mesh.position.set(wx, Math.max(terrain.heightAt(wx, wz) + 2.2, w.height), wz);
        if (isPlaying && invuln <= 0 && w.mesh.position.distanceToSquared(hero.position) < 4.5) {
          lives -= 1;
          invuln = 1.6;
          combo = 1;
          hud.setCombo(1);
          hud.setLives(lives);
          studio.audio.play("hit");
          studio.hitStop(0.05);
          studio.cameraRig.shake(0.35);
          studio.postFx.pulseChromatic(0.01);
          if (lives <= 0) {
            studio.audio.play("gameover");
            hud.gameOver("Struck down by the Highland Wardens");
          }
        }
      }

      if (isPlaying) {
        if (inThermal) hud.toast("WIND THERMAL UPDRAFT!");
        hud.setScore(Math.floor(score));
        hud.setEnergy(Math.round(energy));
      }

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(vAttract, 38, 16, 0.24, elapsed);
      } else {
        vCamOff.set(Math.sin(yaw) * 11, 6.2, Math.cos(yaw) * 11);
        vLook.set(-Math.sin(yaw) * 5, 1.4, -Math.cos(yaw) * 5);
        studio.cameraRig.follow(hero.position, vCamOff, vLook, step, 6.5, 0);
      }

      studio.particles.update(step);
    },
    reset: resetRun,
    continueRun() {
      lives = 2;
      invuln = 2.2;
      hud.setLives(lives);
    },
    dispose() {},
  };
}
`;
