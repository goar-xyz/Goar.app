import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { detectSoftwareWebGL } from "../engine3d/ThreeGameHost";
import {
  AVATAR_PRESETS,
  animatePlayerAvatar,
  buildPlayerAvatar,
  type AvatarRig,
} from "../engine3d/avatarBuilder";
import type {
  AvatarBackId,
  AvatarBodyId,
  AvatarConfig,
  AvatarHatId,
  EmoteId,
} from "../engine3d/types";

interface AvatarStudioDrawerProps {
  open: boolean;
  displayName: string;
  handle: string;
  bio: string;
  avatar: AvatarConfig;
  isSignedIn: boolean;
  saving: boolean;
  onSave: (updates: {
    displayName: string;
    handle: string;
    bio: string;
    avatar: AvatarConfig;
  }) => Promise<void>;
  onSignIn: () => void;
  onEnterLounge: () => void;
  onClose: () => void;
}

const BODY_OPTIONS: Array<{ id: AvatarBodyId; label: string }> = [
  { id: "runner", label: "Runner" },
  { id: "knight", label: "Knight" },
  { id: "street", label: "Street" },
  { id: "mecha", label: "Mecha" },
  { id: "void", label: "Void" },
];

const HAT_OPTIONS: Array<{ id: AvatarHatId; label: string }> = [
  { id: "none", label: "None" },
  { id: "visor", label: "Visor" },
  { id: "crown", label: "Crown" },
  { id: "headphones", label: "Phones" },
  { id: "crest", label: "Crest" },
  { id: "halo", label: "Halo" },
];

const BACK_OPTIONS: Array<{ id: AvatarBackId; label: string }> = [
  { id: "none", label: "None" },
  { id: "jetpack", label: "Jetpack" },
  { id: "cape", label: "Cape" },
  { id: "wings", label: "Wings" },
  { id: "pack", label: "Holo Pack" },
];

const EMOTE_OPTIONS: Array<{ id: EmoteId; label: string }> = [
  { id: "idle", label: "Idle" },
  { id: "wave", label: "Wave" },
  { id: "dance", label: "Dance" },
  { id: "cheer", label: "Cheer" },
  { id: "sit", label: "Sit" },
];

const PRIMARY_SWATCHES = ["#18181f", "#27272f", "#09090b", "#f4f4f5", "#3f3f46", "#450a0a"];
const ACCENT_SWATCHES = ["#ef4444", "#dc2626", "#ffffff", "#f59e0b", "#38bdf8", "#a855f7"];
const SKIN_SWATCHES = ["#f5d5bc", "#e6b89c", "#c68b67", "#8d5524", "#5c3824", "#9ca3af"];

export const AvatarStudioDrawer: React.FC<AvatarStudioDrawerProps> = ({
  open,
  displayName,
  handle,
  bio,
  avatar,
  isSignedIn,
  saving,
  onSave,
  onSignIn,
  onEnterLounge,
  onClose,
}) => {
  const [draftName, setDraftName] = useState(displayName);
  const [draftHandle, setDraftHandle] = useState(handle);
  const [draftBio, setDraftBio] = useState(bio);
  const [draftAvatar, setDraftAvatar] = useState<AvatarConfig>(avatar);
  const [previewEmote, setPreviewEmote] = useState<EmoteId>("idle");
  const [savedNotice, setSavedNotice] = useState(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<AvatarRig | null>(null);
  const emoteRef = useRef<EmoteId>("idle");
  const dragRotRef = useRef({ active: false, lastX: 0, yaw: 0.35 });

  useEffect(() => {
    emoteRef.current = previewEmote;
  }, [previewEmote]);

  useEffect(() => {
    if (open) {
      setDraftName(displayName);
      setDraftHandle(handle);
      setDraftBio(bio);
      setDraftAvatar(avatar);
      setSavedNotice(false);
    }
  }, [open, displayName, handle, bio, avatar]);

  // Three.js Turntable Viewport
  useEffect(() => {
    if (!open || !canvasHostRef.current) return;
    const container = canvasHostRef.current;
    const isSoftwareGl = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth || 360);
    const h = Math.max(1, container.clientHeight || 300);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.cursor = "grab";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0c0c10");
    scene.fog = new THREE.FogExp2("#0c0c10", 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    camera.position.set(0, 1.45, 4.35);
    camera.lookAt(0, 1.05, 0);

    // Three-point studio portrait lighting
    const hemi = new THREE.HemisphereLight("#e5e7eb", "#18181b", 0.75);
    scene.add(hemi);

    const key = new THREE.DirectionalLight("#fff5eb", 2.2);
    key.position.set(3.5, 6, 4.5);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);

    const rim = new THREE.DirectionalLight("#ef4444", 1.85);
    rim.position.set(-4, 3.5, -4);
    scene.add(rim);

    // Sculpted obsidian-crimson pedestal
    const pedestalGroup = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.22, 32),
      new THREE.MeshStandardMaterial({ color: "#15151a", roughness: 0.35, metalness: 0.78 })
    );
    baseDisc.position.y = -0.11;
    baseDisc.receiveShadow = true;
    pedestalGroup.add(baseDisc);

    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.025, 10, 48),
      new THREE.MeshStandardMaterial({
        color: "#ef4444",
        emissive: "#ef4444",
        emissiveIntensity: 1.8,
        roughness: 0.2,
      })
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.005;
    pedestalGroup.add(trimRing);

    // Subtle studio floor grid ring
    const studioFloor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 32),
      new THREE.MeshStandardMaterial({ color: "#0d0d12", roughness: 0.85, metalness: 0.15 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.22;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor, pedestalGroup);

    const avatarAnchor = new THREE.Group();
    scene.add(avatarAnchor);

    const initialRig = buildPlayerAvatar(draftAvatar, isSoftwareGl);
    avatarAnchor.add(initialRig.root);
    rigRef.current = initialRig;

    // Drag to spin character
    const onPointerDown = (e: PointerEvent) => {
      dragRotRef.current.active = true;
      dragRotRef.current.lastX = e.clientX;
      renderer.domElement.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRotRef.current.active) return;
      const dx = e.clientX - dragRotRef.current.lastX;
      dragRotRef.current.lastX = e.clientX;
      dragRotRef.current.yaw += dx * 0.012;
    };
    const onPointerUp = () => {
      dragRotRef.current.active = false;
      renderer.domElement.style.cursor = "grab";
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth || 360);
      const nh = Math.max(1, container.clientHeight || 300);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    });
    ro.observe(container);

    let destroyed = false;
    let frameId = 0;
    let last = performance.now();
    let elapsed = 0;

    // Expose anchor on DOM dataset for live avatar rebuild effect
    (container as HTMLDivElement & { __avatarAnchor?: THREE.Group; __isSwGl?: boolean }).__avatarAnchor =
      avatarAnchor;
    (container as HTMLDivElement & { __isSwGl?: boolean }).__isSwGl = isSoftwareGl;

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

      if (!dragRotRef.current.active) {
        dragRotRef.current.yaw += dt * 0.36;
      }
      avatarAnchor.rotation.y = dragRotRef.current.yaw;

      if (rigRef.current) {
        animatePlayerAvatar(rigRef.current, dt, 0, emoteRef.current, elapsed);
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    scheduleNext();

    return () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      rigRef.current = null;
    };
    // Only recreate the WebGL context when drawer opens/closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Rebuild 3D avatar mesh whenever draftAvatar changes
  useEffect(() => {
    if (!open || !canvasHostRef.current) return;
    const host = canvasHostRef.current as HTMLDivElement & {
      __avatarAnchor?: THREE.Group;
      __isSwGl?: boolean;
    };
    const anchor = host.__avatarAnchor;
    if (!anchor) return;

    while (anchor.children.length > 0) {
      const child = anchor.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      anchor.remove(child);
    }

    const nextRig = buildPlayerAvatar(draftAvatar, Boolean(host.__isSwGl));
    anchor.add(nextRig.root);
    rigRef.current = nextRig;
  }, [open, draftAvatar]);

  if (!open) return null;

  const handleSave = async () => {
    await onSave({
      displayName: draftName.trim() || "Player One",
      handle: draftHandle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") || "playerone",
      bio: draftBio.trim(),
      avatar: draftAvatar,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#08080b] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1f1f26] bg-[#0c0c10] shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#ef4444] text-white font-black text-[12px] flex items-center justify-center">
            P1
          </span>
          <div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-white">
              Character Studio
            </h2>
            <p className="text-[11px] text-[#9ca3af]">
              Customize your 3D Player One avatar for lounges & games
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-xl bg-[#18181f] border border-[#2c2c35] text-[12px] font-semibold text-[#e4e4e7] hover:text-white transition"
        >
          Done
        </button>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* Left/Top 3D Turntable Stage */}
        <div className="relative h-[300px] sm:h-[340px] lg:h-full lg:w-[46%] shrink-0 bg-[#0c0c10] border-b lg:border-b-0 lg:border-r border-[#1f1f26]">
          <div ref={canvasHostRef} className="w-full h-full" />

          {/* Floating Nameplate Preview */}
          <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-[#111116]/90 border border-[#2a2a33]">
            <div className="text-[12px] font-bold text-white leading-tight">
              {draftName || "Player One"}
            </div>
            <div className="text-[10px] font-mono text-[#ef4444]">
              @{draftHandle || "playerone"}
            </div>
          </div>

          {/* Drag Hint */}
          <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#111116]/90 border border-[#26262f] text-[10px] font-semibold text-[#a1a1aa]">
            Drag to rotate 360°
          </div>

          {/* Emote Tester Strip */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-center gap-1.5 flex-wrap">
            {EMOTE_OPTIONS.map((em) => {
              const active = previewEmote === em.id;
              return (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => setPreviewEmote(em.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    active
                      ? "bg-[#ef4444] border-[#ef4444] text-white"
                      : "bg-[#14141a] border-[#2c2c35] text-[#d4d4d8] hover:text-white"
                  }`}
                >
                  {em.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right/Bottom Customizer Controls */}
        <div className="flex-1 lg:overflow-y-auto p-4 sm:p-5 space-y-5 bg-[#09090d]">
          {/* Quick Presets */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af] mb-2">
              Starter Archetypes
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDraftAvatar({ ...preset.config })}
                  className="shrink-0 px-3 py-2 rounded-xl bg-[#141419] border border-[#272730] hover:border-[#ef4444] text-[12px] font-semibold text-white flex items-center gap-2 transition"
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/20"
                    style={{ backgroundColor: preset.config.accent }}
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9ca3af]">
                Display Name
              </span>
              <input
                type="text"
                maxLength={32}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Player One"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-[#131318] border border-[#272730] text-[13px] text-white focus:outline-none focus:border-[#ef4444]"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9ca3af]">
                Handle (@)
              </span>
              <input
                type="text"
                maxLength={24}
                value={draftHandle}
                onChange={(e) => setDraftHandle(e.target.value)}
                placeholder="playerone"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-[#131318] border border-[#272730] text-[13px] font-mono text-white focus:outline-none focus:border-[#ef4444]"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9ca3af]">
                Habbo Lounge Motto
              </span>
              <input
                type="text"
                maxLength={100}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                placeholder="Building 3D worlds & chilling in Player One Plaza"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-[#131318] border border-[#272730] text-[13px] text-white focus:outline-none focus:border-[#ef4444]"
              />
            </label>
          </div>

          {/* Body Armor / Silhouette */}
          <OptionStrip
            title="Chassis & Outfit"
            options={BODY_OPTIONS}
            selected={draftAvatar.body}
            onSelect={(body) => setDraftAvatar((prev) => ({ ...prev, body }))}
          />

          {/* Headgear */}
          <OptionStrip
            title="Headgear"
            options={HAT_OPTIONS}
            selected={draftAvatar.hat}
            onSelect={(hat) => setDraftAvatar((prev) => ({ ...prev, hat }))}
          />

          {/* Back Gear */}
          <OptionStrip
            title="Back Gear"
            options={BACK_OPTIONS}
            selected={draftAvatar.back}
            onSelect={(back) => setDraftAvatar((prev) => ({ ...prev, back }))}
          />

          {/* Colors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SwatchPicker
              label="Suit Primary"
              swatches={PRIMARY_SWATCHES}
              selected={draftAvatar.primary}
              onSelect={(primary) => setDraftAvatar((prev) => ({ ...prev, primary }))}
            />
            <SwatchPicker
              label="Neon Accent"
              swatches={ACCENT_SWATCHES}
              selected={draftAvatar.accent}
              onSelect={(accent) => setDraftAvatar((prev) => ({ ...prev, accent }))}
            />
            <SwatchPicker
              label="Tone / Visage"
              swatches={SKIN_SWATCHES}
              selected={draftAvatar.skin}
              onSelect={(skin) => setDraftAvatar((prev) => ({ ...prev, skin }))}
            />
          </div>

          {/* Action Footer */}
          <div className="pt-2 pb-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex-1 py-3 px-4 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-60 text-white text-[13px] font-bold tracking-wide transition"
            >
              {saving
                ? "Saving Character..."
                : savedNotice
                ? "Saved to Player One!"
                : isSignedIn
                ? "Save Character to Profile"
                : "Save Character Locally"}
            </button>
            <button
              type="button"
              onClick={async () => {
                await handleSave();
                onEnterLounge();
              }}
              className="py-3 px-4 rounded-xl bg-white hover:bg-[#e5e7eb] text-[#09090b] text-[13px] font-bold transition"
            >
              Enter 3D Lounge →
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="py-3 px-4 rounded-xl bg-[#18181f] border border-[#2d2d36] text-[#e4e4e7] text-[12px] font-semibold hover:text-white transition"
              >
                Sign In to Sync Cloud
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function OptionStrip<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: Array<{ id: T; label: string }>;
  selected: T;
  onSelect: (val: T) => void;
}) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af] mb-2">
        {title}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {options.map((opt) => {
          const active = opt.id === selected;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition ${
                active
                  ? "bg-[#ef4444]/15 border-[#ef4444] text-white"
                  : "bg-[#141419] border-[#26262f] text-[#cbd5e1] hover:border-[#3e3e4a]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SwatchPicker: React.FC<{
  label: string;
  swatches: string[];
  selected: string;
  onSelect: (hex: string) => void;
}> = ({ label, swatches, selected, onSelect }) => (
  <div>
    <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9ca3af] mb-2">
      {label}
    </div>
    <div className="flex items-center gap-1.5 flex-wrap">
      {swatches.map((hex) => {
        const active = selected.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            onClick={() => onSelect(hex)}
            aria-label={`${label} ${hex}`}
            className={`w-7 h-7 rounded-lg border-2 transition ${
              active ? "border-[#ef4444] scale-110" : "border-[#2b2b34]"
            }`}
            style={{ backgroundColor: hex }}
          />
        );
      })}
    </div>
  </div>
);
