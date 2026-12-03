import React from "react";
import {
  Camera,
  LogIn,
  Palette,
  Sliders,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CameraMode, PlayMode } from "../engine3d/types";
import type { CreatorProfile } from "../studio/socialFeed";

export type AppViewMode = "games" | "lounge";

interface TopBarProps {
  viewMode: AppViewMode;
  playMode: PlayMode;
  activeTitle: string;
  cameraMode: CameraMode;
  muted: boolean;
  inspectorOpen: boolean;
  currentUser: CreatorProfile | null;
  onOpenAvatarStudio: () => void;
  onOpenDecalStudio: () => void;
  onToggleInspector: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onSignIn: () => void;
  onOpenSocial: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewMode,
  playMode,
  activeTitle,
  cameraMode,
  muted,
  inspectorOpen,
  currentUser,
  onOpenAvatarStudio,
  onOpenDecalStudio,
  onToggleInspector,
  onCycleCamera,
  onToggleMute,
  onSignIn,
  onOpenSocial,
}) => {
  // Keep gameplay 100% clean & unobstructed while actively playing a game
  if (viewMode === "games" && playMode === "playing") {
    return null;
  }

  return (
    <header
      className="fixed top-0 inset-x-0 h-[52px] z-40 px-3 sm:px-5 flex items-center justify-between gap-2 border-b border-white/10"
      style={{ backgroundColor: "rgba(9, 10, 15, 0.94)" }}
    >
      {/* Left: Player One Brand + Active Context Label */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="inline-flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.7)]" />
          <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white">
            PLAYER ONE
          </span>
        </div>
        <span className="hidden sm:inline text-zinc-600">·</span>
        <span className="hidden sm:inline text-xs font-semibold text-zinc-300 truncate max-w-[200px]">
          {viewMode === "lounge" ? "3D Social Lounge" : activeTitle}
        </span>
      </div>

      {/* Right: Clear Quick Actions (Art, Tune, Camera, Audio, Avatar, Profile) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {viewMode === "games" && (
          <>
            <button
              type="button"
              onClick={onOpenDecalStudio}
              title="Art & Cover Studio"
              className="h-8 px-2.5 rounded-xl bg-[#151822] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden md:inline">Art</span>
            </button>

            <button
              type="button"
              onClick={onToggleInspector}
              title="Live World Tuning"
              className={`h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                inspectorOpen
                  ? "bg-red-600/20 border-red-500/60 text-red-200"
                  : "bg-[#151822] hover:bg-zinc-800 border-white/10 text-zinc-200 hover:text-white"
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden md:inline">Tune</span>
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              title={`Camera: ${cameraMode}`}
              className="h-8 px-2.5 rounded-xl bg-[#151822] hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden lg:inline capitalize">{cameraMode}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute Audio" : "Mute Audio"}
          title={muted ? "Unmute Audio" : "Mute Audio"}
          className="h-8 w-8 rounded-xl bg-[#151822] hover:bg-zinc-800 border border-white/10 text-zinc-200 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-red-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAvatarStudio}
          title="3D Avatar Studio"
          className="h-8 px-2.5 rounded-xl bg-[#151822] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <User className="w-3.5 h-3.5 text-red-400" />
          <span className="hidden sm:inline">Avatar</span>
        </button>

        {currentUser ? (
          <button
            type="button"
            onClick={onOpenSocial}
            className="h-8 pl-1.5 pr-2.5 rounded-xl bg-[#151822] hover:bg-zinc-800 border border-white/12 inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer"
          >
            <span
              className="w-5 h-5 rounded-lg inline-flex items-center justify-center text-[10px] font-extrabold text-zinc-950"
              style={{ backgroundColor: currentUser.avatarColor || "#ef4444" }}
            >
              {(currentUser.displayName || "P")[0].toUpperCase()}
            </span>
            <span className="hidden sm:inline max-w-[96px] truncate">
              @{currentUser.handle}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="h-8 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
