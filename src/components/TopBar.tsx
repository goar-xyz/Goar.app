import React from "react";
import {
  AtSign,
  Camera,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  LogIn,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CameraMode, PlayMode } from "../engine3d/types";
import type { CreatorProfile } from "../studio/socialFeed";

export type StudioDrawerTab =
  | "none"
  | "forge"
  | "social"
  | "library"
  | "code"
  | "publish"
  | "decal";

interface TopBarProps {
  activeDrawer: StudioDrawerTab;
  gameTitle: string;
  authorHandle: string;
  score: number;
  best: number;
  mode: PlayMode;
  paused: boolean;
  muted: boolean;
  cameraMode: CameraMode;
  feedIndex: number;
  feedTotal: number;
  currentUser: CreatorProfile | null;
  onSelectTab: (tab: StudioDrawerTab) => void;
  onOpenGoarTag: () => void;
  onPrevGame: () => void;
  onNextGame: () => void;
  onStartOrTogglePause: () => void;
  onRestart: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeDrawer,
  gameTitle,
  score,
  best,
  mode,
  paused,
  muted,
  cameraMode,
  feedIndex,
  feedTotal,
  currentUser,
  onSelectTab,
  onOpenGoarTag,
  onPrevGame,
  onNextGame,
  onStartOrTogglePause,
  onRestart,
  onCycleCamera,
  onToggleMute,
}) => {
  const cameraLabel =
    cameraMode === "follow" ? "Follow" : cameraMode === "wide" ? "Wide" : "Close";

  const screenTitle =
    activeDrawer === "library"
      ? "Explore Games"
      : activeDrawer === "social" || activeDrawer === "publish"
      ? "Social & Share"
      : activeDrawer === "forge"
      ? "Create Game"
      : activeDrawer === "decal"
      ? "Cover Art Studio"
      : null;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-2 px-3 sm:px-6 h-14 border-b border-white/[0.08] backdrop-blur-xl"
      style={{ backgroundColor: "rgba(9, 9, 13, 0.9)" }}
    >
      {/* Left: Crisp goar.app Brand + Quick Feed Stepper (when on Play tab) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => onSelectTab("none")}
          className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff2233] to-[#b91038] text-white shadow-[0_0_18px_rgba(239,68,68,0.42)] group-hover:scale-105 transition-transform">
            <Gamepad2 className="w-4 h-4" />
          </span>
          <span className="tracking-tight">
            goar<span className="text-red-500">.app</span>
          </span>
        </button>

        {activeDrawer === "none" && (
          <div className="hidden sm:flex items-center gap-0.5 ml-1 p-0.5 rounded-xl bg-white/[0.05] border border-white/[0.09]">
            <button
              type="button"
              onClick={onPrevGame}
              title="Previous Game"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-zinc-300 select-none">
              {feedIndex + 1}/{Math.max(1, feedTotal)}
            </span>
            <button
              type="button"
              onClick={onNextGame}
              title="Next Game"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-red-400 hover:text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Center: Screen Context Title OR Live Score / Active Game */}
      <div className="flex items-center justify-center min-w-0 flex-1 px-2">
        {screenTitle ? (
          <span className="text-xs sm:text-sm font-display font-bold text-zinc-100 tracking-tight truncate">
            {screenTitle}
          </span>
        ) : mode !== "attract" ? (
          <div className="flex items-center gap-2.5 sm:gap-3 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs sm:text-sm font-mono tabular-nums">
            <span>
              <span className="text-zinc-500 mr-1">SCORE</span>
              <strong className="text-red-400 font-bold">{score.toLocaleString()}</strong>
            </span>
            <span className="text-zinc-700 hidden xs:inline">·</span>
            <span className="hidden xs:inline">
              <span className="text-zinc-500 mr-1">BEST</span>
              <span className="text-zinc-100 font-semibold">{best.toLocaleString()}</span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-display font-bold text-zinc-100 truncate">
              {gameTitle}
            </span>
            <span className="sm:hidden px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono tabular-nums text-zinc-400 shrink-0">
              {feedIndex + 1}/{Math.max(1, feedTotal)}
            </span>
          </div>
        )}
      </div>

      {/* Right: Proportional Contextual Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {activeDrawer === "none" && mode === "playing" && (
          <>
            <button
              type="button"
              onClick={onStartOrTogglePause}
              title={paused ? "Resume game" : "Pause game"}
              className="h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors cursor-pointer"
            >
              {paused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              title="Restart run"
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}

        {activeDrawer === "none" && (
          <button
            type="button"
            onClick={onCycleCamera}
            title={`Camera: ${cameraLabel}`}
            className="h-9 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4 text-red-400" />
            <span className="hidden md:inline">{cameraLabel}</span>
          </button>
        )}

        {/* GoarTag Identity & Cloud Save Passport Pill */}
        <button
          type="button"
          onClick={onOpenGoarTag}
          title={
            currentUser
              ? `GoarTag @${currentUser.goarTag} · Cloud Saves`
              : "Sign in to claim your GoarTag & save gameplay"
          }
          className={`h-9 px-2.5 sm:px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border transition-colors cursor-pointer ${
            currentUser
              ? "bg-white/[0.06] hover:bg-white/[0.12] border-white/12 text-white"
              : "bg-red-600/20 hover:bg-red-600/35 border-red-500/45 text-red-200 hover:text-white"
          }`}
        >
          {currentUser ? (
            <>
              <span
                className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-black text-white shrink-0"
                style={{ backgroundColor: currentUser.avatarColor || "#ef4444" }}
              >
                {currentUser.displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[92px] sm:max-w-[120px] truncate font-mono text-[11px]">
                @{currentUser.goarTag}
              </span>
              {!currentUser.goarTagClaimed && (
                <span
                  className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                  title="Claim custom GoarTag"
                />
              )}
            </>
          ) : (
            <>
              <AtSign className="w-3.5 h-3.5 text-red-400 sm:hidden" />
              <LogIn className="w-3.5 h-3.5 text-red-400 hidden sm:inline" />
              <span>GoarTag</span>
            </>
          )}
        </button>

        {/* GoarTag Identity & Cloud Save Passport Pill */}
        <button
          type="button"
          onClick={onOpenGoarTag}
          title={
            currentUser
              ? `GoarTag @${currentUser.goarTag} · Cloud Saves`
              : "Sign in to claim your GoarTag & save gameplay"
          }
          className={`h-9 px-2.5 sm:px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border transition-colors cursor-pointer ${
            currentUser
              ? "bg-white/[0.06] hover:bg-white/[0.12] border-white/12 text-white"
              : "bg-red-600/20 hover:bg-red-600/35 border-red-500/45 text-red-200 hover:text-white"
          }`}
        >
          {currentUser ? (
            <>
              <span
                className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-black text-white shrink-0"
                style={{ backgroundColor: currentUser.avatarColor || "#ef4444" }}
              >
                {currentUser.displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[92px] sm:max-w-[120px] truncate font-mono text-[11px]">
                @{currentUser.goarTag}
              </span>
              {!currentUser.goarTagClaimed && (
                <span
                  className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                  title="Claim custom GoarTag"
                />
              )}
            </>
          ) : (
            <>
              <AtSign className="w-3.5 h-3.5 text-red-400 sm:hidden" />
              <LogIn className="w-3.5 h-3.5 text-red-400 hidden sm:inline" />
              <span>GoarTag</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? "Unmute audio" : "Mute audio"}
          className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-red-400" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
};
