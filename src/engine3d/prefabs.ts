import * as THREE from "three";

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
  };
}
