import * as THREE from "three";
import type { AvatarConfig, EmoteId } from "./types";

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  body: "runner",
  hat: "visor",
  back: "jetpack",
  primary: "#18181f",
  accent: "#ef4444",
  skin: "#f3d5c1",
};

export const AVATAR_PRESETS: Array<{ label: string; config: AvatarConfig }> = [
  {
    label: "Crimson Runner",
    config: {
      body: "runner",
      hat: "visor",
      back: "jetpack",
      primary: "#18181f",
      accent: "#ef4444",
      skin: "#f1cdb0",
    },
  },
  {
    label: "Obsidian Knight",
    config: {
      body: "knight",
      hat: "crown",
      back: "cape",
      primary: "#27272f",
      accent: "#dc2626",
      skin: "#e5b899",
    },
  },
  {
    label: "Arcade Ace",
    config: {
      body: "street",
      hat: "headphones",
      back: "pack",
      primary: "#f4f4f5",
      accent: "#ef4444",
      skin: "#c68b67",
    },
  },
  {
    label: "Mecha Vanguard",
    config: {
      body: "mecha",
      hat: "crest",
      back: "wings",
      primary: "#3f3f46",
      accent: "#f87171",
      skin: "#d8a888",
    },
  },
  {
    label: "Void Sovereign",
    config: {
      body: "void",
      hat: "halo",
      back: "cape",
      primary: "#0f0f14",
      accent: "#ffffff",
      skin: "#9ca3af",
    },
  },
];

export interface AvatarRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backAccessory: THREE.Object3D | null;
  haloMesh: THREE.Object3D | null;
  auraRing: THREE.Mesh;
}

/**
 * Builds a stylized, composite 12–16 part PBR 3D player character with bottom-center pivot
 * (y = 0 sits flush on lounge/arena floors), calibrated roughness/metalness contrast,
 * and articulated limb pivots for walking and Habbo-style social emotes.
 */
export function buildPlayerAvatar(
  config: AvatarConfig,
  isSoftwareGl = false
): AvatarRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: config.primary || "#18181f",
    roughness: config.body === "street" ? 0.62 : 0.28,
    metalness: config.body === "mecha" || config.body === "knight" ? 0.68 : 0.32,
    clearcoat: config.body === "street" ? 0.15 : 0.72,
    clearcoatRoughness: 0.18,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: "#27272e",
    roughness: 0.76,
    metalness: 0.35,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accent || "#ef4444",
    emissive: config.accent || "#ef4444",
    emissiveIntensity: 1.7,
    roughness: 0.22,
    metalness: 0.25,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skin || "#f1cdb0",
    roughness: 0.72,
    metalness: 0.04,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: "#e4e4e7",
    roughness: 0.18,
    metalness: 0.88,
  });

  const darkEyeMat = new THREE.MeshStandardMaterial({
    color: "#09090b",
    roughness: 0.15,
    metalness: 0.2,
  });

  // Ground aura ring (sits at y = 0.03)
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: config.accent || "#ef4444",
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  // 1-2. Articulated Legs (pivot at hip y = 0.62, boot soles touch y = 0)
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.17, 0.62, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.44, 10),
      secondaryMat
    );
    thigh.position.y = -0.22;
    leg.add(thigh);

    const kneePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.14),
      primaryMat
    );
    kneePad.position.set(0, -0.26, 0.06);
    leg.add(kneePad);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.18, 0.32),
      config.body === "street" ? chromeMat : primaryMat
    );
    boot.position.set(0, -0.53, 0.05);
    leg.add(boot);

    const soleStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.04, 0.33),
      accentMat
    );
    soleStrip.position.set(0, -0.6, 0.05);
    leg.add(soleStrip);

    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // 3. Sculpted Torso (varies by body archetype)
  const torsoWidthTop =
    config.body === "mecha" ? 0.44 : config.body === "knight" ? 0.4 : 0.33;
  const torsoWidthBot =
    config.body === "void" ? 0.18 : config.body === "street" ? 0.32 : 0.25;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoWidthTop, torsoWidthBot, 0.68, 10),
    primaryMat
  );
  torso.position.y = 0.98;
  bodyPivot.add(torso);

  // Belt & Chest Emblem
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoWidthBot + 0.025, torsoWidthBot + 0.025, 0.1, 10),
    secondaryMat
  );
  belt.position.y = 0.66;
  bodyPivot.add(belt);

  const chestCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    accentMat
  );
  chestCore.position.set(0, 1.05, torsoWidthTop * 0.78);
  chestCore.scale.set(1.2, 0.85, 0.55);
  bodyPivot.add(chestCore);

  // Archetype-specific shoulder/collar silhouette details
  if (config.body === "knight" || config.body === "mecha") {
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        config.body === "mecha"
          ? new THREE.BoxGeometry(0.26, 0.24, 0.34)
          : new THREE.SphereGeometry(0.18, 12, 10),
        primaryMat
      );
      pauldron.position.set(side * (torsoWidthTop + 0.04), 1.24, 0);
      bodyPivot.add(pauldron);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.16, 0.22),
        accentMat
      );
      trim.position.set(side * (torsoWidthTop + 0.14), 1.25, 0);
      bodyPivot.add(trim);
    }
  } else if (config.body === "street") {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.075, 8, 16),
      primaryMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.32;
    bodyPivot.add(collar);
  } else if (config.body === "void") {
    const voidRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.032, 8, 22),
      accentMat
    );
    voidRing.rotation.x = Math.PI / 2.4;
    voidRing.position.y = 1.02;
    bodyPivot.add(voidRing);
  }

  // 4-5. Articulated Arms (pivot at shoulder y = 1.24)
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * (torsoWidthTop + 0.09), 1.24, 0);

    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.28, 6, 10),
      primaryMat
    );
    upper.position.y = -0.19;
    arm.add(upper);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.09, 0.09, 10),
      accentMat
    );
    cuff.position.y = -0.37;
    arm.add(cuff);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      skinMat
    );
    hand.position.y = -0.46;
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // 6. Sculpted Head & Face (pivot at neck y = 1.36)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.36, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10),
    secondaryMat
  );
  neck.position.y = 0.05;
  headGroup.add(neck);

  const headMesh = new THREE.Mesh(
    config.body === "mecha"
      ? new THREE.BoxGeometry(0.46, 0.44, 0.46)
      : new THREE.SphereGeometry(0.28, 16, 14),
    config.body === "void" || config.body === "mecha" ? primaryMat : skinMat
  );
  headMesh.position.y = 0.29;
  headGroup.add(headMesh);

  // Stylized hair cap / helm top
  if (config.body !== "mecha") {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      config.body === "void" ? secondaryMat : primaryMat
    );
    hair.position.set(0, 0.31, -0.02);
    headGroup.add(hair);
  }

  // Expressive Eyes (or Mecha Optical Slit)
  if (config.body === "mecha" || config.body === "void") {
    const optic = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.08),
      accentMat
    );
    optic.position.set(0, 0.3, 0.23);
    headGroup.add(optic);
  } else {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkEyeMat);
      eye.position.set(side * 0.1, 0.29, 0.25);
      headGroup.add(eye);
    }
  }

  // 7. Headgear / Hat Accessory
  let haloMesh: THREE.Object3D | null = null;
  if (config.hat === "visor") {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.12, 0.16),
      accentMat
    );
    visor.position.set(0, 0.31, 0.22);
    headGroup.add(visor);
  } else if (config.hat === "crown") {
    const crownBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.14, 6),
      chromeMat
    );
    crownBase.position.y = 0.6;
    headGroup.add(crownBase);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), accentMat);
      spike.position.set(Math.cos(ang) * 0.18, 0.72, Math.sin(ang) * 0.18);
      headGroup.add(spike);
    }
  } else if (config.hat === "headphones") {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.035, 8, 18, Math.PI),
      secondaryMat
    );
    band.position.y = 0.34;
    headGroup.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
        primaryMat
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.31, 0.3, 0);
      headGroup.add(cup);

      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.018, 6, 14),
        accentMat
      );
      glow.rotation.y = Math.PI / 2;
      glow.position.set(side * 0.36, 0.3, 0);
      headGroup.add(glow);
    }
  } else if (config.hat === "crest") {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.36, 0.06),
        accentMat
      );
      horn.position.set(side * 0.16, 0.64, 0.15);
      horn.rotation.z = side * -0.58;
      headGroup.add(horn);
    }
  } else if (config.hat === "halo") {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.032, 8, 24),
      accentMat
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.72;
    headGroup.add(halo);
    haloMesh = halo;
  }

  // 8. Back Accessory
  let backAccessory: THREE.Object3D | null = null;
  if (config.back === "jetpack") {
    const pack = new THREE.Group();
    pack.position.set(0, 1.02, -0.28);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.18), secondaryMat);
    pack.add(frame);
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.48, 10), chromeMat);
      pod.position.set(side * 0.14, 0, -0.06);
      pack.add(pod);
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), accentMat);
      nozzle.rotation.x = Math.PI;
      nozzle.position.set(side * 0.14, -0.3, -0.06);
      pack.add(nozzle);
    }
    bodyPivot.add(pack);
    backAccessory = pack;
  } else if (config.back === "cape") {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.88, 0.05),
      new THREE.MeshStandardMaterial({
        color: config.accent || "#ef4444",
        roughness: 0.78,
        metalness: 0.1,
      })
    );
    cape.position.set(0, 0.86, -0.28);
    cape.rotation.x = 0.16;
    bodyPivot.add(cape);
    backAccessory = cape;
  } else if (config.back === "wings") {
    const wings = new THREE.Group();
    wings.position.set(0, 1.08, -0.22);
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.05), primaryMat);
      blade.position.set(side * 0.48, 0.14, -0.08);
      blade.rotation.z = side * 0.35;
      blade.rotation.y = side * -0.35;
      wings.add(blade);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.06), accentMat);
      trim.position.set(side * 0.48, 0.24, -0.08);
      trim.rotation.z = side * 0.35;
      trim.rotation.y = side * -0.35;
      wings.add(trim);
    }
    bodyPivot.add(wings);
    backAccessory = wings;
  } else if (config.back === "pack") {
    const pack = new THREE.Group();
    pack.position.set(0, 0.98, -0.27);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.22), primaryMat);
    pack.add(box);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.04), accentMat);
    screen.position.set(0, 0.08, -0.11);
    pack.add(screen);
    bodyPivot.add(pack);
    backAccessory = pack;
  }

  // Enable shadows on hardware GPU
  if (!isSoftwareGl) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== auraRing) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backAccessory,
    haloMesh,
    auraRing,
  };
}

/**
 * Animates a player avatar rig with smooth exponential damping for walking strides,
 * idle breathing, and Habbo-style emotes (wave, dance, sit, cheer).
 */
export function animatePlayerAvatar(
  rig: AvatarRig,
  dt: number,
  moveSpeed: number,
  emote: EmoteId,
  elapsed: number
): void {
  const walking = moveSpeed > 0.25;
  const k = 1 - Math.exp(-12 * dt);

  let targetBodyY = 0;
  let targetBodyRotZ = 0;
  let targetLeftLegX = 0;
  let targetRightLegX = 0;
  let targetLeftArmX = 0;
  let targetRightArmX = 0;
  let targetLeftArmZ = 0.12;
  let targetRightArmZ = -0.12;
  let targetHeadY = Math.sin(elapsed * 1.4) * 0.08;

  if (walking) {
    const stride = Math.sin(elapsed * 11);
    targetLeftLegX = stride * 0.65;
    targetRightLegX = -stride * 0.65;
    targetLeftArmX = -stride * 0.55;
    targetRightArmX = stride * 0.55;
    targetBodyY = Math.abs(Math.cos(elapsed * 11)) * 0.06;
  } else if (emote === "wave") {
    targetRightArmZ = -2.65 + Math.sin(elapsed * 9) * 0.35;
    targetRightArmX = -0.25;
    targetHeadY = Math.sin(elapsed * 4.5) * 0.16;
  } else if (emote === "dance") {
    targetBodyY = Math.abs(Math.sin(elapsed * 7.5)) * 0.16;
    targetBodyRotZ = Math.sin(elapsed * 3.75) * 0.14;
    targetLeftArmZ = 1.65 + Math.sin(elapsed * 7.5) * 0.55;
    targetRightArmZ = -1.65 - Math.cos(elapsed * 7.5) * 0.55;
    targetLeftLegX = Math.sin(elapsed * 7.5) * 0.35;
    targetRightLegX = -Math.sin(elapsed * 7.5) * 0.35;
  } else if (emote === "sit") {
    targetBodyY = -0.26;
    targetLeftLegX = -1.35;
    targetRightLegX = -1.35;
    targetLeftArmX = -0.45;
    targetRightArmX = -0.45;
  } else if (emote === "cheer") {
    targetBodyY = Math.abs(Math.sin(elapsed * 9)) * 0.22;
    targetLeftArmZ = 2.75;
    targetRightArmZ = -2.75;
  } else {
    // Subtle idle breathing
    targetBodyY = Math.sin(elapsed * 2.4) * 0.025;
  }

  rig.bodyPivot.position.y += (targetBodyY - rig.bodyPivot.position.y) * k;
  rig.bodyPivot.rotation.z += (targetBodyRotZ - rig.bodyPivot.rotation.z) * k;
  rig.leftLeg.rotation.x += (targetLeftLegX - rig.leftLeg.rotation.x) * k;
  rig.rightLeg.rotation.x += (targetRightLegX - rig.rightLeg.rotation.x) * k;
  rig.leftArm.rotation.x += (targetLeftArmX - rig.leftArm.rotation.x) * k;
  rig.rightArm.rotation.x += (targetRightArmX - rig.rightArm.rotation.x) * k;
  rig.leftArm.rotation.z += (targetLeftArmZ - rig.leftArm.rotation.z) * k;
  rig.rightArm.rotation.z += (targetRightArmZ - rig.rightArm.rotation.z) * k;
  rig.headGroup.rotation.y += (targetHeadY - rig.headGroup.rotation.y) * k;

  if (rig.haloMesh) {
    rig.haloMesh.position.y = 0.72 + Math.sin(elapsed * 3) * 0.04;
    rig.haloMesh.rotation.z = elapsed * 0.9;
  }
  if (rig.backAccessory && walking) {
    rig.backAccessory.rotation.x = 0.22 + Math.sin(elapsed * 11) * 0.08;
  }
}
