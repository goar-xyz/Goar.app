import React, { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Gift,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type { Game3DBlueprint, HudSnapshot, PlayMode } from "../engine3d/types";
import type { SimulatedAdState } from "../engine3d/platformSdk";
import { GENRE_META } from "../games3d";
import { getLightingPreset } from "../engine3d/lightingPresets";
import { GameIconBadge } from "./GameIconBadge";

export interface PlayDropChallengeTarget {
  targetScore: number;
  challenger: string;
}

interface GameHudProps {
  blueprint: Game3DBlueprint;
  source: string;
  authorHandle: string;
  remixedFromTitle?: string;
  feedIndex: number;
  feedTotal: number;
  hud: HudSnapshot;
  mode: PlayMode;
  paused: boolean;
  drawerOpen: boolean;
  simulatedAd: SimulatedAdState | null;
  challengeTarget?: PlayDropChallengeTarget | null;
  onStartPlay: () => void;
  onPrevFeedGame: () => void;
  onNextFeedGame: () => void;
  onContinueRewarded: () => void;
  onResume: () => void;
  onOpenForge: () => void;
  onOpenCommunity: () => void;
  onOpenDecalStudio: () => void;
  onCopyChallengeLink: () => void;
  onFinishSimulatedAd: (granted: boolean) => void;
}

function dispatchVirtualKey(code: string, key: string, type: "keydown" | "keyup") {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code,
      key,
      bubbles: true,
    })
  );
}

export const GameHud: React.FC<GameHudProps> = ({
  blueprint,
  source,
  authorHandle,
  remixedFromTitle,
  feedIndex,
  feedTotal,
  hud,
  mode,
  paused,
  drawerOpen,
  simulatedAd,
  challengeTarget,
  onStartPlay,
  onPrevFeedGame,
  onNextFeedGame,
  onContinueRewarded,
  onResume,
  onOpenForge,
  onOpenCommunity,
  onOpenDecalStudio,
  onCopyChallengeLink,
  onFinishSimulatedAd,
}) => {
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const genreLabel = GENRE_META[blueprint.genre]?.label || blueprint.genre;
  const lightingLabel = getLightingPreset(blueprint.lighting).label;

  const challengeBeaten =
    challengeTarget && hud.score > challengeTarget.targetScore;

  const handleCopyChallengeClick = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const bindTouchKey = (code: string, key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dispatchVirtualKey(code, key, "keydown");
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dispatchVirtualKey(code, key, "keyup");
    },
    onPointerLeave: () => {
      dispatchVirtualKey(code, key, "keyup");
    },
    onPointerCancel: () => {
      dispatchVirtualKey(code, key, "keyup");
    },
  });

  return (
    <>
      {/* 1. Clean Top-Left Telemetry Bar (only shown during active play or attract, never squished) */}
      {!drawerOpen && (
        <div
          className="fixed top-[68px] left-4 sm:left-6 z-20 pointer-events-none select-none max-w-xs"
          aria-live="polite"
        >
          <div
            className="px-4 py-2.5 rounded-2xl border border-white/10 shadow-xl"
            style={{ backgroundColor: "rgba(11, 11, 15, 0.85)" }}
          >
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-zinc-200">
              <span>
                <span className="text-zinc-500 mr-1">LIVES</span>
                <strong className="text-white">{hud.lives}</strong>
              </span>
              <span className="text-zinc-700">·</span>
              <span>
                <span className="text-zinc-500 mr-1">WAVE</span>
                <strong className="text-white">{hud.wave}</strong>
              </span>
              {hud.combo > 1 && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span className="text-red-400 font-bold">x{hud.combo}</span>
                </>
              )}
              {hud.speed !== null && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span>{hud.speed} km/h</span>
                </>
              )}
            </div>

            {/* Special Energy Meter */}
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 shrink-0">
                Special
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-transform duration-100 origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / 100))})`,
                  }}
                />
              </div>
              <span className="text-[10px] font-mono tabular-nums text-zinc-300 w-7 text-right">
                {hud.energy}%
              </span>
            </div>

            {/* PlayDrop Head-to-Head Challenge Banner */}
            {challengeTarget && (
              <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-red-300 truncate">
                  <Trophy className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  {challengeBeaten
                    ? `Beaten @${challengeTarget.challenger}!`
                    : `Beat @${challengeTarget.challenger}`}
                </span>
                <span className="font-mono font-bold text-white shrink-0">
                  {hud.score.toLocaleString()} / {challengeTarget.targetScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {hud.toast && mode === "playing" && (
            <div
              className="mt-2 inline-block px-4 py-2 rounded-xl border border-red-500/40 text-xs font-semibold text-red-200 shadow-lg"
              style={{ backgroundColor: "rgba(18, 12, 15, 0.94)" }}
            >
              {hud.toast}
            </div>
          )}
        </div>
      )}

      {/* 2. Responsive On-Screen Arcade Controls during Gameplay (D-Pad Left + Action/Special Right) */}
      {!drawerOpen && mode === "playing" && !paused && (
        <div className="fixed inset-x-0 bottom-[90px] z-20 px-4 sm:px-8 flex items-end justify-between pointer-events-none select-none">
          {/* Left: Clean Touch D-Pad */}
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36 h-36">
            <div />
            <button
              type="button"
              aria-label="Move Up"
              {...bindTouchKey("ArrowUp", "ArrowUp")}
              className="rounded-2xl border border-white/15 bg-[#111117]/80 active:bg-red-600/80 active:border-red-400 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Left"
              {...bindTouchKey("ArrowLeft", "ArrowLeft")}
              className="rounded-2xl border border-white/15 bg-[#111117]/80 active:bg-red-600/80 active:border-red-400 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Move Down"
              {...bindTouchKey("ArrowDown", "ArrowDown")}
              className="rounded-2xl border border-white/15 bg-[#111117]/80 active:bg-red-600/80 active:border-red-400 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              {...bindTouchKey("ArrowRight", "ArrowRight")}
              className="rounded-2xl border border-white/15 bg-[#111117]/80 active:bg-red-600/80 active:border-red-400 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Action & Special Buttons */}
          <div className="pointer-events-auto flex items-center gap-3">
            <button
              type="button"
              aria-label="Special Ability"
              {...bindTouchKey("ShiftLeft", "Shift")}
              className="w-16 h-16 rounded-full border border-red-500/50 bg-[#161014]/90 active:bg-red-600 text-red-300 active:text-white flex flex-col items-center justify-center gap-0.5 shadow-xl cursor-pointer"
            >
              <Zap className="w-5 h-5 text-red-400" />
              <span className="text-[10px] font-bold uppercase">Boost</span>
            </button>

            <button
              type="button"
              aria-label="Primary Action"
              {...bindTouchKey("Space", " ")}
              className="w-20 h-20 rounded-full border-2 border-red-400 bg-red-600/90 active:bg-red-500 text-white flex flex-col items-center justify-center gap-0.5 shadow-[0_0_25px_rgba(239,68,68,0.45)] cursor-pointer"
            >
              <Play className="w-6 h-6 fill-current" />
              <span className="text-[11px] font-extrabold uppercase">Action</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. TikTok-Style Bottom-Left Game Card (Attract Mode — Unsquished, Spacious & Clear of Right Rail) */}
      {!drawerOpen && mode === "attract" && (
        <div className="fixed left-4 sm:left-6 right-20 sm:right-24 bottom-[92px] z-20 flex justify-start pointer-events-none">
          <div
            className="pointer-events-auto max-w-md w-full rounded-3xl border border-white/12 p-5 shadow-2xl space-y-3.5"
            style={{ backgroundColor: "rgba(12, 12, 17, 0.93)" }}
          >
            {challengeTarget && (
              <div className="px-3.5 py-2 rounded-xl bg-red-600/20 border border-red-500/45 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-red-300 inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-red-400" />
                  Challenge from @{challengeTarget.challenger}
                </span>
                <span className="font-mono font-bold text-white">
                  {challengeTarget.targetScore.toLocaleString()} pts
                </span>
              </div>
            )}

            <div className="flex items-start gap-3.5">
              <GameIconBadge
                blueprint={blueprint}
                source={source}
                size="lg"
                onClick={onOpenDecalStudio}
                titleAttr="Tap to customize App Icon & 3D World Decals"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                  <button
                    type="button"
                    onClick={onOpenCommunity}
                    className="text-red-400 hover:underline font-bold cursor-pointer"
                  >
                    @{authorHandle}
                  </button>
                  <span>·</span>
                  <span>{genreLabel}</span>
                  <span>·</span>
                  <span>{lightingLabel}</span>
                  <span>·</span>
                  <span className="font-mono">
                    #{feedIndex + 1}/{Math.max(1, feedTotal)}
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1 leading-tight truncate">
                  {blueprint.title}
                </h2>

                <p className="text-xs sm:text-sm text-zinc-300 mt-1 line-clamp-2 leading-relaxed">
                  {blueprint.tagline}
                </p>

                {remixedFromTitle && (
                  <p className="text-xs text-red-400 mt-1">
                    Remixed from {remixedFromTitle}
                  </p>
                )}
              </div>
            </div>

            {/* Big, Unsquished Primary Action Row */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartPlay}
                className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-6 text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-2xl shadow-[0_8px_24px_rgba(239,68,68,0.4)] transition-all active:scale-[0.99] whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {challengeTarget ? "Accept Challenge" : "Play Game"}
              </button>

              <button
                type="button"
                onClick={onPrevFeedGame}
                title="Previous Game"
                className="h-12 w-12 rounded-2xl inline-flex items-center justify-center text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/12 transition-colors cursor-pointer shrink-0"
              >
                <ChevronUp className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onNextFeedGame}
                title="Next Game"
                className="h-12 px-4 rounded-2xl inline-flex items-center justify-center gap-1.5 text-xs font-bold text-zinc-100 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/12 transition-colors cursor-pointer shrink-0"
              >
                <span>Next</span>
                <ChevronDown className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Paused Modal */}
      {!drawerOpen && mode === "playing" && paused && (
        <div className="fixed inset-0 bottom-[76px] z-30 flex items-center justify-center px-4 pointer-events-none">
          <div
            className="pointer-events-auto rounded-3xl border border-white/12 px-7 py-6 text-center max-w-sm w-full shadow-2xl space-y-4"
            style={{ backgroundColor: "rgba(14, 14, 19, 0.96)" }}
          >
            <h2 className="font-display text-2xl font-bold text-white">Game Paused</h2>
            <p className="text-xs text-zinc-400">{blueprint.controlsSummary}</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onResume}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={onStartPlay}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                type="button"
                onClick={onNextFeedGame}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 text-sm font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <span>Next Game</span>
                <ChevronDown className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Game Over Modal */}
      {!drawerOpen && mode === "gameover" && (
        <div className="fixed inset-0 bottom-[76px] z-30 flex items-center justify-center px-4 pointer-events-none">
          <div
            className="pointer-events-auto rounded-3xl border border-white/12 px-7 py-6 text-center max-w-md w-full shadow-2xl"
            style={{ backgroundColor: "rgba(14, 14, 19, 0.96)" }}
          >
            <p className="text-xs text-red-400 font-semibold">{blueprint.title}</p>
            <h2 className="font-display text-3xl font-bold text-white mt-1">
              {challengeBeaten ? "Challenge Conquered!" : "Run Complete"}
            </h2>
            {hud.gameOverReason && (
              <p className="text-sm text-zinc-300 mt-1.5">{hud.gameOverReason}</p>
            )}
            <div className="mt-4 py-3 border-y border-white/10 flex items-center justify-center gap-6 font-mono tabular-nums text-sm">
              <div>
                <div className="text-xs text-zinc-400">Score</div>
                <div className="text-xl font-bold text-red-400 mt-0.5">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Best</div>
                <div className="text-xl font-bold text-white mt-0.5">
                  {hud.best.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Wave</div>
                <div className="text-xl font-bold text-white mt-0.5">{hud.wave}</div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {hud.canContinue && (
                <button
                  type="button"
                  onClick={onContinueRewarded}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 border border-red-500/40 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Gift className="w-4 h-4 text-red-400" />
                  Second Wind
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyChallengeClick}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-red-300 bg-red-600/20 hover:bg-red-600/30 border border-red-500/45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedChallenge ? (
                  <>
                    <Check className="w-4 h-4 text-red-400" />
                    Challenge Link Copied
                  </>
                ) : (
                  <>
                    <Trophy className="w-4 h-4 text-red-400" />
                    Challenge Friend
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onStartPlay}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onNextFeedGame}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Next Game</span>
                <ChevronDown className="w-4 h-4 text-red-400" />
              </button>
              <button
                type="button"
                onClick={onOpenForge}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-red-400" />
                Create New
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Simulated SDK Ad Break Overlay */}
      {simulatedAd && simulatedAd.active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ backgroundColor: "rgba(7, 7, 10, 0.9)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Simulated platform ad break"
        >
          <div
            className="max-w-md w-full rounded-3xl border border-white/14 px-7 py-6 text-center shadow-2xl"
            style={{ backgroundColor: "#121217" }}
          >
            <p className="text-xs text-red-400 font-semibold">
              SDK Sandbox · GameSnacks & Playgama Bridge
            </p>
            <h2 className="font-display text-xl font-bold text-white mt-1.5">
              {simulatedAd.kind === "rewarded"
                ? "Simulated Rewarded Video Break"
                : "Simulated Interstitial Ad Break"}
            </h2>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Game loop paused and audio muted during placement{" "}
              <span className="font-mono text-zinc-200">{simulatedAd.placement}</span>.
              Completes in{" "}
              <span className="font-mono tabular-nums text-red-400">
                {simulatedAd.secondsLeft}s
              </span>
              .
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onFinishSimulatedAd(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                {simulatedAd.kind === "rewarded"
                  ? "Complete & Grant Reward"
                  : "Complete Break"}
              </button>
              <button
                type="button"
                onClick={() => onFinishSimulatedAd(false)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                Dismiss Early
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
