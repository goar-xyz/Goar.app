import * as THREE from "three";
import type {
  AirshipFlightController,
  AstrolabeMechanismHandle,
  AwesomeSystemsKit,
  BoidFlockHandle,
  CloudSeaHandle,
  ComboParryController,
  FloatingIslandsHandle,
  PhyllotaxisFloraHandle,
  PodRaceAIHandle,
  SpellElement,
  SpellReactionEvent,
  SpellSystemHandle,
  StormLightningHandle,
  SurfacePaintGridHandle,
} from "./types";

interface ManagedSystem {
  update?: (dt: number, focusPos?: THREE.Vector3) => void;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = Math.floor(seed * 100000) || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createAwesomeSystemsKit(opts: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  trackTexture: (t: THREE.Texture) => void;
}): AwesomeSystemsKit {
  const { scene, isSoftwareGl, trackTexture } = opts;
  const managed: ManagedSystem[] = [];
  const dummy = new THREE.Object3D();
  const tmpVec = new THREE.Vector3();
  const tmpVec2 = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  // 1. Volumetric Multi-Layer GLSL Cloud Sea (Cloudkeep technique)
  function createCloudSea(cfg: {
    size?: number;
    yLevel?: number;
    sunColor?: string | number;
    cloudColor?: string | number;
    shadowColor?: string | number;
    speed?: number;
  } = {}): CloudSeaHandle {
    const size = cfg.size ?? 340;
    const yLevel = cfg.yLevel ?? -8;
    const speed = cfg.speed ?? 0.55;

    const uniforms = {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(cfg.sunColor ?? "#fde68a") },
      uCloudColor: { value: new THREE.Color(cfg.cloudColor ?? "#f8fafc") },
      uShadowColor: { value: new THREE.Color(cfg.shadowColor ?? "#64748b") },
    };

    const segs = isSoftwareGl ? 32 : 72;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying float vBillow;
        varying float vDist;

        float wave(vec2 p) {
          return sin(p.x * 0.045 + uTime * 0.35) * cos(p.y * 0.042 - uTime * 0.25)
               + 0.55 * sin(p.x * 0.11 - uTime * 0.5 + p.y * 0.09)
               + 0.28 * cos(p.x * 0.21 + p.y * 0.19 + uTime * 0.7);
        }

        void main() {
          vUv = uv;
          vec3 pos = position;
          float h = wave(pos.xz);
          pos.y += h * 2.4;
          vBillow = h;
          vDist = length(pos.xz) / ${size.toFixed(1)} * 2.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform vec3 uShadowColor;
        varying vec2 vUv;
        varying float vBillow;
        varying float vDist;

        void main() {
          float ridge = clamp(vBillow * 0.38 + 0.52, 0.0, 1.0);
          vec3 base = mix(uShadowColor, uCloudColor, smoothstep(0.18, 0.82, ridge));
          vec3 col = mix(base, uSunColor, smoothstep(0.62, 1.0, ridge) * 0.42);
          float edgeFade = 1.0 - smoothstep(0.55, 1.0, vDist);
          float alpha = clamp((0.68 + ridge * 0.28) * edgeFade, 0.0, 0.94);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yLevel;
    scene.add(mesh);

    const sys: ManagedSystem = {
      update: (dt) => {
        uniforms.uTime.value += dt * speed;
      },
      dispose: () => {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
      },
    };
    managed.push(sys);

    return {
      mesh,
      setSpeed: (s: number) => {
        uniforms.uTime.value += s * 0.0001;
      },
      dispose: sys.dispose,
    };
  }

  // 2. Sculpted Floating Sky Archipelago Islands (Cloudkeep / Everdrift technique)
  function createFloatingIslands(cfg: {
    count?: number;
    radius?: number;
    minY?: number;
    maxY?: number;
    grassColor?: string | number;
    rockColor?: string | number;
    seed?: number;
  } = {}): FloatingIslandsHandle {
    const count = cfg.count ?? 9;
    const radius = cfg.radius ?? 56;
    const minY = cfg.minY ?? 2;
    const maxY = cfg.maxY ?? 22;
    const rand = seededRand(cfg.seed ?? 4.21);

    const group = new THREE.Group();
    const islands: Array<{ mesh: THREE.Group; basePos: THREE.Vector3; radius: number; phase: number }> = [];

    const rockMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.rockColor ?? "#57534e"),
      roughness: 0.9,
      metalness: 0.06,
      flatShading: true,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.grassColor ?? "#22c55e"),
      roughness: 0.78,
      metalness: 0.04,
      flatShading: true,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#38bdf8"),
      emissive: new THREE.Color("#0ea5e9"),
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
    });

    const disposables: Array<{ dispose: () => void }> = [rockMat, grassMat, crystalMat];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const dist = i === 0 ? 0 : radius * (0.38 + rand() * 0.62);
      const y = i === 0 ? minY + 4 : minY + rand() * (maxY - minY);
      const islandRadius = i === 0 ? 11 : 4.8 + rand() * 6.5;

      const islandGroup = new THREE.Group();
      islandGroup.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);

      // Tapered floating rock underside
      const underGeo = new THREE.ConeGeometry(islandRadius, islandRadius * 1.45, 7, 2);
      const posAttr = underGeo.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v);
        const vy = posAttr.getY(v);
        const vz = posAttr.getZ(v);
        const n = 0.85 + 0.3 * Math.sin(vx * 0.6 + vz * 0.5 + i);
        posAttr.setXYZ(v, vx * n, vy, vz * n);
      }
      underGeo.computeVertexNormals();
      disposables.push(underGeo);
      const under = new THREE.Mesh(underGeo, rockMat);
      under.rotation.x = Math.PI;
      under.position.y = -islandRadius * 0.72;
      under.castShadow = true;
      under.receiveShadow = true;
      islandGroup.add(under);

      // Lush flat-ish emerald meadow cap
      const capGeo = new THREE.CylinderGeometry(islandRadius * 1.03, islandRadius * 0.94, 1.35, 9);
      disposables.push(capGeo);
      const cap = new THREE.Mesh(capGeo, grassMat);
      cap.position.y = 0.45;
      cap.receiveShadow = true;
      islandGroup.add(cap);

      // Floating aether anchor crystal underneath
      const spireGeo = new THREE.OctahedronGeometry(islandRadius * 0.22, 0);
      disposables.push(spireGeo);
      const spire = new THREE.Mesh(spireGeo, crystalMat);
      spire.scale.set(0.7, 2.2, 0.7);
      spire.position.y = -islandRadius * 1.65;
      islandGroup.add(spire);

      group.add(islandGroup);
      islands.push({
        mesh: islandGroup,
        basePos: islandGroup.position.clone(),
        radius: islandRadius,
        phase: rand() * Math.PI * 2,
      });
    }

    scene.add(group);
    let elapsed = 0;

    const sys: ManagedSystem = {
      update: (dt) => {
        elapsed += dt;
        for (let i = 0; i < islands.length; i++) {
          const isl = islands[i];
          isl.mesh.position.y = isl.basePos.y + Math.sin(elapsed * 0.85 + isl.phase) * 0.65;
        }
      },
      dispose: () => {
        scene.remove(group);
        for (const d of disposables) d.dispose();
      },
    };
    managed.push(sys);

    return {
      group,
      islands: islands.map((i) => ({ center: i.basePos, radius: i.radius, group: i.mesh })),
      dispose: sys.dispose,
    };
  }

  // 3. GPU-Instanced Boids Creature Flock (Cloudkeep ecology technique)
  function createBoidFlock(cfg: {
    count?: number;
    radius?: number;
    altitude?: number;
    color?: string | number;
    speed?: number;
  } = {}): BoidFlockHandle {
    const count = isSoftwareGl ? Math.min(cfg.count ?? 24, 18) : (cfg.count ?? 36);
    const radius = cfg.radius ?? 44;
    const altitude = cfg.altitude ?? 14;
    const baseSpeed = cfg.speed ?? 13.5;

    // Sculpted bird chevron geometry
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.9);
    shape.lineTo(1.15, -0.35);
    shape.lineTo(0.24, -0.15);
    shape.lineTo(0, -0.75);
    shape.lineTo(-0.24, -0.15);
    shape.lineTo(-1.15, -0.35);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.scale(0.85, 0.85, 0.85);

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.color ?? "#f8fafc"),
      emissive: new THREE.Color(cfg.color ?? "#e0f2fe"),
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.15,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);

    const rand = seededRand(9.11);
    const boids = Array.from({ length: count }, (_, idx) => {
      const a = (idx / count) * Math.PI * 2;
      const r = radius * (0.3 + rand() * 0.7);
      return {
        pos: new THREE.Vector3(Math.cos(a) * r, altitude + (rand() - 0.5) * 8, Math.sin(a) * r),
        vel: new THREE.Vector3(-Math.sin(a), (rand() - 0.5) * 0.2, Math.cos(a)).multiplyScalar(baseSpeed),
        phase: rand() * Math.PI * 2,
      };
    });

    const centerTarget = new THREE.Vector3(0, altitude, 0);
    let elapsed = 0;

    const sys: ManagedSystem = {
      update: (dt, focusPos) => {
        elapsed += dt;
        if (focusPos) {
          centerTarget.lerp(tmpVec.set(focusPos.x, Math.max(altitude, focusPos.y + 8), focusPos.z), Math.min(1, dt * 1.5));
        }
        for (let i = 0; i < boids.length; i++) {
          const b = boids[i];
          // Orbit cohesion + gentle swirl around centerTarget
          tmpVec.subVectors(centerTarget, b.pos);
          const dist = tmpVec.length() || 1;
          tmpVec.divideScalar(dist);
          if (dist > radius * 0.85) {
            b.vel.addScaledVector(tmpVec, dt * 18);
          }
          // Tangential glide swirl
          b.vel.x += -tmpVec.z * dt * 6.5;
          b.vel.z += tmpVec.x * dt * 6.5;
          b.vel.y += Math.sin(elapsed * 1.8 + b.phase) * dt * 4.5;

          // Local separation against immediate neighbors (O(N) circular ring sample for zero stalls)
          const neighbor = boids[(i + 1) % boids.length];
          tmpVec2.subVectors(b.pos, neighbor.pos);
          const nd = tmpVec2.length();
          if (nd > 0.01 && nd < 4.5) {
            b.vel.addScaledVector(tmpVec2.divideScalar(nd), dt * 14);
          }

          const spd = b.vel.length();
          if (spd > 0.01) {
            b.vel.multiplyScalar(THREE.MathUtils.clamp(spd, baseSpeed * 0.72, baseSpeed * 1.35) / spd);
          }
          b.pos.addScaledVector(b.vel, dt);

          dummy.position.copy(b.pos);
          tmpVec.copy(b.pos).add(b.vel);
          dummy.lookAt(tmpVec);
          const flap = 1 + Math.sin(elapsed * 11 + b.phase) * 0.22;
          dummy.scale.set(flap, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      },
      dispose: () => {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
      },
    };
    managed.push(sys);

    return {
      mesh,
      setTarget: (target: THREE.Vector3) => centerTarget.copy(target),
      dispose: sys.dispose,
    };
  }

  // 4. Live Dynamic Surface Paint Arena Grid (INKWAVE technique)
  function createSurfacePaintGrid(cfg: {
    size?: number;
    resolution?: number;
    baseColor?: string;
    yLevel?: number;
  } = {}): SurfacePaintGridHandle {
    const size = cfg.size ?? 56;
    const resolution = isSoftwareGl ? Math.min(cfg.resolution ?? 256, 256) : (cfg.resolution ?? 512);
    const baseColor = cfg.baseColor ?? "#1c2233";
    const yLevel = cfg.yLevel ?? 0.03;

    const canvas = document.createElement("canvas");
    canvas.width = resolution;
    canvas.height = resolution;
    const ctx2d = canvas.getContext("2d")!;

    // Track logical coverage grid (32x32 buckets) for instant O(1) gameplay queries
    const gridN = 32;
    const ownerGrid = new Array<string | null>(gridN * gridN).fill(null);

    const drawBase = () => {
      ctx2d.fillStyle = baseColor;
      ctx2d.fillRect(0, 0, resolution, resolution);
      ctx2d.strokeStyle = "rgba(255,255,255,0.06)";
      ctx2d.lineWidth = Math.max(1, resolution / 256);
      const step = resolution / 16;
      for (let i = 0; i <= 16; i++) {
        ctx2d.beginPath();
        ctx2d.moveTo(i * step, 0);
        ctx2d.lineTo(i * step, resolution);
        ctx2d.stroke();
        ctx2d.beginPath();
        ctx2d.moveTo(0, i * step);
        ctx2d.lineTo(resolution, i * step);
        ctx2d.stroke();
      }
      ownerGrid.fill(null);
    };
    drawBase();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    trackTexture(texture);

    const geo = new THREE.PlaneGeometry(size, size);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.42,
      metalness: 0.14,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yLevel;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const paintSplash = (x: number, z: number, radiusWorld: number, colorHex: string) => {
      const u = (x / size + 0.5) * resolution;
      const v = (z / size + 0.5) * resolution;
      const rPx = Math.max(3, (radiusWorld / size) * resolution);

      const grad = ctx2d.createRadialGradient(u, v, rPx * 0.2, u, v, rPx);
      grad.addColorStop(0, colorHex);
      grad.addColorStop(0.76, colorHex);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx2d.fillStyle = grad;
      ctx2d.beginPath();
      ctx2d.arc(u, v, rPx, 0, Math.PI * 2);
      ctx2d.fill();

      // Organic splash droplets
      ctx2d.fillStyle = colorHex;
      for (let i = 0; i < 4; i++) {
        const a = (x * 3.1 + z * 1.7 + i * 1.57) % (Math.PI * 2);
        const dist = rPx * (0.85 + (i % 2) * 0.35);
        ctx2d.beginPath();
        ctx2d.arc(u + Math.cos(a) * dist, v + Math.sin(a) * dist, rPx * 0.22, 0, Math.PI * 2);
        ctx2d.fill();
      }
      texture.needsUpdate = true;

      // Update logical coverage grid
      const gxCenter = Math.floor((x / size + 0.5) * gridN);
      const gzCenter = Math.floor((z / size + 0.5) * gridN);
      const cellR = Math.max(1, Math.ceil((radiusWorld / size) * gridN));
      for (let dz = -cellR; dz <= cellR; dz++) {
        for (let dx = -cellR; dx <= cellR; dx++) {
          if (dx * dx + dz * dz > cellR * cellR) continue;
          const gx = gxCenter + dx;
          const gz = gzCenter + dz;
          if (gx >= 0 && gx < gridN && gz >= 0 && gz < gridN) {
            ownerGrid[gz * gridN + gx] = colorHex.toLowerCase();
          }
        }
      }
    };

    const sampleColorAt = (x: number, z: number): string | null => {
      const gx = Math.floor((x / size + 0.5) * gridN);
      const gz = Math.floor((z / size + 0.5) * gridN);
      if (gx < 0 || gx >= gridN || gz < 0 || gz >= gridN) return null;
      return ownerGrid[gz * gridN + gx];
    };

    const getCoverageRatio = (colorHex?: string): number => {
      let count = 0;
      const target = colorHex?.toLowerCase();
      for (let i = 0; i < ownerGrid.length; i++) {
        if (target ? ownerGrid[i] === target : ownerGrid[i] !== null) count++;
      }
      return count / ownerGrid.length;
    };

    const clear = () => {
      drawBase();
      texture.needsUpdate = true;
    };

    const sys: ManagedSystem = {
      dispose: () => {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
        texture.dispose();
      },
    };
    managed.push(sys);

    return {
      mesh,
      paintSplash,
      sampleColorAt,
      getCoverageRatio,
      clear,
      dispose: sys.dispose,
    };
  }

  // 5. Elemental Spell & Combo Reaction Engine (Vox Arcana technique)
  function createSpellSystem(cfg: {
    maxSpells?: number;
    onReaction?: (evt: SpellReactionEvent) => void;
  } = {}): SpellSystemHandle {
    const maxSpells = cfg.maxSpells ?? 36;
    const COLORS: Record<SpellElement, number> = {
      fire: 0xf97316,
      frost: 0x38bdf8,
      lightning: 0xa855f7,
    };

    const orbGeo = new THREE.IcosahedronGeometry(0.42, 1);
    const ringGeo = new THREE.TorusGeometry(0.65, 0.08, 6, 16);

    interface ActiveSpell {
      mesh: THREE.Group;
      coreMat: THREE.MeshStandardMaterial;
      element: SpellElement;
      vel: THREE.Vector3;
      life: number;
      owner: "player" | "enemy";
      active: boolean;
    }

    const pool: ActiveSpell[] = [];
    const group = new THREE.Group();
    scene.add(group);

    for (let i = 0; i < maxSpells; i++) {
      const spGroup = new THREE.Group();
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf97316,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      const orb = new THREE.Mesh(orbGeo, coreMat);
      const halo = new THREE.Mesh(ringGeo, coreMat);
      spGroup.add(orb, halo);
      spGroup.visible = false;
      group.add(spGroup);
      pool.push({
        mesh: spGroup,
        coreMat,
        element: "fire",
        vel: new THREE.Vector3(),
        life: 0,
        owner: "player",
        active: false,
      });
    }

    const cast = (
      origin: THREE.Vector3,
      direction: THREE.Vector3,
      element: SpellElement,
      optsCast: { speed?: number; owner?: "player" | "enemy"; life?: number } = {}
    ) => {
      const slot = pool.find((p) => !p.active);
      if (!slot) return;
      slot.active = true;
      slot.element = element;
      slot.owner = optsCast.owner ?? "player";
      slot.life = optsCast.life ?? 2.4;
      slot.mesh.position.copy(origin);
      slot.vel.copy(direction).normalize().multiplyScalar(optsCast.speed ?? 32);
      const hex = COLORS[element] ?? 0xf97316;
      slot.coreMat.color.setHex(hex);
      slot.coreMat.emissive.setHex(hex);
      slot.mesh.scale.setScalar(1);
      slot.mesh.visible = true;
    };

    const checkHits = (
      targets: Array<{ position: THREE.Vector3; radius: number; primedElement?: SpellElement | null }>,
      ownerFilter: "player" | "enemy" = "player"
    ): Array<{ targetIndex: number; element: SpellElement; reaction: SpellReactionEvent | null }> => {
      const hits: Array<{ targetIndex: number; element: SpellElement; reaction: SpellReactionEvent | null }> = [];
      for (const sp of pool) {
        if (!sp.active || sp.owner !== ownerFilter) continue;
        for (let tIdx = 0; tIdx < targets.length; tIdx++) {
          const t = targets[tIdx];
          const hitR = t.radius + 0.65;
          if (sp.mesh.position.distanceToSquared(t.position) <= hitR * hitR) {
            let reaction: SpellReactionEvent | null = null;
            if (t.primedElement && t.primedElement !== sp.element) {
              const pair = [t.primedElement, sp.element].sort().join("+");
              const reactionName: SpellReactionEvent["reaction"] =
                pair === "fire+frost"
                  ? "steam-burst"
                  : pair === "frost+lightning"
                  ? "superconduct"
                  : "overload";
              reaction = {
                reaction: reactionName,
                position: t.position.clone(),
                bonusMultiplier: reactionName === "overload" ? 2.6 : 2.2,
              };
              cfg.onReaction?.(reaction);
              t.primedElement = null;
            } else {
              t.primedElement = sp.element;
            }
            hits.push({ targetIndex: tIdx, element: sp.element, reaction });
            sp.active = false;
            sp.mesh.visible = false;
            break;
          }
        }
      }
      return hits;
    };

    const clear = () => {
      for (const sp of pool) {
        sp.active = false;
        sp.mesh.visible = false;
      }
    };

    const sys: ManagedSystem = {
      update: (dt) => {
        for (const sp of pool) {
          if (!sp.active) continue;
          sp.life -= dt;
          if (sp.life <= 0) {
            sp.active = false;
            sp.mesh.visible = false;
            continue;
          }
          sp.mesh.position.addScaledVector(sp.vel, dt);
          sp.mesh.rotation.y += dt * 7.5;
          sp.mesh.rotation.x += dt * 5.2;
        }
      },
      dispose: () => {
        scene.remove(group);
        orbGeo.dispose();
        ringGeo.dispose();
        for (const sp of pool) sp.coreMat.dispose();
      },
    };
    managed.push(sys);

    return {
      cast,
      checkHits,
      clear,
      dispose: sys.dispose,
    };
  }

  // 6. Melee 3-Hit Combo & Timed Parry Combat Controller (Arkenfall technique)
  function createComboParryController(cfg: {
    comboWindow?: number;
    attackDuration?: number;
    parryWindow?: number;
    parryCooldown?: number;
  } = {}): ComboParryController {
    const comboWindow = cfg.comboWindow ?? 0.68;
    const attackDuration = cfg.attackDuration ?? 0.24;
    const parryWindow = cfg.parryWindow ?? 0.28;
    const parryCooldown = cfg.parryCooldown ?? 0.55;

    let comboStep = 0;
    let comboResetTimer = 0;
    let attackTimer = 0;
    let parryActiveTimer = 0;
    let parryCooldownTimer = 0;
    let swingArc = 0;

    return {
      getState: () => ({
        comboStep,
        isAttacking: attackTimer > 0,
        isParrying: parryActiveTimer > 0,
        swingArc,
      }),
      update: (dt, input) => {
        let struck = false;
        let stepTriggered = 0;

        if (comboResetTimer > 0) {
          comboResetTimer -= dt;
          if (comboResetTimer <= 0) comboStep = 0;
        }
        if (attackTimer > 0) {
          attackTimer = Math.max(0, attackTimer - dt);
          swingArc = Math.sin((1 - attackTimer / attackDuration) * Math.PI) * (comboStep === 3 ? 2.4 : 1.55);
        } else {
          swingArc = THREE.MathUtils.damp(swingArc, 0, 14, dt);
        }
        if (parryActiveTimer > 0) parryActiveTimer = Math.max(0, parryActiveTimer - dt);
        if (parryCooldownTimer > 0) parryCooldownTimer = Math.max(0, parryCooldownTimer - dt);

        if (input.actionPressed && attackTimer <= 0.06) {
          comboStep = (comboStep % 3) + 1;
          attackTimer = attackDuration;
          comboResetTimer = comboWindow;
          struck = true;
          stepTriggered = comboStep;
        }
        if (input.specialPressed && parryCooldownTimer <= 0) {
          parryActiveTimer = parryWindow;
          parryCooldownTimer = parryCooldown;
        }

        return {
          struck,
          comboStep: stepTriggered,
          isFinisher: stepTriggered === 3,
          parryStarted: input.specialPressed && parryActiveTimer >= parryWindow - 0.001,
        };
      },
      tryParryIncoming: () => {
        if (parryActiveTimer > 0) {
          parryActiveTimer = 0;
          parryCooldownTimer = 0.15;
          return true;
        }
        return false;
      },
      reset: () => {
        comboStep = 0;
        comboResetTimer = 0;
        attackTimer = 0;
        parryActiveTimer = 0;
        parryCooldownTimer = 0;
        swingArc = 0;
      },
    };
  }

  // 7. 6-DOF Arcade Airship / Glider Flight Controller (Cloudkeep / Everdrift technique)
  function createAirshipFlightController(cfg: {
    cruiseSpeed?: number;
    boostSpeed?: number;
    turnRate?: number;
    climbRate?: number;
    minY?: number;
    maxY?: number;
    boundsRadius?: number;
  } = {}): AirshipFlightController {
    const cruiseSpeed = cfg.cruiseSpeed ?? 22;
    const boostSpeed = cfg.boostSpeed ?? 39;
    const turnRate = cfg.turnRate ?? 2.1;
    const climbRate = cfg.climbRate ?? 14;
    const minY = cfg.minY ?? 2;
    const maxY = cfg.maxY ?? 36;
    const boundsRadius = cfg.boundsRadius ?? 92;

    const state = {
      x: 0,
      y: 12,
      z: 28,
      yaw: 0,
      pitch: 0,
      roll: 0,
      speed: cruiseSpeed,
      energy: 100,
    };

    return {
      state,
      update: (dt, input, thermalLift = 0) => {
        const analogX = typeof input.moveX === "number" ? input.moveX : 0;
        const analogY = typeof input.moveY === "number" ? input.moveY : 0;
        const steer =
          Math.abs(analogX) > 0.02
            ? -analogX
            : (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const pitchIn =
          Math.abs(analogY) > 0.02
            ? analogY
            : (input.up ? 1 : 0) - (input.down ? 1 : 0);
        const boosting = Boolean(input.special && state.energy > 6);

        state.yaw += steer * turnRate * dt;
        const targetPitch = THREE.MathUtils.clamp(pitchIn * 0.42 + thermalLift * 0.08, -0.52, 0.56);
        state.pitch = THREE.MathUtils.damp(state.pitch, targetPitch, 6.5, dt);
        state.roll = THREE.MathUtils.damp(state.roll, steer * 0.58, 7.5, dt);

        if (boosting) {
          state.energy = Math.max(0, state.energy - dt * 36);
        } else {
          state.energy = Math.min(100, state.energy + dt * 18);
        }

        const targetSpeed = boosting ? boostSpeed : cruiseSpeed;
        state.speed = THREE.MathUtils.damp(state.speed, targetSpeed, 5.5, dt);

        const fwdX = -Math.sin(state.yaw);
        const fwdZ = -Math.cos(state.yaw);
        state.x += fwdX * state.speed * dt;
        state.z += fwdZ * state.speed * dt;
        state.y += (Math.sin(state.pitch) * climbRate + thermalLift) * dt;
        state.y = THREE.MathUtils.clamp(state.y, minY, maxY);

        const dist = Math.hypot(state.x, state.z);
        if (dist > boundsRadius) {
          const pull = (dist - boundsRadius) * 0.85;
          state.x -= (state.x / dist) * pull;
          state.z -= (state.z / dist) * pull;
          state.yaw += dt * 1.8;
        }
        return state;
      },
      reset: (x = 0, y = 12, z = 28) => {
        state.x = x;
        state.y = y;
        state.z = z;
        state.yaw = 0;
        state.pitch = 0;
        state.roll = 0;
        state.speed = cruiseSpeed;
        state.energy = 100;
      },
    };
  }

  // 8. Spline-Following Rival Pod / Kart Racing AI Pack (SCORCH / Sunsprint Kart technique)
  function createPodRaceAI(cfg: {
    racers: Array<{
      mesh: THREE.Object3D;
      laneOffset: number;
      baseSpeed: number;
      zStart: number;
    }>;
    roadWidth?: number;
    loopLength?: number;
    curveX: (z: number) => number;
    elevationY: (z: number) => number;
    tangentAngle: (z: number) => number;
  }): PodRaceAIHandle {
    const roadWidth = cfg.roadWidth ?? 15;
    const loopLength = cfg.loopLength ?? 200;
    const stateList = cfg.racers.map((r, i) => ({
      mesh: r.mesh,
      laneOffset: r.laneOffset,
      targetLane: r.laneOffset,
      baseSpeed: r.baseSpeed,
      relZ: r.zStart,
      overtakeTimer: 1.5 + i * 0.9,
      bank: 0,
    }));

    return {
      update: (dt, playerSpeed, playerX) => {
        for (let i = 0; i < stateList.length; i++) {
          const r = stateList[i];
          r.overtakeTimer -= dt;
          if (r.overtakeTimer <= 0) {
            r.overtakeTimer = 2.2 + ((i * 1.37) % 2.5);
            const maxLane = roadWidth * 0.36;
            r.targetLane = THREE.MathUtils.clamp(
              (Math.sin(r.relZ * 0.13 + i * 2.1) * maxLane) + (Math.abs(r.laneOffset - playerX) < 2.2 ? (r.laneOffset >= 0 ? -3.2 : 3.2) : 0),
              -maxLane,
              maxLane
            );
          }
          const prevLane = r.laneOffset;
          r.laneOffset = THREE.MathUtils.damp(r.laneOffset, r.targetLane, 2.8, dt);
          const lateralVel = (r.laneOffset - prevLane) / Math.max(dt, 0.001);

          // Advance relative to camera/player scrolling road frame
          r.relZ += (playerSpeed - r.baseSpeed) * dt;
          if (r.relZ > 32) {
            r.relZ -= loopLength;
          } else if (r.relZ < -loopLength + 32) {
            r.relZ += loopLength;
          }

          const worldX = cfg.curveX(r.relZ) + r.laneOffset;
          const worldY = cfg.elevationY(r.relZ) + 0.95;
          const yaw = cfg.tangentAngle(r.relZ);
          r.bank = THREE.MathUtils.damp(r.bank, THREE.MathUtils.clamp(-lateralVel * 0.08, -0.45, 0.45), 7, dt);

          r.mesh.position.set(worldX, worldY, r.relZ);
          r.mesh.rotation.set(0, yaw, r.bank);
        }
      },
      getPositions: () => stateList.map((r) => r.mesh.position),
      reset: () => {
        stateList.forEach((r, i) => {
          r.relZ = cfg.racers[i].zStart;
          r.laneOffset = cfg.racers[i].laneOffset;
          r.targetLane = cfg.racers[i].laneOffset;
        });
      },
    };
  }

  // 9. Golden-Angle (137.508°) Phyllotaxis Procedural Flora & Wildflower Meadow (FABOTANIC technique)
  function createPhyllotaxisFlora(cfg: {
    count?: number;
    radius?: number;
    innerClearRadius?: number;
    heightAt?: (x: number, z: number) => number;
    petalColors?: string[];
    stemColor?: string;
    windStrength?: number;
  } = {}): PhyllotaxisFloraHandle {
    const count = isSoftwareGl ? Math.min(cfg.count ?? 180, 110) : (cfg.count ?? 260);
    const radius = cfg.radius ?? 46;
    const innerClear = cfg.innerClearRadius ?? 5;
    const heightAt = cfg.heightAt ?? (() => 0);
    const petalColors = cfg.petalColors ?? ["#fbbf24", "#fb7185", "#a78bfa", "#38bdf8", "#f472b6"];
    const windStrength = cfg.windStrength ?? 0.28;

    const GOLDEN_ANGLE = 2.399963229728653; // 137.508 deg in radians
    const group = new THREE.Group();

    const stemGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.15, 5);
    stemGeo.translate(0, 0.575, 0);
    const blossomGeo = new THREE.DodecahedronGeometry(0.32, 0);
    blossomGeo.translate(0, 1.18, 0);

    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.stemColor ?? "#15803d"),
      roughness: 0.75,
    });
    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
    });

    const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, count);
    const blossomMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, count);

    const bases: Array<{ x: number; y: number; z: number; scale: number; phase: number }> = [];
    let placed = 0;

    for (let i = 1; i <= count * 2 && placed < count; i++) {
      const r = Math.sqrt(i / (count * 1.4)) * radius;
      if (r < innerClear) continue;
      const theta = i * GOLDEN_ANGLE;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = heightAt(x, z);
      if (y < 0.08) continue;

      const scale = 0.65 + ((i * 37) % 100) / 115;
      bases.push({ x, y, z, scale, phase: theta });

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, theta, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      stemMesh.setMatrixAt(placed, dummy.matrix);
      blossomMesh.setMatrixAt(placed, dummy.matrix);

      tmpColor.set(petalColors[placed % petalColors.length]);
      blossomMesh.setColorAt(placed, tmpColor);
      placed++;
    }

    stemMesh.count = placed;
    blossomMesh.count = placed;
    stemMesh.instanceMatrix.needsUpdate = true;
    blossomMesh.instanceMatrix.needsUpdate = true;
    if (blossomMesh.instanceColor) blossomMesh.instanceColor.needsUpdate = true;

    group.add(stemMesh, blossomMesh);
    scene.add(group);

    let elapsed = 0;
    const sys: ManagedSystem = {
      update: (dt) => {
        elapsed += dt;
        // Subtle gentle meadow sway on group transform (zero per-instance JS matrix churn)
        group.rotation.z = Math.sin(elapsed * 1.65) * 0.012 * windStrength;
        group.rotation.x = Math.cos(elapsed * 1.25) * 0.008 * windStrength;
      },
      dispose: () => {
        scene.remove(group);
        stemGeo.dispose();
        blossomGeo.dispose();
        stemMat.dispose();
        blossomMat.dispose();
      },
    };
    managed.push(sys);

    return {
      group,
      count: placed,
      dispose: sys.dispose,
    };
  }

  // 10. Branching Storm Lightning & Rain Squall System (Tupi / Threejs-Punk Drive technique)
  function createStormLightning(cfg: {
    radius?: number;
    interval?: number;
    boltColor?: string | number;
    onFlash?: () => void;
  } = {}): StormLightningHandle {
    const radius = cfg.radius ?? 72;
    const interval = cfg.interval ?? 5.5;
    const boltColor = new THREE.Color(cfg.boltColor ?? "#bae6fd");

    const flashLight = new THREE.DirectionalLight(boltColor, 0);
    flashLight.position.set(20, 48, -24);
    scene.add(flashLight);

    const boltGeo = new THREE.BufferGeometry();
    const maxSegs = 12;
    const positions = new Float32Array((maxSegs + 1) * 3);
    boltGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const boltMat = new THREE.LineBasicMaterial({
      color: boltColor,
      transparent: true,
      opacity: 0,
    });
    const boltLine = new THREE.Line(boltGeo, boltMat);
    scene.add(boltLine);

    let timer = interval * 0.6;
    let flashIntensity = 0;

    const triggerBolt = (originX?: number, originZ?: number) => {
      const a = Math.random() * Math.PI * 2;
      const dist = radius * (0.45 + Math.random() * 0.5);
      const bx = originX ?? Math.cos(a) * dist;
      const bz = originZ ?? Math.sin(a) * dist;

      const attr = boltGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= maxSegs; i++) {
        const t = i / maxSegs;
        const jitter = (1 - t) * 4.2;
        attr.setXYZ(
          i,
          bx + (Math.random() - 0.5) * jitter,
          44 * (1 - t),
          bz + (Math.random() - 0.5) * jitter
        );
      }
      attr.needsUpdate = true;
      flashIntensity = 3.2;
      boltMat.opacity = 1;
      flashLight.position.set(bx, 42, bz);
      cfg.onFlash?.();
    };

    const sys: ManagedSystem = {
      update: (dt) => {
        timer -= dt;
        if (timer <= 0) {
          timer = interval * (0.65 + Math.random() * 0.7);
          triggerBolt();
        }
        if (flashIntensity > 0.01) {
          flashIntensity = THREE.MathUtils.damp(flashIntensity, 0, 11, dt);
          flashLight.intensity = flashIntensity;
          boltMat.opacity = Math.min(1, flashIntensity * 0.65);
        } else {
          flashLight.intensity = 0;
          boltMat.opacity = 0;
        }
      },
      dispose: () => {
        scene.remove(flashLight);
        scene.remove(boltLine);
        boltGeo.dispose();
        boltMat.dispose();
      },
    };
    managed.push(sys);

    return {
      triggerBolt,
      dispose: sys.dispose,
    };
  }

  // 11. Rotating Bronze Astrolabe & Mechanism Puzzle (Antikythera technique)
  function createAstrolabeMechanism(cfg: {
    radius?: number;
    bronzeColor?: string | number;
    glowColor?: string | number;
    yLevel?: number;
  } = {}): AstrolabeMechanismHandle {
    const baseR = cfg.radius ?? 7.5;
    const group = new THREE.Group();
    group.position.y = cfg.yLevel ?? 9.5;

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.bronzeColor ?? "#b45309"),
      roughness: 0.28,
      metalness: 0.88,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.glowColor ?? "#38bdf8"),
      emissive: new THREE.Color(cfg.glowColor ?? "#38bdf8"),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    const ringGeos = [
      new THREE.TorusGeometry(baseR, 0.28, 10, 48),
      new THREE.TorusGeometry(baseR * 0.76, 0.24, 10, 44),
      new THREE.TorusGeometry(baseR * 0.52, 0.2, 10, 36),
    ];
    const coreGeo = new THREE.OctahedronGeometry(baseR * 0.22, 0);

    const rings = ringGeos.map((g, idx) => {
      const m = new THREE.Mesh(g, idx === 1 ? glowMat : bronzeMat);
      group.add(m);
      return m;
    });
    const core = new THREE.Mesh(coreGeo, glowMat);
    group.add(core);
    scene.add(group);

    let spinMult = 1;
    const sys: ManagedSystem = {
      update: (dt) => {
        rings[0].rotation.y += dt * 0.55 * spinMult;
        rings[0].rotation.x += dt * 0.22 * spinMult;
        rings[1].rotation.z -= dt * 0.82 * spinMult;
        rings[1].rotation.y += dt * 0.45 * spinMult;
        rings[2].rotation.x += dt * 1.15 * spinMult;
        core.rotation.y -= dt * 1.6 * spinMult;
      },
      dispose: () => {
        scene.remove(group);
        ringGeos.forEach((g) => g.dispose());
        coreGeo.dispose();
        bronzeMat.dispose();
        glowMat.dispose();
      },
    };
    managed.push(sys);

    return {
      group,
      pulseSpeed: (mult: number) => {
        spinMult = mult;
      },
      dispose: sys.dispose,
    };
  }

  return {
    createCloudSea,
    createFloatingIslands,
    createBoidFlock,
    createSurfacePaintGrid,
    createSpellSystem,
    createComboParryController,
    createAirshipFlightController,
    createPodRaceAI,
    createPhyllotaxisFlora,
    createStormLightning,
    createAstrolabeMechanism,
    updateAll: (dt: number, focusPos?: THREE.Vector3) => {
      for (let i = 0; i < managed.length; i++) {
        managed[i].update?.(dt, focusPos);
      }
    },
    disposeAll: () => {
      for (let i = managed.length - 1; i >= 0; i--) {
        try {
          managed[i].dispose();
        } catch {
          // ignore
        }
      }
      managed.length = 0;
    },
  };
}
