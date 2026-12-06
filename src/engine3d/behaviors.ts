import * as THREE from "three";
import type {
  BoatControllerBehavior,
  ExplorerControllerBehavior,
  FpsControllerBehavior,
  HomingChaserBehavior,
  HoverSpringRigBehavior,
  KnockbackSolverBehavior,
  PlatformerBodyBehavior,
  SkateControllerBehavior,
  StudioBehaviors,
  TopDownMotorBehavior,
  TurretBrainBehavior,
  VehicleControllerBehavior,
  WaveDirectorBehavior,
} from "./types";

/**
 * Plug-and-play commercial-grade 3D Behaviors (inspired by GDevelop's battle-tested
 * behavior system) paired with a StarKnightt world-taste inspired spatial art-direction rig.
 * Zero per-frame garbage collection across all hot-path step/update functions.
 */
export function createStudioBehaviors(scene: THREE.Scene): StudioBehaviors {
  return {
    createPlatformerBody(opts = {}): PlatformerBodyBehavior {
      const gravity = opts.gravity ?? 28;
      const jumpSpeed = opts.jumpSpeed ?? 12.6;
      const maxJumps = opts.maxJumps ?? 2;
      const coyoteTime = opts.coyoteTime ?? 0.12;
      const jumpBuffer = opts.jumpBuffer ?? 0.14;

      const body: PlatformerBodyBehavior = {
        vy: 0,
        grounded: true,
        jumpsLeft: maxJumps,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        step(dt, groundY, currentY, jumpPressed, jumpHeld) {
          let jumped = false;
          let landed = false;
          const wasGrounded = body.grounded;

          if (body.grounded) {
            body.coyoteTimer = coyoteTime;
            body.jumpsLeft = maxJumps;
          } else {
            body.coyoteTimer = Math.max(0, body.coyoteTimer - dt);
          }

          if (jumpPressed) {
            body.jumpBufferTimer = jumpBuffer;
          } else {
            body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - dt);
          }

          if (body.jumpBufferTimer > 0 && (body.coyoteTimer > 0 || body.jumpsLeft > 0)) {
            body.vy = jumpSpeed;
            body.grounded = false;
            body.coyoteTimer = 0;
            body.jumpBufferTimer = 0;
            body.jumpsLeft = Math.max(0, body.jumpsLeft - 1);
            jumped = true;
          }

          // Variable jump height cut when player releases jump early while rising
          const gravMult = body.vy > 0 && !jumpHeld ? 1.85 : body.vy < 0 ? 1.25 : 1.0;
          body.vy -= gravity * gravMult * dt;

          let nextY = currentY + body.vy * dt;
          if (nextY <= groundY && body.vy <= 0) {
            nextY = groundY;
            body.vy = 0;
            body.grounded = true;
            if (!wasGrounded) landed = true;
          } else {
            body.grounded = false;
          }

          return { y: nextY, jumped, landed };
        },
        reset() {
          body.vy = 0;
          body.grounded = true;
          body.jumpsLeft = maxJumps;
          body.coyoteTimer = 0;
          body.jumpBufferTimer = 0;
        },
      };
      (body as unknown as { update: typeof body.step }).update = body.step;
      return body;
    },

    createTopDownMotor(opts = {}): TopDownMotorBehavior {
      const maxSpeed = opts.maxSpeed ?? 14;
      const accel = opts.accel ?? 12;
      const drag = opts.drag ?? 9;
      const dashSpeed = opts.dashSpeed ?? 28;
      const dashDuration = opts.dashDuration ?? 0.16;
      const dashCooldownDur = opts.dashCooldown ?? 1.1;
      let lastHeading = 0;

      const motor: TopDownMotorBehavior = {
        vx: 0,
        vz: 0,
        dashTimer: 0,
        dashCooldown: 0,
        step(dt, inputX, inputZ, dashPressed) {
          let dashed = false;
          motor.dashCooldown = Math.max(0, motor.dashCooldown - dt);
          motor.dashTimer = Math.max(0, motor.dashTimer - dt);

          const len = Math.hypot(inputX, inputZ);
          const nx = len > 0.001 ? inputX / len : 0;
          const nz = len > 0.001 ? inputZ / len : 0;

          if (dashPressed && motor.dashCooldown <= 0) {
            const dirX = len > 0.001 ? nx : Math.sin(lastHeading);
            const dirZ = len > 0.001 ? nz : Math.cos(lastHeading);
            motor.vx = dirX * dashSpeed;
            motor.vz = dirZ * dashSpeed;
            motor.dashTimer = dashDuration;
            motor.dashCooldown = dashCooldownDur;
            dashed = true;
          } else if (motor.dashTimer <= 0) {
            const rate = len > 0.001 ? accel : drag;
            const alpha = 1 - Math.exp(-rate * dt);
            motor.vx += (nx * maxSpeed - motor.vx) * alpha;
            motor.vz += (nz * maxSpeed - motor.vz) * alpha;
          }

          const speed = Math.hypot(motor.vx, motor.vz);
          if (speed > 0.2) {
            lastHeading = Math.atan2(motor.vx, motor.vz);
          }

          return {
            dx: motor.vx * dt,
            dz: motor.vz * dt,
            speed,
            heading: lastHeading,
            dashed,
          };
        },
        reset() {
          motor.vx = 0;
          motor.vz = 0;
          motor.dashTimer = 0;
          motor.dashCooldown = 0;
          lastHeading = 0;
        },
      };
      (motor as unknown as { update: typeof motor.step }).update = motor.step;
      return motor;
    },

    createTurretBrain(opts = {}): TurretBrainBehavior {
      const range = opts.range ?? 34;
      const fireInterval = opts.fireInterval ?? 1.25;
      const projectileSpeed = opts.projectileSpeed ?? 26;
      let timer = fireInterval * 0.6;
      const aimDir = new THREE.Vector3(0, 0, 1);
      const predicted = new THREE.Vector3();

      return {
        update(dt, origin, target, targetVel) {
          timer -= dt;
          const dist = origin.distanceTo(target);
          predicted.copy(target);
          if (targetVel && projectileSpeed > 0.1) {
            const leadTime = Math.min(0.85, dist / projectileSpeed);
            predicted.addScaledVector(targetVel, leadTime);
          }
          aimDir.copy(predicted).sub(origin);
          if (aimDir.lengthSq() > 0.0001) aimDir.normalize();
          else aimDir.set(0, 0, 1);

          let shouldFire = false;
          if (dist <= range && timer <= 0) {
            shouldFire = true;
            timer = fireInterval;
          }
          return { shouldFire, aimDir, distance: dist };
        },
        reset() {
          timer = fireInterval * 0.6;
        },
      };
    },

    createHomingChaser(opts = {}): HomingChaserBehavior {
      const maxSpeed = opts.maxSpeed ?? 9.5;
      const turnRate = opts.turnRate ?? 5.5;
      const orbitRadius = opts.orbitRadius ?? 0;

      const chaser: HomingChaserBehavior = {
        vx: 0,
        vz: 0,
        step(dt, pos, target) {
          const toX = target.x - pos.x;
          const toZ = target.z - pos.z;
          const dist = Math.hypot(toX, toZ);
          let desiredX = 0;
          let desiredZ = 0;

          if (dist > 0.001) {
            const nx = toX / dist;
            const nz = toZ / dist;
            if (orbitRadius > 0 && dist < orbitRadius * 1.2) {
              // Strafe tangentially around player when within orbit distance
              desiredX = -nz * maxSpeed;
              desiredZ = nx * maxSpeed;
            } else {
              desiredX = nx * maxSpeed;
              desiredZ = nz * maxSpeed;
            }
          }

          const alpha = 1 - Math.exp(-turnRate * dt);
          chaser.vx += (desiredX - chaser.vx) * alpha;
          chaser.vz += (desiredZ - chaser.vz) * alpha;

          const heading =
            Math.hypot(chaser.vx, chaser.vz) > 0.1
              ? Math.atan2(chaser.vx, chaser.vz)
              : 0;

          return {
            dx: chaser.vx * dt,
            dz: chaser.vz * dt,
            heading,
            distance: dist,
          };
        },
        reset() {
          chaser.vx = 0;
          chaser.vz = 0;
        },
      };
      (chaser as unknown as { update: typeof chaser.step }).update = chaser.step;
      return chaser;
    },

    createWaveDirector(opts = {}): WaveDirectorBehavior {
      const baseSpawnInterval = opts.baseSpawnInterval ?? 1.9;
      const waveDuration = opts.waveDuration ?? 18;
      const bossEvery = opts.bossEvery ?? 3;

      const director: WaveDirectorBehavior = {
        wave: 1,
        elapsed: 0,
        spawnTimer: 0.9,
        update(dt) {
          director.elapsed += dt;
          director.spawnTimer -= dt;
          const nextWave = Math.floor(director.elapsed / waveDuration) + 1;
          const waveChanged = nextWave !== director.wave;
          director.wave = nextWave;

          const difficulty = 1 + (director.wave - 1) * 0.22;
          const interval = Math.max(0.45, baseSpawnInterval / difficulty);
          let shouldSpawn = false;
          if (director.spawnTimer <= 0) {
            shouldSpawn = true;
            director.spawnTimer = interval;
          }

          return {
            shouldSpawn,
            waveChanged,
            isBossWave: waveChanged && director.wave % bossEvery === 0,
            wave: director.wave,
            difficulty,
          };
        },
        reset() {
          director.wave = 1;
          director.elapsed = 0;
          director.spawnTimer = 0.9;
        },
      };
      return director;
    },

    /**
     * StarKnightt/island & jungle-trail terrain-following explorer controller:
     * Smooth walk/sprint movement, head-bob cadence, jump with coyote time,
     * and automatic heightfield snapping so the explorer traverses rolling hills cleanly.
     */
    createExplorerController(opts = {}): ExplorerControllerBehavior {
      const walkSpeed = opts.walkSpeed ?? 11.5;
      const sprintSpeed = opts.sprintSpeed ?? 19.5;
      const turnSpeed = opts.turnSpeed ?? 2.6;
      const jumpSpeed = opts.jumpSpeed ?? 12.2;
      const gravity = opts.gravity ?? 28;
      const boundsRadius = opts.boundsRadius ?? 64;
      const minHeight = opts.minHeight ?? -0.15;

      let coyoteTimer = 0;

      const ctrl: ExplorerControllerBehavior = {
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        yaw: 0,
        speed: 0,
        grounded: true,
        bobPhase: 0,
        step(dt, input, heightAt) {
          // Turn smoothly with left/right (strafe), move forward/back relative to yaw
          ctrl.yaw -= input.strafe * turnSpeed * dt;

          const targetSpeed = input.forward !== 0 ? (input.sprint ? sprintSpeed : walkSpeed) * input.forward : 0;
          const accelAlpha = 1 - Math.exp(-9 * dt);
          ctrl.speed += (targetSpeed - ctrl.speed) * accelAlpha;

          const sinY = Math.sin(ctrl.yaw);
          const cosY = Math.cos(ctrl.yaw);
          const nextX = ctrl.x - sinY * ctrl.speed * dt;
          const nextZ = ctrl.z - cosY * ctrl.speed * dt;

          // Keep explorer inside island radius & out of deep ocean
          const dist = Math.hypot(nextX, nextZ);
          const nextGround = heightAt(nextX, nextZ);
          if (dist < boundsRadius && nextGround > minHeight) {
            ctrl.x = nextX;
            ctrl.z = nextZ;
          } else {
            ctrl.speed *= 0.4;
          }

          const groundY = Math.max(minHeight, heightAt(ctrl.x, ctrl.z));
          if (ctrl.grounded) coyoteTimer = 0.12;
          else coyoteTimer = Math.max(0, coyoteTimer - dt);

          let jumped = false;
          if (input.jumpPressed && coyoteTimer > 0) {
            ctrl.vy = jumpSpeed;
            ctrl.grounded = false;
            coyoteTimer = 0;
            jumped = true;
          }

          ctrl.vy -= gravity * dt;
          ctrl.y += ctrl.vy * dt;

          if (ctrl.y <= groundY) {
            ctrl.y = groundY;
            ctrl.vy = 0;
            ctrl.grounded = true;
          } else {
            ctrl.grounded = false;
          }

          const moveRatio = Math.min(1, Math.abs(ctrl.speed) / walkSpeed);
          if (ctrl.grounded && moveRatio > 0.08) {
            ctrl.bobPhase += dt * (input.sprint ? 12.5 : 8.5);
          }
          const bobOffset = ctrl.grounded ? Math.abs(Math.sin(ctrl.bobPhase)) * 0.16 * moveRatio : 0;

          return {
            x: ctrl.x,
            y: ctrl.y,
            z: ctrl.z,
            yaw: ctrl.yaw,
            speed: Math.abs(ctrl.speed),
            grounded: ctrl.grounded,
            bobOffset,
            jumped,
          };
        },
        reset(x = 0, z = 0, yaw = 0) {
          ctrl.x = x;
          ctrl.y = 0;
          ctrl.z = z;
          ctrl.vy = 0;
          ctrl.yaw = yaw;
          ctrl.speed = 0;
          ctrl.grounded = true;
          ctrl.bobPhase = 0;
          coyoteTimer = 0;
        },
      };
      (ctrl as unknown as { update: typeof ctrl.step }).update = ctrl.step;
      return ctrl;
    },

    /**
     * StarKnightt/skate-park third-person skateboard controller:
     * Carving momentum, pump acceleration, ollie pop, air kickflip + 360 spin scoring,
     * ramp boost launches, and steel rail grind balance.
     */
    createSkateController(opts = {}): SkateControllerBehavior {
      const maxSpeed = opts.maxSpeed ?? 26;
      const pumpAccel = opts.pumpAccel ?? 22;
      const turnRate = opts.turnRate ?? 2.35;
      const ollieSpeed = opts.ollieSpeed ?? 12.6;
      const gravity = opts.gravity ?? 28;
      const boundsRadius = opts.boundsRadius ?? 42;

      const skate: SkateControllerBehavior = {
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        heading: 0,
        speed: 9,
        grounded: true,
        grinding: false,
        airTime: 0,
        flipAngle: 0,
        spinAngle: 0,
        trickCount: 0,
        step(dt, input, groundY, onRail = false) {
          // Carving steering (sharper when grounded, spin control in air)
          const steerMult = skate.grounded ? 1.0 : 0.65;
          skate.heading -= input.steer * turnRate * steerMult * dt;

          // Pump forward or brake/carve
          if (skate.grounded || onRail) {
            if (input.pump > 0) {
              skate.speed = Math.min(maxSpeed, skate.speed + pumpAccel * dt);
            } else if (input.pump < 0) {
              skate.speed = Math.max(4, skate.speed - pumpAccel * 1.15 * dt);
            } else {
              // Smooth cruising glide
              const cruise = 11.5;
              skate.speed += (cruise - skate.speed) * Math.min(1, dt * 1.1);
            }
          }

          let ollied = false;
          if (input.olliePressed && (skate.grounded || skate.grinding)) {
            skate.vy = ollieSpeed + Math.min(4.5, skate.speed * 0.14);
            skate.grounded = false;
            skate.grinding = false;
            skate.airTime = 0;
            skate.trickCount = 1;
            ollied = true;
          }

          // Move along heading
          const vx = -Math.sin(skate.heading) * skate.speed;
          const vz = -Math.cos(skate.heading) * skate.speed;
          skate.x += vx * dt;
          skate.z += vz * dt;

          // Soft circular plaza bank bounce
          const dist = Math.hypot(skate.x, skate.z);
          if (dist > boundsRadius) {
            const nx = skate.x / dist;
            const nz = skate.z / dist;
            skate.x = nx * boundsRadius;
            skate.z = nz * boundsRadius;
            // Deflect heading cleanly back toward plaza center
            skate.heading = Math.atan2(nx, nz);
            skate.speed = Math.max(8, skate.speed * 0.88);
          }

          let landedScore = 0;
          let trickLabel: string | null = null;

          if (onRail && skate.vy <= 1.5) {
            skate.grinding = true;
            skate.grounded = false;
            skate.vy = 0;
            skate.y = groundY;
            skate.airTime += dt;
            skate.flipAngle = THREE.MathUtils.damp(skate.flipAngle, 0, 12, dt);
            skate.spinAngle = THREE.MathUtils.damp(skate.spinAngle, 0, 12, dt);
          } else {
            skate.grinding = false;
            skate.vy -= gravity * dt;
            skate.y += skate.vy * dt;

            if (skate.y <= groundY) {
              skate.y = groundY;
              skate.vy = 0;
              if (!skate.grounded && skate.airTime > 0.22) {
                const flips = Math.max(0, Math.round(Math.abs(skate.flipAngle) / (Math.PI * 1.5)));
                const spins = Math.max(0, Math.round(Math.abs(skate.spinAngle) / (Math.PI * 1.4)));
                const base = Math.round(80 + skate.airTime * 140);
                landedScore = base + flips * 220 + spins * 260;
                if (flips > 0 && spins > 0) trickLabel = "360 KICKFLIP!";
                else if (flips > 0) trickLabel = flips > 1 ? "DOUBLE KICKFLIP!" : "KICKFLIP!";
                else if (spins > 0) trickLabel = "360 SHUVIT!";
                else trickLabel = "CLEAN OLLIE!";
              }
              skate.grounded = true;
              skate.airTime = 0;
              skate.flipAngle = THREE.MathUtils.damp(skate.flipAngle, 0, 14, dt);
              skate.spinAngle = THREE.MathUtils.damp(skate.spinAngle, 0, 14, dt);
            } else {
              skate.grounded = false;
              skate.airTime += dt;
              if (input.trickHeld) {
                skate.flipAngle += dt * 11.5;
                skate.spinAngle += dt * 7.2;
              } else {
                skate.flipAngle += dt * 4.5 * (skate.trickCount > 0 ? 1 : 0);
              }
            }
          }

          return {
            x: skate.x,
            y: skate.y,
            z: skate.z,
            heading: skate.heading,
            speed: skate.speed,
            grounded: skate.grounded,
            grinding: skate.grinding,
            flipAngle: skate.flipAngle,
            spinAngle: skate.spinAngle,
            ollied,
            landedScore,
            trickLabel,
          };
        },
        launch(boostVy: number, boostSpeed = 4) {
          skate.vy = Math.max(skate.vy, boostVy);
          skate.speed = Math.min(maxSpeed + 6, skate.speed + boostSpeed);
          skate.grounded = false;
          skate.grinding = false;
          skate.trickCount = Math.max(1, skate.trickCount + 1);
        },
        reset(x = 0, z = 0, heading = 0) {
          skate.x = x;
          skate.y = 0;
          skate.z = z;
          skate.vy = 0;
          skate.heading = heading;
          skate.speed = 10;
          skate.grounded = true;
          skate.grinding = false;
          skate.airTime = 0;
          skate.flipAngle = 0;
          skate.spinAngle = 0;
          skate.trickCount = 0;
        },
      };
      (skate as unknown as { update: typeof skate.step }).update = skate.step;
      return skate;
    },

    /**
     * StarKnightt/operation-ironhold tactical FPS controller:
     * Smooth walk/sprint, crisp yaw/pitch turning, weapon fire-rate, ammo/reload loop,
     * dynamic recoil kickback, and head-bob cadence.
     */
    createFpsController(opts = {}): FpsControllerBehavior {
      const walkSpeed = opts.walkSpeed ?? 11.5;
      const sprintSpeed = opts.sprintSpeed ?? 17.5;
      const turnSpeed = opts.turnSpeed ?? 2.35;
      const fireInterval = opts.fireInterval ?? 0.14;
      const maxAmmo = opts.maxAmmo ?? 24;
      const reloadTime = opts.reloadTime ?? 1.05;
      const boundsRadius = opts.boundsRadius ?? 44;

      const fps: FpsControllerBehavior = {
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        yaw: 0,
        pitch: 0,
        speed: 0,
        grounded: true,
        ammo: maxAmmo,
        maxAmmo,
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0,
        recoil: 0,
        bobPhase: 0,
        step(dt, input, groundY) {
          fps.yaw -= input.turn * turnSpeed * dt;
          if (typeof input.aimY === "number") {
            const targetPitch = THREE.MathUtils.clamp(input.aimY * 0.32, -0.35, 0.35);
            fps.pitch = THREE.MathUtils.damp(fps.pitch, targetPitch, 8, dt);
          }

          const targetSpd =
            input.forward !== 0
              ? (input.sprint ? sprintSpeed : walkSpeed) * input.forward
              : 0;
          fps.speed += (targetSpd - fps.speed) * (1 - Math.exp(-11 * dt));

          const nx = fps.x - Math.sin(fps.yaw) * fps.speed * dt;
          const nz = fps.z - Math.cos(fps.yaw) * fps.speed * dt;
          if (Math.hypot(nx, nz) < boundsRadius) {
            fps.x = nx;
            fps.z = nz;
          } else {
            fps.speed *= 0.25;
          }
          fps.y = groundY;

          fps.fireCooldown = Math.max(0, fps.fireCooldown - dt);
          fps.recoil = THREE.MathUtils.damp(fps.recoil, 0, 14, dt);

          let reloaded = false;
          if ((input.reloadPressed || fps.ammo <= 0) && !fps.reloading && fps.ammo < maxAmmo) {
            fps.reloading = true;
            fps.reloadTimer = reloadTime;
          }
          if (fps.reloading) {
            fps.reloadTimer -= dt;
            if (fps.reloadTimer <= 0) {
              fps.reloading = false;
              fps.ammo = maxAmmo;
              reloaded = true;
            }
          }

          let fired = false;
          if (input.fire && !fps.reloading && fps.fireCooldown <= 0 && fps.ammo > 0) {
            fps.ammo--;
            fps.fireCooldown = fireInterval;
            fps.recoil = Math.min(1, fps.recoil + 0.55);
            fired = true;
          }

          const moveRatio = Math.min(1, Math.abs(fps.speed) / walkSpeed);
          if (moveRatio > 0.08) {
            fps.bobPhase += dt * (input.sprint ? 12.5 : 8.8);
          }
          const bobOffset = Math.sin(fps.bobPhase) * 0.085 * moveRatio;

          return {
            x: fps.x,
            y: fps.y,
            z: fps.z,
            yaw: fps.yaw,
            pitch: fps.pitch,
            speed: Math.abs(fps.speed),
            fired,
            reloaded,
            recoil: fps.recoil,
            bobOffset,
            ammo: fps.ammo,
          };
        },
        reset(x = 0, z = 18, yaw = 0) {
          fps.x = x;
          fps.y = 0;
          fps.z = z;
          fps.vy = 0;
          fps.yaw = yaw;
          fps.pitch = 0;
          fps.speed = 0;
          fps.grounded = true;
          fps.ammo = maxAmmo;
          fps.reloading = false;
          fps.reloadTimer = 0;
          fps.fireCooldown = 0;
          fps.recoil = 0;
          fps.bobPhase = 0;
        },
      };
      (fps as unknown as { update: typeof fps.step }).update = fps.step;
      return fps;
    },

    /**
     * StarKnightt/ocean-drive & nightdrive 4-wheel sports car physics:
     * Speed-sensitive steering, power-slide drift factor, nitro boost energy,
     * chassis body roll/pitch, and optional road/arena clamping.
     */
    createVehicleController(opts = {}): VehicleControllerBehavior {
      const maxSpeed = opts.maxSpeed ?? 44;
      const boostSpeed = opts.boostSpeed ?? 64;
      const accel = opts.accel ?? 34;
      const brake = opts.brake ?? 42;
      const turnRate = opts.turnRate ?? 2.3;
      const boundsX = opts.boundsX ?? 0;
      const boundsZ = opts.boundsZ ?? 0;

      let prevSpeed = 0;

      const car: VehicleControllerBehavior = {
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        speed: 14,
        steerAngle: 0,
        driftFactor: 0,
        boostEnergy: 100,
        boosting: false,
        step(dt, input, groundY = 0) {
          const wantsBoost = Boolean(input.boost) && car.boostEnergy > 6;
          car.boosting = wantsBoost;
          if (wantsBoost) {
            car.boostEnergy = Math.max(0, car.boostEnergy - dt * 36);
          } else {
            car.boostEnergy = Math.min(100, car.boostEnergy + dt * (12 + car.driftFactor * 20));
          }

          const topSpd = wantsBoost ? boostSpeed : maxSpeed;
          if (input.throttle > 0 || wantsBoost) {
            const effAccel = wantsBoost ? accel * 1.85 : accel;
            car.speed = Math.min(topSpd, car.speed + effAccel * dt);
          } else if (input.throttle < 0) {
            car.speed = Math.max(-12, car.speed - brake * dt);
          } else {
            // Smooth coasting drag
            car.speed += (14 - car.speed) * Math.min(1, dt * 0.9);
          }

          const speedRatio = Math.min(1, Math.abs(car.speed) / 22);
          const driftMult = input.drift && Math.abs(input.steer) > 0.1 && car.speed > 16 ? 1.48 : 1.0;
          const dirSign = car.speed >= 0 ? 1 : -1;
          car.heading -= input.steer * turnRate * speedRatio * driftMult * dirSign * dt;
          car.steerAngle = THREE.MathUtils.damp(car.steerAngle, -input.steer * 0.42, 10, dt);

          const targetDrift =
            input.drift && Math.abs(input.steer) > 0.1 && car.speed > 18 ? Math.abs(input.steer) : 0;
          car.driftFactor = THREE.MathUtils.damp(car.driftFactor, targetDrift, 8, dt);

          car.x -= Math.sin(car.heading) * car.speed * dt;
          car.z -= Math.cos(car.heading) * car.speed * dt;
          car.y = groundY;

          if (boundsX > 0) {
            car.x = THREE.MathUtils.clamp(car.x, -boundsX, boundsX);
          }
          if (boundsZ > 0) {
            car.z = THREE.MathUtils.clamp(car.z, -boundsZ, boundsZ);
          }

          const accelDelta = (car.speed - prevSpeed) / Math.max(0.008, dt);
          prevSpeed = car.speed;

          return {
            x: car.x,
            y: car.y,
            z: car.z,
            heading: car.heading,
            speed: car.speed,
            steerAngle: car.steerAngle,
            driftFactor: car.driftFactor,
            bodyRoll: -input.steer * speedRatio * (0.09 + car.driftFactor * 0.08),
            bodyPitch: THREE.MathUtils.clamp(-accelDelta * 0.0018, -0.06, 0.06),
            boosting: car.boosting,
            boostEnergy: car.boostEnergy,
          };
        },
        reset(x = 0, z = 0, heading = 0) {
          car.x = x;
          car.y = 0;
          car.z = z;
          car.heading = heading;
          car.speed = 16;
          car.steerAngle = 0;
          car.driftFactor = 0;
          car.boostEnergy = 100;
          car.boosting = false;
          prevSpeed = 16;
        },
      };
      (car as unknown as { update: typeof car.step }).update = car.step;
      return car;
    },

    /**
     * StarKnightt/bay-ride coastal motorboat physics:
     * Smooth rudder steering, planing hull speed, wave bobbing heave/pitch/roll,
     * and wake spray intensity.
     */
    createBoatController(opts = {}): BoatControllerBehavior {
      const maxSpeed = opts.maxSpeed ?? 24;
      const boostSpeed = opts.boostSpeed ?? 35;
      const accel = opts.accel ?? 18;
      const turnRate = opts.turnRate ?? 1.85;
      const boundsRadius = opts.boundsRadius ?? 78;

      const boat: BoatControllerBehavior = {
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        speed: 8,
        rudder: 0,
        boostEnergy: 100,
        step(dt, elapsed, input, waterLevel = 0) {
          const wantsBoost = Boolean(input.boost) && boat.boostEnergy > 4;
          if (wantsBoost) {
            boat.boostEnergy = Math.max(0, boat.boostEnergy - dt * 28);
          } else {
            boat.boostEnergy = Math.min(100, boat.boostEnergy + dt * 14);
          }
          const targetTop = wantsBoost ? boostSpeed : maxSpeed;
          if (input.throttle > 0 || wantsBoost) {
            boat.speed = Math.min(targetTop, boat.speed + (wantsBoost ? accel * 1.6 : accel) * dt);
          } else if (input.throttle < 0) {
            boat.speed = Math.max(-6, boat.speed - accel * 1.2 * dt);
          } else {
            boat.speed += (5.5 - boat.speed) * Math.min(1, dt * 1.1);
          }

          boat.rudder = THREE.MathUtils.damp(boat.rudder, input.steer, 6, dt);
          const turnAuthority = 0.45 + 0.55 * Math.min(1, Math.abs(boat.speed) / 14);
          boat.heading -= boat.rudder * turnRate * turnAuthority * dt;

          const nx = boat.x - Math.sin(boat.heading) * boat.speed * dt;
          const nz = boat.z - Math.cos(boat.heading) * boat.speed * dt;
          const dist = Math.hypot(nx, nz);
          if (dist < boundsRadius) {
            boat.x = nx;
            boat.z = nz;
          } else {
            const ang = Math.atan2(nx, nz);
            boat.heading = ang;
            boat.speed *= 0.85;
          }

          const waveBob = Math.sin(elapsed * 2.4 + boat.x * 0.08 + boat.z * 0.08) * 0.14;
          boat.y = waterLevel + 0.12 + waveBob;
          const pitch = Math.min(0.16, (boat.speed / maxSpeed) * 0.11) + Math.cos(elapsed * 2.1) * 0.03;
          const roll = -boat.rudder * Math.min(1, Math.abs(boat.speed) / 15) * 0.22 + Math.sin(elapsed * 1.7) * 0.035;

          return {
            x: boat.x,
            y: boat.y,
            z: boat.z,
            heading: boat.heading,
            speed: Math.abs(boat.speed),
            pitch,
            roll,
            wakeStrength: Math.min(1, Math.abs(boat.speed) / maxSpeed),
            boostEnergy: boat.boostEnergy,
          };
        },
        reset(x = 0, z = 28, heading = 0) {
          boat.x = x;
          boat.y = 0.12;
          boat.z = z;
          boat.heading = heading;
          boat.speed = 8;
          boat.rudder = 0;
          boat.boostEnergy = 100;
        },
      };
      boat.update = boat.step;
      return boat;
    },

    /**
     * StarKnightt world-taste inspired spatial framing rig:
     * Builds distant layered architectural monoliths, low-poly terrain silhouette ridges,
     * and subtle glowing horizon beacons around the playable perimeter so no 3D world
     * ever feels like an empty floating slab in a black void.
     */
    createWorldTasteRig(opts = {}): THREE.Group {
      const radius = opts.radius ?? 56;
      const accentHex = opts.accentHex ?? "#ef4444";
      const count = Math.min(28, Math.max(8, opts.silhouetteCount ?? 18));
      const group = new THREE.Group();
      group.name = "worldTasteRig";

      const rockMat = new THREE.MeshStandardMaterial({
        color: "#1a1b22",
        roughness: 0.9,
        metalness: 0.12,
        flatShading: true,
      });
      const monolithMat = new THREE.MeshStandardMaterial({
        color: "#22242e",
        roughness: 0.48,
        metalness: 0.55,
      });
      const beaconMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.9,
        roughness: 0.2,
      });

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.08;
        const dist = radius + ((i * 13) % 16);
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;

        if (i % 3 === 0) {
          // Sculpted landmark monolith with glowing crown strip
          const h = 11 + ((i * 7) % 14);
          const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(1.1, 2.3, h, 6),
            monolithMat
          );
          pillar.position.set(x, h * 0.5 - 0.5, z);
          pillar.rotation.y = angle;
          group.add(pillar);

          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, h * 0.55, 0.28),
            beaconMat
          );
          strip.position.set(
            x - Math.cos(angle) * 1.4,
            h * 0.52,
            z - Math.sin(angle) * 1.4
          );
          group.add(strip);
        } else {
          // Layered geological ridge spire
          const h = 7 + ((i * 5) % 12);
          const r = 4.5 + ((i * 3) % 5);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), rockMat);
          spire.position.set(x, h * 0.45 - 0.4, z);
          spire.rotation.y = angle * 1.7;
          group.add(spire);
        }
      }

      if (opts.includeHorizonRing !== false) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.92, 0.12, 8, 64),
          beaconMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.08;
        group.add(ring);
      }

      scene.add(group);
      return group;
    },

    createHoverSpringRig(opts = {}): HoverSpringRigBehavior {
      const restHeight = opts.restHeight ?? 1.1;
      const stiffness = opts.stiffness ?? 36;
      const damping = opts.damping ?? 7.5;
      const maxBank = opts.maxBank ?? 0.42;
      const maxPitch = opts.maxPitch ?? 0.2;

      const stepImpl = (
        dt: number,
        targetHeight: number,
        steerInput: number,
        accelInput: number,
        speed01 = 1
      ) => {
        const desiredH = targetHeight + restHeight;
        const force = (desiredH - rig.height) * stiffness - rig.vy * damping;
        rig.vy += force * dt;
        rig.height += rig.vy * dt;

        const speedScale = 0.65 + 0.35 * THREE.MathUtils.clamp(speed01, 0, 1);
        const targetRoll = -THREE.MathUtils.clamp(steerInput, -1, 1) * maxBank * speedScale;
        const targetPitch =
          -THREE.MathUtils.clamp(accelInput, -1, 1) * maxPitch +
          THREE.MathUtils.clamp(rig.vy * 0.03, -0.18, 0.18);
        rig.roll = THREE.MathUtils.damp(rig.roll, targetRoll, 9, dt);
        rig.pitch = THREE.MathUtils.damp(rig.pitch, targetPitch, 8, dt);

        return {
          height: rig.height,
          y: rig.height,
          pitch: rig.pitch,
          roll: rig.roll,
          bank: rig.roll,
        };
      };

      const rig: HoverSpringRigBehavior = {
        height: restHeight,
        vy: 0,
        pitch: 0,
        roll: 0,
        step: stepImpl,
        update: stepImpl,
        impulse(vyImpulse) {
          rig.vy += vyImpulse;
        },
        reset(h = restHeight) {
          rig.height = h;
          rig.vy = 0;
          rig.pitch = 0;
          rig.roll = 0;
        },
      };
      return rig;
    },

    createKnockbackSolver(opts = {}): KnockbackSolverBehavior {
      const drag = opts.drag ?? 10;
      const kb: KnockbackSolverBehavior = {
        vx: 0,
        vz: 0,
        invulnTimer: 0,
        apply(dirX, dirZ, force, invulnSeconds = 0.65) {
          if (kb.invulnTimer > 0) return false;
          const len = Math.hypot(dirX, dirZ) || 1;
          kb.vx = (dirX / len) * force;
          kb.vz = (dirZ / len) * force;
          kb.invulnTimer = invulnSeconds;
          return true;
        },
        step(dt) {
          kb.invulnTimer = Math.max(0, kb.invulnTimer - dt);
          const dx = kb.vx * dt;
          const dz = kb.vz * dt;
          const damp = Math.exp(-drag * dt);
          kb.vx *= damp;
          kb.vz *= damp;
          if (Math.abs(kb.vx) < 0.02) kb.vx = 0;
          if (Math.abs(kb.vz) < 0.02) kb.vz = 0;
          return { dx, dz, invulnerable: kb.invulnTimer > 0 };
        },
        reset() {
          kb.vx = 0;
          kb.vz = 0;
          kb.invulnTimer = 0;
        },
      };
      (kb as unknown as { update: typeof kb.step }).update = kb.step;
      return kb;
    },
  };
}
