import type { Game3DBlueprint } from "../engine3d/types";

export const METEOR_CANYON_BLUEPRINT: Game3DBlueprint = {
  title: "Meteor Canyon",
  tagline: "Carve turquoise ocean waves by coastal boat through twilight fireflies and lightning squalls",
  genre: "dodger",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "Tidewater Skiff",
  heroSpec:
    "Warm teak-and-coral coastal runabout carving white-water foam wakes across dynamic Gerstner ocean swells",
  worldSpec:
    "Twilight coastal bay archipelago with a rotating red-and-white summit lighthouse, glowing timber harbor cabins, drifting fireflies, and distant storm lightning",
  enemies: [
    {
      name: "Storm Squall Meteors",
      visual: "Glowing volcanic sky-meteors plunging into the twilight bay",
      behavior: "Telegraph luminous sea-surface rings before impact — carve tight wakes around them for near-miss combos",
    },
  ],
  collectible: "Harbor Fireflies & Slalom Beacon Buoys",
  signatureMechanic: "Gerstner Ocean Buoyancy, Firefly Catching & Squall Dodge",
  controlsSummary: "WASD / Arrows Steer Boat · Shift Turbo Wake · Space Signal Flare",
  objective: "Catch glowing harbor fireflies and thread lighthouse buoys through rising storm squalls",
  accentColor: "#f97316",
  secondaryColor: "#14b8a6",
};

export const METEOR_CANYON_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "painterly-anime", bloomStrength: 0.46, saturation: 1.15, warmth: 0.08 });
  studio.audio.setSoundscape("ocean-surf", 0.26);

  studio.shaders.createVolumetricSky({
    timeOfDay: 19.2,
    cloudDensity: 0.56,
    starIntensity: 0.62,
    topColor: "#0f172a",
    horizonColor: "#fb7185",
    sunColor: "#fdba74",
  });

  // Sculpted coastal archipelago island + Gerstner Fresnel ocean water
  const terrain = studio.worldCraft.createTerrainField({
    size: 165,
    segments: 84,
    maxHeight: 13,
    waterLevel: 0,
    seed: 5.31,
    style: "island",
    includeWater: false,
  });

  const water = studio.shaders.createShaderWater({
    size: 280,
    waterLevel: 0,
    deepColor: "#0c3559",
    shallowColor: "#14b8a6",
    foamColor: "#e0f2fe",
    waveHeight: 0.38,
    waveSpeed: 1.35,
  });

  // Rotating red-and-white coastal lighthouse on island summit
  const lighthouse = studio.prefabs.createLighthouse("#f8fafc", "#ef4444");
  const lhY = Math.max(2, terrain.heightAt(0, 0));
  lighthouse.position.set(0, lhY - 0.3, 0);
  scene.add(lighthouse);
  const beaconBeam = lighthouse.getObjectByName("beam");

  // Warm timber coastal cabins & wind-swayed palms along the island shore
  const cabinOffsets = [[-10, 8], [11, -7], [-8, -11]];
  for (let i = 0; i < cabinOffsets.length; i++) {
    const [cx, cz] = cabinOffsets[i];
    const cy = terrain.heightAt(cx, cz);
    if (cy > 0.3) {
      const cab = studio.prefabs.createCoastalCabin("#78350f", "#dc2626");
      cab.position.set(cx, cy - 0.15, cz);
      cab.lookAt(cx * 2, cy, cz * 2);
      scene.add(cab);
    }
  }

  studio.shaders.createInstancedBiome({
    kind: "tropical-palms",
    count: 42,
    radius: 26,
    innerClearRadius: 6,
    heightAt: (x, z) => Math.max(0.25, terrain.heightAt(x, z)),
    primaryColor: "#15803d",
    accentColor: "#78350f",
    windStrength: 0.34,
  });

  // Twilight harbor lanterns, catchable golden fireflies & distant storm lightning
  const festival = studio.shaders.createFestivalRig({
    radius: 46,
    lanternCount: 16,
    fireflyCount: 44,
    autoFireworks: false,
    heightAt: () => 1.6,
    accentColor: "#fbbf24",
  });

  studio.systems.createStormLightning({
    radius: 82,
    interval: 6.2,
    boltColor: "#bae6fd",
    onFlash: () => {
      studio.cameraRig.shake(0.12);
    },
  });

  // Hero Coastal Motorboat + Buoyancy Controller + Dual White-Water Wake Trails
  const boat = studio.prefabs.createMotorboat("#f8fafc", blueprint.accentColor || "#f97316");
  scene.add(boat);
  const prop = boat.getObjectByName("prop");
  const boatCtrl = studio.behaviors.createBoatController({
    maxSpeed: 24,
    boostSpeed: 36,
    accel: 19,
    turnRate: 2.0,
    boundsRadius: 72,
  });
  const wakeL = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.42, color: "#e0f2fe", opacity: 0.62 });
  const wakeR = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.42, color: "#e0f2fe", opacity: 0.62 });

  // Glowing Harbor Slalom Beacon Buoys
  const buoys = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 34 + (i % 2) * 16;
    const g = studio.prefabs.createEnergyGate("#14b8a6");
    g.scale.setScalar(0.85);
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    g.lookAt(Math.cos(a + 0.5) * r, 0, Math.sin(a + 0.5) * r);
    scene.add(g);
    buoys.push({ mesh: g, cooldown: 0 });
  }

  // Incoming Storm Meteors with Sea-Surface Telegraph Rings
  const meteors = [];
  const ringGeo = new THREE.RingGeometry(2.2, 2.75, 24);
  ringGeo.rotateX(-Math.PI / 2);

  function spawnMeteor(targetX, targetZ) {
    const rock = studio.prefabs.createMeteorRock("#f97316");
    rock.scale.setScalar(1.25);
    const tx = targetX + (Math.random() - 0.5) * 26;
    const tz = targetZ + (Math.random() - 0.5) * 26;
    rock.position.set(tx, 34, tz);
    const ringMat = new THREE.MeshBasicMaterial({ color: "#fb7185", transparent: true, opacity: 0.8, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(tx, 0.22, tz);
    scene.add(rock, ring);
    meteors.push({ rock, ring, tx, tz, vy: 18 + wave * 2.2 });
  }

  const vWakeL = new THREE.Vector3();
  const vWakeR = new THREE.Vector3();
  const vAttract = new THREE.Vector3(0, 4, 0);

  let score = 0;
  let lives = 3;
  let wave = 1;
  let combo = 1;
  let invuln = 0;
  let meteorCd = 1.8;
  let elapsed = 0;

  function resetRun() {
    boatCtrl.reset(0, 38, Math.PI * 0.5);
    wakeL.clear();
    wakeR.clear();
    for (let i = meteors.length - 1; i >= 0; i--) {
      scene.remove(meteors[i].rock);
      scene.remove(meteors[i].ring);
    }
    meteors.length = 0;
    score = 0;
    lives = 3;
    wave = 1;
    combo = 1;
    invuln = 0;
    meteorCd = 1.8;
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

      if (beaconBeam) beaconBeam.rotation.y += step * 1.1;

      const analogX = typeof input.moveX === "number" ? input.moveX : 0;
      const analogY = typeof input.moveY === "number" ? input.moveY : 0;
      const steer = isPlaying
        ? Math.abs(analogX) > 0.02
          ? analogX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0)
        : 0.28;
      const throttle = isPlaying
        ? Math.abs(analogY) > 0.05
          ? analogY
          : input.up
          ? 1
          : input.down
          ? -0.4
          : 0.65
        : 0.72;
      const bState = boatCtrl.step(
        step,
        elapsed,
        {
          throttle,
          steer,
          boost: isPlaying && Boolean(input.special),
        },
        0
      );

      // Keep boat off the central dry island shore
      if (terrain.heightAt(bState.x, bState.z) > -0.1) {
        const d = Math.hypot(bState.x, bState.z) || 1;
        boatCtrl.x = (bState.x / d) * (d + 1.8);
        boatCtrl.z = (bState.z / d) * (d + 1.8);
        bState.x = boatCtrl.x;
        bState.z = boatCtrl.z;
      }

      const waveY = water.heightAt(bState.x, bState.z, elapsed);
      boat.position.set(bState.x, waveY + 0.12, bState.z);
      boat.rotation.set(bState.pitch, bState.heading, bState.roll);
      if (prop) prop.rotation.z += step * (8 + bState.speed * 0.8);

      const sinH = Math.sin(bState.heading);
      const cosH = Math.cos(bState.heading);
      vWakeL.set(bState.x + sinH * 2.1 - cosH * 0.7, waveY + 0.14, bState.z + cosH * 2.1 + sinH * 0.7);
      vWakeR.set(bState.x + sinH * 2.1 + cosH * 0.7, waveY + 0.14, bState.z + cosH * 2.1 - sinH * 0.7);
      wakeL.push(vWakeL);
      wakeR.push(vWakeR);

      if (isPlaying && input.actionPressed) {
        festival.launchFirework(new THREE.Vector3(bState.x, 12, bState.z), "#fbbf24");
        studio.audio.play("firework");
      }

      if (invuln > 0) {
        invuln -= step;
        boat.visible = Math.floor(invuln * 16) % 2 === 0;
      } else {
        boat.visible = true;
      }

      // Catch glowing fireflies
      if (isPlaying) {
        const caught = festival.checkCatchFirefly(boat.position, 3.8);
        if (caught > 0) {
          combo = Math.min(8, combo + 1);
          score += caught * 120 * combo;
          hud.setCombo(combo);
          studio.audio.play("chime");
          studio.particles.burst(boat.position, "#fbbf24", 10, 7);
        }
      }

      // Thread glowing harbor slalom buoys
      for (let i = 0; i < buoys.length; i++) {
        const b = buoys[i];
        if (b.cooldown > 0) b.cooldown -= step;
        if (isPlaying && b.cooldown <= 0 && b.mesh.position.distanceToSquared(boat.position) < 22) {
          b.cooldown = 6;
          combo = Math.min(8, combo + 1);
          score += 240 * combo;
          hud.setCombo(combo);
          hud.toast("HARBOR BUOY x" + combo);
          studio.audio.play("boost");
          studio.particles.ring(b.mesh.position, "#14b8a6", 6.5);
        }
      }

      // Storm Meteors
      if (isPlaying) {
        meteorCd -= step;
        if (meteorCd <= 0) {
          meteorCd = Math.max(0.65, 1.8 - wave * 0.12);
          spawnMeteor(bState.x, bState.z);
        }
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.rock.position.y -= m.vy * step;
        m.rock.rotation.x += step * 2.5;
        m.rock.rotation.z += step * 1.9;
        if (m.rock.position.y <= 0.4) {
          const dist = Math.hypot(m.tx - bState.x, m.tz - bState.z);
          studio.particles.burst(m.ring.position, "#38bdf8", 18, 11);
          studio.particles.ring(m.ring.position, "#f97316", 6.2);
          studio.audio.play("splash");
          if (isPlaying && invuln <= 0 && dist < 3.6) {
            lives -= 1;
            invuln = 1.7;
            combo = 1;
            hud.setCombo(1);
            hud.setLives(lives);
            studio.audio.play("hit");
            studio.hitStop(0.06);
            studio.cameraRig.shake(0.42);
            studio.postFx.pulseChromatic(0.013);
            if (lives <= 0) {
              studio.audio.play("gameover");
              hud.gameOver("Capsized by the Twilight Storm Squall");
            }
          } else if (isPlaying && dist < 8.5) {
            score += 110 * combo;
            hud.toast("CLOSE CALL +" + 110 * combo);
          }
          scene.remove(m.rock);
          scene.remove(m.ring);
          meteors.splice(i, 1);
        }
      }

      if (isPlaying) {
        score += step * bState.speed * 0.6;
        const nextWave = 1 + Math.floor(score / 1500);
        if (nextWave > wave) {
          wave = nextWave;
          hud.setWave(wave);
          sdk.levelComplete(wave - 1);
          hud.toast("SQUALL INTENSITY " + wave);
          studio.audio.play("win");
        }
        hud.setScore(Math.floor(score));
        hud.setSpeed(Math.round(bState.speed * 2.4));
        hud.setEnergy(Math.round(bState.boostEnergy));
      }

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(vAttract, 56, 17, 0.2, elapsed);
      } else {
        studio.cameraRig.chaseDrift(
          boat.position,
          bState.heading,
          THREE.MathUtils.clamp(bState.speed / 36, 0, 1),
          steer,
          step,
          { distance: 11.5, height: 5.2, baseFov: 60, boostFov: 72 }
        );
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
