import React from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Code2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CameraMode, PlayMode } from "../engine3d/types";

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
  onSelectTab: (tab: StudioDrawerTab) => void;
  onPrevGame: () => void;
  onNextGame: () => void;
  onStartOrTogglePause: () => void;
  onRestart: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeDrawer,
  score,
  best,
  mode,
  paused,
  muted,
  cameraMode,
  feedIndex,
  feedTotal,
  onSelectTab,
  onPrevGame,
  onNextGame,
  onStartOrTogglePause,
  onRestart,
  onCycleCamera,
  onToggleMute,
}) => {
  const cameraLabel =
    cameraMode === "follow" ? "Follow" : cameraMode === "wide" ? "Wide" : "Close";

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between gap-2 px-4 sm:px-6 h-14 border-b border-white/10"
      style={{ backgroundColor: "rgba(9, 9, 13, 0.94)" }}
    >
      {/* Left: Brand + Quick Feed Prev/Next Switcher */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => onSelectTab("none")}
          className="inline-flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-red-400 transition-colors"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-red-600 text-xs font-black text-white tracking-tighter shadow-[0_0_14px_rgba(239,68,68,0.4)]">
            P1
          </span>
          <span className="hidden xs:inline">Player One</span>
        </button>

        {/* Clean Feed Prev / Next Switcher right in the header for effortless browsing */}
        <div className="flex items-center gap-0.5 ml-1 p-0.5 rounded-xl bg-zinc-900 border border-white/10">
          <button
            type="button"
            onClick={onPrevGame}
            title="Previous Game (Up)"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <span className="px-2 text-xs font-mono tabular-nums text-zinc-300 select-none">
            {feedIndex + 1}/{Math.max(1, feedTotal)}
          </span>
          <button
            type="button"
            onClick={onNextGame}
            title="Next Game (Down)"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-red-400 hover:text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Live Score & Best Readout */}
      <div className="flex items-center gap-3 text-xs sm:text-sm font-mono tabular-nums">
        <span>
          <span className="text-zinc-500 mr-1.5">SCORE</span>
          <strong className="text-red-400 font-bold">{score.toLocaleString()}</strong>
        </span>
        <span className="text-zinc-700">·</span>
        <span className="hidden sm:inline">
          <span className="text-zinc-500 mr-1.5">BEST</span>
          <span className="text-zinc-100 font-semibold">{best.toLocaleString()}</span>
        </span>
      </div>

      {/* Right: Streamlined Play/Pause, Restart, Camera, Code & Audio Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {mode === "playing" && (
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
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onCycleCamera}
          title={`Camera angle: ${cameraLabel}`}
          className="hidden md:inline-flex h-9 px-3 items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-red-400" />
          <span>{cameraLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab(activeDrawer === "code" ? "none" : "code")}
          title="Inspect 3D Code"
          className={`w-9 h-9 rounded-xl inline-flex items-center justify-center border transition-colors cursor-pointer ${
            activeDrawer === "code"
              ? "text-white bg-red-600 border-red-500"
              : "text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border-white/10"
          }`}
        >
          <Code2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? "Unmute audio" : "Mute audio"}
          className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 transition-colors cursor-pointer"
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
