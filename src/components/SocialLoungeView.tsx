import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { detectSoftwareWebGL } from "../engine3d/ThreeGameHost";
import {
  animatePlayerAvatar,
  buildPlayerAvatar,
  type AvatarRig,
} from "../engine3d/avatarBuilder";
import type { AvatarConfig, EmoteId } from "../engine3d/types";
import {
  listDirectoryPlayers,
  type CreatorProfile,
} from "../studio/socialFeed";
import {
  CURATED_SOCIAL_ROOMS,
  createSocialRoom,
  leaveRoomOccupant,
  sendRoomChatMessage,
  sendRoomInvite,
  subscribeRoomMessages,
  subscribeRoomOccupants,
  subscribeSocialRooms,
  upsertRoomOccupant,
  type RoomMessage,
  type RoomOccupant,
  type SocialRoom,
  type SocialRoomTheme,
} from "../studio/socialLounge";

interface SocialLoungeViewProps {
  active: boolean;
  roomId: string;
  creator: CreatorProfile | null;
  localAvatar: AvatarConfig;
  localName: string;
  localHandle: string;
  localMotto: string;
  onSelectRoom: (roomId: string) => void;
  onOpenAvatarStudio: () => void;
  onLaunchGame: (gameId?: string) => void;
  onSignIn: () => void;
}

interface ProjectedTag {
  id: string;
  name: string;
  handle: string;
  accent: string;
  bubble: string;
  x: number;
  y: number;
  visible: boolean;
  isHostBot?: boolean;
}

interface StudioResident {
  id: string;
  name: string;
  handle: string;
  avatar: AvatarConfig;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  emote: EmoteId;
  lines: string[];
}

const STUDIO_RESIDENTS: StudioResident[] = [
  {
    id: "host-nova",
    name: "Nova Host",
    handle: "p1_guide",
    avatar: {
      body: "runner",
      hat: "visor",
      back: "jetpack",
      primary: "#18181f",
      accent: "#ef4444",
      skin: "#f1cdb0",
    },
    homeX: -4.2,
    homeZ: -2.4,
    roamRadius: 2.0,
    emote: "wave",
    lines: [
      "Welcome to Player One! Tap any floor tile to walk around.",
      "Tap the glowing Arcade Cabinets to jump into 3D games!",
      "Invite friends with the top-right Invite button.",
    ],
  },
  {
    id: "host-kairo",
    name: "Kairo 3D",
    handle: "world_architect",
    avatar: {
      body: "mecha",
      hat: "crest",
      back: "wings",
      primary: "#27272f",
      accent: "#ffffff",
      skin: "#d8a888",
    },
    homeX: 4.4,
    homeZ: -3.2,
    roamRadius: 1.8,
    emote: "cheer",
    lines: [
      "Try Live No-Code Tune inside any 3D game!",
      "Customize your 3D character in the Avatar tab.",
      "Built with World-Taste spatial framing & PBR materials.",
    ],
  },
];

const ROOM_THEME_PALETTES: Record<
  SocialRoomTheme,
  {
    bg: string;
    fog: string;
    floorA: string;
    floorB: string;
    accent: string;
    keyColor: string;
    rimColor: string;
  }
> = {
  plaza: {
    bg: "#09090d",
    fog: "#09090d",
    floorA: "#16161c",
    floorB: "#1e1e26",
    accent: "#ef4444",
    keyColor: "#fff4ea",
    rimColor: "#ef4444",
  },
  arcade: {
    bg: "#0b080d",
    fog: "#0b080d",
    floorA: "#17141f",
    floorB: "#211c2b",
    accent: "#f43f5e",
    keyColor: "#ffe8f0",
    rimColor: "#38bdf8",
  },
  rooftop: {
    bg: "#0b1019",
    fog: "#0b1019",
    floorA: "#1b2029",
    floorB: "#242a36",
    accent: "#f59e0b",
    keyColor: "#ffdca8",
    rimColor: "#fb7185",
  },
  arena: {
    bg: "#080b10",
    fog: "#080b10",
    floorA: "#141922",
    floorB: "#1c2330",
    accent: "#ef4444",
    keyColor: "#f8fafc",
    rimColor: "#ef4444",
  },
};

function createCheckeredFloorTexture(colorA: string, colorB: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    const tiles = 8;
    const size = c.width / tiles;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * size, y * size, size, size);
        ctx.strokeStyle = "rgba(255,255,255,0.045)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
      }
    }
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export const SocialLoungeView: React.FC<SocialLoungeViewProps> = ({
  active,
  roomId,
  creator,
  localAvatar,
  localName,
  localHandle,
  localMotto,
  onSelectRoom,
  onOpenAvatarStudio,
  onLaunchGame,
  onSignIn,
}) => {
  const [rooms, setRooms] = useState<SocialRoom[]>(CURATED_SOCIAL_ROOMS);
  const [occupants, setOccupants] = useState<RoomOccupant[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [localMessages, setLocalMessages] = useState<RoomMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [localEmote, setLocalEmote] = useState<EmoteId>("idle");
  const [localBubble, setLocalBubble] = useState("");
  const [showRoomsModal, setShowRoomsModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showChatLog, setShowChatLog] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomTheme, setNewRoomTheme] = useState<SocialRoomTheme>("plaza");
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [directoryPlayers, setDirectoryPlayers] = useState<CreatorProfile[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [invitedUids, setInvitedUids] = useState<Record<string, boolean>>({});
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [projectedTags, setProjectedTags] = useState<ProjectedTag[]>([]);

  const currentRoom = useMemo(
    () => rooms.find((r) => r.id === roomId) || CURATED_SOCIAL_ROOMS[0],
    [rooms, roomId]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const localPosRef = useRef({ x: 0, z: 3.4, targetX: 0, targetZ: 3.4, rotY: Math.PI });
  const localEmoteRef = useRef<EmoteId>("idle");
  const localBubbleRef = useRef("");
  const keysRef = useRef({ w: false, a: false, s: false, d: false });
  const remoteOccupantsRef = useRef<RoomOccupant[]>([]);
  const lastSyncRef = useRef(0);
  const onLaunchGameRef = useRef(onLaunchGame);
  const currentRoomRef = useRef(currentRoom);

  useEffect(() => {
    onLaunchGameRef.current = onLaunchGame;
  }, [onLaunchGame]);

  useEffect(() => {
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  useEffect(() => {
    localEmoteRef.current = localEmote;
  }, [localEmote]);

  useEffect(() => {
    localBubbleRef.current = localBubble;
  }, [localBubble]);

  // Subscribe to public rooms
  useEffect(() => {
    if (!active) return;
    const unsub = subscribeSocialRooms((next) => setRooms(next));
    return () => unsub();
  }, [active]);

  // Subscribe to room occupants & messages
  useEffect(() => {
    if (!active) return;
    const unsubOcc = subscribeRoomOccupants(currentRoom.id, (list) => {
      setOccupants(list);
      remoteOccupantsRef.current = list.filter((o) => o.uid !== creator?.uid);
    });
    const unsubMsg = subscribeRoomMessages(currentRoom.id, (list) => {
      setMessages(list);
    });
    return () => {
      unsubOcc();
      unsubMsg();
    };
  }, [active, currentRoom.id, creator?.uid]);

  // Sync local player presence into Firestore when signed in
  useEffect(() => {
    if (!active || !creator) return;
    const syncNow = () => {
      void upsertRoomOccupant({
        room: currentRoom,
        creator: {
          ...creator,
          displayName: localName,
          handle: localHandle,
          bio: localMotto,
          avatar: localAvatar,
        },
        x: localPosRef.current.x,
        z: localPosRef.current.z,
        rotationY: localPosRef.current.rotY,
        emote: localEmoteRef.current,
        lastBubble: localBubbleRef.current,
      }).catch(() => {});
    };

    syncNow();
    const interval = window.setInterval(syncNow, 3500);
    return () => {
      window.clearInterval(interval);
      void leaveRoomOccupant(currentRoom.id, creator.uid);
    };
  }, [active, creator, currentRoom, localAvatar, localName, localHandle, localMotto]);

  // Load player directory when Invite modal opens
  useEffect(() => {
    if (!showInviteModal || !creator) return;
    setLoadingDirectory(true);
    listDirectoryPlayers(creator.uid)
      .then((list) => setDirectoryPlayers(list))
      .catch(() => setDirectoryPlayers([]))
      .finally(() => setLoadingDirectory(false));
  }, [showInviteModal, creator]);

  // Playable 3D Habbo-Style Architectural Lounge Scene
  useEffect(() => {
    if (!active || !stageRef.current) return;
    const container = stageRef.current;
    const isSoftwareGl = detectSoftwareWebGL();
    const palette = ROOM_THEME_PALETTES[currentRoom.theme] || ROOM_THEME_PALETTES.plaza;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);
    scene.fog = new THREE.FogExp2(palette.fog, 0.019);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 180);
    camera.position.set(11.5, 11.2, 13.5);
    camera.lookAt(0, 0.8, 0);

    // Calibrated Warm/Cool Architectural Lighting
    const hemi = new THREE.HemisphereLight("#e5e7eb", "#18181f", 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(palette.keyColor, 1.85);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(palette.rimColor, 1.35);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // 1. Checkered Architectural Plaza Floor (18x18 walkable)
    const floorTex = createCheckeredFloorTexture(palette.floorA, palette.floorB, palette.accent);
    const floorGeo = new THREE.BoxGeometry(18.4, 0.6, 18.4);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.58,
      metalness: 0.22,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.3;
    floorMesh.receiveShadow = true;
    floorMesh.name = "walkable-floor";
    scene.add(floorMesh);

    // Glowing Crimson Perimeter Curb
    const accentMat = new THREE.MeshStandardMaterial({
      color: palette.accent,
      emissive: palette.accent,
      emissiveIntensity: 1.75,
      roughness: 0.22,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: "#18181f",
      roughness: 0.35,
      metalness: 0.78,
    });
    const velvetMat = new THREE.MeshStandardMaterial({
      color: "#22222b",
      roughness: 0.85,
      metalness: 0.08,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: "#f4f4f5",
      roughness: 0.28,
      metalness: 0.2,
    });

    const curbTop = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.14, 0.18), accentMat);
    curbTop.position.set(0, 0.04, -9.2);
    const curbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 18.8), accentMat);
    curbLeft.position.set(-9.2, 0.04, 0);
    const curbRight = curbLeft.clone();
    curbRight.position.set(9.2, 0.04, 0);
    const curbFront = curbTop.clone();
    curbFront.position.set(0, 0.04, 9.2);
    scene.add(curbTop, curbLeft, curbRight, curbFront);

    // 2. Sculpted Habbo Architectural Back Walls (Open Isometric L-Corner)
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(18.8, 3.6, 0.4),
      new THREE.MeshStandardMaterial({ color: "#121218", roughness: 0.72, metalness: 0.25 })
    );
    backWall.position.set(0, 1.8, -9.35);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const wallRibbon = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.12, 0.46), accentMat);
    wallRibbon.position.set(0, 3.35, -9.32);
    scene.add(wallRibbon);

    // Architectural Columns along back wall
    for (let x = -7.5; x <= 7.5; x += 5) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 0.7), darkMetalMat);
      col.position.set(x, 1.9, -9.15);
      col.castShadow = !isSoftwareGl;
      scene.add(col);
    }

    // 3. Center Glowing Emblem Stage / DJ Booth
    const djGroup = new THREE.Group();
    djGroup.position.set(0, 0, -6.4);
    const djBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.4), darkMetalMat);
    djBase.position.y = 0.525;
    djBase.castShadow = !isSoftwareGl;
    const djStrip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.46), accentMat);
    djStrip.position.y = 0.72;
    const djTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.6), whiteMat);
    djTop.position.y = 1.08;
    const eqLeft = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.7), darkMetalMat);
    eqLeft.position.set(-1.1, 1.25, 0);
    const eqRight = eqLeft.clone();
    eqRight.position.set(1.1, 1.25, 0);
    djGroup.add(djBase, djStrip, djTop, eqLeft, eqRight);
    scene.add(djGroup);

    // 4. VIP Lounge Sofas & Low Tables (Habbo Hangout Spots!)
    const addSofa = (x: number, z: number, rotY: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.45, 1.15), velvetMat);
      seat.position.y = 0.34;
      seat.castShadow = !isSoftwareGl;
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.72, 0.28), velvetMat);
      back.position.set(0, 0.75, -0.45);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.08, 1.18), accentMat);
      trim.position.y = 0.1;
      g.add(seat, back, trim);
      scene.add(g);
    };
    addSofa(-5.8, 1.4, Math.PI / 2);
    addSofa(-5.8, -2.5, Math.PI / 2);

    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 2.4), darkMetalMat);
    coffeeTable.position.set(-3.9, 0.17, -0.5);
    const tableGlow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 2.0), accentMat);
    tableGlow.position.set(-3.9, 0.36, -0.5);
    scene.add(coffeeTable, tableGlow);

    // 5. Interactive Clickable 3D Arcade Cabinet Cluster (Launches 3D Games!)
    const arcadeHitMeshes: THREE.Object3D[] = [];
    const buildCabinet = (x: number, z: number, rotY: number, screenColor: string) => {
      const cab = new THREE.Group();
      cab.position.set(x, 0, z);
      cab.rotation.y = rotY;

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 1.15), darkMetalMat);
      body.position.y = 1.15;
      body.castShadow = !isSoftwareGl;
      body.userData = { isArcadePortal: true };
      cab.add(body);
      arcadeHitMeshes.push(body);

      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.78, 0.08),
        new THREE.MeshStandardMaterial({
          color: screenColor,
          emissive: screenColor,
          emissiveIntensity: 2.1,
          roughness: 0.15,
        })
      );
      screen.position.set(0, 1.56, 0.56);
      screen.rotation.x = -0.15;
      screen.userData = { isArcadePortal: true };
      cab.add(screen);
      arcadeHitMeshes.push(screen);

      const marquee = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.14), accentMat);
      marquee.position.set(0, 2.18, 0.56);
      cab.add(marquee);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.55), whiteMat);
      deck.position.set(0, 1.05, 0.72);
      cab.add(deck);

      scene.add(cab);
    };
    buildCabinet(6.4, -4.4, -Math.PI / 2, "#ef4444");
    buildCabinet(6.4, -2.4, -Math.PI / 2, "#38bdf8");
    buildCabinet(6.4, -0.4, -Math.PI / 2, "#f59e0b");

    // 6. StarKnightt World-Taste Distant Skyline Silhouettes around the Plaza
    const skylineMat = new THREE.MeshStandardMaterial({
      color: "#111117",
      roughness: 0.9,
      metalness: 0.18,
    });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = 26 + (i % 3) * 8;
      const hTower = 8 + ((i * 7) % 14);
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(3.2 + (i % 3), hTower, 3.2),
        skylineMat
      );
      tower.position.set(Math.cos(ang) * dist, hTower * 0.5 - 4, Math.sin(ang) * dist);
      scene.add(tower);

      if (i % 2 === 0) {
        const beacon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.6), accentMat);
        beacon.position.set(
          Math.cos(ang) * dist,
          hTower - 4.2,
          Math.sin(ang) * dist
        );
        scene.add(beacon);
      }
    }

    // 7. Walk Target Beacon Ring
    const targetBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 24),
      new THREE.MeshBasicMaterial({
        color: palette.accent,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    targetBeacon.rotation.x = -Math.PI / 2;
    targetBeacon.position.set(0, 0.05, 3.4);
    targetBeacon.visible = false;
    scene.add(targetBeacon);

    // 8. Local Player Avatar Rig
    const localRig = buildPlayerAvatar(localAvatar, isSoftwareGl);
    localRig.root.position.set(localPosRef.current.x, 0, localPosRef.current.z);
    localRig.root.rotation.y = localPosRef.current.rotY;
    scene.add(localRig.root);

    // 9. Studio Resident Host Avatars
    const residentRigs = STUDIO_RESIDENTS.map((res) => {
      const rig = buildPlayerAvatar(res.avatar, isSoftwareGl);
      rig.root.position.set(res.homeX, 0, res.homeZ);
      scene.add(rig.root);
      return {
        res,
        rig,
        x: res.homeX,
        z: res.homeZ,
      };
    });

    // 10. Dynamic Remote Occupant Avatars Map
    const remoteRigs = new Map<
      string,
      { rig: AvatarRig; signature: string; x: number; z: number; rotY: number }
    >();

    // Raycaster for Habbo click-to-walk & arcade portal tap
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointer, camera);

      const portalHits = raycaster.intersectObjects(arcadeHitMeshes, false);
      if (portalHits.length > 0) {
        onLaunchGameRef.current(currentRoomRef.current.featuredGameId || undefined);
        return;
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        localPosRef.current.targetX = THREE.MathUtils.clamp(pt.x, -7.8, 7.8);
        localPosRef.current.targetZ = THREE.MathUtils.clamp(pt.z, -7.6, 7.8);
        targetBeacon.position.set(
          localPosRef.current.targetX,
          0.06,
          localPosRef.current.targetZ
        );
        targetBeacon.visible = true;
      }
    };

    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") keysRef.current.w = true;
      if (k === "s" || k === "arrowdown") keysRef.current.s = true;
      if (k === "a" || k === "arrowleft") keysRef.current.a = true;
      if (k === "d" || k === "arrowright") keysRef.current.d = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") keysRef.current.w = false;
      if (k === "s" || k === "arrowdown") keysRef.current.s = false;
      if (k === "a" || k === "arrowleft") keysRef.current.a = false;
      if (k === "d" || k === "arrowright") keysRef.current.d = false;
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth || window.innerWidth);
      const nh = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    });
    ro.observe(container);

    const _proj = new THREE.Vector3();
    const _camTarget = new THREE.Vector3();
    const _camDesired = new THREE.Vector3();
    let destroyed = false;
    let frameId = 0;
    let last = performance.now();
    let elapsed = 0;
    let lastTagPush = 0;

    const scheduleNext = () => {
      if (destroyed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === "function") {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (destroyed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(tick, 90);
            }
          };
          frameId = window.setTimeout(poll, 6);
        } else {
          frameId = window.setTimeout(tick, 90);
        }
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (destroyed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.05);
      last = now;
      elapsed += dt;

      // Keyboard WASD movement overrides click target
      const kbX = (keysRef.current.d ? 1 : 0) - (keysRef.current.a ? 1 : 0);
      const kbZ = (keysRef.current.s ? 1 : 0) - (keysRef.current.w ? 1 : 0);
      let moveSpeed = 0;
      const lp = localPosRef.current;

      if (kbX !== 0 || kbZ !== 0) {
        const len = Math.hypot(kbX, kbZ) || 1;
        const step = 4.6 * dt;
        lp.x = THREE.MathUtils.clamp(lp.x + (kbX / len) * step, -7.8, 7.8);
        lp.z = THREE.MathUtils.clamp(lp.z + (kbZ / len) * step, -7.6, 7.8);
        lp.targetX = lp.x;
        lp.targetZ = lp.z;
        lp.rotY = Math.atan2(kbX, kbZ);
        moveSpeed = 4.6;
        targetBeacon.visible = false;
      } else {
        const dx = lp.targetX - lp.x;
        const dz = lp.targetZ - lp.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          const step = Math.min(dist, 4.4 * dt);
          lp.x += (dx / dist) * step;
          lp.z += (dz / dist) * step;
          lp.rotY = Math.atan2(dx, dz);
          moveSpeed = 4.4;
          targetBeacon.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.14);
        } else {
          targetBeacon.visible = false;
        }
      }

      localRig.root.position.set(lp.x, 0, lp.z);
      localRig.root.rotation.y = lp.rotY;
      animatePlayerAvatar(localRig, dt, moveSpeed, localEmoteRef.current, elapsed);

      // Gently push position to Firestore when moving (throttled to ~650ms)
      if (moveSpeed > 0.5 && creator && now - lastSyncRef.current > 650) {
        lastSyncRef.current = now;
        void upsertRoomOccupant({
          room: currentRoomRef.current,
          creator: {
            ...creator,
            displayName: localName,
            handle: localHandle,
            bio: localMotto,
            avatar: localAvatar,
          },
          x: lp.x,
          z: lp.z,
          rotationY: lp.rotY,
          emote: localEmoteRef.current,
          lastBubble: localBubbleRef.current,
        }).catch(() => {});
      }

      // Animate studio residents
      residentRigs.forEach((item, idx) => {
        const ang = elapsed * 0.35 + idx * 2.1;
        const tx = item.res.homeX + Math.cos(ang) * item.res.roamRadius;
        const tz = item.res.homeZ + Math.sin(ang * 0.8) * (item.res.roamRadius * 0.65);
        const dx = tx - item.x;
        const dz = tz - item.z;
        const spd = Math.hypot(dx, dz) / dt;
        item.x += dx * (1 - Math.exp(-2 * dt));
        item.z += dz * (1 - Math.exp(-2 * dt));
        item.rig.root.position.set(item.x, 0, item.z);
        if (spd > 0.25) {
          item.rig.root.rotation.y = Math.atan2(dx, dz);
        }
        animatePlayerAvatar(item.rig, dt, spd > 0.35 ? 2.5 : 0, item.res.emote, elapsed + idx);
      });

      // Reconcile & interpolate remote Firestore players
      const activeRemoteIds = new Set<string>();
      for (const occ of remoteOccupantsRef.current) {
        activeRemoteIds.add(occ.uid);
        const sig = `${occ.avatar.body}|${occ.avatar.hat}|${occ.avatar.back}|${occ.avatar.primary}|${occ.avatar.accent}`;
        let entry = remoteRigs.get(occ.uid);
        if (!entry || entry.signature !== sig) {
          if (entry) {
            scene.remove(entry.rig.root);
          }
          const built = buildPlayerAvatar(occ.avatar, isSoftwareGl);
          built.root.position.set(occ.x, 0, occ.z);
          scene.add(built.root);
          entry = { rig: built, signature: sig, x: occ.x, z: occ.z, rotY: occ.rotationY };
          remoteRigs.set(occ.uid, entry);
        }

        const dx = occ.x - entry.x;
        const dz = occ.z - entry.z;
        const dist = Math.hypot(dx, dz);
        const alpha = 1 - Math.exp(-6 * dt);
        entry.x += dx * alpha;
        entry.z += dz * alpha;
        entry.rotY = occ.rotationY;
        entry.rig.root.position.set(entry.x, 0, entry.z);
        entry.rig.root.rotation.y = entry.rotY;
        animatePlayerAvatar(entry.rig, dt, dist > 0.15 ? 4.0 : 0, occ.emote, elapsed);
      }

      for (const [uid, entry] of remoteRigs.entries()) {
        if (!activeRemoteIds.has(uid)) {
          scene.remove(entry.rig.root);
          remoteRigs.delete(uid);
        }
      }

      // Isometric / Orbital camera gently follows local player
      _camDesired.set(lp.x * 0.55 + 9.2, 10.6, lp.z * 0.55 + 11.4);
      camera.position.lerp(_camDesired, 1 - Math.exp(-4.5 * dt));
      _camTarget.set(lp.x * 0.45, 0.9, lp.z * 0.45);
      camera.lookAt(_camTarget);

      renderer.render(scene, camera);

      // Project 2D DOM nameplates & Habbo speech bubbles (~15Hz for crisp smooth UI)
      if (now - lastTagPush > 66) {
        lastTagPush = now;
        const cw = container.clientWidth || 1;
        const ch = container.clientHeight || 1;
        const tags: ProjectedTag[] = [];

        const pushTag = (
          id: string,
          name: string,
          handle: string,
          accent: string,
          bubble: string,
          worldX: number,
          worldZ: number,
          isHostBot = false
        ) => {
          _proj.set(worldX, 2.35, worldZ).project(camera);
          const visible = _proj.z >= -1 && _proj.z <= 1;
          tags.push({
            id,
            name,
            handle,
            accent,
            bubble,
            x: (_proj.x * 0.5 + 0.5) * cw,
            y: (-_proj.y * 0.5 + 0.5) * ch,
            visible,
            isHostBot,
          });
        };

        pushTag(
          "local",
          localName,
          localHandle,
          localAvatar.accent,
          localBubbleRef.current,
          lp.x,
          lp.z
        );

        const lineIdx = Math.floor(elapsed / 7);
        residentRigs.forEach((item, idx) => {
          const line = item.res.lines[(lineIdx + idx) % item.res.lines.length];
          pushTag(
            item.res.id,
            item.res.name,
            item.res.handle,
            item.res.avatar.accent,
            line,
            item.x,
            item.z,
            true
          );
        });

        for (const occ of remoteOccupantsRef.current) {
          const entry = remoteRigs.get(occ.uid);
          if (!entry) continue;
          pushTag(
            occ.uid,
            occ.displayName,
            occ.handle,
            occ.avatar.accent,
            occ.lastBubble,
            entry.x,
            entry.z
          );
        }

        setProjectedTags(tags);
      }

      scheduleNext();
    };

    scheduleNext();

    return () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      floorTex.dispose();
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // Rebuild lounge scene when room theme, localAvatar appearance, or active changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, currentRoom.id, currentRoom.theme, localAvatar]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    setChatInput("");
    setLocalBubble(clean);
    window.setTimeout(() => {
      setLocalBubble((prev) => (prev === clean ? "" : prev));
    }, 6500);

    if (creator) {
      await Promise.all([
        sendRoomChatMessage({
          room: currentRoom,
          creator: {
            ...creator,
            displayName: localName,
            handle: localHandle,
            bio: localMotto,
            avatar: localAvatar,
          },
          text: clean,
        }).catch(() => {}),
        upsertRoomOccupant({
          room: currentRoom,
          creator: {
            ...creator,
            displayName: localName,
            handle: localHandle,
            bio: localMotto,
            avatar: localAvatar,
          },
          x: localPosRef.current.x,
          z: localPosRef.current.z,
          rotationY: localPosRef.current.rotY,
          emote: localEmoteRef.current,
          lastBubble: clean,
        }).catch(() => {}),
      ]);
    } else {
      setLocalMessages((prev) => [
        ...prev.slice(-24),
        {
          id: `local_${Date.now()}`,
          roomId: currentRoom.id,
          authorUid: "guest",
          authorName: localName,
          authorHandle: localHandle,
          authorAccent: localAvatar.accent,
          text: clean,
          createdAtMs: Date.now(),
        },
      ]);
    }
  };

  const handleEmoteClick = (em: EmoteId) => {
    setLocalEmote(em);
    if (creator) {
      void upsertRoomOccupant({
        room: currentRoom,
        creator: {
          ...creator,
          displayName: localName,
          handle: localHandle,
          bio: localMotto,
          avatar: localAvatar,
        },
        x: localPosRef.current.x,
        z: localPosRef.current.z,
        rotationY: localPosRef.current.rotY,
        emote: em,
        lastBubble: localBubbleRef.current,
      }).catch(() => {});
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creator || !newRoomName.trim()) return;
    setCreatingRoom(true);
    try {
      const created = await createSocialRoom({
        name: newRoomName.trim(),
        theme: newRoomTheme,
        creator,
        featuredGameId: currentRoom.featuredGameId,
        featuredGameTitle: currentRoom.featuredGameTitle,
      });
      setNewRoomName("");
      setShowRoomsModal(false);
      onSelectRoom(created.id);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleCopyInviteLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(
      currentRoom.id
    )}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedInviteLink(true);
    setTimeout(() => setCopiedInviteLink(false), 2000);
  };

  const handleInvitePlayer = async (targetUid: string) => {
    if (!creator) return;
    setInvitedUids((prev) => ({ ...prev, [targetUid]: true }));
    await sendRoomInvite({
      from: creator,
      toUid: targetUid,
      room: currentRoom,
    }).catch(() => {});
  };

  const combinedMessages = useMemo(() => {
    const merged = [...messages, ...localMessages.filter((m) => m.roomId === currentRoom.id)];
    merged.sort((a, b) => a.createdAtMs - b.createdAtMs);
    return merged.slice(-25);
  }, [messages, localMessages, currentRoom.id]);

  if (!active) return null;

  const onlineCount = Math.max(1, occupants.length) + STUDIO_RESIDENTS.length;

  return (
    <div className="fixed inset-0 z-20 bg-[#09090d]">
      {/* 3D WebGL Lounge Canvas */}
      <div ref={stageRef} className="w-full h-full" />

      {/* Projected 2D Habbo Nameplates & Floating Speech Bubbles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {projectedTags.map((tag) =>
          tag.visible ? (
            <div
              key={tag.id}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-1"
              style={{ left: `${tag.x}px`, top: `${tag.y}px` }}
            >
              {tag.bubble && (
                <div className="max-w-[200px] px-2.5 py-1.5 rounded-xl bg-white text-[#09090b] text-[11px] font-semibold leading-snug shadow-[0_6px_22px_rgba(0,0,0,0.65)] border border-[#e4e4e7] text-center">
                  {tag.bubble}
                </div>
              )}
              <div
                className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide text-white border flex items-center gap-1.5 shadow-md"
                style={{
                  backgroundColor: "rgba(10, 10, 14, 0.9)",
                  borderColor: tag.isHostBot ? "#3f3f46" : tag.accent,
                }}
              >
                <span>{tag.name}</span>
                {tag.isHostBot && (
                  <span className="text-[9px] uppercase font-mono text-[#a1a1aa]">
                    HOST
                  </span>
                )}
              </div>
            </div>
          ) : null
        )}
      </div>

      {/* Top Lounge Bar */}
      <div className="fixed top-14 inset-x-0 z-30 px-3 sm:px-4 flex items-center justify-between gap-2 pointer-events-none">
        {/* Room Selector Button */}
        <button
          type="button"
          onClick={() => setShowRoomsModal(true)}
          className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0e0e13]/95 border border-[#2a2a33] hover:border-[#ef4444] text-left transition shadow-lg"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
          <div>
            <div className="text-[12px] font-bold text-white leading-none">
              {currentRoom.name}
            </div>
            <div className="text-[10px] text-[#a1a1aa] mt-0.5">
              {onlineCount} in room · Tap to switch
            </div>
          </div>
        </button>

        {/* Right Quick Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onLaunchGame(currentRoom.featuredGameId || undefined)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#14141a]/95 border border-[#2b2b35] hover:border-[#ef4444] text-[11px] font-bold text-white transition"
          >
            <span>Play Arcade</span>
          </button>
          <button
            type="button"
            onClick={() => setShowChatLog((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-[11px] font-bold transition ${
              showChatLog
                ? "bg-[#ef4444] border-[#ef4444] text-white"
                : "bg-[#14141a]/95 border-[#2b2b35] text-[#e4e4e7]"
            }`}
          >
            Chat ({combinedMessages.length})
          </button>
          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className="px-3 py-2 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-[11px] font-bold transition shadow-lg"
          >
            Invite
          </button>
        </div>
      </div>

      {/* Collapsible Room Chat History Panel */}
      {showChatLog && (
        <div
          className="fixed right-3 top-28 z-30 w-[300px] max-w-[calc(100vw-24px)] max-h-[42vh] flex flex-col rounded-2xl border border-[#2c2c35] shadow-2xl overflow-hidden"
          style={{ backgroundColor: "rgba(11, 11, 15, 0.96)" }}
        >
          <div className="px-3 py-2 border-b border-[#22222a] flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d4d4d8]">
              Room Chat Log
            </span>
            <button
              type="button"
              onClick={() => setShowChatLog(false)}
              className="text-[11px] text-[#a1a1aa] hover:text-white"
            >
              Hide
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-[12px]">
            {combinedMessages.length === 0 ? (
              <p className="text-[#71717a] text-[11px]">
                Say hello! Your messages float as 3D speech bubbles above your avatar.
              </p>
            ) : (
              combinedMessages.map((msg) => (
                <div key={msg.id} className="leading-snug">
                  <span
                    className="font-bold mr-1.5"
                    style={{ color: msg.authorAccent || "#ef4444" }}
                  >
                    {msg.authorName}:
                  </span>
                  <span className="text-[#e4e4e7]">{msg.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Bottom Emotes + Habbo Chat Bar (sits cleanly above mobile bottom dock) */}
      <div className="fixed inset-x-0 bottom-[74px] z-30 px-3 flex flex-col items-center gap-2 pointer-events-none">
        {/* Emotes & Avatar Shortcut */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-center">
          {(["wave", "dance", "cheer", "sit", "idle"] as EmoteId[]).map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => handleEmoteClick(em)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border capitalize transition ${
                localEmote === em
                  ? "bg-[#ef4444] border-[#ef4444] text-white"
                  : "bg-[#111116]/95 border-[#2a2a33] text-[#d4d4d8] hover:text-white"
              }`}
            >
              {em}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenAvatarStudio}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-[#09090b] hover:bg-[#e5e7eb] transition"
          >
            Edit Avatar
          </button>
        </div>

        {/* Speech Input Bar */}
        <form
          onSubmit={handleSendChat}
          className="pointer-events-auto w-full max-w-[520px] flex items-center gap-2 p-1.5 rounded-2xl border border-[#2c2c35] shadow-2xl"
          style={{ backgroundColor: "rgba(12, 12, 16, 0.96)" }}
        >
          <input
            type="text"
            maxLength={160}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Tap floor to walk · Type to chat in 3D..."
            className="flex-1 bg-transparent px-3 py-1.5 text-[13px] text-white placeholder-[#71717a] focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-[12px] font-bold transition shrink-0"
          >
            Say
          </button>
        </form>
      </div>

      {/* Rooms Switcher & Create Modal */}
      {showRoomsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-[440px] max-h-[82vh] flex flex-col rounded-2xl bg-[#0e0e13] border border-[#2a2a33] overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-[#22222a] flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-white">Player One Social Rooms</h3>
              <button
                type="button"
                onClick={() => setShowRoomsModal(false)}
                className="text-[12px] text-[#a1a1aa] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-4">
              <div className="space-y-2">
                {rooms.map((rm) => {
                  const isCurrent = rm.id === currentRoom.id;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        onSelectRoom(rm.id);
                        setShowRoomsModal(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
                        isCurrent
                          ? "bg-[#ef4444]/15 border-[#ef4444] text-white"
                          : "bg-[#15151c] border-[#26262f] text-[#e4e4e7] hover:border-[#3f3f4a]"
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-bold">{rm.name}</div>
                        <div className="text-[11px] text-[#9ca3af] capitalize">
                          {rm.theme} theme · @{rm.ownerHandle}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#ef4444]">
                        {isCurrent ? "Inside" : "Enter →"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Create New Room */}
              <div className="pt-3 border-t border-[#22222a]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ca3af] mb-2">
                  Host Your Own 3D Room
                </div>
                {creator ? (
                  <form onSubmit={handleCreateRoom} className="space-y-2.5">
                    <input
                      type="text"
                      maxLength={40}
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                      placeholder="e.g. Midnight Builders Club"
                      className="w-full px-3 py-2 rounded-xl bg-[#15151c] border border-[#2a2a33] text-[13px] text-white focus:outline-none focus:border-[#ef4444]"
                    />
                    <div className="grid grid-cols-4 gap-1.5">
                      {(["plaza", "arcade", "rooftop", "arena"] as SocialRoomTheme[]).map(
                        (th) => (
                          <button
                            key={th}
                            type="button"
                            onClick={() => setNewRoomTheme(th)}
                            className={`py-1.5 rounded-lg border text-[11px] font-bold capitalize ${
                              newRoomTheme === th
                                ? "bg-[#ef4444] border-[#ef4444] text-white"
                                : "bg-[#15151c] border-[#292933] text-[#a1a1aa]"
                            }`}
                          >
                            {th}
                          </button>
                        )
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={creatingRoom || !newRoomName.trim()}
                      className="w-full py-2.5 rounded-xl bg-white hover:bg-[#e5e7eb] disabled:opacity-50 text-[#09090b] text-[12px] font-bold transition"
                    >
                      {creatingRoom ? "Creating Room..." : "Create & Enter Room"}
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2.5 rounded-xl bg-[#ef4444] text-white text-[12px] font-bold"
                  >
                    Sign In with Google to Host Rooms
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invite Players Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] max-h-[82vh] flex flex-col rounded-2xl bg-[#0e0e13] border border-[#2a2a33] overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-[#22222a] flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-white">
                Invite to {currentRoom.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="text-[12px] text-[#a1a1aa] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Shareable Deep Link */}
              <div className="p-3 rounded-xl bg-[#14141a] border border-[#26262f] space-y-2">
                <div className="text-[11px] font-bold text-white">Share Room Link</div>
                <p className="text-[11px] text-[#9ca3af]">
                  Anyone who opens this link spawns straight into this 3D room.
                </p>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="w-full py-2 rounded-xl bg-white hover:bg-[#e5e7eb] text-[#09090b] text-[12px] font-bold transition"
                >
                  {copiedInviteLink ? "Copied Room Invite Link!" : "Copy Room Invite Link"}
                </button>
              </div>

              {/* Direct In-App Player Invites */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ca3af] mb-2">
                  Send Direct Player Invite
                </div>
                {!creator ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2.5 rounded-xl bg-[#ef4444] text-white text-[12px] font-bold"
                  >
                    Sign In to Invite Online Players
                  </button>
                ) : loadingDirectory ? (
                  <p className="text-[12px] text-[#9ca3af]">Loading Player One creators...</p>
                ) : directoryPlayers.length === 0 ? (
                  <p className="text-[12px] text-[#9ca3af]">
                    No other players registered yet — share the invite link above to bring friends in!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {directoryPlayers.map((p) => {
                      const sent = Boolean(invitedUids[p.uid]);
                      return (
                        <div
                          key={p.uid}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#15151c] border border-[#26262f]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black text-white shrink-0"
                              style={{ backgroundColor: p.avatar.accent || "#ef4444" }}
                            >
                              {p.displayName.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[12px] font-bold text-white truncate">
                                {p.displayName}
                              </div>
                              <div className="text-[10px] font-mono text-[#9ca3af] truncate">
                                @{p.handle}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={sent}
                            onClick={() => handleInvitePlayer(p.uid)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition shrink-0 ${
                              sent
                                ? "bg-[#27272f] text-[#a1a1aa]"
                                : "bg-[#ef4444] hover:bg-[#dc2626] text-white"
                            }`}
                          >
                            {sent ? "Invited ✓" : "Invite"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
