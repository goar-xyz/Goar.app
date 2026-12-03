import type { Game3DBlueprint } from "../engine3d/types";

export const SUNSET_CONCRETE_BLUEPRINT: Game3DBlueprint = {
  title: "Sunset Concrete",
  tagline: "Carve a golden-hour rooftop skate plaza, launch quarter-pipes, and chain steel rail grinds & 360 kickflips",
  genre: "platformer",
  lighting: "golden-dusk",
  creator: "Player One Studio",
  heroName: "Sora Deck-07",
  heroSpec:
    "Golden-hour street skater on a neon-accented maple deck with dynamic carving lean, wheel sparks, and animated 360 kickflips",
  worldSpec:
    "Sun-drenched concrete skate park ringed by palm silhouettes, quarter-pipe launch ramps, steel grind rails, and floating trick rings",
  enemies: [
    {
      name: "Combo Decay & Out-of-Flow Landings",
      visual: "High-altitude golden trick hoops suspended over quarter-pipes and rail gaps",
      behavior: "Challenge clean ramp transfers and sustained steel rail grinds before the combo meter resets",
    },
  ],
  collectible: "Golden Trick Rings & Steel Rail Grind Sparks",
  signatureMechanic: "Proportional Carving Skate Physics, Quarter-Pipe Launches, Steel Rail Grinding & Mid-Air Kickflips",
  controlsSummary: "Analog Stick / Gyro Tilt Carve & Pump · Action Ollie · Special Air Kickflip / Grind Boost",
  objective: "Launch off quarter-pipes, grind steel rails, and chain kickflips through floating golden rings",
  accentColor: "#f97316",
  secondaryColor: "#38bdf8",
};

export const SUNSET_CONCRETE_SOURCE = `function createGame(ctx) {
  const { THREE, scene, studio, hud, blueprint, sdk } = ctx;
  studio.setupLighting("golden-dusk");
  studio.postFx.configure({ grade: "golden-cinema", bloomStrength: 0.42, vignette: 0.24, warmth: 0.14 });
  studio.audio.setSoundscape("city-dusk", 0.2);

  studio.shaders.createVolumetricSky({
    timeOfDay: 17.9,
    cloudDensity: 0.36,
    starIntensity: 0.12,
    topColor: "#1e2948",
    horizonColor: "#fb923c",
    sunColor: "#fde047",
  });

  // Sculpted concrete skate plaza bowl
  const terrain = studio.worldCraft.createTerrainField({
    size: 112,
    segments: 56,
    maxHeight: 2.2,
    style: "skate-plaza",
    includeWater: false,
  });

  // Perimeter palms & dusk warm street lamps
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 47 + (i % 2) * 4;
    const palm = studio.prefabs.createPalmTree(i % 2 === 0 ? "#10b981" : "#15803d", "#78350f");
    palm.position.set(Math.cos(a) * r, terrain.heightAt(Math.cos(a) * r, Math.sin(a) * r) - 0.3, Math.sin(a) * r);
    palm.scale.setScalar(1.1 + (i % 3) * 0.22);
    scene.add(palm);
  }

  // Quarter-pipe ramps around the plaza
  const rampDefs = [
    { x: 0, z: -22, yaw: 0, w: 7.5, h: 3.1 },
    { x: 22, z: 0, yaw: -Math.PI / 2, w: 7.5, h: 3.1 },
    { x: 0, z: 22, yaw: Math.PI, w: 7.5, h: 3.1 },
    { x: -22, z: 0, yaw: Math.PI / 2, w: 7.5, h: 3.1 },
    { x: -16, z: -16, yaw: Math.PI / 4, w: 6.0, h: 2.5 },
    { x: 16, z: 16, yaw: -Math.PI * 0.75, w: 6.0, h: 2.5 },
  ];
  for (const r of rampDefs) {
    const mesh = studio.prefabs.createSkateRamp(r.w, r.h, "#f97316");
    mesh.position.set(r.x, terrain.heightAt(r.x, r.z), r.z);
    mesh.rotation.y = r.yaw;
    scene.add(mesh);
  }

  // Steel grind rails in the plaza center
  const railDefs = [
    { x: 0, z: -8, length: 12, yaw: 0, height: 1.15 },
    { x: 0, z: 8, length: 12, yaw: 0, height: 1.15 },
    { x: -10, z: 0, length: 10, yaw: Math.PI / 2, height: 1.15 },
    { x: 10, z: 0, length: 10, yaw: Math.PI / 2, height: 1.15 },
  ];
  for (const rl of railDefs) {
    const mesh = studio.prefabs.createGrindRail(rl.length, rl.height, "#38bdf8");
    mesh.position.set(rl.x, terrain.heightAt(rl.x, rl.z), rl.z);
    mesh.rotation.y = rl.yaw;
    scene.add(mesh);
  }

  // Floating Golden Trick Rings suspended over ramps and rails
  const ringPositions = [
    [0, 4.6, -21],
    [21, 4.6, 0],
    [0, 4.6, 21],
    [-21, 4.6, 0],
    [0, 2.4, -8],
    [0, 2.4, 8],
    [-10, 2.4, 0],
    [10, 2.4, 0],
    [-15, 4.2, -15],
    [15, 4.2, 15],
  ];
  const rings = ringPositions.map(([x, y, z], idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.14, 12, 28),
      studio.materials.emissive(idx % 2 === 0 ? "#fde047" : "#38bdf8", 2.2)
    );
    ring.position.set(x, terrain.heightAt(x, z) + y, z);
    scene.add(ring);
    return { mesh: ring, x, y: ring.position.y, z, respawnTimer: 0 };
  });

  // Hero Skater + Wheel Trail + Sparks
  const skater = studio.prefabs.createSkateboardRider(blueprint.accentColor || "#f97316", blueprint.secondaryColor || "#38bdf8");
  const shadow = studio.createContactShadow(1.25);
  scene.add(skater, shadow);

  const deckTrail = studio.vfx.createMotionTrail({ maxPoints: 26, width: 0.34, color: "#f97316", opacity: 0.72 });
  const emberDust = studio.vfx.createGpuParticleField({
    kind: "embers",
    count: 90,
    spread: 60,
    height: 14,
    color: "#fde047",
    speed: 1.2,
    size: 6,
  });

  const skate = studio.behaviors.createSkateController({
    maxSpeed: 28,
    pumpAccel: 24,
    turnRate: 2.5,
    ollieSpeed: 13.4,
    gravity: 27,
    boundsRadius: 40,
  });

  let score = 0;
  let combo = 1;
  let comboTimer = 0;
  let flowEnergy = 50;
  let grindScoreAccum = 0;
  let sparkTimer = 0;
  let rampCooldown = 0;
  let elapsed = 0;
  let wasGrounded = true;

  function checkOnRail(x, y, z) {
    for (const rl of railDefs) {
      const baseY = terrain.heightAt(rl.x, rl.z) + rl.height;
      if (Math.abs(y - baseY) > 1.35) continue;
      if (rl.yaw === 0) {
        if (Math.abs(z - rl.z) < 1.15 && Math.abs(x - rl.x) <= rl.length * 0.52) {
          return { onRail: true, railY: baseY };
        }
      } else {
        if (Math.abs(x - rl.x) < 1.15 && Math.abs(z - rl.z) <= rl.length * 0.52) {
          return { onRail: true, railY: baseY };
        }
      }
    }
    return { onRail: false, railY: 0 };
  }

  function resetRun() {
    skate.reset(0, 14, 0);
    score = 0;
    combo = 1;
    comboTimer = 0;
    flowEnergy = 50;
    grindScoreAccum = 0;
    rampCooldown = 0;
    wasGrounded = true;
    deckTrail.clear();
    rings.forEach((r) => {
      r.respawnTimer = 0;
      r.mesh.visible = true;
    });
    hud.setScore(0);
    hud.setLives(3);
    hud.setWave(1);
    hud.setCombo(1);
    hud.setEnergy(50);
    hud.setSpeed(36);
  }

  resetRun();

  return {
    reset: resetRun,
    continueRun() {
      skate.reset(0, 14, 0);
      hud.toast("Drop Back In!");
    },
    update(dt, input, mode) {
      const step = Math.min(dt, 0.05);
      elapsed += step;
      if (rampCooldown > 0) rampCooldown = Math.max(0, rampCooldown - step);

      if (comboTimer > 0) {
        comboTimer -= step;
        if (comboTimer <= 0) {
          combo = 1;
          hud.setCombo(1);
        }
      }

      let steer = 0;
      let pump = 0;
      let olliePressed = false;
      let trickHeld = false;

      if (mode === "playing") {
        steer = Math.abs(input.moveX) > 0.04 ? input.moveX : (input.right ? 1 : 0) - (input.left ? 1 : 0);
        pump = Math.abs(input.moveY) > 0.04 ? input.moveY : (input.up ? 1 : 0) - (input.down ? 1 : 0);
        olliePressed = input.actionPressed;
        trickHeld = input.special || (!skate.grounded && input.action);
      } else {
        // Attract mode carves stylish figure-8 lines across ramps & rails
        steer = Math.sin(elapsed * 0.85) * 0.52;
        pump = 0.65;
        olliePressed = Math.sin(elapsed * 2.2) > 0.96;
        trickHeld = !skate.grounded;
      }

      const groundBase = terrain.heightAt(skate.x, skate.z);
      const railHit = checkOnRail(skate.x, skate.y, skate.z);
      const activeGround = railHit.onRail ? railHit.railY : groundBase;

      const res = skate.step(step, { steer, pump, olliePressed, trickHeld }, activeGround, railHit.onRail);

      // Quarter-pipe launch boost when carving into a ramp
      if (rampCooldown <= 0 && res.grounded) {
        for (const r of rampDefs) {
          if (Math.hypot(res.x - r.x, res.z - r.z) < 4.2 && res.speed > 10) {
            skate.launch(16.8, 5.5);
            rampCooldown = 0.9;
            studio.audio.play("boost");
            studio.particles.ring(skater.position, "#f97316", 4.0);
            if (mode === "playing") hud.toast("QUARTER-PIPE BIG AIR!");
            break;
          }
        }
      }

      if (res.ollied && mode === "playing") {
        studio.audio.play("jump");
        studio.motion.squashLanding(skater, 0.16);
      }

      if (res.grinding) {
        grindScoreAccum += step * 160;
        sparkTimer -= step;
        if (sparkTimer <= 0) {
          sparkTimer = 0.08;
          studio.particles.burst(new THREE.Vector3(res.x, res.y + 0.1, res.z), "#fde047", 5, 4.5);
          if (mode === "playing") studio.audio.play("grind");
        }
        if (mode === "playing" && grindScoreAccum >= 90) {
          const pts = Math.round(grindScoreAccum) * combo;
          grindScoreAccum = 0;
          score += pts;
          comboTimer = 4.0;
          hud.addScore(pts);
        }
      }

      if (!wasGrounded && res.grounded) {
        studio.motion.squashLanding(skater, 0.22);
        if (mode === "playing" && res.landedScore > 0) {
          combo = Math.min(12, combo + 1);
          comboTimer = 4.5;
          const total = res.landedScore * combo;
          score += total;
          flowEnergy = Math.min(100, flowEnergy + 18);
          studio.audio.play("coin");
          studio.particles.ring(new THREE.Vector3(res.x, res.y + 0.15, res.z), "#38bdf8", 4.2);
          hud.addScore(total);
          hud.setCombo(combo);
          hud.setWave(Math.max(1, 1 + Math.floor(score / 2500)));
          if (res.trickLabel) hud.toast(res.trickLabel + " +" + total);
        }
      }
      wasGrounded = res.grounded;

      // Apply skater transform + kickflip spin
      skater.position.set(res.x, res.y + 0.18, res.z);
      skater.rotation.set(
        res.grounded ? 0 : Math.sin(res.flipAngle) * 0.45,
        res.heading + res.spinAngle,
        -steer * 0.24 + (res.grinding ? Math.sin(elapsed * 18) * 0.09 : 0)
      );
      shadow.position.set(res.x, groundBase + 0.04, res.z);

      deckTrail.push(new THREE.Vector3(res.x, res.y + 0.22, res.z));
      deckTrail.setColor(res.grinding ? "#fde047" : !res.grounded ? "#38bdf8" : "#f97316");

      // Collect floating golden rings
      for (const r of rings) {
        if (r.respawnTimer > 0) {
          r.respawnTimer -= step;
          if (r.respawnTimer <= 0) r.mesh.visible = true;
          continue;
        }
        r.mesh.rotation.y += step * 2.1;
        if (mode === "playing" && Math.hypot(res.x - r.x, res.z - r.z) < 2.25 && Math.abs(res.y + 1.0 - r.y) < 2.4) {
          r.respawnTimer = 6.5;
          r.mesh.visible = false;
          combo = Math.min(12, combo + 1);
          comboTimer = 4.5;
          const pts = 300 * combo;
          score += pts;
          flowEnergy = Math.min(100, flowEnergy + 22);
          studio.audio.play("chime");
          studio.particles.burst(r.mesh.position, "#fde047", 14, 6);
          hud.addScore(pts);
          hud.setCombo(combo);
          hud.toast("RING CLEAR! +" + pts);
          sdk.sendScore(Math.round(score));
        }
      }

      if (mode === "playing") {
        flowEnergy = Math.max(10, flowEnergy - step * 3.5);
        hud.setEnergy(Math.round(flowEnergy));
        hud.setSpeed(Math.round(res.speed * 3.2));
      }

      emberDust.update(step, skater.position);

      if (mode === "attract") {
        studio.cameraRig.orbitAttract(new THREE.Vector3(res.x, res.y + 1.6, res.z), 13.5, 5.4, 0.36, elapsed);
      } else {
        studio.cameraRig.chaseDrift(
          new THREE.Vector3(res.x, res.y + 1.3, res.z),
          res.heading,
          THREE.MathUtils.clamp(res.speed / 28, 0, 1),
          steer,
          step,
          { distance: 9.8, height: 4.3, baseFov: 60, boostFov: 74 }
        );
      }
    },
  };
}`;
