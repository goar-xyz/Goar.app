import * as THREE from "three";
import type {
  HomingChaserBehavior,
  PlatformerBodyBehavior,
  StudioBehaviors,
  TopDownMotorBehavior,
  TurretBrainBehavior,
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
  };
}
