import React, { useEffect, useMemo, useRef, useState } from "react";
import { animate, spring as createSpring } from "animejs";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Gift,
  Heart,
  Home,
  MessageSquare,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { Game3DBlueprint, HudSnapshot, PlayMode } from "../engine3d/types";
import type { SimulatedAdState } from "../engine3d/platformSdk";
import { GENRE_META } from "../games3d";
import { getLightingPreset } from "../engine3d/lightingPresets";
import { resolveGameArtwork } from "../studio/showcaseArt";
import { GameIconBadge } from "./GameIconBadge";
import { ConsoleControls } from "./ConsoleControls";

export interface ChallengeTarget {
  targetScore: number;
  challenger: string;
}

interface GameHudProps {
  gameId: string;
  blueprint: Game3DBlueprint;
  source: string;
  authorHandle: string;
  remixedFromTitle?: string;
  feedIndex: number;
  feedTotal: number;
  likesCount: number;
  commentsCount: number;
  liked: boolean;
  hud: HudSnapshot;
  mode: PlayMode;
  paused: boolean;
  drawerOpen: boolean;
  dockCollapsed: boolean;
  simulatedAd: SimulatedAdState | null;
  challengeTarget?: ChallengeTarget | null;
  onStartPlay: () => void;
  onExitToFeed: () => void;
  onTogglePause: () => void;
  onPrevFeedGame: () => void;
  onNextFeedGame: () => void;
  onToggleLike: () => void;
  onContinueRewarded: () => void;
  onResume: () => void;
  onFocusCreatePrompt: () => void;
  onOpenCommunity: () => void;
  onOpenDecalStudio: () => void;
  onOpenShare: () => void;
  onCopyChallengeLink: () => void;
  onFinishSimulatedAd: (granted: boolean) => void;
  onAnalogMove: (x: number, y: number, opts?: { active?: boolean; gyroActive?: boolean }) => void;
  onAnalogLook: (dx: number, dy: number) => void;
  onVirtualAction: (key: "action" | "special", pressed: boolean) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  gameId,
  blueprint,
  source,
  authorHandle,
  remixedFromTitle,
  feedIndex,
  feedTotal,
  likesCount,
  commentsCount,
  liked,
  hud,
  mode,
  paused,
  drawerOpen,
  dockCollapsed,
  simulatedAd,
  challengeTarget,
  onStartPlay,
  onExitToFeed,
  onTogglePause,
  onPrevFeedGame,
  onNextFeedGame,
  onToggleLike,
  onContinueRewarded,
  onResume,
  onFocusCreatePrompt,
  onOpenCommunity,
  onOpenDecalStudio,
  onOpenShare,
  onCopyChallengeLink,
  onFinishSimulatedAd,
  onAnalogMove,
  onAnalogLook,
  onVirtualAction,
}) => {
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  // Show the LIVE 3D world immediately on Start Screen; optional toggle previews full-bleed Cover Art
  const [showCoverPoster, setShowCoverPoster] = useState(false);
  const comboRef = useRef<HTMLSpanElement | null>(null);
  const toastRef = useRef<HTMLDivElement | null>(null);
  const startLockupRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowCoverPoster(false);
  }, [gameId]);

  useEffect(() => {
    if (mode !== "attract" || drawerOpen || !startLockupRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    animate(startLockupRef.current, {
      translateY: [12, 0],
      opacity: [0, 1],
      duration: 200,
      ease: "outQuad",
    });
  }, [gameId, mode, drawerOpen]);

  useEffect(() => {
    if (mode !== "playing" || hud.combo <= 1 || !comboRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    animate(comboRef.current, {
      scale: [1.42, 1],
      ease: createSpring({ stiffness: 360, damping: 16 }),
    });
  }, [hud.combo, mode]);

  useEffect(() => {
    if (mode !== "playing" || !hud.toast || !toastRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    animate(toastRef.current, {
      translateY: [-8, 0],
      opacity: [0, 1],
      ease: createSpring({ stiffness: 320, damping: 20 }),
    });
  }, [hud.toast, mode]);

  const genreLabel = GENRE_META[blueprint.genre]?.label || blueprint.genre;
  const lightingLabel = getLightingPreset(blueprint.lighting).label;
  const artwork = useMemo(
    () => resolveGameArtwork(blueprint, gameId),
    [blueprint, gameId]
  );

  const challengeBeaten =
    challengeTarget && hud.score > challengeTarget.targetScore;

  const handleCopyChallengeClick = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  return (
    <>
      {/* 1. Minimal Solid Top-Left Gameplay HUD (ONLY visible during active gameplay) */}
      {!drawerOpen && mode === "playing" && (
        <div
          className="fixed top-4 left-4 sm:left-6 z-20 select-none max-w-sm pointer-events-none"
          aria-live="polite"
        >
          <div className="pointer-events-auto px-4 py-2.5 rounded-2xl border border-white/12 bg-[#0c0e14]/92 shadow-xl space-y-2">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-3 font-mono tabular-nums">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 mr-1.5">
                    Score
                  </span>
                  <strong className="text-base font-extrabold text-white">
                    {hud.score.toLocaleString()}
                  </strong>
                </div>
                <span className="text-zinc-700">·</span>
                <div className="text-xs text-zinc-400">
                  Best <strong className="text-zinc-200">{hud.best.toLocaleString()}</strong>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={paused ? "Resume Game" : "Pause Game"}
                  title="Pause (P)"
                  className="h-7 w-7 rounded-lg bg-[#161923] hover:bg-zinc-800 border border-white/10 text-zinc-200 hover:text-white inline-flex items-center justify-center cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onStartPlay}
                  aria-label="Restart Run"
                  title="Restart"
                  className="h-7 w-7 rounded-lg bg-[#161923] hover:bg-zinc-800 border border-white/10 text-zinc-200 hover:text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onExitToFeed}
                  aria-label="Exit to Feed"
                  title="Exit to Feed"
                  className="h-7 w-7 rounded-lg bg-[#161923] hover:bg-zinc-800 border border-white/10 text-zinc-200 hover:text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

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
                  <span ref={comboRef} className="inline-block text-red-400 font-bold">
                    x{hud.combo}
                  </span>
                </>
              )}
              {hud.speed !== null && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span>{hud.speed} km/h</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 shrink-0">
                Energy
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-transform duration-100 origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / 100))})`,
                  }}
                />
              </div>
              <span className="text-[10px] font-mono tabular-nums text-zinc-300 w-7 text-right">
                {hud.energy}%
              </span>
            </div>

            {challengeTarget && (
              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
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

          {hud.toast && (
            <div
              ref={toastRef}
              className="mt-2 inline-block px-3.5 py-1.5 rounded-xl border border-red-500/40 bg-[#150e14]/95 text-xs font-semibold text-red-200 shadow-lg"
            >
              {hud.toast}
            </div>
          )}
        </div>
      )}

      {/* 2. Play Store Console-Grade Analog Joystick & Gyroscope Controls during Active Gameplay */}
      {!drawerOpen && mode === "playing" && !paused && (
        <ConsoleControls
          genre={blueprint.genre}
          bottomOffsetClass={dockCollapsed ? "bottom-9" : "bottom-[88px]"}
          onAnalogMove={onAnalogMove}
          onAnalogLook={onAnalogLook}
          onVirtualAction={onVirtualAction}
        />
      )}

      {/* 3. Live 3D Showcase Feed Overlay + Optional Full-Bleed Cover Art Preview + Right Social Rail */}
      {!drawerOpen && mode === "attract" && (
        <section
          aria-label={`${blueprint.title} Showcase`}
          className="fixed inset-x-0 top-[52px] bottom-[74px] z-20 pointer-events-none overflow-hidden"
        >
          {/* Optional Full-Bleed Commercial Cover Art Backdrop (Live 3D Scene is visible by default!) */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              showCoverPoster ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src={artwork.bannerUrl}
              alt={`${blueprint.title} cover key art`}
              draggable={false}
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Measured Bottom Gradient Scrim for Guaranteed Legibility Over Live 3D Scene */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-72"
            style={{
              background:
                "linear-gradient(180deg, rgba(7,8,12,0) 0%, rgba(7,8,12,0.58) 45%, rgba(7,8,12,0.92) 100%)",
            }}
          />

          {/* Top-Left Subtle Cover Poster Preview Toggle */}
          <div className="absolute top-3.5 left-4 sm:left-6 pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCoverPoster((v) => !v)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#0c0e14]/88 hover:bg-[#171b26] border border-white/12 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
            >
              {showCoverPoster ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-red-400" />
                  <span>Live 3D Stage</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-red-400" />
                  <span>Cover Art</span>
                </>
              )}
            </button>

            <span className="h-8 px-2.5 rounded-xl bg-[#0c0e14]/82 border border-white/10 text-[11px] font-mono text-zinc-300 inline-flex items-center">
              #{feedIndex + 1} / {Math.max(1, feedTotal)}
            </span>
          </div>

          {/* Right-Side Sleek Social Feed Action Rail (Iconic Player One Layout) */}
          <aside
            aria-label="World actions"
            className="absolute right-3.5 sm:right-6 bottom-6 flex flex-col items-center gap-2.5 pointer-events-auto"
          >
            <button
              type="button"
              onClick={onPrevFeedGame}
              title="Previous World"
              aria-label="Previous World"
              className="w-11 h-11 rounded-2xl bg-[#0d1018]/90 hover:bg-[#1a1e2a] border border-white/14 text-zinc-200 hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ChevronUp className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Like World"
              className="flex flex-col items-center gap-0.5 cursor-pointer group"
            >
              <span
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-lg transition-colors ${
                  liked
                    ? "bg-red-600/90 border-red-400 text-white"
                    : "bg-[#0d1018]/90 group-hover:bg-[#1a1e2a] border-white/14 text-zinc-100"
                }`}
              >
                <Heart className={`w-5 h-5 ${liked ? "fill-current" : ""}`} />
              </span>
              <span className="text-[11px] font-mono font-semibold text-zinc-200 drop-shadow">
                {likesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCommunity}
              aria-label="Open Community Comments"
              className="flex flex-col items-center gap-0.5 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-2xl bg-[#0d1018]/90 group-hover:bg-[#1a1e2a] border border-white/14 text-zinc-100 flex items-center justify-center shadow-lg">
                <MessageSquare className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-mono font-semibold text-zinc-200 drop-shadow">
                {commentsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenDecalStudio}
              aria-label="Customize Cover Art and Decals"
              className="flex flex-col items-center gap-0.5 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-2xl bg-[#0d1018]/90 group-hover:bg-[#1a1e2a] border border-white/14 text-zinc-100 flex items-center justify-center shadow-lg">
                <Palette className="w-5 h-5 text-red-400" />
              </span>
              <span className="text-[10px] font-semibold text-zinc-300 drop-shadow">Art</span>
            </button>

            <button
              type="button"
              onClick={onOpenShare}
              aria-label="Share or Export World"
              className="flex flex-col items-center gap-0.5 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-2xl bg-[#0d1018]/90 group-hover:bg-[#1a1e2a] border border-white/14 text-zinc-100 flex items-center justify-center shadow-lg">
                <Share2 className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-semibold text-zinc-300 drop-shadow">Share</span>
            </button>

            <button
              type="button"
              onClick={onNextFeedGame}
              title="Next World"
              aria-label="Next World"
              className="w-11 h-11 rounded-2xl bg-[#0d1018]/90 hover:bg-[#1a1e2a] border border-white/14 text-zinc-200 hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </aside>

          {/* Bottom-Left Game Title Lockup + Prominent Play Now CTA */}
          <div className="absolute left-4 sm:left-7 right-20 bottom-6">
            <div ref={startLockupRef} className="pointer-events-auto max-w-xl space-y-3">
              {challengeTarget && (
                <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-[#2a1116]/95 border border-red-500/50 text-xs">
                  <span className="font-bold text-red-200 inline-flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-red-400" />
                    Challenge from @{challengeTarget.challenger}
                  </span>
                  <span className="font-mono font-bold text-white">
                    {challengeTarget.targetScore.toLocaleString()} pts
                  </span>
                </div>
              )}

              <div className="flex items-end gap-3.5">
                <GameIconBadge
                  blueprint={blueprint}
                  gameId={gameId}
                  source={source}
                  size="lg"
                  onClick={onOpenDecalStudio}
                  titleAttr="Customize Cover Artwork & 3D Livery"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-300 font-medium">
                    <button
                      type="button"
                      onClick={onOpenCommunity}
                      className="text-red-400 hover:underline font-bold cursor-pointer"
                    >
                      @{authorHandle}
                    </button>
                    <span className="text-zinc-500">·</span>
                    <span>{genreLabel}</span>
                    <span className="text-zinc-500">·</span>
                    <span>{lightingLabel}</span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.02] mt-1 drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)]">
                    {blueprint.title}
                  </h1>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm sm:text-base text-zinc-100 leading-snug max-w-lg drop-shadow">
                  {blueprint.tagline}
                </p>
                <p className="text-xs text-zinc-300 font-mono">
                  {blueprint.controlsSummary}
                  {remixedFromTitle ? ` · Remixed from ${remixedFromTitle}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-0.5 max-w-sm">
                <button
                  type="button"
                  onClick={onStartPlay}
                  className="flex-1 h-12 inline-flex items-center justify-center gap-2.5 px-7 text-sm sm:text-base font-extrabold text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-2xl shadow-[0_10px_28px_rgba(239,68,68,0.45)] transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{challengeTarget ? "Accept Challenge" : "Play Now"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Paused Modal */}
      {!drawerOpen && mode === "playing" && paused && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto rounded-3xl border border-white/12 bg-[#0d0f16]/96 px-7 py-6 text-center max-w-sm w-full shadow-2xl space-y-4">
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
                onClick={onExitToFeed}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 text-sm font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4 text-red-400" />
                <span>Feed</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Game Over Modal */}
      {!drawerOpen && mode === "gameover" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto rounded-3xl border border-white/12 bg-[#0d0f16]/96 px-7 py-6 text-center max-w-md w-full shadow-2xl">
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
                <span>Next World</span>
              </button>
              <button
                type="button"
                onClick={onFocusCreatePrompt}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-red-400" />
                Create New
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. First-Party Player One SDK Session Break Overlay */}
      {simulatedAd && simulatedAd.active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-[#07070a]/92"
          role="dialog"
          aria-modal="true"
          aria-label="Player One SDK session break"
        >
          <div className="max-w-md w-full rounded-3xl border border-white/14 bg-[#121217] px-7 py-6 text-center shadow-2xl">
            <p className="text-xs text-red-400 font-semibold">
              Player One SDK · Studio Sandbox
            </p>
            <h2 className="font-display text-xl font-bold text-white mt-1.5">
              {simulatedAd.kind === "rewarded"
                ? "Second Wind Continue Break"
                : "Session Intermission Break"}
            </h2>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Game loop paused and audio muted for placement{" "}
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
                  ? "Grant Second Wind"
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
