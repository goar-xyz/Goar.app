import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  RotateCcw,
  Shield,
  Sword,
  Wind,
  Zap,
} from "lucide-react";
import type { Game3DBlueprint } from "../engine3d/types";

export type ControlProfile =
  | "racer"
  | "ocean"
  | "coaster"
  | "fps"
  | "flight"
  | "parkour"
  | "slasher"
  | "survivor";

export interface MobileInputHandlers {
  onKey: (code: string, key: string, down: boolean) => void;
  onLook?: (dx: number, dy: number) => void;
  onPointerButton?: (button: 0 | 2, down: boolean) => void;
  onAnalog?: (x: number, y: number) => void;
  onCycleCamera?: () => void;
}

interface MobileGameControlsProps extends MobileInputHandlers {
  blueprint: Game3DBlueprint;
  visible: boolean;
}

export function resolveControlProfile(blueprint: Game3DBlueprint): ControlProfile {
  const cat = (blueprint.category || "").toLowerCase();
  const url = (blueprint.externalHtmlUrl || "").toLowerCase();
  if (cat.includes("fps") || url.includes("ironhold") || url.includes("tactical-arena")) {
    return "fps";
  }
  if (cat.includes("coaster") || url.includes("apex-coaster")) {
    return "coaster";
  }
  if (cat.includes("ocean") || url.includes("azure-cove")) {
    return "ocean";
  }
  if (cat.includes("flight") || url.includes("sky-armada")) {
    return "flight";
  }
  if (cat.includes("parkour") || url.includes("horizon-climb") || blueprint.genre === "platformer") {
    return "parkour";
  }
  if (url.includes("ronin-protocol") || blueprint.genre === "arena") {
    return "slasher";
  }
  if (url.includes("bullet-heaven") || blueprint.genre === "maze") {
    return "survivor";
  }
  if (blueprint.genre === "racer" || cat.includes("racing")) {
    return "racer";
  }
  return "racer";
}

interface GlassStickProps {
  accentColor: string;
  label?: string;
  onMove: (x: number, y: number) => void;
}

const GlassThumbstick: React.FC<GlassStickProps> = ({
  accentColor,
  label = "MOVE",
  onMove,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const updateFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = dist > maxR ? maxR / dist : 1;
      const nx = (dx * clamped) / maxR;
      const ny = (dy * clamped) / maxR;
      setKnob({ x: nx * maxR, y: ny * maxR, active: true });
      onMove(nx, ny);
    },
    [onMove]
  );

  const release = useCallback(() => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  }, [onMove]);

  return (
    <div
      ref={padRef}
      role="slider"
      aria-label={`${label} joystick`}
      aria-valuenow={Math.round(Math.hypot(knob.x, knob.y))}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateFromPoint(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        updateFromPoint(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        release();
      }}
      onPointerCancel={() => release()}
      className="pointer-events-auto relative w-[124px] h-[124px] sm:w-[132px] sm:h-[132px] rounded-full border backdrop-blur-md flex items-center justify-center touch-none select-none transition-colors"
      style={{
        backgroundColor: knob.active
          ? "rgba(255, 255, 255, 0.11)"
          : "rgba(10, 12, 18, 0.22)",
        borderColor: knob.active
          ? `${accentColor}aa`
          : "rgba(255, 255, 255, 0.2)",
        boxShadow: knob.active
          ? `0 0 24px ${accentColor}44, inset 0 0 18px rgba(255,255,255,0.08)`
          : "inset 0 1px 0 rgba(255,255,255,0.12)",
      }}
    >
      {/* Subtle directional crosshairs */}
      <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/10" />
      <span className="pointer-events-none absolute bottom-2 text-[9px] font-bold tracking-[0.16em] text-white/35 uppercase">
        {label}
      </span>
      <div
        className="pointer-events-none w-12 h-12 rounded-full border backdrop-blur-lg transition-transform duration-75"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          backgroundColor: knob.active
            ? `${accentColor}66`
            : "rgba(255, 255, 255, 0.18)",
          borderColor: knob.active ? "#ffffffcc" : "rgba(255, 255, 255, 0.42)",
          boxShadow: knob.active
            ? `0 0 18px ${accentColor}88`
            : "0 4px 14px rgba(0,0,0,0.35)",
        }}
      />
    </div>
  );
};

interface GlassPadButtonProps {
  label: string;
  ariaLabel: string;
  accentColor?: string;
  primary?: boolean;
  wide?: boolean;
  icon: React.ReactNode;
  onPressChange: (down: boolean) => void;
}

const GlassPadButton: React.FC<GlassPadButtonProps> = ({
  label,
  ariaLabel,
  accentColor = "#ef4444",
  primary = false,
  wide = false,
  icon,
  onPressChange,
}) => {
  const [pressed, setPressed] = useState(false);

  const setDown = (next: boolean) => {
    setPressed((prev) => {
      if (prev !== next) onPressChange(next);
      return next;
    });
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDown(true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDown(false);
      }}
      onPointerCancel={() => setDown(false)}
      className={`pointer-events-auto rounded-full border backdrop-blur-md flex flex-col items-center justify-center gap-0.5 select-none touch-none transition-all cursor-pointer ${
        wide
          ? "w-[74px] h-[64px] sm:w-[82px] sm:h-[68px] rounded-2xl"
          : primary
          ? "w-[70px] h-[70px] sm:w-[76px] sm:h-[76px]"
          : "w-[56px] h-[56px] sm:w-[62px] sm:h-[62px]"
      }`}
      style={{
        backgroundColor: pressed
          ? `${accentColor}75`
          : primary
          ? `${accentColor}30`
          : "rgba(10, 12, 18, 0.24)",
        borderColor: pressed
          ? "#ffffffdd"
          : primary
          ? `${accentColor}aa`
          : "rgba(255, 255, 255, 0.22)",
        color: "#ffffff",
        transform: pressed ? "scale(0.93)" : "scale(1)",
        boxShadow: pressed
          ? `0 0 24px ${accentColor}99`
          : primary
          ? `0 0 18px ${accentColor}38`
          : "inset 0 1px 0 rgba(255,255,255,0.12)",
      }}
    >
      {icon}
      <span className="text-[9px] font-extrabold tracking-[0.12em] uppercase text-white/90 leading-none">
        {label}
      </span>
    </button>
  );
};

export const MobileGameControls: React.FC<MobileGameControlsProps> = ({
  blueprint,
  visible,
  onKey,
  onLook,
  onPointerButton,
  onAnalog,
  onCycleCamera,
}) => {
  const [controlsShown, setControlsShown] = useState(true);
  const [autoGas, setAutoGas] = useState(true);
  const [adsActive, setAdsActive] = useState(false);

  const profile = resolveControlProfile(blueprint);
  const accent = blueprint.accentColor || "#ef4444";
  const secondary = blueprint.secondaryColor || "#38bdf8";

  const activeDirKeysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
  });

  const lookPointerIdRef = useRef<number | null>(null);
  const lastLookPosRef = useRef({ x: 0, y: 0 });

  // Emit both WASD + Arrow keys from stick movement so EVERY 3D & 2D engine responds identically
  const handleStickMove = useCallback(
    (x: number, y: number) => {
      onAnalog?.(x, y);
      const dead = 0.22;
      const next = {
        left: x < -dead,
        right: x > dead,
        up: y < -dead,
        down: y > dead,
      };
      const prev = activeDirKeysRef.current;

      if (next.left !== prev.left) {
        onKey("KeyA", "a", next.left);
        onKey("ArrowLeft", "ArrowLeft", next.left);
      }
      if (next.right !== prev.right) {
        onKey("KeyD", "d", next.right);
        onKey("ArrowRight", "ArrowRight", next.right);
      }
      if (next.up !== prev.up) {
        onKey("KeyW", "w", next.up);
        onKey("ArrowUp", "ArrowUp", next.up);
      }
      if (next.down !== prev.down) {
        onKey("KeyS", "s", next.down);
        onKey("ArrowDown", "ArrowDown", next.down);
      }
      activeDirKeysRef.current = next;
    },
    [onAnalog, onKey]
  );

  // Release all held virtual keys whenever visibility or game changes
  useEffect(() => {
    if (!visible || !controlsShown) {
      const prev = activeDirKeysRef.current;
      if (prev.left) {
        onKey("KeyA", "a", false);
        onKey("ArrowLeft", "ArrowLeft", false);
      }
      if (prev.right) {
        onKey("KeyD", "d", false);
        onKey("ArrowRight", "ArrowRight", false);
      }
      if (prev.up) {
        onKey("KeyW", "w", false);
        onKey("ArrowUp", "ArrowUp", false);
      }
      if (prev.down) {
        onKey("KeyS", "s", false);
        onKey("ArrowDown", "ArrowDown", false);
      }
      activeDirKeysRef.current = { left: false, right: false, up: false, down: false };
      onAnalog?.(0, 0);
      setAdsActive(false);
    }
  }, [visible, controlsShown, blueprint.title, onKey, onAnalog]);

  // Smooth auto-throttle for mobile Racing / Ocean so steering with two thumbs feels effortless
  useEffect(() => {
    if (!visible || !controlsShown) return;
    if ((profile === "racer" || profile === "ocean") && autoGas) {
      onKey("KeyW", "w", true);
      onKey("ArrowUp", "ArrowUp", true);
      return () => {
        onKey("KeyW", "w", false);
        onKey("ArrowUp", "ArrowUp", false);
      };
    }
  }, [visible, controlsShown, profile, autoGas, onKey]);

  if (!visible) return null;

  return (
    <>
      {/* Subtle Top-Right Translucent Control Toggle Pill */}
      <div className="fixed top-[64px] right-3 z-30 flex items-center gap-1.5 pointer-events-auto">
        {(profile === "racer" || profile === "ocean") && controlsShown && (
          <button
            type="button"
            onClick={() => setAutoGas((v) => !v)}
            className={`h-8 px-2.5 rounded-full border backdrop-blur-md text-[10px] font-bold tracking-wider uppercase inline-flex items-center gap-1 transition-colors cursor-pointer ${
              autoGas
                ? "bg-white/12 border-white/25 text-white"
                : "bg-black/30 border-white/12 text-zinc-400"
            }`}
          >
            <Flame className="w-3 h-3 text-amber-400" />
            <span>{autoGas ? "Auto Gas" : "Manual"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setControlsShown((v) => !v)}
          aria-label={controlsShown ? "Hide transparent touch controls" : "Show transparent touch controls"}
          className="h-8 px-2.5 rounded-full border border-white/15 bg-black/28 hover:bg-black/45 backdrop-blur-md text-[10px] font-bold tracking-wider uppercase text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {controlsShown ? (
            <>
              <Gamepad2 className="w-3.5 h-3.5 text-red-400" />
              <EyeOff className="w-3 h-3 text-zinc-400" />
            </>
          ) : (
            <>
              <Gamepad2 className="w-3.5 h-3.5 text-zinc-400" />
              <Eye className="w-3 h-3 text-red-400" />
            </>
          )}
        </button>
      </div>

      {!controlsShown && null}

      {controlsShown && (
        <div className="fixed inset-0 top-[56px] bottom-[74px] z-20 pointer-events-none select-none touch-none">
          {/* Transparent Right-Half Swipe-to-Aim Lookpad for 3D FPS Games */}
          {profile === "fps" && (
            <div
              aria-label="Swipe to aim camera"
              onPointerDown={(e) => {
                if (lookPointerIdRef.current !== null) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                lookPointerIdRef.current = e.pointerId;
                lastLookPosRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (lookPointerIdRef.current !== e.pointerId) return;
                const dx = e.clientX - lastLookPosRef.current.x;
                const dy = e.clientY - lastLookPosRef.current.y;
                lastLookPosRef.current = { x: e.clientX, y: e.clientY };
                onLook?.(dx * 1.45, dy * 1.25);
              }}
              onPointerUp={(e) => {
                if (lookPointerIdRef.current === e.pointerId) {
                  lookPointerIdRef.current = null;
                }
              }}
              onPointerCancel={() => {
                lookPointerIdRef.current = null;
              }}
              className="pointer-events-auto absolute top-0 bottom-0 left-[42%] right-0 touch-none"
            />
          )}

          {/* Bottom Control Deck (Ergonomic Thumb Zone) */}
          <div className="absolute inset-x-0 bottom-3.5 sm:bottom-5 px-3.5 sm:px-7 flex items-end justify-between gap-3 pointer-events-none">
            {/* LEFT THUMB ZONE */}
            <div className="pointer-events-none flex items-end gap-2.5">
              {profile === "racer" || profile === "ocean" || profile === "coaster" ? (
                <div className="flex items-center gap-2.5">
                  <GlassPadButton
                    label="Left"
                    ariaLabel="Steer Left"
                    accentColor={accent}
                    wide
                    icon={<ArrowLeft className="w-6 h-6" />}
                    onPressChange={(down) => {
                      onKey("KeyA", "a", down);
                      onKey("ArrowLeft", "ArrowLeft", down);
                    }}
                  />
                  <GlassPadButton
                    label="Right"
                    ariaLabel="Steer Right"
                    accentColor={accent}
                    wide
                    icon={<ArrowRight className="w-6 h-6" />}
                    onPressChange={(down) => {
                      onKey("KeyD", "d", down);
                      onKey("ArrowRight", "ArrowRight", down);
                    }}
                  />
                </div>
              ) : (
                <GlassThumbstick
                  accentColor={accent}
                  label={profile === "flight" ? "PITCH / ROLL" : "MOVE"}
                  onMove={handleStickMove}
                />
              )}
            </div>

            {/* RIGHT THUMB ZONE */}
            <div className="pointer-events-none flex items-end gap-2 sm:gap-2.5">
              {/* RACING / OCEAN */}
              {(profile === "racer" || profile === "ocean") && (
                <>
                  {!autoGas && (
                    <GlassPadButton
                      label="Gas"
                      ariaLabel="Accelerate"
                      accentColor="#22c55e"
                      icon={<Flame className="w-5 h-5" />}
                      onPressChange={(down) => {
                        onKey("KeyW", "w", down);
                        onKey("ArrowUp", "ArrowUp", down);
                      }}
                    />
                  )}
                  <GlassPadButton
                    label={profile === "ocean" ? "Brake" : "Drift"}
                    ariaLabel={profile === "ocean" ? "Brake" : "Handbrake Drift"}
                    accentColor={secondary}
                    icon={<Wind className="w-5 h-5" />}
                    onPressChange={(down) => {
                      onKey("KeyS", "s", down);
                      onKey("ArrowDown", "ArrowDown", down);
                      onKey("Space", " ", down);
                    }}
                  />
                  <GlassPadButton
                    label="Nitro"
                    ariaLabel="Nitro Boost"
                    accentColor={accent}
                    primary
                    icon={<Zap className="w-6 h-6" />}
                    onPressChange={(down) => {
                      onKey("ShiftLeft", "Shift", down);
                      if (profile === "ocean") onKey("Space", " ", down);
                    }}
                  />
                  {onCycleCamera && (
                    <button
                      type="button"
                      aria-label="Switch Camera"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onKey("KeyC", "c", true);
                        onCycleCamera();
                      }}
                      onPointerUp={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onKey("KeyC", "c", false);
                      }}
                      className="pointer-events-auto w-11 h-11 rounded-full border border-white/20 bg-black/25 backdrop-blur-md text-white/85 active:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}

              {/* 360 COASTER */}
              {profile === "coaster" && (
                <GlassPadButton
                  label="Warp"
                  ariaLabel="Warp Boost"
                  accentColor={accent}
                  primary
                  icon={<Zap className="w-6 h-6" />}
                  onPressChange={(down) => {
                    onKey("Space", " ", down);
                    onKey("ShiftLeft", "Shift", down);
                  }}
                />
              )}

              {/* 3D TACTICAL FPS */}
              {profile === "fps" && (
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <GlassPadButton
                      label="Jump"
                      ariaLabel="Jump"
                      accentColor="#94a3b8"
                      icon={<Wind className="w-4 h-4" />}
                      onPressChange={(down) => onKey("Space", " ", down)}
                    />
                    <GlassPadButton
                      label="Reload"
                      ariaLabel="Reload Weapon"
                      accentColor="#f59e0b"
                      icon={<RotateCcw className="w-4 h-4" />}
                      onPressChange={(down) => onKey("KeyR", "r", down)}
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <GlassPadButton
                      label={adsActive ? "ADS ON" : "ADS"}
                      ariaLabel="Toggle Aim Down Sights"
                      accentColor={secondary}
                      icon={<Crosshair className="w-5 h-5" />}
                      onPressChange={(down) => {
                        if (down) {
                          setAdsActive((v) => !v);
                          onPointerButton?.(2, true);
                        } else {
                          onPointerButton?.(2, false);
                        }
                      }}
                    />
                    <GlassPadButton
                      label="Fire"
                      ariaLabel="Fire Weapon"
                      accentColor={accent}
                      primary
                      icon={<Flame className="w-6 h-6" />}
                      onPressChange={(down) => {
                        onPointerButton?.(0, down);
                        onKey("Space", " ", down);
                      }}
                    />
                  </div>
                </div>
              )}

              {/* 3D FLIGHT (SKY ARMADA) */}
              {profile === "flight" && (
                <>
                  <GlassPadButton
                    label="Roll"
                    ariaLabel="Barrel Roll Boost"
                    accentColor={secondary}
                    icon={<Wind className="w-5 h-5" />}
                    onPressChange={(down) => onKey("ShiftLeft", "Shift", down)}
                  />
                  <GlassPadButton
                    label="Fire"
                    ariaLabel="Fire Plasma Cannons"
                    accentColor={accent}
                    primary
                    icon={<Crosshair className="w-6 h-6" />}
                    onPressChange={(down) => onKey("Space", " ", down)}
                  />
                </>
              )}

              {/* 3D SKY PARKOUR */}
              {profile === "parkour" && (
                <>
                  <GlassPadButton
                    label="Dash"
                    ariaLabel="Air Dash"
                    accentColor={secondary}
                    icon={<Zap className="w-5 h-5" />}
                    onPressChange={(down) => onKey("ShiftLeft", "Shift", down)}
                  />
                  <GlassPadButton
                    label="Jump"
                    ariaLabel="Double Jump"
                    accentColor={accent}
                    primary
                    icon={<Wind className="w-6 h-6" />}
                    onPressChange={(down) => onKey("Space", " ", down)}
                  />
                </>
              )}

              {/* 2D CYBER SLASHER (RONIN PROTOCOL) */}
              {profile === "slasher" && (
                <>
                  <GlassPadButton
                    label="Parry"
                    ariaLabel="Bullet Deflect Parry"
                    accentColor={secondary}
                    icon={<Shield className="w-5 h-5" />}
                    onPressChange={(down) => {
                      onKey("ShiftLeft", "Shift", down);
                      onPointerButton?.(2, down);
                    }}
                  />
                  <GlassPadButton
                    label="Slash"
                    ariaLabel="Katana Dash Slash"
                    accentColor={accent}
                    primary
                    icon={<Sword className="w-6 h-6" />}
                    onPressChange={(down) => {
                      onKey("Space", " ", down);
                      onPointerButton?.(0, down);
                    }}
                  />
                </>
              )}

              {/* 2D BULLET HEAVEN */}
              {profile === "survivor" && (
                <GlassPadButton
                  label="Surge"
                  ariaLabel="Overdrive Surge"
                  accentColor={accent}
                  primary
                  icon={<Zap className="w-6 h-6" />}
                  onPressChange={(down) => {
                    onKey("Space", " ", down);
                    onKey("ShiftLeft", "Shift", down);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
