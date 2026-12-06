import React, { useState } from "react";
import {
  Compass,
  Flame,
  Heart,
  History,
  Loader2,
  MessageSquare,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from "lucide-react";
import type { StudioDrawerTab } from "./TopBar";
import type { PlayMode } from "../engine3d/types";

export interface GameVersionSnapshot {
  id: string;
  label: string;
  source: string;
  createdAt: number;
}

interface BottomDockProps {
  activeDrawer: StudioDrawerTab;
  mode: PlayMode;
  isTweaking: boolean;
  tweakError: string | null;
  feedIndex: number;
  feedTotal: number;
  likesCount: number;
  commentsCount: number;
  liked: boolean;
  versionHistory: GameVersionSnapshot[];
  onSelectTab: (tab: StudioDrawerTab) => void;
  onPrevGame: () => void;
  onNextGame: () => void;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onOpenEvents: () => void;
  onShareGame: () => void;
  onSubmitTweak: (instruction: string) => void;
  onRestoreVersion: (snapshot: GameVersionSnapshot) => void;
}

const QUICK_REMIX_CHIPS = [
  "Add a boss wave with shockwaves",
  "Double speed & boost trails",
  "Add low-gravity double jump",
  "Switch to golden-hour sunset",
];

export const BottomDock: React.FC<BottomDockProps> = ({
  activeDrawer,
  mode,
  isTweaking,
  tweakError,
  likesCount,
  commentsCount,
  liked,
  versionHistory,
  onSelectTab,
  onToggleLike,
  onOpenComments,
  onOpenEvents,
  onShareGame,
  onSubmitTweak,
  onRestoreVersion,
}) => {
  const [tweakOpen, setTweakOpen] = useState(false);
  const [tweakText, setTweakText] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tweakText.trim();
    if (!cleaned || isTweaking) return;
    onSubmitTweak(cleaned);
    setTweakText("");
  };

  const handleQuickChip = (prompt: string) => {
    if (isTweaking) return;
    onSubmitTweak(prompt);
  };

  const bottomTabs: Array<{
    id: StudioDrawerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
  }> = [
    { id: "none", label: "Play", icon: Flame, isActive: activeDrawer === "none" },
    { id: "forge", label: "Create", icon: Sparkles, isActive: activeDrawer === "forge" },
    {
      id: "library",
      label: "Explore",
      icon: Compass,
      isActive: activeDrawer === "library",
    },
    {
      id: "social",
      label: "Social",
      icon: MessageSquare,
      isActive: activeDrawer === "social" || activeDrawer === "publish",
    },
  ];

  // Clean right action rail shown on browse/gameover; hidden during active gameplay for 100% touch freedom
  const showRightRail = activeDrawer === "none" && mode !== "playing";

  return (
    <>
      {/* 1. Clean Mobile-First Right Action Rail (Zero Clutter, No Manual Art/Tune) */}
      {showRightRail && (
        <aside
          aria-label="Game Feed Actions"
          className="fixed right-3 sm:right-5 bottom-[96px] z-30 flex flex-col items-center gap-3"
        >
          {/* Like */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Like Game"
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border backdrop-blur-md inline-flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer ${
                liked
                  ? "bg-red-600 border-red-400 text-white"
                  : "bg-[#111117]/85 border-white/15 text-zinc-100 hover:border-red-500/50"
              }`}
            >
              <Heart className={`w-5 h-5 ${liked ? "fill-white text-white" : ""}`} />
            </button>
            <span className="text-[10px] font-mono font-semibold text-zinc-200 drop-shadow">
              {likesCount}
            </span>
          </div>

          {/* Comments & Chat */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenComments}
              aria-label="Comments and Community"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/15 bg-[#111117]/85 backdrop-blur-md hover:border-red-500/50 text-zinc-100 hover:text-white inline-flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <span className="text-[10px] font-mono font-semibold text-zinc-200 drop-shadow">
              {commentsCount}
            </span>
          </div>

          {/* Multiplayer Events & Prizes */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenEvents}
              aria-label="Multiplayer Events and Prizes"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-amber-400/45 bg-amber-500/15 backdrop-blur-md hover:bg-amber-500/25 text-amber-300 hover:text-white inline-flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <Trophy className="w-5 h-5" />
            </button>
            <span className="text-[10px] font-semibold text-amber-200 drop-shadow">
              Events
            </span>
          </div>

          {/* Live AI Remix */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={() => setTweakOpen((o) => !o)}
              aria-label="Live AI Remix"
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border backdrop-blur-md inline-flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer ${
                tweakOpen || isTweaking
                  ? "bg-red-600 border-red-400 text-white"
                  : "bg-[#111117]/85 border-white/15 text-zinc-100 hover:border-red-500/50"
              }`}
            >
              {isTweaking ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Wand2 className="w-5 h-5 text-red-400" />
              )}
            </button>
            <span className="text-[10px] font-semibold text-zinc-200 drop-shadow">
              Remix
            </span>
          </div>

          {/* Share */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={onShareGame}
              aria-label="Share and Social Hub"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/15 bg-[#111117]/85 backdrop-blur-md hover:border-red-500/50 text-zinc-100 hover:text-white inline-flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <span className="text-[10px] font-semibold text-zinc-200 drop-shadow">
              Share
            </span>
          </div>
        </aside>
      )}

      {/* 2. Live AI Remix Sheet */}
      {activeDrawer === "none" && (tweakOpen || isTweaking || tweakError) && (
        <div className="fixed inset-x-0 bottom-[84px] z-40 flex justify-center px-3 sm:px-4 pointer-events-none">
          <div
            className="pointer-events-auto w-full max-w-xl rounded-3xl border border-red-500/45 p-3.5 sm:p-4 shadow-2xl space-y-3 backdrop-blur-xl"
            style={{ backgroundColor: "rgba(15, 13, 18, 0.96)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-red-400">
                Live AI Remix
              </span>
              <div className="flex items-center gap-2">
                {versionHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowHistory((s) => !s)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      showHistory
                        ? "bg-red-600/20 border-red-500 text-red-300"
                        : "bg-zinc-900 border-white/10 text-zinc-300 hover:text-white"
                    }`}
                  >
                    <History className="w-3.5 h-3.5 text-red-400" />
                    Undo ({versionHistory.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTweakOpen(false)}
                  aria-label="Close remix bar"
                  className="w-8 h-8 rounded-xl bg-zinc-900 inline-flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showHistory && versionHistory.length > 0 && (
              <div className="max-h-36 overflow-y-auto studio-scroll rounded-2xl border border-white/10 bg-[#09090d] p-2 space-y-1">
                {versionHistory.map((snap, idx) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-white/5 text-xs"
                  >
                    <span className="text-zinc-200 truncate">
                      <strong className="text-red-400 font-mono mr-2">
                        v{versionHistory.length - idx}
                      </strong>
                      {snap.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(snap)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-red-600 text-xs font-semibold text-white shrink-0 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {QUICK_REMIX_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isTweaking}
                  onClick={() => handleQuickChip(chip)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 hover:border-red-500/40 text-xs text-zinc-200 hover:text-white whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45"
                >
                  + {chip}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={tweakText}
                onChange={(e) => setTweakText(e.target.value)}
                disabled={isTweaking}
                placeholder="Describe what to change…"
                className="flex-1 min-w-0 bg-zinc-900 border border-white/12 focus:border-red-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none"
              />
              <button
                type="submit"
                disabled={isTweaking || !tweakText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isTweaking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="hidden xs:inline">Updating</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Apply</span>
                  </>
                )}
              </button>
            </form>
            {tweakError && (
              <p className="px-1 text-xs text-red-400" role="alert">
                {tweakError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 3. Mobile-First 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-50 h-[74px] border-t border-white/10 px-2.5 sm:px-6 flex items-center justify-center backdrop-blur-xl"
        style={{
          backgroundColor: "rgba(11, 11, 16, 0.94)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <div className="w-full max-w-xl grid grid-cols-4 gap-1.5 sm:gap-3">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`h-[54px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  item.isActive
                    ? "bg-[#1d1216] border border-red-500/50 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.18)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    item.isActive ? "text-red-400" : "text-zinc-400"
                  }`}
                />
                <span
                  className={`text-[11px] sm:text-xs font-semibold tracking-tight whitespace-nowrap ${
                    item.isActive ? "text-red-400" : "text-zinc-400"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
