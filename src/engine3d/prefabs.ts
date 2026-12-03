import * as THREE from "three";
import {
  getArtDecoFacadeMaps,
  getContainerMaps,
  getMahoganyDeckMaps,
  getPalmBarkMaps,
  getPalmFrondTexture,
} from "./proceduralTextures";

function enableShadows(group: THREE.Object3D): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * All prefabs are composite 5–12 part PBR THREE.Group models with bottom-center pivots
 * (y = 0 sits flush on the ground) and calibrated roughness/metalness contrast.
 */
export function createPrefabFactory(isSoftwareGl: boolean) {
  const makeGlass = (hex: string | number) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1,
      transmission: isSoftwareGl ? 0 : 0.72,
      ior: 1.5,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.92,
    });

  return {
    createHoverRacer(primaryHex: string | number = "#f59e0b", accentHex: string | number = "#38bdf8"): THREE.Group {
      const g = new THREE.Group();

      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.22,
        metalness: 0.45,
        clearcoat: 0.95,
        clearcoatRoughness: 0.12,
      });
      bodyMat.userData.liveryRole = "primary";
      const chassisMat = new THREE.MeshStandardMaterial({
        color: "#1e2430",
        roughness: 0.68,
        metalness: 0.55,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: "#cfd8e3",
        roughness: 0.16,
        metalness: 0.92,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      });
      glowMat.userData.liveryRole = "accent";
      const canopyMat = makeGlass("#0f1c2e");

      // 1. Extruded sculpted central fuselage
      const hullShape = new THREE.Shape();
      hullShape.moveTo(0, 1.9);
      hullShape.lineTo(0.68, 0.3);
      hullShape.lineTo(0.55, -1.55);
      hullShape.lineTo(-0.55, -1.55);
      hullShape.lineTo(-0.68, 0.3);
      hullShape.closePath();

      const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.36,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 3,
      });
      hullGeo.rotateX(Math.PI / 2);
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.position.set(0, 0.72, 0);
      g.add(hull);

      // 2. Lower matte carbon underbelly
      const under = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 2.7), chassisMat);
      under.position.set(0, 0.34, 0.1);
      g.add(under);

      // 3. Tinted bubble canopy
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), canopyMat);
      canopy.scale.set(0.88, 0.68, 1.9);
      canopy.position.set(0, 0.86, 0.1);
      g.add(canopy);

      // 4-5. Twin forward outrigger nacelles
      for (const side of [-1, 1]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.35, 14), bodyMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(side * 0.92, 0.48, 0.15);
        g.add(pod);

        // Strut bridge
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.55), chassisMat);
        strut.position.set(side * 0.62, 0.48, 0.1);
        g.add(strut);

        // Chrome intake ring
        const intake = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 10, 18), chromeMat);
        intake.position.set(side * 0.92, 0.48, -1.0);
        g.add(intake);

        // Rear glowing ion thruster core
        const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.32, 12), glowMat);
        thruster.rotation.x = Math.PI / 2;
        thruster.position.set(side * 0.92, 0.48, 1.38);
        thruster.name = "thruster";
        g.add(thruster);
      }

      // 6. Rear twin tail fins + spoiler bar
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.72), chassisMat);
        fin.position.set(side * 0.56, 0.9, 1.15);
        fin.rotation.z = side * -0.22;
        g.add(fin);
      }
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.28), bodyMat);
      spoiler.position.set(0, 1.12, 1.28);
      g.add(spoiler);

      // 7. Front LED headlight blade
      const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.08), glowMat);
      headlight.position.set(0, 0.58, -1.86);
      g.add(headlight);

      // 8. Front Hood Decal Anchor for custom 3D emblem projection
      const hoodAnchor = new THREE.Object3D();
      hoodAnchor.name = "p1DecalAnchor";
      hoodAnchor.position.set(0, 0.85, -0.95);
      hoodAnchor.rotation.x = -Math.PI / 2;
      hoodAnchor.scale.setScalar(0.75);
      g.add(hoodAnchor);

      enableShadows(g);
      return g;
    },

    createStarfighter(primaryHex: string | number = "#e2e8f0", accentHex: string | number = "#38bdf8"): THREE.Group {
      const g = new THREE.Group();

      const fuselageMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.25,
        metalness: 0.62,
        clearcoat: 0.7,
      });
      fuselageMat.userData.liveryRole = "primary";
      const darkTrimMat = new THREE.MeshStandardMaterial({
        color: "#1a2232",
        roughness: 0.72,
        metalness: 0.35,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.9,
        roughness: 0.2,
      });
      accentMat.userData.liveryRole = "accent";
      const glassMat = makeGlass("#112240");

      // 1. Nose cone + main fuselage
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 8), fuselageMat);
      nose.rotation.x = -Math.PI / 2;
      nose.position.set(0, 0.65, -1.45);
      g.add(nose);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 2.0, 8), fuselageMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.65, 0.55);
      g.add(core);

      // 2. Cockpit canopy
      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), glassMat);
      cockpit.scale.set(0.85, 0.7, 2.1);
      cockpit.position.set(0, 0.92, -0.1);
      g.add(cockpit);

      // 3. Swept delta wings (ExtrudeGeometry)
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.38, 0.7);
      wingShape.lineTo(2.35, 1.35);
      wingShape.lineTo(2.15, 0.45);
      wingShape.lineTo(0.42, -0.75);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      wingGeo.rotateX(Math.PI / 2);

      const rightWing = new THREE.Mesh(wingGeo, fuselageMat);
      rightWing.position.set(0, 0.65, 0);
      g.add(rightWing);

      const leftWing = rightWing.clone();
      leftWing.scale.x = -1;
      g.add(leftWing);

      // 4. Twin wingtip laser cannons + glowing strips + tail stabilizers
      for (const side of [-1, 1]) {
        const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.3, 10), darkTrimMat);
        cannon.rotation.x = Math.PI / 2;
        cannon.position.set(side * 2.1, 0.62, 0.35);
        g.add(cannon);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), accentMat);
        tip.position.set(side * 2.1, 0.62, -0.32);
        g.add(tip);

        const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.95), darkTrimMat);
        vFin.position.set(side * 0.56, 1.02, 1.05);
        vFin.rotation.z = side * -0.26;
        g.add(vFin);

        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 12), darkTrimMat);
        nozzle.rotation.x = Math.PI / 2;
        nozzle.position.set(side * 0.3, 0.62, 1.65);
        g.add(nozzle);

        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.04, 0.55, 10), accentMat);
        glow.rotation.x = Math.PI / 2;
        glow.position.set(side * 0.3, 0.62, 2.02);
        glow.name = "thruster";
        g.add(glow);
      }

      // Squadron Wing Decal Anchors
      for (const side of [-1, 1]) {
        const wingAnchor = new THREE.Object3D();
        wingAnchor.name = "p1DecalAnchor";
        wingAnchor.position.set(side * 1.25, 0.71, -0.55);
        wingAnchor.rotation.x = -Math.PI / 2;
        wingAnchor.scale.setScalar(0.68);
        g.add(wingAnchor);
      }

      enableShadows(g);
      return g;
    },

    createExplorerBot(primaryHex: string | number = "#10b981", accentHex: string | number = "#fbbf24"): THREE.Group {
      const g = new THREE.Group();

      const armorMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.28,
        metalness: 0.45,
        clearcoat: 0.75,
      });
      armorMat.userData.liveryRole = "primary";
      const jointMat = new THREE.MeshStandardMaterial({
        color: "#232a36",
        roughness: 0.76,
        metalness: 0.4,
      });
      const visorMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.8,
        roughness: 0.15,
      });
      visorMat.userData.liveryRole = "accent";
      const scarfMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.85,
        metalness: 0.05,
      });
      scarfMat.userData.liveryRole = "accent";

      // 1-2. Legs (bottom at y = 0)
      for (const side of [-1, 1]) {
        const legGroup = new THREE.Group();
        legGroup.name = side < 0 ? "leftLeg" : "rightLeg";
        legGroup.position.set(side * 0.24, 0.58, 0);

        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.54, 10), jointMat);
        shin.position.y = -0.26;
        legGroup.add(shin);

        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), armorMat);
        boot.position.set(0, -0.5, 0.05);
        legGroup.add(boot);
        g.add(legGroup);
      }

      // 3. Torso chest
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.72, 12), armorMat);
      torso.position.y = 0.96;
      g.add(torso);

      const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 16), visorMat);
      coreRing.position.set(0, 1.02, 0.34);
      g.add(coreRing);

      // 4. Backpack thruster unit
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.28), jointMat);
      pack.position.set(0, 1.0, -0.34);
      g.add(pack);

      // 5. Head & glowing visor
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), armorMat);
      head.scale.set(1.05, 0.92, 1.0);
      head.position.y = 1.56;
      g.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.16), visorMat);
      visor.position.set(0, 1.58, 0.26);
      g.add(visor);

      // Antenna crest
      const antenna = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), visorMat);
      antenna.position.set(0, 1.98, -0.04);
      g.add(antenna);

      // 6-7. Arms
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 6, 10), jointMat);
        arm.position.set(side * 0.46, 0.96, 0);
        arm.rotation.z = side * 0.15;
        arm.name = side < 0 ? "leftArm" : "rightArm";
        g.add(arm);
      }

      // 8. Flowing scarf tail
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.65), scarfMat);
      scarf.position.set(0, 1.28, -0.45);
      scarf.rotation.x = -0.35;
      scarf.name = "scarf";
      g.add(scarf);

      // 9. Back Armor Crest Decal Anchor
      const backAnchor = new THREE.Object3D();
      backAnchor.name = "p1DecalAnchor";
      backAnchor.position.set(0, 1.02, -0.5);
      backAnchor.rotation.y = Math.PI;
      backAnchor.scale.setScalar(0.46);
      g.add(backAnchor);

      enableShadows(g);
      return g;
    },

    createGuardianDrone(primaryHex: string | number = "#ef4444", accentHex: string | number = "#fbbf24"): THREE.Group {
      const g = new THREE.Group();

      const shellMat = new THREE.MeshStandardMaterial({
        color: "#222733",
        roughness: 0.35,
        metalness: 0.78,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.28,
        metalness: 0.55,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });

      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 1), shellMat);
      body.position.y = 0.95;
      g.add(body);

      const gyro = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 10, 24), trimMat);
      gyro.position.y = 0.95;
      gyro.rotation.x = Math.PI / 2.2;
      gyro.name = "gyro";
      g.add(gyro);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), eyeMat);
      eye.position.set(0, 0.95, 0.56);
      g.add(eye);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), trimMat);
        fin.position.set(Math.cos(ang) * 0.72, 0.95, Math.sin(ang) * 0.72);
        fin.rotation.z = -Math.cos(ang) * 0.9;
        fin.rotation.x = Math.sin(ang) * 0.9;
        g.add(fin);
      }

      enableShadows(g);
      return g;
    },

    createMeteorRock(coreHex: string | number = "#f97316"): THREE.Group {
      const g = new THREE.Group();
      const rockGeo = new THREE.IcosahedronGeometry(0.95, 1);
      const pos = rockGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const n = 0.84 + 0.3 * Math.abs(Math.sin(vx * 3.1 + vy * 2.7 + vz * 4.3));
        pos.setXYZ(i, vx * n, vy * n, vz * n);
      }
      rockGeo.computeVertexNormals();

      const rockMat = new THREE.MeshStandardMaterial({
        color: "#3c3532",
        roughness: 0.9,
        metalness: 0.12,
        flatShading: true,
      });
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.y = 0.95;
      g.add(rock);

      const coreMat = new THREE.MeshStandardMaterial({
        color: coreHex,
        emissive: coreHex,
        emissiveIntensity: 2.2,
        roughness: 0.3,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.08, 8, 18), coreMat);
      ring.position.y = 0.95;
      ring.rotation.set(0.6, 0.4, 0);
      g.add(ring);

      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
      shard.position.set(0.32, 1.35, 0.2);
      g.add(shard);

      enableShadows(g);
      return g;
    },

    createPineTree(foliageHex: string | number = "#245440", trunkHex: string | number = "#593b28"): THREE.Group {
      const g = new THREE.Group();
      const trunkMat = new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.92, metalness: 0.02 });
      const leafMat = new THREE.MeshStandardMaterial({
        color: foliageHex,
        roughness: 0.82,
        metalness: 0.04,
        flatShading: true,
      });

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.6, 8), trunkMat);
      trunk.position.y = 0.8;
      g.add(trunk);

      const tiers = [
        { r: 1.55, h: 2.1, y: 2.1 },
        { r: 1.22, h: 1.85, y: 3.3 },
        { r: 0.85, h: 1.5, y: 4.35 },
      ];
      for (const t of tiers) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), leafMat);
        cone.position.y = t.y;
        g.add(cone);
      }

      enableShadows(g);
      return g;
    },

    createCrystalCluster(hex: string | number = "#38bdf8"): THREE.Group {
      const g = new THREE.Group();
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 1,
      });
      const baseMat = new THREE.MeshStandardMaterial({
        color: "#2b323f",
        roughness: 0.88,
        metalness: 0.1,
        flatShading: true,
      });

      const rockBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), baseMat);
      rockBase.scale.set(1.2, 0.5, 1.2);
      rockBase.position.y = 0.25;
      g.add(rockBase);

      const specs = [
        { x: 0, z: 0, h: 2.1, r: 0.28, rx: 0.05, rz: -0.05 },
        { x: 0.38, z: 0.2, h: 1.45, r: 0.22, rx: 0.2, rz: -0.32 },
        { x: -0.35, z: 0.18, h: 1.25, r: 0.2, rx: 0.15, rz: 0.35 },
        { x: 0.08, z: -0.36, h: 1.1, r: 0.18, rx: -0.32, rz: 0.08 },
      ];
      for (const s of specs) {
        const shard = new THREE.Mesh(new THREE.CylinderGeometry(0.02, s.r, s.h, 6), crystalMat);
        shard.position.set(s.x, s.h * 0.5 + 0.15, s.z);
        shard.rotation.set(s.rx, 0, s.rz);
        g.add(shard);
      }

      enableShadows(g);
      return g;
    },

    createTemplePillar(stoneHex: string | number = "#7f8880", accentHex: string | number = "#10b981"): THREE.Group {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({
        color: stoneHex,
        roughness: 0.84,
        metalness: 0.08,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.7,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.4), stoneMat);
      base.position.y = 0.225;
      g.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 3.2, 10), stoneMat);
      shaft.position.y = 2.05;
      g.add(shaft);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.06, 8, 18), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.8;
      g.add(band);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.38, 1.36), stoneMat);
      cap.position.y = 3.82;
      g.add(cap);

      enableShadows(g);
      return g;
    },

    createEnergyGate(accentHex: string | number = "#38bdf8"): THREE.Group {
      const g = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({
        color: "#1e2533",
        roughness: 0.35,
        metalness: 0.82,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 2.0,
        roughness: 0.18,
      });

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.4, 0.75), frameMat);
        post.position.set(side * 3.1, 2.2, 0);
        g.add(post);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.9, 0.16), glowMat);
        strip.position.set(side * 2.8, 2.2, 0.35);
        g.add(strip);
      }

      const header = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 0.85), frameMat);
      header.position.set(0, 4.55, 0);
      g.add(header);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 0.16), glowMat);
      topBar.position.set(0, 4.55, 0.42);
      glowMat.userData.liveryRole = "accent";
      g.add(topBar);

      // Gate Arch Crest Decal Anchor
      const gateAnchor = new THREE.Object3D();
      gateAnchor.name = "p1DecalAnchor";
      gateAnchor.position.set(0, 4.55, 0.46);
      gateAnchor.scale.setScalar(1.05);
      g.add(gateAnchor);

      enableShadows(g);
      return g;
    },

    createCollectibleShard(hex: string | number = "#fbbf24"): THREE.Group {
      const g = new THREE.Group();
      const gemMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.9,
        roughness: 0.12,
        metalness: 0.35,
        clearcoat: 1,
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: "#f8fafc",
        roughness: 0.2,
        metalness: 0.9,
      });

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gemMat);
      gem.scale.set(0.85, 1.35, 0.85);
      gem.position.y = 0.85;
      gem.name = "gem";
      g.add(gem);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 20), ringMat);
      ring.position.y = 0.85;
      ring.rotation.x = Math.PI / 3;
      ring.name = "ring";
      g.add(ring);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/island & jungle-trail curved tropical palm tree with arched fronds & coconuts */
    createPalmTree(
      frondHex: string | number = "#228b44",
      trunkHex: string | number = "#7c5536"
    ): THREE.Group {
      const g = new THREE.Group();
      const barkMaps = getPalmBarkMaps(String(trunkHex));
      const trunkMat = new THREE.MeshStandardMaterial({
        color: barkMaps ? "#ffffff" : trunkHex,
        map: barkMaps?.map ?? null,
        bumpMap: barkMaps?.bumpMap ?? null,
        bumpScale: 0.12,
        roughness: 0.92,
      });
      const frondTex = getPalmFrondTexture(String(frondHex));
      const frondMat = new THREE.MeshStandardMaterial({
        color: frondTex ? "#ffffff" : frondHex,
        map: frondTex ?? null,
        alphaTest: frondTex ? 0.35 : 0,
        roughness: 0.56,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });
      const crownShaftMat = new THREE.MeshStandardMaterial({
        color: "#3f6212",
        roughness: 0.72,
      });
      const nutMat = new THREE.MeshStandardMaterial({
        color: "#4a2e19",
        roughness: 0.82,
      });

      // Graceful tapered curved trunk built from a CatmullRom spline (zero blocky cylinder seams)
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.32, 2.2, 0.12),
        new THREE.Vector3(0.95, 4.5, 0.24),
        new THREE.Vector3(1.52, 6.45, 0.2),
      ]);
      const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.27, 9, false);
      const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tPos.count; i++) {
        const y = tPos.getY(i);
        const t = THREE.MathUtils.clamp(y / 6.5, 0, 1);
        const center = curve.getPoint(t);
        const taper = 1.24 - t * 0.58; // flared root base tapering cleanly toward the crown
        tPos.setXYZ(
          i,
          center.x + (tPos.getX(i) - center.x) * taper,
          tPos.getY(i),
          center.z + (tPos.getZ(i) - center.z) * taper
        );
      }
      trunkGeo.computeVertexNormals();
      const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
      g.add(trunkMesh);

      // Fibrous green crownshaft & coconut cluster at summit
      const topPt = curve.getPoint(1);
      const crown = new THREE.Group();
      crown.position.copy(topPt);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.75, 9), crownShaftMat);
      shaft.position.y = 0.22;
      crown.add(shaft);

      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2 + 0.4;
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), nutMat);
        nut.scale.set(0.9, 1.15, 0.9);
        nut.position.set(Math.cos(ang) * 0.24, -0.08, Math.sin(ang) * 0.24);
        crown.add(nut);
      }

      // Reusable gracefully arched parabolic palm frond geometry
      const frondGeo = new THREE.PlaneGeometry(1.55, 3.65, 2, 7);
      const fPos = frondGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fPos.count; i++) {
        const fx = fPos.getX(i);
        const fy = fPos.getY(i) + 1.825; // shift base to 0..3.65
        const t = fy / 3.65;
        const archY = Math.sin(t * Math.PI * 0.82) * 0.72 - t * t * 1.05;
        const vFold = -Math.abs(fx) * 0.22; // natural V-fold along central rachis
        fPos.setXYZ(i, fx * (0.45 + Math.sin(t * Math.PI) * 0.75), archY + vFold, fy);
      }
      frondGeo.computeVertexNormals();

      // Two lush tiers of serrated arched palm fronds (11 fronds total)
      for (let tier = 0; tier < 2; tier++) {
        const count = tier === 0 ? 7 : 5;
        for (let f = 0; f < count; f++) {
          const yaw = (f / count) * Math.PI * 2 + tier * 0.48;
          const frond = new THREE.Mesh(frondGeo, frondMat);
          frond.position.y = 0.35 + tier * 0.24;
          frond.rotation.y = yaw;
          frond.rotation.x = tier === 0 ? 0.14 : -0.26;
          frond.scale.setScalar(tier === 0 ? 1.05 : 0.82);
          crown.add(frond);
        }
      }
      g.add(crown);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/island summit coastal lighthouse with striped tower and rotating beacon beam */
    createLighthouse(
      wallHex: string | number = "#f1f5f9",
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.88 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.55 });
      const redMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42 });
      redMat.userData.liveryRole = "accent";
      const darkMetal = new THREE.MeshStandardMaterial({
        color: "#18181b",
        roughness: 0.35,
        metalness: 0.8,
      });
      const lampMat = new THREE.MeshStandardMaterial({
        color: "#fef08a",
        emissive: "#fde047",
        emissiveIntensity: 3.2,
        roughness: 0.1,
      });
      const beamMat = new THREE.MeshBasicMaterial({
        color: "#fef08a",
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const foundation = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.75, 1.3, 12), stoneMat);
      foundation.position.y = 0.65;
      g.add(foundation);

      // Alternating red/white tower rings
      const bands = [
        { y: 2.3, h: 2.1, rBot: 2.0, rTop: 1.78, mat: whiteMat },
        { y: 4.35, h: 2.0, rBot: 1.78, rTop: 1.56, mat: redMat },
        { y: 6.3, h: 1.9, rBot: 1.56, rTop: 1.38, mat: whiteMat },
        { y: 8.15, h: 1.8, rBot: 1.38, rTop: 1.22, mat: redMat },
      ];
      for (const b of bands) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, b.h, 14), b.mat);
        seg.position.y = b.y;
        g.add(seg);
      }

      // Observation gallery deck & iron rail
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.32, 0.35, 14), darkMetal);
      gallery.position.y = 9.2;
      g.add(gallery);

      const rail = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.06, 6, 18), darkMetal);
      rail.rotation.x = Math.PI / 2;
      rail.position.y = 9.85;
      g.add(rail);

      // Glass lantern core
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.55, 12), lampMat);
      lantern.position.y = 10.15;
      g.add(lantern);

      // Dome roof & lightning rod
      const dome = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.2, 12), redMat);
      dome.position.y = 11.45;
      g.add(dome);

      // Volumetric sweeping beacon beam (animate group.getObjectByName("beam").rotation.y)
      const beamRig = new THREE.Group();
      beamRig.name = "beam";
      beamRig.position.y = 10.15;
      for (const dir of [-1, 1]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4, 24, 14, 1, true), beamMat);
        cone.rotation.z = dir * (Math.PI / 2);
        cone.position.x = dir * 12.2;
        beamRig.add(cone);
      }
      g.add(beamRig);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/island fishing village timber stilt cabin with warm lantern glow */
    createCoastalCabin(
      woodHex: string | number = "#8b5e3c",
      roofHex: string | number = "#9a3412"
    ): THREE.Group {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: woodHex, roughness: 0.88 });
      const darkWood = new THREE.MeshStandardMaterial({ color: "#4a3020", roughness: 0.92 });
      const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 });
      const windowGlow = new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#f59e0b",
        emissiveIntensity: 2.1,
        roughness: 0.2,
      });

      // 4 stilt legs
      for (const sx of [-1.4, 1.4]) {
        for (const sz of [-1.2, 1.5]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 6), darkWood);
          post.position.set(sx, 0.7, sz);
          g.add(post);
        }
      }

      // Porch deck
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 3.6), darkWood);
      deck.position.set(0, 1.35, 0.15);
      g.add(deck);

      // Cabin walls
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 2.4), woodMat);
      cabin.position.set(0, 2.42, -0.2);
      g.add(cabin);

      // Warm lantern window & door
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.12), windowGlow);
      win.position.set(0.7, 2.55, 1.0);
      g.add(win);

      const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.45, 0.1), darkWood);
      door.position.set(-0.65, 2.18, 1.0);
      g.add(door);

      // Pitched roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.35, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 4.05, -0.15);
      g.add(roof);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/island & jungle-trail cascading basalt waterfall with glowing mist ring */
    createWaterfall(
      width = 3.6,
      height = 8.5,
      waterHex: string | number = "#38bdf8"
    ): THREE.Group {
      const g = new THREE.Group();
      const rockMat = new THREE.MeshStandardMaterial({
        color: "#3f444e",
        roughness: 0.92,
        flatShading: true,
      });
      const cascadeMat = new THREE.MeshPhysicalMaterial({
        color: waterHex,
        emissive: waterHex,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        transparent: true,
        opacity: 0.78,
      });
      const foamMat = new THREE.MeshStandardMaterial({
        color: "#e0f2fe",
        emissive: "#bae6fd",
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.72,
      });

      // Flanking basalt cliffs
      for (const side of [-1, 1]) {
        const cliff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(width * 0.55, 0),
          rockMat
        );
        cliff.scale.set(0.9, height / (width * 0.95), 0.9);
        cliff.position.set(side * (width * 0.68), height * 0.45, -0.4);
        g.add(cliff);
      }

      // Main cascading water ribbon
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 0.35),
        cascadeMat
      );
      ribbon.name = "cascade";
      ribbon.position.set(0, height * 0.5, 0.15);
      ribbon.rotation.x = 0.08;
      g.add(ribbon);

      // Base splash foam ring
      const foam = new THREE.Mesh(
        new THREE.TorusGeometry(width * 0.52, 0.36, 8, 18),
        foamMat
      );
      foam.name = "foam";
      foam.rotation.x = Math.PI / 2;
      foam.position.set(0, 0.22, 0.65);
      g.add(foam);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/skate-park sculpted concrete launch ramp / quarter-pipe with steel coping */
    createSkateRamp(
      width = 5.4,
      height = 2.4,
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const concreteMat = new THREE.MeshStandardMaterial({
        color: "#6b7280",
        roughness: 0.78,
        metalness: 0.06,
      });
      const deckMat = new THREE.MeshStandardMaterial({
        color: "#9ca3af",
        roughness: 0.7,
        metalness: 0.08,
      });
      const copingMat = new THREE.MeshStandardMaterial({
        color: "#e4e4e7",
        roughness: 0.18,
        metalness: 0.94,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.35,
        metalness: 0.18,
      });
      accentMat.userData.liveryRole = "accent";

      // True smooth curved quarter-pipe transition built via Bezier ExtrudeGeometry (zero stair steps)
      const depth = height * 2.15;
      const deckBack = 1.1;
      const shape = new THREE.Shape();
      shape.moveTo(-depth * 0.5, 0);
      shape.lineTo(depth * 0.5 + deckBack, 0);
      shape.lineTo(depth * 0.5 + deckBack, height);
      shape.lineTo(depth * 0.5, height);
      shape.quadraticCurveTo(depth * 0.36, 0.08, -depth * 0.5, 0.06);
      shape.closePath();

      const rampGeo = new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 18,
      });
      rampGeo.translate(0, 0, -width * 0.5);
      rampGeo.rotateY(Math.PI / 2);
      const rampMesh = new THREE.Mesh(rampGeo, concreteMat);
      g.add(rampMesh);

      // Top concrete platform slab
      const topDeck = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.04, 0.1, deckBack),
        deckMat
      );
      topDeck.position.set(0, height + 0.01, -(depth * 0.5 + deckBack * 0.5));
      g.add(topDeck);

      // Polished steel coping lip pipe
      const coping = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, width + 0.16, 14),
        copingMat
      );
      coping.rotation.z = Math.PI / 2;
      coping.position.set(0, height + 0.03, -depth * 0.5);
      g.add(coping);

      // Subtle painted skate-park side trim stripe
      for (const side of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, depth + deckBack), accentMat);
        strip.position.set(side * (width * 0.5 + 0.05), 0.22, -deckBack * 0.5);
        g.add(strip);
      }

      enableShadows(g);
      return g;
    },

    /** StarKnightt/skate-park brushed steel grind rail with neon edge guide */
    createGrindRail(
      length = 8.5,
      height = 0.85,
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const steelMat = new THREE.MeshStandardMaterial({
        color: "#d4d4d8",
        roughness: 0.2,
        metalness: 0.92,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      });
      glowMat.userData.liveryRole = "accent";

      // Top rail bar
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, length, 10),
        steelMat
      );
      bar.rotation.x = Math.PI / 2;
      bar.position.y = height;
      g.add(bar);

      // Glowing under-strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, length - 0.6), glowMat);
      strip.position.y = height - 0.1;
      g.add(strip);

      // Anchored stanchions & base plates
      for (const z of [-length * 0.42, 0, length * 0.42]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.075, height, 8),
          steelMat
        );
        post.position.set(0, height * 0.5, z);
        g.add(post);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.36), steelMat);
        foot.position.set(0, 0.04, z);
        g.add(foot);
      }

      enableShadows(g);
      return g;
    },

    /** StarKnightt/skate-park stylized third-person skateboard rider with kickflip deck & livery anchor */
    createSkateboardRider(
      primaryHex: string | number = "#18181b",
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();

      const jacketMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.45,
        metalness: 0.2,
        clearcoat: 0.4,
      });
      jacketMat.userData.liveryRole = "primary";

      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.45,
        roughness: 0.25,
      });
      accentMat.userData.liveryRole = "accent";

      const darkMat = new THREE.MeshStandardMaterial({ color: "#141418", roughness: 0.6 });
      const deckMat = new THREE.MeshPhysicalMaterial({
        color: "#27272a",
        roughness: 0.35,
        clearcoat: 0.75,
      });
      const wheelMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.3,
      });
      const skinMat = new THREE.MeshStandardMaterial({ color: "#e8be9e", roughness: 0.65 });

      // Skateboard assembly (named "board" so kickflips rotate cleanly!)
      const board = new THREE.Group();
      board.name = "board";
      board.position.y = 0.2;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 1.85), deckMat);
      board.add(deck);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.55), accentMat);
      board.add(stripe);

      // Trucks & 4 wheels
      for (const tz of [-0.58, 0.58]) {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 8), darkMat);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, -0.09, tz);
        board.add(axle);

        for (const wx of [-0.27, 0.27]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 10), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, -0.1, tz);
          board.add(wheel);
        }
      }
      g.add(board);

      // Skater stance (sideways carve pose)
      const rider = new THREE.Group();
      rider.name = "rider";
      rider.position.y = 0.26;

      // Legs
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.58, 4, 8), darkMat);
        leg.position.set(0, 0.42, lz);
        leg.rotation.x = lz * 0.35;
        rider.add(leg);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.36), accentMat);
        shoe.position.set(0.02, 0.07, lz);
        rider.add(shoe);
      }

      // Hoodie / Tech Jacket Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.56), jacketMat);
      torso.position.set(0, 1.12, 0);
      rider.add(torso);

      // Balancing outstretched arms
      for (const az of [-0.46, 0.46]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 4, 8), jacketMat);
        arm.position.set(0.06, 1.24, az);
        arm.rotation.x = az > 0 ? 0.65 : -0.65;
        rider.add(arm);
      }

      // Head & Street Helmet / Visor
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), skinMat);
      head.position.set(0, 1.72, 0);
      rider.add(head);

      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        jacketMat
      );
      helmet.position.set(0, 1.75, 0);
      rider.add(helmet);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.26), accentMat);
      visor.position.set(0, 1.72, -0.18);
      rider.add(visor);

      // Back Decal Anchor so the Decal Studio stamps custom emblems on the skater's jacket!
      const decalAnchor = new THREE.Object3D();
      decalAnchor.name = "p1DecalAnchor";
      decalAnchor.position.set(0, 1.16, 0.3);
      decalAnchor.scale.setScalar(0.42);
      rider.add(decalAnchor);

      g.add(rider);

      enableShadows(g);
      return g;
    },

    /** Sculpted Streamline Grand Tourer coupe/convertible with aerodynamic profile, cockpit interior, 5-spoke alloys & headlights */
    createSportsCar(
      primaryHex: string | number = "#ef4444",
      accentHex: string | number = "#fafafa"
    ): THREE.Group {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.14,
        metalness: 0.52,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      bodyMat.userData.liveryRole = "primary";

      const carbonMat = new THREE.MeshStandardMaterial({
        color: "#111318",
        roughness: 0.38,
        metalness: 0.55,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: "#e4e4e7",
        roughness: 0.12,
        metalness: 0.96,
      });
      const leatherMat = new THREE.MeshStandardMaterial({
        color: "#2b1d18",
        roughness: 0.72,
        metalness: 0.08,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#0b192c",
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.76,
      });
      const headlightMat = new THREE.MeshStandardMaterial({
        color: "#fffbeb",
        emissive: "#fef3c7",
        emissiveIntensity: 3.4,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: "#ff2a2a",
        emissive: "#ef4444",
        emissiveIntensity: 3.2,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.22,
        metalness: 0.45,
      });
      accentMat.userData.liveryRole = "accent";

      // 1. Sculpted aerodynamic side-profile main fuselage (ExtrudeGeometry, zero stacked boxes!)
      const sideProfile = new THREE.Shape();
      sideProfile.moveTo(-2.32, 0.26); // front splitter lip
      sideProfile.quadraticCurveTo(-2.38, 0.56, -2.06, 0.68); // sculpted nose
      sideProfile.quadraticCurveTo(-1.45, 0.84, -0.78, 0.88); // sleek hood slope
      sideProfile.lineTo(0.88, 0.92); // beltline waist
      sideProfile.quadraticCurveTo(1.75, 0.98, 2.26, 0.86); // rear haunch deck
      sideProfile.lineTo(2.36, 0.42); // rear fascia
      sideProfile.lineTo(2.14, 0.24); // rear diffuser undercut
      sideProfile.lineTo(-2.12, 0.24);
      sideProfile.closePath();

      const bodyGeo = new THREE.ExtrudeGeometry(sideProfile, {
        depth: 1.72,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.11,
        bevelSegments: 3,
      });
      bodyGeo.translate(0, 0, -0.86);
      bodyGeo.rotateY(-Math.PI / 2); // -Z is forward
      const mainBody = new THREE.Mesh(bodyGeo, bodyMat);
      g.add(mainBody);

      // 2. Sculpted fastback glasshouse canopy (ExtrudeGeometry)
      const canopyProfile = new THREE.Shape();
      canopyProfile.moveTo(-0.82, 0.84);
      canopyProfile.quadraticCurveTo(-0.34, 1.32, 0.26, 1.32); // raked windshield & roof apex
      canopyProfile.quadraticCurveTo(1.05, 1.3, 1.66, 0.88); // sweeping fastback rear window
      canopyProfile.lineTo(-0.82, 0.84);

      const canopyGeo = new THREE.ExtrudeGeometry(canopyProfile, {
        depth: 1.34,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.08,
        bevelSegments: 3,
      });
      canopyGeo.translate(0, 0, -0.67);
      canopyGeo.rotateY(-Math.PI / 2);
      const canopy = new THREE.Mesh(canopyGeo, glassMat);
      g.add(canopy);

      // Painted roof cap & twin subtle racing pinstripes
      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 1.02), bodyMat);
      roofCap.position.set(0, 1.36, 0.24);
      g.add(roofCap);

      for (const sx of [-0.15, 0.15]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 1.55), accentMat);
        stripe.position.set(sx, 0.87, -1.42);
        stripe.rotation.x = 0.09;
        g.add(stripe);
      }

      // 3. Visible cockpit seats & dash silhouettes inside tinted glass
      for (const sx of [-0.36, 0.36]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.22), leatherMat);
        seat.position.set(sx, 1.02, 0.42);
        seat.rotation.x = -0.24;
        g.add(seat);
      }

      // 4. Sculpted front splitter, side skirts, side air intakes & rear quad-fin diffuser
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 0.48), carbonMat);
      splitter.position.set(0, 0.22, -2.24);
      g.add(splitter);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.14), carbonMat);
      grille.position.set(0, 0.44, -2.42);
      g.add(grille);

      for (const side of [-1, 1]) {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.55), carbonMat);
        skirt.position.set(side * 1.02, 0.26, 0);
        g.add(skirt);

        // Sculpted flared rear haunch shoulder
        const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10), bodyMat);
        haunch.scale.set(0.52, 0.62, 1.55);
        haunch.position.set(side * 0.9, 0.72, 1.25);
        g.add(haunch);

        // Sculpted front wheel arch flare
        const frontFlare = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), bodyMat);
        frontFlare.scale.set(0.48, 0.55, 1.35);
        frontFlare.position.set(side * 0.89, 0.64, -1.36);
        g.add(frontFlare);

        // Side wing mirror
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.16), bodyMat);
        mirror.position.set(side * 1.06, 0.96, -0.52);
        g.add(mirror);

        // Dual chrome exhaust tips
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 12), chromeMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(side * 0.56, 0.32, 2.4);
        g.add(pipe);
      }

      // Sleek floating GT wing spoiler
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.34), carbonMat);
      wing.position.set(0, 1.14, 2.08);
      wing.rotation.x = 0.08;
      g.add(wing);
      for (const sx of [-0.58, 0.58]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.22), carbonMat);
        pylon.position.set(sx, 0.98, 2.02);
        g.add(pylon);
      }

      // 5. Recessed LED projector headlights + soft volumetric light cones + sleek crimson lightbar
      const beamMat = new THREE.MeshBasicMaterial({
        color: "#fef3c7",
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      for (const lx of [-0.7, 0.7]) {
        const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.12), carbonMat);
        hlHousing.position.set(lx, 0.62, -2.35);
        hlHousing.rotation.y = lx > 0 ? -0.22 : 0.22;
        g.add(hlHousing);

        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), headlightMat);
        hl.position.set(lx, 0.62, -2.39);
        hl.rotation.y = lx > 0 ? -0.22 : 0.22;
        g.add(hl);

        const beam = new THREE.Mesh(new THREE.ConeGeometry(1.15, 7.5, 12, 1, true), beamMat);
        beam.name = "headlightBeam";
        beam.rotation.x = Math.PI / 2;
        beam.position.set(lx, 0.52, -6.1);
        g.add(beam);
      }

      const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 0.1), carbonMat);
      rearPanel.position.set(0, 0.66, 2.38);
      g.add(rearPanel);

      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.08), tailMat);
      tailBar.position.set(0, 0.69, 2.43);
      g.add(tailBar);

      // 6. 4 Deep-dish 5-spoke alloy wheels with brake rotors & red calipers
      const wheelsGroup = new THREE.Group();
      wheelsGroup.name = "wheels";
      const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 18);
      tireGeo.rotateZ(Math.PI / 2);
      const rimRingGeo = new THREE.TorusGeometry(0.26, 0.035, 8, 18);
      rimRingGeo.rotateY(Math.PI / 2);
      const spokeGeo = new THREE.BoxGeometry(0.24, 0.46, 0.06);
      const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.32, 10);
      hubGeo.rotateZ(Math.PI / 2);
      const caliperMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.35, metalness: 0.4 });

      for (const wx of [-1.02, 1.02]) {
        for (const wz of [-1.38, 1.32]) {
          const wWrap = new THREE.Group();
          wWrap.position.set(wx, 0.38, wz);
          wWrap.add(new THREE.Mesh(tireGeo, carbonMat));

          const rimLip = new THREE.Mesh(rimRingGeo, chromeMat);
          rimLip.position.x = wx > 0 ? 0.13 : -0.13;
          wWrap.add(rimLip);
          wWrap.add(new THREE.Mesh(hubGeo, chromeMat));

          for (let sp = 0; sp < 5; sp++) {
            const spoke = new THREE.Mesh(spokeGeo, chromeMat);
            spoke.rotation.x = (sp / 5) * Math.PI;
            wWrap.add(spoke);
          }

          const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), caliperMat);
          caliper.position.set(wx > 0 ? 0.04 : -0.04, 0.08, -0.14);
          wWrap.add(caliper);

          wheelsGroup.add(wWrap);
        }
      }
      g.add(wheelsGroup);

      // Hood decal anchor for Decal Studio emblems
      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 0.94, -1.36);
      anchor.rotation.x = -Math.PI / 2 + 0.09;
      anchor.scale.setScalar(0.82);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** Lofted curved V-hull mahogany runabout motorboat with curved windshield, helm wheel & chrome trim */
    createMotorboat(
      hullHex: string | number = "#f8fafc",
      accentHex: string | number = "#dc2626"
    ): THREE.Group {
      const g = new THREE.Group();
      const hullMat = new THREE.MeshPhysicalMaterial({
        color: hullHex,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      hullMat.userData.liveryRole = "primary";

      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.28,
        metalness: 0.25,
      });
      accentMat.userData.liveryRole = "accent";

      const teakMaps = getMahoganyDeckMaps();
      const teakMat = new THREE.MeshPhysicalMaterial({
        color: teakMaps ? "#ffffff" : "#8b4a24",
        map: teakMaps?.map ?? null,
        bumpMap: teakMaps?.bumpMap ?? null,
        bumpScale: 0.04,
        roughness: 0.24,
        clearcoat: 0.92,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#0ea5e9",
        roughness: 0.05,
        metalness: 0.15,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.56,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: "#e4e4e7",
        metalness: 0.95,
        roughness: 0.14,
      });
      const cushionMat = new THREE.MeshStandardMaterial({ color: "#f5efe6", roughness: 0.65 });
      const engineMat = new THREE.MeshStandardMaterial({ color: "#18181b", metalness: 0.72, roughness: 0.28 });

      // 1. Sleek curved boat hull planform via Bezier ExtrudeGeometry (zero box + pyramid!)
      const plan = new THREE.Shape();
      plan.moveTo(0, 3.05); // pointed bow tip (+Y before rotateX -> -Z after rotateX)
      plan.bezierCurveTo(0.85, 2.25, 1.15, 0.75, 1.08, -1.65);
      plan.lineTo(0.92, -2.35); // stern transom
      plan.lineTo(-0.92, -2.35);
      plan.lineTo(-1.08, -1.65);
      plan.bezierCurveTo(-1.15, 0.75, -0.85, 2.25, 0, 3.05);

      const hullGeo = new THREE.ExtrudeGeometry(plan, {
        depth: 0.66,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.08,
        bevelSegments: 3,
        curveSegments: 18,
      });
      hullGeo.rotateX(-Math.PI / 2);
      // Taper bottom into a V-keel
      const hPos = hullGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < hPos.count; i++) {
        const y = hPos.getY(i);
        if (y < 0.25) {
          const factor = 0.62 + (Math.max(0, y) / 0.25) * 0.38;
          hPos.setX(i, hPos.getX(i) * factor);
        }
      }
      hullGeo.computeVertexNormals();
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.05;
      g.add(hull);

      // Varnished mahogany foredeck & cockpit rim
      const deckGeo = new THREE.ExtrudeGeometry(plan, {
        depth: 0.06,
        bevelEnabled: false,
        curveSegments: 16,
      });
      deckGeo.rotateX(-Math.PI / 2);
      const deck = new THREE.Mesh(deckGeo, teakMat);
      deck.scale.set(0.92, 1, 0.94);
      deck.position.y = 0.78;
      g.add(deck);

      // Recessed dark cockpit well
      const cockpitWell = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 2.25), engineMat);
      cockpitWell.position.set(0, 0.76, 0.55);
      g.add(cockpitWell);

      // Hull waterline accent bootstripe
      const stripeGeo = new THREE.ExtrudeGeometry(plan, { depth: 0.11, bevelEnabled: false, curveSegments: 16 });
      stripeGeo.rotateX(-Math.PI / 2);
      const stripe = new THREE.Mesh(stripeGeo, accentMat);
      stripe.scale.set(1.02, 1, 1.01);
      stripe.position.y = 0.48;
      g.add(stripe);

      // Curved wrap-around chrome-framed marine windshield
      const shieldCurve = new THREE.CylinderGeometry(0.86, 0.94, 0.54, 16, 1, true, -Math.PI * 0.44, Math.PI * 0.88);
      const shield = new THREE.Mesh(shieldCurve, glassMat);
      shield.position.set(0, 1.04, 0.1);
      shield.rotation.y = Math.PI;
      shield.rotation.x = -0.22;
      g.add(shield);

      // Helm steering wheel & cushioned aft bench
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), chromeMat);
      wheel.position.set(0.32, 1.04, -0.22);
      wheel.rotation.x = -0.45;
      g.add(wheel);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 0.56), cushionMat);
      bench.position.set(0, 0.94, 1.18);
      g.add(bench);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.38, 0.16), accentMat);
      backrest.position.set(0, 1.14, 1.44);
      g.add(backrest);

      // Port (red) & Starboard (green) marine navigation lights + bow chrome cleat
      const portLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#ef4444", emissiveIntensity: 2.6 })
      );
      portLight.position.set(-0.68, 0.88, -1.55);
      const stbdLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#22c55e", emissiveIntensity: 2.6 })
      );
      stbdLight.position.set(0.68, 0.88, -1.55);
      g.add(portLight, stbdLight);

      // Sculpted outboard marine engine cowling & spinning brass propeller
      const motorCowl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.68), engineMat);
      motorCowl.position.set(0, 0.94, 2.48);
      g.add(motorCowl);
      const motorLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.32), engineMat);
      motorLeg.position.set(0, 0.38, 2.5);
      g.add(motorLeg);

      const propGroup = new THREE.Group();
      propGroup.name = "prop";
      propGroup.position.set(0, 0.08, 2.72);
      const brassMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", metalness: 0.9, roughness: 0.2 });
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.03), brassMat);
        blade.rotation.z = (b / 3) * Math.PI * 2;
        blade.position.set(Math.sin(blade.rotation.z) * 0.1, Math.cos(blade.rotation.z) * 0.1, 0);
        propGroup.add(blade);
      }
      g.add(propGroup);

      // Bow Decal Anchor
      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 0.86, -1.35);
      anchor.rotation.x = -Math.PI / 2;
      anchor.scale.setScalar(0.65);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** Classic European steam locomotive with brass boiler, connecting rods, smokestack & glowing headlamp */
    createSteamTrain(
      bodyHex: string | number = "#1e293b",
      accentHex: string | number = "#f59e0b"
    ): THREE.Group {
      const g = new THREE.Group();
      const ironMat = new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.38,
        metalness: 0.76,
      });
      ironMat.userData.liveryRole = "primary";

      const brassMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.2,
        metalness: 0.92,
      });
      brassMat.userData.liveryRole = "accent";

      const crimsonMat = new THREE.MeshStandardMaterial({ color: "#991b1b", roughness: 0.42, metalness: 0.25 });
      const lampMat = new THREE.MeshStandardMaterial({
        color: "#fef08a",
        emissive: "#fde047",
        emissiveIntensity: 3.4,
      });
      const cabGlow = new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#f59e0b",
        emissiveIntensity: 2.0,
      });

      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.48, 7.4), crimsonMat);
      frame.position.set(0, 0.72, 0);
      g.add(frame);

      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 4.5, 18), ironMat);
      boiler.rotation.x = Math.PI / 2;
      boiler.position.set(0, 1.9, -1.1);
      g.add(boiler);

      const smokebox = new THREE.Mesh(new THREE.SphereGeometry(0.94, 16, 12), ironMat);
      smokebox.scale.set(1, 1, 0.35);
      smokebox.position.set(0, 1.9, -3.32);
      g.add(smokebox);

      for (const bz of [-2.4, -0.9, 0.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.055, 10, 22), brassMat);
        ring.position.set(0, 1.9, bz);
        g.add(ring);
      }

      const steamDome = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.72, 14), brassMat);
      steamDome.position.set(0, 2.95, -0.85);
      g.add(steamDome);

      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 1.35, 14), ironMat);
      stack.name = "stack";
      stack.position.set(0, 3.16, -2.55);
      g.add(stack);

      const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.28, 14), lampMat);
      headlamp.rotation.x = Math.PI / 2;
      headlamp.position.set(0, 2.25, -3.55);
      g.add(headlamp);

      const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.25, 3), crimsonMat);
      catcher.rotation.x = -Math.PI / 2;
      catcher.position.set(0, 0.56, -4.02);
      g.add(catcher);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.25), ironMat);
      cab.position.set(0, 2.15, 2.15);
      g.add(cab);

      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.2, 2.65), brassMat);
      cabRoof.position.set(0, 3.42, 2.15);
      g.add(cabRoof);

      const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.78, 1.18), cabGlow);
      cabWin.position.set(0, 2.45, 2.15);
      g.add(cabWin);

      const wheelGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.22, 18);
      wheelGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.TorusGeometry(0.56, 0.045, 8, 18);
      rimGeo.rotateY(Math.PI / 2);
      const wheels = new THREE.Group();
      wheels.name = "wheels";
      for (const wx of [-1.24, 1.24]) {
        for (const wz of [-2.3, -0.3, 1.7]) {
          const wWrap = new THREE.Group();
          wWrap.position.set(wx, 0.58, wz);
          wWrap.add(new THREE.Mesh(wheelGeo, crimsonMat));
          wWrap.add(new THREE.Mesh(rimGeo, brassMat));
          wheels.add(wWrap);
        }
      }
      g.add(wheels);

      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 1.9, -3.65);
      anchor.rotation.y = Math.PI;
      anchor.scale.setScalar(0.85);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** Weathered PBR corrugated steel shipping container with ISO corner castings & cargo lock bars */
    createShippingContainer(colorHex: string | number = "#991b1b"): THREE.Group {
      const g = new THREE.Group();
      const maps = getContainerMaps(String(colorHex));
      const steelMat = new THREE.MeshStandardMaterial({
        color: maps ? "#ffffff" : colorHex,
        map: maps?.map ?? null,
        bumpMap: maps?.bumpMap ?? null,
        bumpScale: 0.14,
        roughnessMap: maps?.roughnessMap ?? null,
        roughness: 0.72,
        metalness: 0.48,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: "#14161b",
        roughness: 0.48,
        metalness: 0.78,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 7.6), steelMat);
      body.position.y = 1.55;
      g.add(body);

      // Corner structural frame beams & ISO twist-lock castings
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 7.72), frameMat);
      topFrame.position.y = 3.08;
      g.add(topFrame);

      for (const sx of [-1.58, 1.58]) {
        for (const sz of [-3.78, 3.78]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.16, 0.18), frameMat);
          post.position.set(sx, 1.58, sz);
          g.add(post);
        }
      }

      // Vertical cargo door locking rods on front end
      for (const rx of [-0.65, -0.25, 0.25, 0.65]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.85, 6), frameMat);
        rod.position.set(rx, 1.55, 3.84);
        g.add(rod);
      }

      enableShadows(g);
      return g;
    },

    /** Articulated armored tactical operator with ballistic vest, pauldrons, combat helmet & aimed rifle */
    createTacticalTrooper(
      armorHex: string | number = "#232732",
      visorHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const armorMat = new THREE.MeshStandardMaterial({
        color: armorHex,
        roughness: 0.42,
        metalness: 0.58,
      });
      const fatigueMat = new THREE.MeshStandardMaterial({
        color: "#161920",
        roughness: 0.82,
        metalness: 0.12,
      });
      const visorMat = new THREE.MeshStandardMaterial({
        color: visorHex,
        emissive: visorHex,
        emissiveIntensity: 3.0,
        roughness: 0.12,
      });
      const gunMat = new THREE.MeshStandardMaterial({
        color: "#0f1116",
        metalness: 0.85,
        roughness: 0.28,
      });

      // Armored boots, knee pads & legs
      for (const lx of [-0.21, 0.21]) {
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.36), armorMat);
        boot.position.set(lx, 0.09, 0.05);
        g.add(boot);

        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.72, 6, 10), fatigueMat);
        leg.position.set(lx, 0.58, 0);
        g.add(leg);

        const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.18), armorMat);
        kneePad.position.set(lx, 0.56, 0.11);
        g.add(kneePad);
      }

      // Utility belt + sculpted ballistic plate carrier torso + tactical backpack
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.44), armorMat);
      belt.position.y = 1.02;
      g.add(belt);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.8, 0.42), fatigueMat);
      torso.position.y = 1.44;
      g.add(torso);

      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.5), armorMat);
      chestPlate.position.set(0, 1.48, 0.03);
      g.add(chestPlate);

      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.26), armorMat);
      pack.position.set(0, 1.48, -0.32);
      g.add(pack);

      const coreBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.06), visorMat);
      coreBeacon.position.set(0, 1.62, 0.29);
      g.add(coreBeacon);

      // Shoulder pauldrons & articulated arms aiming tactical carbine forward
      for (const sx of [-0.48, 0.48]) {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), armorMat);
        pauldron.scale.set(0.88, 1.05, 1.12);
        pauldron.position.set(sx, 1.72, 0);
        g.add(pauldron);

        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.56, 6, 8), fatigueMat);
        arm.position.set(sx * 0.86, 1.44, 0.26);
        arm.rotation.x = Math.PI * 0.38;
        arm.rotation.z = sx > 0 ? 0.22 : -0.32;
        g.add(arm);
      }

      // Contoured combat helmet + curved glowing tactical visor + comms antenna
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), armorMat);
      helmet.scale.set(0.96, 1.04, 1.12);
      helmet.position.set(0, 2.08, 0);
      g.add(helmet);

      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.13, 12, 1, true, -0.8, 1.6),
        visorMat
      );
      visor.position.set(0, 2.07, 0.03);
      g.add(visor);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.45, 6), gunMat);
      antenna.position.set(-0.22, 2.34, -0.06);
      g.add(antenna);

      // Detailed aimed tactical rifle
      const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 1.08), gunMat);
      rifle.position.set(0.22, 1.42, 0.62);
      g.add(rifle);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.45, 8), gunMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.22, 1.44, 1.24);
      g.add(barrel);

      enableShadows(g);
      return g;
    },

    /** High-detail first-person tactical carbine viewmodel with beveled receiver, M-LOK handguard, open holo optic & gloved support hand */
    createFpsWeaponRig(
      bodyHex: string | number = "#1a1e26",
      accentHex: string | number = "#38bdf8"
    ): THREE.Group {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.34,
        metalness: 0.74,
      });
      bodyMat.userData.liveryRole = "primary";

      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 2.6,
        roughness: 0.15,
      });
      accentMat.userData.liveryRole = "accent";

      const steelMat = new THREE.MeshStandardMaterial({
        color: "#4b5563",
        roughness: 0.24,
        metalness: 0.92,
      });
      const polymerMat = new THREE.MeshStandardMaterial({
        color: "#111318",
        roughness: 0.68,
        metalness: 0.22,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: accentHex,
        roughness: 0.05,
        transparent: true,
        opacity: 0.26,
      });

      // Sculpted upper & lower receiver
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.56), bodyMat);
      upper.position.set(0, 0.03, 0.02);
      g.add(upper);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.44), polymerMat);
      lower.position.set(0, -0.05, 0.06);
      g.add(lower);

      // Ventilated M-LOK tactical handguard + precision fluted barrel + flash hider
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.098, 0.42), bodyMat);
      handguard.position.set(0, 0.025, -0.42);
      g.add(handguard);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.58, 12), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.028, -0.58);
      g.add(barrel);

      const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.11, 8), steelMat);
      brake.rotation.x = Math.PI / 2;
      brake.position.set(0, 0.028, -0.89);
      g.add(brake);

      // Picatinny top rail ridges + side accent status strip
      for (let rz = -0.56; rz <= 0.22; rz += 0.065) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.032), steelMat);
        tooth.position.set(0, 0.092, rz);
        g.add(tooth);
      }
      const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.26), accentMat);
      statusBar.position.set(-0.058, 0.036, -0.05);
      g.add(statusBar);

      // Open-frame holographic optic housing + tinted lens + floating reticle dot
      const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.028, 0.14), polymerMat);
      opticBase.position.set(0, 0.108, 0.02);
      g.add(opticBase);
      for (const ox of [-0.04, 0.04]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.072, 0.11), bodyMat);
        wall.position.set(ox, 0.15, 0.02);
        g.add(wall);
      }
      const opticTop = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.11), bodyMat);
      opticTop.position.set(0, 0.186, 0.02);
      g.add(opticTop);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.056), glassMat);
      lens.position.set(0, 0.15, 0.02);
      g.add(lens);
      const holoDot = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.013, 14), accentMat);
      holoDot.position.set(0, 0.15, 0.018);
      g.add(holoDot);

      // Curved polymer magazine, angled foregrip, pistol grip & gloved support hand
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.24, 0.11), polymerMat);
      mag.position.set(0, -0.17, -0.08);
      mag.rotation.x = 0.22;
      g.add(mag);

      const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.13), polymerMat);
      foregrip.position.set(0, -0.065, -0.44);
      foregrip.rotation.x = -0.35;
      g.add(foregrip);

      const gloveMat = new THREE.MeshStandardMaterial({ color: "#1c2029", roughness: 0.85 });
      const supportHand = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 6, 10), gloveMat);
      supportHand.position.set(-0.045, -0.045, -0.42);
      supportHand.rotation.z = 0.42;
      supportHand.rotation.x = 0.25;
      g.add(supportHand);

      // Multi-petal volumetric muzzle flash star (hidden until fired!)
      const muzzle = new THREE.Group();
      muzzle.name = "muzzle";
      muzzle.position.set(0, 0.028, -0.98);
      const flashMat = new THREE.MeshBasicMaterial({
        color: "#fef08a",
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), flashMat);
      coreFlash.scale.set(1, 1, 2.2);
      muzzle.add(coreFlash);
      for (let p = 0; p < 3; p++) {
        const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.09), flashMat);
        fin.rotation.z = (p / 3) * Math.PI;
        muzzle.add(fin);
      }
      muzzle.visible = false;
      g.add(muzzle);

      return g;
    },

    /** Authentic Miami Beach Streamline Moderne Art Deco Hotel with PBR lit-window facade, curved balconies, café awnings & rooftop marquee */
    createArtDecoTower(
      wallHex: string | number = "#f5efe6",
      neonHex: string | number = "#fb7185"
    ): THREE.Group {
      const g = new THREE.Group();
      const facadeMaps = getArtDecoFacadeMaps(String(wallHex), String(neonHex));

      const facadeMat = new THREE.MeshStandardMaterial({
        color: facadeMaps ? "#ffffff" : wallHex,
        map: facadeMaps?.map ?? null,
        bumpMap: facadeMaps?.bumpMap ?? null,
        bumpScale: 0.08,
        emissive: facadeMaps ? "#ffbe76" : "#000000",
        emissiveMap: facadeMaps?.emissiveMap ?? null,
        emissiveIntensity: 1.15,
        roughness: 0.62,
        metalness: 0.1,
      });
      const stuccoMat = new THREE.MeshStandardMaterial({
        color: wallHex,
        roughness: 0.72,
        metalness: 0.06,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: "#e7e5e4",
        roughness: 0.45,
        metalness: 0.15,
      });
      const neonMat = new THREE.MeshStandardMaterial({
        color: neonHex,
        emissive: neonHex,
        emissiveIntensity: 2.6,
        roughness: 0.18,
      });

      // Main 5-story Art Deco hotel mass wrapped in detailed stucco + lit-window PBR maps
      const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 15.2, 8.2), facadeMat);
      base.position.y = 7.6;
      g.add(base);

      // Streamline Moderne rounded corner turret bay facing the boulevard
      const cornerTurret = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 16.4, 16), facadeMat);
      cornerTurret.position.set(4.1, 8.2, 3.4);
      g.add(cornerTurret);

      // Cantilevered horizontal Streamline Moderne concrete eyebrow bands
      for (const ey of [3.4, 6.2, 9.0, 11.8, 15.1]) {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.28, 8.9), trimMat);
        brow.position.y = ey;
        g.add(brow);
      }

      // Ground-floor cantilevered sidewalk café awning canopy
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 2.4), neonMat);
      canopy.position.set(0.4, 3.25, 4.9);
      g.add(canopy);
      for (const px of [-3.6, 0, 3.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 10), trimMat);
        col.position.set(px, 1.6, 5.75);
        g.add(col);
      }

      // Stepped Art Deco penthouse crown & glowing vertical hotel spire marquee
      const crown = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.8, 5.6), stuccoMat);
      crown.position.y = 17.1;
      g.add(crown);

      const spire = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.6), stuccoMat);
      spire.position.y = 20.4;
      g.add(spire);

      // Vertical glowing neon Art Deco fin strips + rooftop marquee blade
      for (const sx of [-3.8, 0, 3.8]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 15.6, 0.22), neonMat);
        strip.position.set(sx, 8.4, 4.18);
        g.add(strip);
      }
      const marqueeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.4, 1.25), neonMat);
      marqueeBlade.position.set(4.95, 13.8, 4.0);
      g.add(marqueeBlade);

      const topNeon = new THREE.Mesh(new THREE.BoxGeometry(6.45, 0.24, 5.85), neonMat);
      topNeon.position.y = 19.05;
      g.add(topNeon);

      enableShadows(g);
      return g;
    },
  };
}
