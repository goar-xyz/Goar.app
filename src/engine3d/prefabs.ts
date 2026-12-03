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

    /** StarKnightt/island & jungle-trail curved tropical palm tree with arched fronds & coconuts */
    createPalmTree(
      frondHex: string | number = "#228b44",
      trunkHex: string | number = "#7c5536"
    ): THREE.Group {
      const g = new THREE.Group();
      const trunkMat = new THREE.MeshStandardMaterial({
        color: trunkHex,
        roughness: 0.92,
        metalness: 0.03,
      });
      const frondMat = new THREE.MeshStandardMaterial({
        color: frondHex,
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });
      const nutMat = new THREE.MeshStandardMaterial({
        color: "#4a2e19",
        roughness: 0.85,
      });

      // Curved 5-segment leaning palm trunk
      let curX = 0;
      let curY = 0;
      for (let i = 0; i < 5; i++) {
        const segH = 1.15;
        const rTop = 0.25 - i * 0.028;
        const rBot = 0.29 - i * 0.028;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, segH, 7),
          trunkMat
        );
        const lean = 0.09 + i * 0.045;
        seg.position.set(curX + Math.sin(lean) * segH * 0.45, curY + segH * 0.5, 0);
        seg.rotation.z = -lean;
        g.add(seg);
        curX += Math.sin(lean) * segH * 0.85;
        curY += Math.cos(lean) * segH * 0.94;
      }

      // Crown & 3 coconuts
      const crown = new THREE.Group();
      crown.position.set(curX, curY, 0);
      for (let c = 0; c < 3; c++) {
        const ang = (c / 3) * Math.PI * 2;
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), nutMat);
        nut.position.set(Math.cos(ang) * 0.22, -0.15, Math.sin(ang) * 0.22);
        crown.add(nut);
      }

      // 7 arched palm fronds radiating around the crown
      for (let f = 0; f < 7; f++) {
        const yaw = (f / 7) * Math.PI * 2;
        const frondGroup = new THREE.Group();
        frondGroup.rotation.y = yaw;

        const innerLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.65), frondMat);
        innerLeaf.position.set(0, 0.28, 0.85);
        innerLeaf.rotation.x = -0.32;
        frondGroup.add(innerLeaf);

        const outerLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.7, 4), frondMat);
        outerLeaf.scale.set(1.15, 1, 0.16);
        outerLeaf.position.set(0, 0.12, 2.25);
        outerLeaf.rotation.x = Math.PI * 0.68;
        frondGroup.add(outerLeaf);

        crown.add(frondGroup);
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
        color: "#525866",
        roughness: 0.82,
        metalness: 0.08,
      });
      const copingMat = new THREE.MeshStandardMaterial({
        color: "#e4e4e7",
        roughness: 0.22,
        metalness: 0.92,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      });
      accentMat.userData.liveryRole = "accent";

      // Stepped smooth curved ramp deck
      const steps = 6;
      const depth = height * 2.1;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const hMid = Math.pow((t0 + t1) * 0.5, 1.55) * height;
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(width, Math.max(0.18, hMid), depth / steps + 0.06),
          concreteMat
        );
        seg.position.set(0, Math.max(0.18, hMid) * 0.5, (0.5 - (t0 + t1) * 0.5) * depth);
        g.add(seg);
      }

      // Steel coping pipe along the lip
      const coping = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, width + 0.16, 10),
        copingMat
      );
      coping.rotation.z = Math.PI / 2;
      coping.position.set(0, height + 0.04, -depth * 0.46);
      g.add(coping);

      // Glowing side stripe edges
      for (const side of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, depth), accentMat);
        strip.position.set(side * (width * 0.5 + 0.04), 0.25, 0);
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

    /** StarKnightt/ocean-drive & nightdrive sleek sports coupe with spinning wheels, headlights & livery anchor */
    createSportsCar(
      primaryHex: string | number = "#ef4444",
      accentHex: string | number = "#fafafa"
    ): THREE.Group {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.18,
        metalness: 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      bodyMat.userData.liveryRole = "primary";

      const trimMat = new THREE.MeshStandardMaterial({
        color: "#141418",
        roughness: 0.42,
        metalness: 0.65,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#0f172a",
        roughness: 0.06,
        metalness: 0.25,
        clearcoat: 1,
      });
      const headlightMat = new THREE.MeshStandardMaterial({
        color: "#fffbeb",
        emissive: "#fef3c7",
        emissiveIntensity: 3.0,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: "#ef4444",
        emissive: "#ef4444",
        emissiveIntensity: 2.8,
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      stripeMat.userData.liveryRole = "accent";

      // Sculpted lower chassis + wedge hood
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 4.45), bodyMat);
      lower.position.set(0, 0.54, 0);
      g.add(lower);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 1.65), bodyMat);
      hood.position.set(0, 0.85, -1.2);
      hood.rotation.x = 0.08;
      g.add(hood);

      // Center racing stripe
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 4.35), stripeMat);
      stripe.position.set(0, 0.85, 0);
      g.add(stripe);

      // Sloped glass cockpit cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.55, 1.95), glassMat);
      cabin.position.set(0, 1.06, 0.18);
      g.add(cabin);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.35), bodyMat);
      roof.position.set(0, 1.36, 0.22);
      g.add(roof);

      // Rear aero wing spoiler
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.09, 0.42), trimMat);
      wing.position.set(0, 1.15, 2.02);
      g.add(wing);
      for (const sx of [-0.68, 0.68]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.24), trimMat);
        strut.position.set(sx, 0.96, 1.98);
        g.add(strut);
      }

      // Twin headlights & full-width crimson taillight bar
      for (const lx of [-0.72, 0.72]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), headlightMat);
        hl.position.set(lx, 0.62, -2.23);
        g.add(hl);
      }
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.1), tailMat);
      tailBar.position.set(0, 0.68, 2.23);
      g.add(tailBar);

      // 4 deep-dish wheels
      const wheelsGroup = new THREE.Group();
      wheelsGroup.name = "wheels";
      const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
      tireGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10);
      rimGeo.rotateZ(Math.PI / 2);
      const rimMat = new THREE.MeshStandardMaterial({ color: "#e4e4e7", metalness: 0.9, roughness: 0.2 });

      for (const wx of [-1.04, 1.04]) {
        for (const wz of [-1.35, 1.35]) {
          const wWrap = new THREE.Group();
          wWrap.position.set(wx, 0.36, wz);
          wWrap.add(new THREE.Mesh(tireGeo, trimMat));
          wWrap.add(new THREE.Mesh(rimGeo, rimMat));
          wheelsGroup.add(wWrap);
        }
      }
      g.add(wheelsGroup);

      // Hood decal anchor for Decal Studio emblems
      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 0.99, -1.25);
      anchor.rotation.x = -Math.PI / 2 + 0.08;
      anchor.scale.setScalar(0.88);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/bay-ride seaside wooden-deck motorboat with windshield, outboard motor & bow lights */
    createMotorboat(
      hullHex: string | number = "#f8fafc",
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const hullMat = new THREE.MeshPhysicalMaterial({
        color: hullHex,
        roughness: 0.22,
        clearcoat: 0.9,
      });
      hullMat.userData.liveryRole = "primary";

      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.35,
      });
      accentMat.userData.liveryRole = "accent";

      const teakMat = new THREE.MeshStandardMaterial({ color: "#925a34", roughness: 0.72 });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#38bdf8",
        roughness: 0.08,
        transparent: true,
        opacity: 0.6,
      });
      const metalMat = new THREE.MeshStandardMaterial({ color: "#27272a", metalness: 0.8, roughness: 0.3 });

      // Main boat hull + pointed bow cone
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 3.6), hullMat);
      hull.position.set(0, 0.34, 0.35);
      g.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(1.34, 2.2, 4), hullMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.z = Math.PI / 4;
      bow.scale.set(1.0, 1.0, 0.46);
      bow.position.set(0, 0.34, -2.55);
      g.add(bow);

      // Teak foredeck & racing stripe
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 3.1), teakMat);
      deck.position.set(0, 0.67, 0.15);
      g.add(deck);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 3.4), accentMat);
      stripe.position.set(0, 0.54, 0.35);
      g.add(stripe);

      // Wrap-around cockpit windshield & bench seat
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.5, 0.12), glassMat);
      shield.position.set(0, 0.94, -0.55);
      shield.rotation.x = -0.38;
      g.add(shield);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.56), accentMat);
      seat.position.set(0, 0.82, 0.72);
      g.add(seat);

      // Outboard motor & spinning propeller
      const motor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.55), metalMat);
      motor.position.set(0, 0.64, 2.26);
      g.add(motor);

      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.08), accentMat);
      prop.name = "prop";
      prop.position.set(0, 0.12, 2.58);
      g.add(prop);

      // Bow Decal Anchor
      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 0.75, -1.2);
      anchor.rotation.x = -Math.PI / 2;
      anchor.scale.setScalar(0.7);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/golden-line classic European steam locomotive with brass boiler, smokestack & glowing headlamp */
    createSteamTrain(
      bodyHex: string | number = "#1e293b",
      accentHex: string | number = "#f59e0b"
    ): THREE.Group {
      const g = new THREE.Group();
      const ironMat = new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.42,
        metalness: 0.72,
      });
      ironMat.userData.liveryRole = "primary";

      const brassMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.24,
        metalness: 0.88,
      });
      brassMat.userData.liveryRole = "accent";

      const crimsonMat = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.45 });
      const lampMat = new THREE.MeshStandardMaterial({
        color: "#fef08a",
        emissive: "#fde047",
        emissiveIntensity: 3.4,
      });
      const cabGlow = new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#f59e0b",
        emissiveIntensity: 1.8,
      });

      // Heavy steel chassis frame
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 7.2), crimsonMat);
      frame.position.set(0, 0.72, 0);
      g.add(frame);

      // Cylindrical boiler barrel + brass rings
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.4, 14), ironMat);
      boiler.rotation.x = Math.PI / 2;
      boiler.position.set(0, 1.88, -1.1);
      g.add(boiler);

      for (const bz of [-2.4, -0.9, 0.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.055, 8, 18), brassMat);
        ring.position.set(0, 1.88, bz);
        g.add(ring);
      }

      // Smokestack chimney
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.25, 10), ironMat);
      stack.name = "stack";
      stack.position.set(0, 3.12, -2.55);
      g.add(stack);

      // Front brass headlamp & cowcatcher
      const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.25, 12), lampMat);
      headlamp.rotation.x = Math.PI / 2;
      headlamp.position.set(0, 2.15, -3.38);
      g.add(headlamp);

      const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.15, 3), crimsonMat);
      catcher.rotation.x = -Math.PI / 2;
      catcher.position.set(0, 0.56, -3.9);
      g.add(catcher);

      // Engineer Cab + warm glowing windows
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.35, 2.2), ironMat);
      cab.position.set(0, 2.12, 2.1);
      g.add(cab);

      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.2, 2.55), brassMat);
      cabRoof.position.set(0, 3.36, 2.1);
      g.add(cabRoof);

      const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.72, 1.15), cabGlow);
      cabWin.position.set(0, 2.42, 2.1);
      g.add(cabWin);

      // 6 flanged steel driving wheels
      const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.22, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheels = new THREE.Group();
      wheels.name = "wheels";
      for (const wx of [-1.22, 1.22]) {
        for (const wz of [-2.3, -0.3, 1.7]) {
          const w = new THREE.Mesh(wheelGeo, crimsonMat);
          w.position.set(wx, 0.56, wz);
          wheels.add(w);
        }
      }
      g.add(wheels);

      // Front Boiler Crest Decal Anchor
      const anchor = new THREE.Object3D();
      anchor.name = "p1DecalAnchor";
      anchor.position.set(0, 1.88, -3.34);
      anchor.rotation.y = Math.PI;
      anchor.scale.setScalar(0.85);
      g.add(anchor);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/operation-ironhold corrugated steel shipping container for Sector 7 FPS cover */
    createShippingContainer(colorHex: string | number = "#991b1b"): THREE.Group {
      const g = new THREE.Group();
      const steelMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.65,
        metalness: 0.45,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: "#18181b",
        roughness: 0.5,
        metalness: 0.75,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 7.6), steelMat);
      body.position.y = 1.55;
      g.add(body);

      // Corrugated vertical ribs along sides
      for (let z = -3.1; z <= 3.1; z += 0.88) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.75, 0.16), steelMat);
        rib.position.set(0, 1.55, z);
        g.add(rib);
      }

      // Corner frame beams
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.18, 7.72), frameMat);
      topFrame.position.y = 3.08;
      g.add(topFrame);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/operation-ironhold armored tactical enemy trooper with glowing visor & rifle */
    createTacticalTrooper(
      armorHex: string | number = "#27272a",
      visorHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const armorMat = new THREE.MeshStandardMaterial({
        color: armorHex,
        roughness: 0.45,
        metalness: 0.55,
      });
      const visorMat = new THREE.MeshStandardMaterial({
        color: visorHex,
        emissive: visorHex,
        emissiveIntensity: 2.6,
        roughness: 0.15,
      });
      const gunMat = new THREE.MeshStandardMaterial({ color: "#111114", metalness: 0.85, roughness: 0.3 });

      for (const lx of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.72, 4, 8), armorMat);
        leg.position.set(lx, 0.52, 0);
        g.add(leg);
      }

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.44), armorMat);
      torso.position.y = 1.38;
      g.add(torso);

      const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.48), visorMat);
      core.position.y = 1.48;
      g.add(core);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.44), armorMat);
      head.position.y = 2.06;
      g.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.1), visorMat);
      visor.position.set(0, 2.08, 0.21);
      g.add(visor);

      const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 1.05), gunMat);
      rifle.position.set(0.42, 1.38, 0.38);
      g.add(rifle);

      enableShadows(g);
      return g;
    },

    /** StarKnightt/operation-ironhold first-person tactical carbine rifle viewmodel with holo sight & muzzle node */
    createFpsWeaponRig(
      bodyHex: string | number = "#18181b",
      accentHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.35,
        metalness: 0.78,
      });
      bodyMat.userData.liveryRole = "primary";

      const accentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      });
      accentMat.userData.liveryRole = "accent";

      const steelMat = new THREE.MeshStandardMaterial({
        color: "#52525b",
        roughness: 0.25,
        metalness: 0.9,
      });

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.68), bodyMat);
      g.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.48, 8), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.52);
      g.add(barrel);

      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.09, 0.34), bodyMat);
      shroud.position.set(0, 0.015, -0.34);
      g.add(shroud);

      const railGlow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.56), accentMat);
      railGlow.position.set(0, 0.082, -0.08);
      g.add(railGlow);

      // Holographic sight frame & glowing dot
      const sightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.1), bodyMat);
      sightFrame.position.set(0, 0.12, 0.04);
      g.add(sightFrame);

      const holoDot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), accentMat);
      holoDot.position.set(0, 0.125, 0.04);
      g.add(holoDot);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.12), steelMat);
      mag.position.set(0, -0.15, -0.06);
      mag.rotation.x = 0.18;
      g.add(mag);

      // Muzzle flash mesh (hidden until fired!)
      const muzzleMat = new THREE.MeshBasicMaterial({
        color: "#fde047",
        transparent: true,
        opacity: 0.92,
      });
      const muzzle = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), muzzleMat);
      muzzle.name = "muzzle";
      muzzle.position.set(0, 0.02, -0.78);
      muzzle.visible = false;
      g.add(muzzle);

      return g;
    },

    /** StarKnightt/ocean-drive Miami Beach Art Deco hotel tower with stepped crown & neon trim */
    createArtDecoTower(
      wallHex: string | number = "#f1f5f9",
      neonHex: string | number = "#ef4444"
    ): THREE.Group {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({
        color: wallHex,
        roughness: 0.62,
        metalness: 0.12,
      });
      const darkWinMat = new THREE.MeshStandardMaterial({
        color: "#1e293b",
        roughness: 0.18,
        metalness: 0.8,
      });
      const neonMat = new THREE.MeshStandardMaterial({
        color: neonHex,
        emissive: neonHex,
        emissiveIntensity: 2.3,
        roughness: 0.2,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 14, 7.5), wallMat);
      base.position.y = 7;
      g.add(base);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 5.2), wallMat);
      crown.position.y = 15.9;
      g.add(crown);

      const spire = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), wallMat);
      spire.position.y = 18.8;
      g.add(spire);

      // Horizontal Art Deco window bands
      for (let y = 3; y <= 12; y += 2.6) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.95, 6.2), darkWinMat);
        band.position.y = y;
        g.add(band);
      }

      // Vertical glowing neon Art Deco fin strips
      for (const sx of [-3.6, 0, 3.6]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 15.2, 0.26), neonMat);
        strip.position.set(sx, 8.6, 3.8);
        g.add(strip);
      }

      const topNeon = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 5.4), neonMat);
      topNeon.position.y = 17.7;
      g.add(topNeon);

      enableShadows(g);
      return g;
    },
  };
}
