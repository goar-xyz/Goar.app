import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Heart,
  History,
  LayoutGrid,
  Loader2,
  MessageSquare,
  RotateCcw,
  Share2,
  Shield,
  Sliders,
  Sparkles,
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
  inspectorOpen: boolean;
  isTweaking: boolean;
  tweakError: string | null;
  feedIndex: number;
  feedTotal: number;
  likesCount: number;
  commentsCount: number;
  liked: boolean;
  versionHistory: GameVersionSnapshot[];
  onSelectTab: (tab: StudioDrawerTab) => void;
  onToggleInspector: () => void;
  onPrevGame: () => void;
  onNextGame: () => void;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onShareGame: () => void;
  onSubmitTweak: (instruction: string) => void;
  onRestoreVersion: (snapshot: GameVersionSnapshot) => void;
}

const PLAYDROP_QUICK_CHIPS = [
  "Add a crimson boss wave with shockwaves",
  "Double collectible shards & boost speed",
  "Add low-gravity double-jump & dash",
  "Turn sky into deep orbital crimson",
];

export const BottomDock: React.FC<BottomDockProps> = ({
  activeDrawer,
  mode,
  inspectorOpen,
  isTweaking,
  tweakError,
  likesCount,
  commentsCount,
  liked,
  versionHistory,
  onSelectTab,
  onToggleInspector,
  onPrevGame,
  onNextGame,
  onToggleLike,
  onOpenComments,
  onShareGame,
  onSubmitTweak,
  onRestoreVersion,
}) => {
  const [tweakOpen, setTweakOpen] = useState(false);
  const [tweakText, setTweakText] = useState("");
  const [justShared, setJustShared] = useState(false);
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

  const handleShareClick = () => {
    onShareGame();
    setJustShared(true);
    setTimeout(() => setJustShared(false), 1800);
  };

  const bottomTabs: Array<{
    id: StudioDrawerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
  }> = [
    { id: "none", label: "For You", icon: Flame, isActive: activeDrawer === "none" },
    { id: "forge", label: "Generate", icon: Sparkles, isActive: activeDrawer === "forge" },
    {
      id: "library",
      label: "My Apps",
      icon: LayoutGrid,
      isActive: activeDrawer === "library" || activeDrawer === "publish",
    },
    { id: "social", label: "Discover", icon: Compass, isActive: activeDrawer === "social" },
  ];

  // Show the TikTok Right Action Rail on the Feed when in attract/gameover mode (or when remix sheet is open)
  // During active gameplay ("playing"), hide the rail so the user has 100% unobstructed touch & viewport space!
  const showRightRail = activeDrawer === "none" && !inspectorOpen && mode !== "playing";

  return (
    <>
      {/* 1. Spacious TikTok-Style Right Action Rail (48px Circular Touch Targets) */}
      {showRightRail && (
        <aside
          aria-label="TikTok Game Feed Actions"
          className="fixed right-3.5 sm:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-3.5"
        >
          {/* Prev Game Button */}
          <button
            type="button"
            onClick={onPrevGame}
            title="Previous Game"
            className="w-12 h-12 rounded-full border border-white/15 bg-[#111117]/95 hover:border-red-500/60 hover:bg-zinc-800 text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
          >
            <ChevronUp className="w-6 h-6" />
          </button>

          {/* Next Game Button */}
          <button
            type="button"
            onClick={onNextGame}
            title="Next Game"
            className="w-12 h-12 rounded-full border border-red-500/50 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          {/* Like Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onToggleLike}
              title="Like Game"
              className={`w-12 h-12 rounded-full border inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer ${
                liked
                  ? "bg-red-600 border-red-400 text-white"
                  : "bg-[#111117]/95 border-white/15 text-zinc-200 hover:border-red-500/50"
              }`}
            >
              <Heart className={`w-5 h-5 ${liked ? "fill-white text-white" : ""}`} />
            </button>
            <span className="text-xs font-mono font-semibold text-zinc-200 drop-shadow">
              {likesCount}
            </span>
          </div>

          {/* Comments Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onOpenComments}
              title="Comments & Feed"
              className="w-12 h-12 rounded-full border border-white/15 bg-[#111117]/95 hover:border-red-500/50 text-zinc-200 hover:text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <span className="text-xs font-mono font-semibold text-zinc-200 drop-shadow">
              {commentsCount}
            </span>
          </div>

          {/* AI Remix Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => setTweakOpen((o) => !o)}
              title="Live AI Remix"
              className={`w-12 h-12 rounded-full border inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer ${
                tweakOpen || isTweaking
                  ? "bg-red-600 border-red-400 text-white"
                  : "bg-[#111117]/95 border-white/15 text-zinc-200 hover:border-red-500/50"
              }`}
            >
              {isTweaking ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Wand2 className="w-5 h-5 text-red-400" />
              )}
            </button>
            <span className="text-[11px] font-semibold text-zinc-200 drop-shadow">
              Remix
            </span>
          </div>

          {/* No-Code Tune Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onToggleInspector}
              title="No-Code Physics & Rule Blocks"
              className="w-12 h-12 rounded-full border border-white/15 bg-[#111117]/95 hover:border-red-500/50 text-zinc-200 hover:text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-red-400" />
            </button>
            <span className="text-[11px] font-semibold text-zinc-200 drop-shadow">
              Tune
            </span>
          </div>

          {/* Icon & 3D Game Decal Studio Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectTab("decal")}
              title="Design App Icon & 3D World Decals"
              className="w-12 h-12 rounded-full border border-white/15 bg-[#111117]/95 hover:border-red-500/50 text-zinc-200 hover:text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
            >
              <Shield className="w-5 h-5 text-red-400" />
            </button>
            <span className="text-[11px] font-semibold text-zinc-200 drop-shadow">
              Decal
            </span>
          </div>

          {/* Share / PlayDrop Link Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleShareClick}
              title="Copy PlayDrop Link"
              className="w-12 h-12 rounded-full border border-white/15 bg-[#111117]/95 hover:border-red-500/50 text-zinc-200 hover:text-white inline-flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
            >
              {justShared ? (
                <Check className="w-5 h-5 text-red-400" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </button>
            <span className="text-[11px] font-semibold text-zinc-200 drop-shadow">
              {justShared ? "Copied" : "Share"}
            </span>
          </div>
        </aside>
      )}

      {/* 2. PlayDrop Conversational AI Studio & Version Snapshots Sheet */}
      {activeDrawer === "none" && (tweakOpen || isTweaking || tweakError) && (
        <div className="fixed inset-x-0 bottom-[88px] z-40 flex justify-center px-4 pointer-events-none">
          <div
            className="pointer-events-auto w-full max-w-xl rounded-3xl border border-red-500/50 p-4 shadow-2xl space-y-3"
            style={{ backgroundColor: "rgba(15, 13, 18, 0.97)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-red-400">
                  PlayDrop AI Live Remix
                </span>
              </div>
              <div className="flex items-center gap-2">
                {versionHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowHistory((s) => !s)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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
              <div className="max-h-36 overflow-y-auto studio-scroll rounded-2xl border border-white/10 bg-[#09090d] p-2.5 space-y-1.5">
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
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-zinc-800 hover:bg-red-600 text-xs font-semibold text-white shrink-0 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {PLAYDROP_QUICK_CHIPS.map((chip) => (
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
                placeholder="Tell AI what to change (e.g. add boss turret, 2x speed, crimson fog)…"
                className="flex-1 min-w-0 bg-zinc-900 border border-white/12 focus:border-red-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none"
              />
              <button
                type="submit"
                disabled={isTweaking || !tweakText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isTweaking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    Apply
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

      {/* 3. Spacious 4-Tab Mobile-First Bottom Navigation Bar */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-50 h-[76px] border-t border-white/10 px-3 sm:px-6 flex items-center justify-center"
        style={{ backgroundColor: "#0b0b10" }}
      >
        <div className="w-full max-w-xl grid grid-cols-4 gap-2 sm:gap-3">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`h-[56px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  item.isActive
                    ? "bg-[#1d1216] border border-red-500/50 text-red-400 shadow-[0_0_22px_rgba(239,68,68,0.2)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    item.isActive ? "text-red-400" : "text-zinc-400"
                  }`}
                />
                <span
                  className={`text-xs font-semibold tracking-tight whitespace-nowrap ${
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
