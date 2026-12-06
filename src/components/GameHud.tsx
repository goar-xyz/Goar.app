import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Eye,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { Game3DBlueprint, HudSnapshot, PlayMode } from "../engine3d/types";
import { GENRE_META } from "../games3d";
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
  challengeTarget?: PlayDropChallengeTarget | null;
  activeEventTitle?: string | null;
  playerGoarTag?: string | null;
  cloudBestScore?: number;
  onStartPlay: () => void;
  onPrevFeedGame: () => void;
  onNextFeedGame: () => void;
  onResume: () => void;
  onOpenForge: () => void;
  onOpenCommunity: () => void;
  onOpenGoarTag?: () => void;
  onCopyChallengeLink: () => void;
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
  challengeTarget,
  activeEventTitle,
  playerGoarTag,
  cloudBestScore = 0,
  onStartPlay,
  onPrevFeedGame,
  onNextFeedGame,
  onResume,
  onOpenForge,
  onOpenCommunity,
  onOpenGoarTag,
  onCopyChallengeLink,
}) => {
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [peekLiveWorld, setPeekLiveWorld] = useState(false);

  const genreLabel =
    blueprint.category || GENRE_META[blueprint.genre]?.label || blueprint.genre;
  const coverUrl = blueprint.decal?.artworkBannerUrl;
  const accent = blueprint.accentColor || "#ef4444";

  const challengeBeaten =
    challengeTarget && hud.score > challengeTarget.targetScore;

  const handleCopyChallengeClick = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  return (
    <>
      {/* 1. Clean Telemetry Pill (Only for non-native-HUD games during gameplay) */}
      {!drawerOpen && mode === "playing" && !blueprint.hasNativeHud && (
        <div
          className="fixed top-[66px] left-3 sm:left-5 z-20 pointer-events-none select-none max-w-[260px] sm:max-w-xs"
          aria-live="polite"
        >
          <div
            className="px-3.5 py-2 rounded-2xl border border-white/10 shadow-xl backdrop-blur-md"
            style={{ backgroundColor: "rgba(11, 11, 15, 0.72)" }}
          >
            <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums text-zinc-200">
              <span>
                <span className="text-zinc-500 mr-1">HP</span>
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
                  <span>{hud.speed}</span>
                </>
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-transform duration-100 origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / 100))})`,
                  }}
                />
              </div>
              <span className="text-[10px] font-mono tabular-nums text-zinc-400 w-7 text-right">
                {hud.energy}%
              </span>
            </div>

            {challengeTarget && (
              <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-red-300 truncate">
                  <Trophy className="w-3 h-3 text-red-400 shrink-0" />
                  {challengeBeaten
                    ? `Beaten @${challengeTarget.challenger}`
                    : `Beat @${challengeTarget.challenger}`}
                </span>
                <span className="font-mono font-bold text-white shrink-0">
                  {challengeTarget.targetScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {hud.toast && (
            <div
              className="mt-2 inline-block px-3.5 py-1.5 rounded-xl border border-red-500/40 text-xs font-semibold text-red-200 shadow-lg backdrop-blur-md"
              style={{ backgroundColor: "rgba(18, 12, 15, 0.9)" }}
            >
              {hud.toast}
            </div>
          )}
        </div>
      )}

      {/* Toast banner for native-HUD flagship games */}
      {!drawerOpen && mode === "playing" && blueprint.hasNativeHud && hud.toast && (
        <div
          className="fixed top-[66px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none"
          aria-live="polite"
        >
          <div
            className="px-4 py-1.5 rounded-full border border-red-500/40 text-xs font-semibold text-red-200 shadow-lg backdrop-blur-md"
            style={{ backgroundColor: "rgba(18, 12, 15, 0.9)" }}
          >
            {hud.toast}
          </div>
        </div>
      )}

      {/* 2. FULL-BLEED NANO BANANA COVER ART + PRESS START ATTRACT SCREEN */}
      {!drawerOpen && mode === "attract" && (
        <div className="fixed inset-0 top-[56px] bottom-[74px] z-[15] overflow-hidden pointer-events-none">
          {/* Full-Bleed Nano Banana Key Art Backdrop (toggleable to peek live 3D/2D world behind) */}
          {coverUrl && !peekLiveWorld && (
            <div className="absolute inset-0 bg-[#07070b]">
              <img
                src={coverUrl}
                alt={`${blueprint.title} Nano Banana cover art`}
                className="w-full h-full object-cover object-center scale-[1.03] transition-opacity duration-500"
              />
              {/* Subtle game-specific atmospheric color tint & cinematic vignette */}
              <div
                className="absolute inset-0 mix-blend-soft-light opacity-35"
                style={{
                  background: `radial-gradient(circle at 50% 30%, ${accent}, transparent 70%)`,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(7,7,11,0.58) 0%, rgba(7,7,11,0.12) 34%, rgba(7,7,11,0.58) 68%, rgba(7,7,11,0.96) 100%)",
                }}
              />
            </div>
          )}

          {/* Subtle gradient over live world when peeking */}
          {(!coverUrl || peekLiveWorld) && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(7,7,11,0.22) 0%, rgba(7,7,11,0.05) 45%, rgba(7,7,11,0.88) 100%)",
              }}
            />
          )}

          {/* Top-Left Live Preview Toggle & Active Event Badge */}
          <div className="absolute top-3 left-3 sm:left-5 flex flex-wrap items-center gap-2 pointer-events-auto">
            {coverUrl && (
              <button
                type="button"
                onClick={() => setPeekLiveWorld((v) => !v)}
                className="h-8 px-3 rounded-full bg-black/55 hover:bg-black/75 border border-white/15 backdrop-blur-md text-[11px] font-bold text-zinc-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {peekLiveWorld ? (
                  <>
                    <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                    <span>Show Cover</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-sky-300" />
                    <span>Live Preview</span>
                  </>
                )}
              </button>
            )}

            {activeEventTitle && (
              <div className="h-8 px-3 rounded-full bg-amber-500/20 border border-amber-400/45 backdrop-blur-md text-[11px] font-bold text-amber-200 inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span className="truncate max-w-[200px]">Event: {activeEventTitle}</span>
              </div>
            )}

            {playerGoarTag && cloudBestScore > 0 && (
              <div className="h-8 px-3 rounded-full bg-sky-500/15 border border-sky-400/35 backdrop-blur-md text-[11px] font-mono font-bold text-sky-200 inline-flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-sky-300" />
                <span>
                  @{playerGoarTag} · Best {cloudBestScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {/* Center-Bottom Hero Box Art Overlay + PRESS START CTA */}
          <div className="absolute inset-x-0 bottom-3.5 sm:bottom-6 px-3.5 sm:px-6 pr-[68px] sm:pr-24 flex justify-start sm:justify-center pointer-events-none">
            <div className="pointer-events-auto w-full max-w-[460px] space-y-3">
              {challengeTarget && (
                <div className="px-3.5 py-2 rounded-2xl bg-red-600/25 border border-red-500/50 backdrop-blur-md flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-red-200 inline-flex items-center gap-1.5 truncate">
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    Beat @{challengeTarget.challenger}
                  </span>
                  <span className="font-mono font-extrabold text-white shrink-0">
                    {challengeTarget.targetScore.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Title + Icon + Genre/Engine Pills */}
              <div className="flex items-end gap-3.5">
                <GameIconBadge
                  blueprint={blueprint}
                  source={source}
                  size="lg"
                />
                <div className="min-w-0 flex-1 pb-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-200/90">
                    <span className="px-2 py-0.5 rounded-full bg-white/12 border border-white/15 font-mono text-[10px] font-extrabold text-white backdrop-blur-sm">
                      #{feedIndex + 1}/{Math.max(1, feedTotal)}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full font-mono text-[10px] font-extrabold uppercase border backdrop-blur-sm"
                      style={{
                        backgroundColor: `${accent}28`,
                        borderColor: `${accent}66`,
                        color: "#ffffff",
                      }}
                    >
                      {(blueprint.engineMode || "3d").toUpperCase()} · {genreLabel}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenCommunity}
                      className="text-red-300 hover:underline font-bold cursor-pointer truncate drop-shadow"
                    >
                      @{authorHandle}
                    </button>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-[1.08] tracking-tight mt-1 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] truncate">
                    {blueprint.title}
                  </h2>

                  <p className="text-xs sm:text-[13px] text-zinc-200/95 mt-1 line-clamp-2 leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                    {blueprint.tagline}
                  </p>

                  {remixedFromTitle && (
                    <p className="text-[11px] text-red-300 mt-0.5 truncate font-semibold">
                      Remix of {remixedFromTitle}
                    </p>
                  )}
                </div>
              </div>

              {/* PRESS START Primary Arcade CTA + Swipe Arrows */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onStartPlay}
                  className="group relative flex-1 h-[54px] inline-flex items-center justify-center gap-2.5 px-6 text-sm sm:text-base font-black uppercase tracking-[0.18em] text-white bg-gradient-to-r from-[#ff1e1e] via-[#f4193a] to-[#e11d5c] hover:brightness-110 rounded-2xl transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer overflow-hidden"
                  style={{
                    boxShadow:
                      "0 10px 32px rgba(244, 25, 58, 0.52), inset 0 1px 0 rgba(255,255,255,0.32)",
                  }}
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <Play className="w-5 h-5 fill-current shrink-0" />
                  <span>{challengeTarget ? "ACCEPT & START" : "PRESS START"}</span>
                </button>

                <button
                  type="button"
                  onClick={onPrevFeedGame}
                  aria-label="Previous Game"
                  className="h-[54px] w-12 rounded-2xl inline-flex items-center justify-center text-zinc-100 hover:text-white bg-black/55 hover:bg-black/75 border border-white/15 backdrop-blur-md transition-colors cursor-pointer shrink-0"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={onNextFeedGame}
                  aria-label="Next Game"
                  className="h-[54px] w-12 rounded-2xl inline-flex items-center justify-center text-red-300 hover:text-white bg-black/55 hover:bg-red-600 border border-white/15 backdrop-blur-md transition-colors cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              {/* Subtle Controls Preview */}
              <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-zinc-300/80">
                <span className="truncate">{blueprint.controlsSummary}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Paused Modal */}
      {!drawerOpen && mode === "playing" && paused && (
        <div className="fixed inset-0 bottom-[74px] z-30 flex items-center justify-center px-4 pointer-events-none">
          <div
            className="pointer-events-auto rounded-3xl border border-white/12 px-6 py-6 text-center max-w-sm w-full shadow-2xl space-y-4 backdrop-blur-xl"
            style={{ backgroundColor: "rgba(14, 14, 19, 0.95)" }}
          >
            <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">{blueprint.controlsSummary}</p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onResume}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onStartPlay}
                  className="h-11 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={onNextFeedGame}
                  className="h-11 inline-flex items-center justify-center gap-1 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <span>Next Game</span>
                  <ChevronDown className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Clean Ad-Free Game Over Modal */}
      {!drawerOpen && mode === "gameover" && (
        <div className="fixed inset-0 bottom-[74px] z-30 flex items-center justify-center px-4 pointer-events-none">
          <div
            className="pointer-events-auto rounded-3xl border border-white/14 px-6 py-6 text-center max-w-sm w-full shadow-2xl backdrop-blur-xl"
            style={{ backgroundColor: "rgba(14, 14, 19, 0.96)" }}
          >
            <p className="text-xs text-red-400 font-semibold">{blueprint.title}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              {challengeBeaten ? "Challenge Beaten!" : "Run Complete"}
            </h2>
            {hud.gameOverReason && (
              <p className="text-xs sm:text-sm text-zinc-300 mt-1.5">{hud.gameOverReason}</p>
            )}

            <div className="mt-4 py-3 border-y border-white/10 grid grid-cols-3 gap-2 font-mono tabular-nums">
              <div>
                <div className="text-[11px] text-zinc-400">Score</div>
                <div className="text-lg font-bold text-red-400 mt-0.5">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">Best</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {hud.best.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">Wave</div>
                <div className="text-lg font-bold text-white mt-0.5">{hud.wave}</div>
              </div>
            </div>

            {playerGoarTag ? (
              <div className="mt-3 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-300 font-semibold inline-flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5" />
                <span>Synced to @{playerGoarTag} Cloud Vault</span>
              </div>
            ) : onOpenGoarTag ? (
              <button
                type="button"
                onClick={onOpenGoarTag}
                className="mt-3 w-full py-1.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-[11px] font-bold text-sky-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Claim GoarTag to Cloud-Save Progress</span>
              </button>
            ) : null}

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={onStartPlay}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                PRESS START AGAIN
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyChallengeClick}
                  className="h-10 inline-flex items-center justify-center gap-1.5 px-3 text-xs font-bold text-red-300 bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 rounded-xl transition-colors cursor-pointer"
                >
                  {copiedChallenge ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-red-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Trophy className="w-3.5 h-3.5 text-red-400" />
                      Challenge
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNextFeedGame}
                  className="h-10 inline-flex items-center justify-center gap-1 px-3 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <span>Next Game</span>
                  <ChevronDown className="w-4 h-4 text-red-400" />
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenForge}
                className="w-full h-10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900/70 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-red-400" />
                Generate New Game
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
