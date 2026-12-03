import React, { useCallback, useEffect, useRef, useState } from "react";
import { Compass, Crosshair, Flame, RotateCcw, Smartphone, Sparkles, Zap } from "lucide-react";
import type { GameGenre3D } from "../engine3d/types";

interface ConsoleControlsProps {
  genre: GameGenre3D;
  bottomOffsetClass?: string;
  onAnalogMove: (x: number, y: number, opts?: { active?: boolean; gyroActive?: boolean }) => void;
  onAnalogLook: (dx: number, dy: number) => void;
  onVirtualAction: (key: "action" | "special", pressed: boolean) => void;
}

const GENRE_TRIGGER_LABELS: Record<
  GameGenre3D,
  { primary: string; secondary: string; enableLookPad: boolean }
> = {
  racer: { primary: "NITRO", secondary: "DRIFT", enableLookPad: false },
  shooter: { primary: "FIRE", secondary: "RELOAD", enableLookPad: true },
  platformer: { primary: "JUMP", secondary: "TRICK", enableLookPad: true },
  maze: { primary: "CAST", secondary: "DASH", enableLookPad: false },
  arena: { primary: "SLASH", secondary: "PARRY", enableLookPad: false },
  dodger: { primary: "BOOST", secondary: "FLARE", enableLookPad: false },
};

function hapticTap(ms = 10) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

export const ConsoleControls: React.FC<ConsoleControlsProps> = ({
  genre,
  bottomOffsetClass = "bottom-6",
  onAnalogMove,
  onAnalogLook,
  onVirtualAction,
}) => {
  const labels = GENRE_TRIGGER_LABELS[genre] || GENRE_TRIGGER_LABELS.racer;

  // Virtual Analog Stick state
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const [stickVec, setStickVec] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickPressed, setStickPressed] = useState(false);

  // Gyroscope Steering state
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroNotice, setGyroNotice] = useState<string | null>(null);
  const [gyroTilt, setGyroTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const gyroZeroRef = useRef<{ roll: number; pitch: number } | null>(null);
  const gyroSmoothRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Right-thumb Look/Aim drag state
  const lookPointerRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);

  // Action trigger pressed visuals
  const [primaryHeld, setPrimaryHeld] = useState(false);
  const [secondaryHeld, setSecondaryHeld] = useState(false);

  // Clean up analog outputs on unmount
  useEffect(() => {
    return () => {
      onAnalogMove(0, 0, { active: false, gyroActive: false });
      onVirtualAction("action", false);
      onVirtualAction("special", false);
    };
  }, [onAnalogMove, onVirtualAction]);

  // Device Gyroscope / Tilt-Axis listener
  useEffect(() => {
    if (!gyroEnabled) {
      gyroZeroRef.current = null;
      gyroSmoothRef.current = { x: 0, y: 0 };
      setGyroTilt({ x: 0, y: 0 });
      onAnalogMove(0, 0, { active: false, gyroActive: false });
      return;
    }

    const handleOrientation = (evt: DeviceOrientationEvent) => {
      const rawGamma = typeof evt.gamma === "number" ? evt.gamma : 0;
      const rawBeta = typeof evt.beta === "number" ? evt.beta : 0;

      const angle =
        typeof window !== "undefined" && window.screen?.orientation?.angle !== undefined
          ? window.screen.orientation.angle
          : 0;

      // Normalize left/right steering roll & forward/back pitch across portrait & landscape
      let roll = rawGamma;
      let pitch = rawBeta;
      if (angle === 90) {
        roll = rawBeta;
        pitch = -rawGamma;
      } else if (angle === -90 || angle === 270) {
        roll = -rawBeta;
        pitch = rawGamma;
      }

      if (!gyroZeroRef.current) {
        gyroZeroRef.current = { roll, pitch };
      }

      const dRoll = roll - gyroZeroRef.current.roll;
      const dPitch = gyroZeroRef.current.pitch - pitch;

      // 28 deg full-lock turning range with 3.5 deg deadzone for rock-steady center
      const normX = Math.abs(dRoll) < 3.5 ? 0 : Math.max(-1, Math.min(1, dRoll / 28));
      const normY = Math.abs(dPitch) < 5.0 ? 0 : Math.max(-1, Math.min(1, dPitch / 26));

      // Low-pass filter for console-grade butter smoothness
      const sx = gyroSmoothRef.current.x * 0.62 + normX * 0.38;
      const sy = gyroSmoothRef.current.y * 0.62 + normY * 0.38;
      gyroSmoothRef.current = { x: sx, y: sy };
      setGyroTilt({ x: sx, y: sy });

      // Blend throttle from virtual stick if user also touches the left pad while tilting
      const effectiveY = stickPressed ? stickVec.y : sy;
      onAnalogMove(sx, effectiveY, { active: true, gyroActive: true });
    };

    window.addEventListener("deviceorientation", handleOrientation);
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, [gyroEnabled, onAnalogMove, stickPressed, stickVec.y]);

  const handleToggleGyro = async () => {
    hapticTap(12);
    if (gyroEnabled) {
      setGyroEnabled(false);
      setGyroNotice(null);
      return;
    }

    if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") {
      setGyroNotice("Tilt sensor unavailable on this device");
      setTimeout(() => setGyroNotice(null), 2400);
      return;
    }

    try {
      const reqPerm = (
        DeviceOrientationEvent as unknown as {
          requestPermission?: () => Promise<"granted" | "denied">;
        }
      ).requestPermission;
      if (typeof reqPerm === "function") {
        const res = await reqPerm();
        if (res !== "granted") {
          setGyroNotice("Allow Motion access to steer by tilt");
          setTimeout(() => setGyroNotice(null), 2600);
          return;
        }
      }
      gyroZeroRef.current = null;
      setGyroNotice(null);
      setGyroEnabled(true);
    } catch {
      setGyroNotice("Motion sensor permission declined");
      setTimeout(() => setGyroNotice(null), 2600);
    }
  };

  const handleRecenterGyro = () => {
    hapticTap(8);
    gyroZeroRef.current = null;
  };

  const updateStickFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = stickBaseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxRadius = rect.width * 0.38;

      const rawDx = clientX - cx;
      const rawDy = clientY - cy;
      const dist = Math.hypot(rawDx, rawDy);
      const clampedDist = Math.min(dist, maxRadius);
      const angle = Math.atan2(rawDy, rawDx);

      const nx = dist > 2 ? (Math.cos(angle) * clampedDist) / maxRadius : 0;
      const ny = dist > 2 ? -(Math.sin(angle) * clampedDist) / maxRadius : 0;

      // Subtle inner deadzone for crisp neutral
      const mag = Math.hypot(nx, ny);
      const outX = mag < 0.08 ? 0 : nx;
      const outY = mag < 0.08 ? 0 : ny;

      setStickVec({ x: outX, y: outY });
      onAnalogMove(gyroEnabled ? gyroSmoothRef.current.x : outX, outY, {
        active: true,
        gyroActive: gyroEnabled,
      });
    },
    [gyroEnabled, onAnalogMove]
  );

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    stickPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStickPressed(true);
    hapticTap(8);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const releaseStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    stickPointerIdRef.current = null;
    setStickPressed(false);
    setStickVec({ x: 0, y: 0 });
    onAnalogMove(gyroEnabled ? gyroSmoothRef.current.x : 0, 0, {
      active: gyroEnabled,
      gyroActive: gyroEnabled,
    });
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    lookPointerRef.current = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const cur = lookPointerRef.current;
    if (!cur || cur.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = (e.clientX - cur.lastX) * 0.014;
    const dy = (e.clientY - cur.lastY) * 0.012;
    cur.lastX = e.clientX;
    cur.lastY = e.clientY;
    onAnalogLook(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerRef.current?.id === e.pointerId) {
      lookPointerRef.current = null;
    }
  };

  const bindTrigger = (key: "action" | "special", setHeld: (v: boolean) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setHeld(true);
      hapticTap(key === "action" ? 14 : 10);
      onVirtualAction(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setHeld(false);
      onVirtualAction(key, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setHeld(false);
      onVirtualAction(key, false);
    },
  });

  // Compute SVG directional arc rotation for the analog joystick glow ring
  const stickMag = Math.min(1, Math.hypot(stickVec.x, stickVec.y));
  const stickDeg = (Math.atan2(-stickVec.y, stickVec.x) * 180) / Math.PI + 90;
  const puckOffsetX = stickVec.x * 38;
  const puckOffsetY = -stickVec.y * 38;

  return (
    <>
      {/* Optional subtle right-half swipe-to-look touch surface for FPS / 3D action games */}
      {labels.enableLookPad && (
        <div
          aria-label="Touch drag camera aim zone"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
          className="fixed top-20 right-0 bottom-44 w-[44vw] max-w-[360px] z-10 touch-none pointer-events-auto"
        />
      )}

      <div
        className={`fixed inset-x-0 z-20 px-5 sm:px-9 flex items-end justify-between pointer-events-none select-none transition-all duration-200 ${bottomOffsetClass}`}
      >
        {/* LEFT CONSOLE ZONE: Precision 360° Virtual Analog Stick + Gyroscope Tilt Toggle */}
        <div className="pointer-events-auto flex flex-col items-start gap-2.5">
          {/* Sleek Mode Pill: Stick / Gyro Axis + Recenter */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleToggleGyro()}
              aria-pressed={gyroEnabled}
              title={
                gyroEnabled
                  ? "Gyroscope tilt steering active — tap to switch to Analog Stick"
                  : "Enable Gyroscope tilt-axis steering"
              }
              className={`h-8 px-3 rounded-full border text-[11px] font-bold tracking-wide inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                gyroEnabled
                  ? "bg-red-600/90 border-red-400 text-white shadow-[0_0_16px_rgba(239,68,68,0.45)]"
                  : "bg-[#0d1018]/85 hover:bg-[#171b26] border-white/15 text-zinc-200"
              }`}
            >
              {gyroEnabled ? (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>GYRO ON</span>
                </>
              ) : (
                <>
                  <Compass className="w-3.5 h-3.5 text-red-400" />
                  <span>GYRO</span>
                </>
              )}
            </button>

            {gyroEnabled && (
              <button
                type="button"
                onClick={handleRecenterGyro}
                title="Recenter Gyroscope Zero-Axis"
                className="h-8 px-2.5 rounded-full bg-[#0d1018]/85 hover:bg-[#171b26] border border-white/15 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-red-400" />
                <span>Zero</span>
              </button>
            )}
          </div>

          {gyroNotice && (
            <div className="px-2.5 py-1 rounded-lg bg-[#191016]/95 border border-red-500/40 text-[11px] text-red-200">
              {gyroNotice}
            </div>
          )}

          {/* Live Horizon Tilt Bar when Gyroscope Steering is Active */}
          {gyroEnabled ? (
            <div className="flex flex-col gap-2">
              <div className="w-40 px-3 py-2.5 rounded-2xl bg-[#0c0f17]/88 border border-white/15 shadow-xl space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  <span>Tilt Steer</span>
                  <span className="text-red-400 font-bold">
                    {Math.round(gyroTilt.x * 100)}%
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-zinc-800/90 overflow-hidden">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
                  <div
                    className="absolute top-0 bottom-0 w-3.5 -ml-[7px] rounded-full bg-gradient-to-r from-red-500 to-amber-400 shadow-[0_0_10px_rgba(239,68,68,0.8)] transition-transform duration-75"
                    style={{
                      left: `${50 + gyroTilt.x * 44}%`,
                    }}
                  />
                </div>
              </div>

              {/* Compact Throttle/Brake Thumb Slider when Gyro handles steering */}
              <div
                ref={stickBaseRef}
                onPointerDown={handleStickPointerDown}
                onPointerMove={handleStickPointerMove}
                onPointerUp={releaseStick}
                onPointerCancel={releaseStick}
                aria-label="Throttle and fine analog stick"
                className="relative w-24 h-24 rounded-full border border-white/18 bg-[#0b0e16]/72 touch-none flex items-center justify-center shadow-xl cursor-grab active:cursor-grabbing"
              >
                <div className="absolute inset-3 rounded-full border border-dashed border-white/12 pointer-events-none" />
                <div
                  className="w-10 h-10 rounded-full border-2 border-red-400/90 bg-[#1a1d28] shadow-[0_4px_16px_rgba(0,0,0,0.6)] pointer-events-none transition-transform duration-75"
                  style={{
                    transform: `translate3d(${puckOffsetX * 0.55}px, ${puckOffsetY * 0.55}px, 0)`,
                  }}
                />
              </div>
            </div>
          ) : (
            /* Precision Console-Grade Floating Analog Thumbstick */
            <div
              ref={stickBaseRef}
              onPointerDown={handleStickPointerDown}
              onPointerMove={handleStickPointerMove}
              onPointerUp={releaseStick}
              onPointerCancel={releaseStick}
              role="slider"
              aria-label="Analog Movement Joystick"
              aria-valuemin={-100}
              aria-valuemax={100}
              aria-valuenow={Math.round(stickVec.x * 100)}
              className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full touch-none flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ${
                stickPressed
                  ? "border border-red-500/55 bg-[#0c0f17]/82 shadow-[0_0_28px_rgba(239,68,68,0.22)]"
                  : "border border-white/18 bg-[#0c0f17]/68 shadow-2xl"
              }`}
            >
              {/* Inner precision guide ring */}
              <div className="absolute inset-4 rounded-full border border-white/10 pointer-events-none" />
              <div className="absolute w-1.5 h-1.5 rounded-full bg-white/20 pointer-events-none" />

              {/* Subtle 4-point cardinal ticks (sleek console radar ring, zero arrows) */}
              <div className="absolute top-2 w-0.5 h-2 rounded-full bg-white/25 pointer-events-none" />
              <div className="absolute bottom-2 w-0.5 h-2 rounded-full bg-white/25 pointer-events-none" />
              <div className="absolute left-2 h-0.5 w-2 rounded-full bg-white/25 pointer-events-none" />
              <div className="absolute right-2 h-0.5 w-2 rounded-full bg-white/25 pointer-events-none" />

              {/* Dynamic directional glow arc synced to stick angle */}
              {stickMag > 0.12 && (
                <svg
                  viewBox="0 0 120 120"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ transform: `rotate(${stickDeg}deg)` }}
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="56"
                    fill="none"
                    stroke="rgba(239,68,68,0.85)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.round(45 + stickMag * 45)} 360`}
                    strokeDashoffset="-12"
                    transform="rotate(-118 60 60)"
                  />
                </svg>
              )}

              {/* Ergonomic Concave Analog Thumb Puck */}
              <div
                className={`w-14 h-14 rounded-full pointer-events-none flex items-center justify-center transition-shadow ${
                  stickPressed
                    ? "bg-gradient-to-b from-[#2b3040] to-[#141722] border-2 border-red-400 shadow-[0_6px_22px_rgba(239,68,68,0.45)]"
                    : "bg-gradient-to-b from-[#252936] to-[#12151f] border border-white/30 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
                }`}
                style={{
                  transform: `translate3d(${puckOffsetX}px, ${puckOffsetY}px, 0)`,
                }}
              >
                <div
                  className={`w-6 h-6 rounded-full border ${
                    stickPressed
                      ? "border-red-400/70 bg-red-500/25"
                      : "border-white/15 bg-white/5"
                  }`}
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT CONSOLE ZONE: Play Store Ergonomic Thumb Arc (Secondary + Primary Triggers) */}
        <div className="pointer-events-auto flex items-end gap-3.5 sm:gap-4">
          {/* Secondary Action Trigger (Drift / Reload / Trick / Parry / Flare) */}
          <button
            type="button"
            aria-label={labels.secondary}
            {...bindTrigger("special", setSecondaryHeld)}
            className={`w-16 h-16 sm:w-[70px] sm:h-[70px] mb-2 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 touch-none transition-transform cursor-pointer ${
              secondaryHeld
                ? "scale-92 border-amber-300 bg-amber-500/90 text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.55)]"
                : "border-white/24 bg-[#10131d]/84 text-zinc-100 shadow-2xl"
            }`}
          >
            <Zap
              className={`w-5 h-5 ${secondaryHeld ? "text-zinc-950" : "text-amber-400"}`}
            />
            <span className="text-[10px] font-extrabold tracking-wider uppercase">
              {labels.secondary}
            </span>
          </button>

          {/* Primary Action Trigger (Nitro / Fire / Jump / Slash / Boost) */}
          <button
            type="button"
            aria-label={labels.primary}
            {...bindTrigger("action", setPrimaryHeld)}
            className={`w-20 h-20 sm:w-[86px] sm:h-[86px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 touch-none transition-transform cursor-pointer ${
              primaryHeld
                ? "scale-92 border-white bg-red-500 text-white shadow-[0_0_32px_rgba(239,68,68,0.85)]"
                : "border-red-400/90 bg-gradient-to-b from-red-600/92 to-red-700/92 text-white shadow-[0_8px_28px_rgba(239,68,68,0.45)]"
            }`}
          >
            {genre === "shooter" ? (
              <Crosshair className="w-6 h-6" />
            ) : genre === "racer" || genre === "dodger" ? (
              <Flame className="w-6 h-6" />
            ) : (
              <Sparkles className="w-6 h-6" />
            )}
            <span className="text-[11px] font-extrabold tracking-wider uppercase">
              {labels.primary}
            </span>
          </button>
        </div>
      </div>
    </>
  );
};
