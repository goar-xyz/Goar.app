import React from "react";
import {
  Gamepad2,
  LayoutGrid,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
import type { PlayMode } from "../engine3d/types";
import type { AppViewMode } from "./TopBar";

export type StudioDrawerTab =
  | "none"
  | "create"
  | "library"
  | "publish"
  | "social"
  | "decal"
  | "avatar";

export interface BuildProgressState {
  active: boolean;
  stepIndex: number;
  statusText: string;
  error: string | null;
}

export interface GameVersionSnapshot {
  id: string;
  label: string;
  source: string;
  createdAt: number;
}

interface BottomDockProps {
  viewMode: AppViewMode;
  activeDrawer: StudioDrawerTab;
  mode: PlayMode;
  isBusy: boolean;
  onSelectPlay: () => void;
  onSelectLounge: () => void;
  onSelectCreate: () => void;
  onSelectHub: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  viewMode,
  activeDrawer,
  mode,
  isBusy,
  onSelectPlay,
  onSelectLounge,
  onSelectCreate,
  onSelectHub,
}) => {
  // Keep gameplay 100% full-screen unobstructed while actively playing a game
  if (viewMode === "games" && mode === "playing" && activeDrawer === "none") {
    return null;
  }

  const isPlayActive = viewMode === "games" && activeDrawer === "none";
  const isLoungeActive = viewMode === "lounge" && activeDrawer === "none";
  const isCreateActive = activeDrawer === "create";
  const isHubActive =
    activeDrawer === "library" ||
    activeDrawer === "social" ||
    activeDrawer === "publish";

  const tabs = [
    {
      id: "play",
      label: "Play",
      icon: Gamepad2,
      active: isPlayActive,
      onClick: onSelectPlay,
    },
    {
      id: "lounge",
      label: "Lounge",
      icon: Users,
      active: isLoungeActive,
      onClick: onSelectLounge,
    },
    {
      id: "create",
      label: isBusy ? "Building" : "Create",
      icon: isBusy ? Loader2 : Sparkles,
      active: isCreateActive,
      onClick: onSelectCreate,
      spin: isBusy,
    },
    {
      id: "hub",
      label: "Hub",
      icon: LayoutGrid,
      active: isHubActive,
      onClick: onSelectHub,
    },
  ];

  return (
    <nav
      aria-label="Main Bottom Navigation"
      className="fixed inset-x-0 bottom-0 h-[74px] z-40 border-t border-white/10"
      style={{ backgroundColor: "rgba(9, 10, 15, 0.96)" }}
    >
      <div className="h-full max-w-xl mx-auto px-3 grid grid-cols-4 items-center gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? "page" : undefined}
              className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                tab.active
                  ? "bg-red-600/18 text-white border border-red-500/45"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent"
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  tab.active ? "text-red-400" : "text-zinc-400"
                } ${tab.spin ? "animate-spin" : ""}`}
              />
              <span className="text-[11px] font-bold tracking-wide">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
