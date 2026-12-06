import React, { useRef, useState } from "react";
import {
  Box,
  Cpu,
  History,
  Layers,
  Loader2,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type { Game3DBlueprint } from "../engine3d/types";
import type { GameVersionSnapshot } from "./BottomDock";
import { GameIconBadge } from "./GameIconBadge";

export interface BuildProgressState {
  active: boolean;
  stepIndex: number;
  statusText: string;
  error: string | null;
}

export type CreateEngineMode = "auto" | "3d" | "2d";

interface CreateDrawerProps {
  open: boolean;
  activeGameTitle: string;
  activeBlueprint: Game3DBlueprint;
  activeSource: string;
  promptMode: "create" | "remix";
  promptDraft: string;
  engineMode: CreateEngineMode;
  buildProgress: BuildProgressState;
  isTweaking: boolean;
  tweakError: string | null;
  versionHistory: GameVersionSnapshot[];
  onChangePromptMode: (next: "create" | "remix") => void;
  onChangePromptDraft: (val: string) => void;
  onChangeEngineMode: (next: CreateEngineMode) => void;
  onSubmitCreate: (prompt: string, engineMode: CreateEngineMode) => void;
  onCancelBuild: () => void;
  onSubmitRemix: (instruction: string) => void;
  onDismissError: () => void;
  onRestoreVersion: (snapshot: GameVersionSnapshot) => void;
}

interface EngineMethodPreset {
  id: string;
  label: string;
  engine: CreateEngineMode;
  prompt: string;
}

const PROCEDURAL_ENGINE_METHODS: EngineMethodPreset[] = [
  {
    id: "tactical-fps",
    label: "Tactical FPS",
    engine: "3d",
    prompt:
      "3D tactical first-person shooter in a sunlit industrial warehouse with tactical cover, ADS iron sights, muzzle flash, headshots, enemy squad AI, and live radar",
  },
  {
    id: "midnight-highway",
    label: "Midnight Highway",
    engine: "3d",
    prompt:
      "3D rain-slicked midnight Tokyo expressway supercar racer with wet asphalt reflections, neon guardrails, dense traffic weaving, and nitro boost bloom",
  },
  {
    id: "coastal-city-drive",
    label: "Coastal City Drive",
    engine: "3d",
    prompt:
      "Golden-hour Miami coastal supercar drive along sunlit ocean cliffs with palm trees, reflections, glowing drift checkpoints, and atmospheric sunset haze",
  },
  {
    id: "bay-boat-run",
    label: "Bay Boat Run",
    engine: "3d",
    prompt:
      "3D sunlit Mediterranean bay hydrofoil boat racer with custom GLSL Gerstner ocean waves, rocky cliffs, floating buoys, and foaming wake trails",
  },
  {
    id: "sky-armada",
    label: "Sky Armada",
    engine: "3d",
    prompt:
      "3D high-altitude supersonic jet dogfight above volumetric clouds with lock-on missiles, barrel rolls, afterburner contrails, and carrier armada bosses",
  },
  {
    id: "cyber-slasher",
    label: "2D Cyber Slasher",
    engine: "2d",
    prompt:
      "2D neon cyberpunk katana arena slasher with instant dash-cut slow-mo, bullet parries, hit-stop sparks, combo chains, and boss phases",
  },
  {
    id: "bullet-heaven",
    label: "2D Bullet Heaven",
    engine: "2d",
    prompt:
      "2D neon survivors bullet-heaven arena with auto-firing plasma, orbiting energy blades, chain lightning, magnetic XP gems, and massive wave bosses",
  },
  {
    id: "sky-parkour",
    label: "3D Sky Parkour",
    engine: "3d",
    prompt:
      "3D sunlit cloud-city sky parkour runner with coyote-time double jump, air-dash boost pads, moving skybridges, collectible rings, and flowing scarf",
  },
  {
    id: "apex-coaster",
    label: "360° Coaster",
    engine: "3d",
    prompt:
      "3D 360-degree neon warp tube coaster runner with wall-orbit steering, HDR bloom gates, energy boost orbs, and supersonic FOV warp kick",
  },
];

const SURPRISE_PROMPTS: Array<{ engine: CreateEngineMode; prompt: string }> = [
  {
    engine: "3d",
    prompt:
      "3D cyberpunk hover racer tearing through an elevated rain-soaked megacity canyon with neon drift gates, volumetric fog, and plasma boost",
  },
  {
    engine: "2d",
    prompt:
      "2D Phaser synthwave boss-rush action platformer with wall-jumps, dash parry, slow-motion finishers, and crunchy pixel particle explosions",
  },
  {
    engine: "3d",
    prompt:
      "3D sunlit alpine canyon wingsuit & jetpack flight slalom through rock arches, waterfalls, and thermal updraft rings",
  },
  {
    engine: "2d",
    prompt:
      "2D Matter.js neon physics hill-climb dune buggy with bouncy suspension springs, backflip boost, and glowing canyon ramps",
  },
  {
    engine: "3d",
    prompt:
      "3D orbital mech arena shooter inside a zero-gravity glass dome with jump-jets, railgun trails, destructible cover, and boss drones",
  },
];

const ENGINE_OPTIONS: Array<{
  id: CreateEngineMode;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "3d", label: "3D WebGL", short: "3D WebGL", icon: Box },
  { id: "2d", label: "2D Arcade", short: "2D Arcade", icon: Layers },
  { id: "auto", label: "Auto Best", short: "Auto Best", icon: Cpu },
];

const PROGRESS_STAGES = [
  "Blueprint",
  "Coding",
  "Verify",
  "Nano Art",
];

export const CreateDrawer: React.FC<CreateDrawerProps> = ({
  open,
  activeGameTitle,
  activeBlueprint,
  activeSource,
  promptMode,
  promptDraft,
  engineMode,
  buildProgress,
  isTweaking,
  tweakError,
  versionHistory,
  onChangePromptMode,
  onChangePromptDraft,
  onChangeEngineMode,
  onSubmitCreate,
  onCancelBuild,
  onSubmitRemix,
  onDismissError,
  onRestoreVersion,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [selectedPresetLabel, setSelectedPresetLabel] = useState<string | null>(null);
  const [showEnginePicker, setShowEnginePicker] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (!open) return null;

  const isBusy = buildProgress.active || isTweaking;
  const activeError = buildProgress.error || tweakError;

  const activeEngineMeta =
    ENGINE_OPTIONS.find((e) => e.id === engineMode) || ENGINE_OPTIONS[0];
  const ActiveEngineIcon = activeEngineMeta.icon;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptDraft.trim();
    if (!cleaned || isBusy) return;
    if (promptMode === "create") {
      onSubmitCreate(cleaned, engineMode);
    } else {
      onSubmitRemix(cleaned);
    }
    onChangePromptDraft("");
  };

  const handleSurprise = () => {
    if (isBusy) return;
    const pick =
      SURPRISE_PROMPTS[Math.floor(Math.random() * SURPRISE_PROMPTS.length)];
    onChangePromptMode("create");
    onChangeEngineMode(pick.engine);
    setSelectedPresetLabel(null);
    onChangePromptDraft(pick.prompt);
    textareaRef.current?.focus();
  };

  const handleSelectMethod = (method: EngineMethodPreset) => {
    if (isBusy) return;
    onChangePromptMode("create");
    onChangeEngineMode(method.engine);
    setSelectedPresetLabel(method.label);
    onChangePromptDraft(method.prompt);
    textareaRef.current?.focus();
  };

  const handleBuildFromScratch = () => {
    if (isBusy) return;
    onChangePromptMode("create");
    setSelectedPresetLabel(null);
    onChangePromptDraft("");
    textareaRef.current?.focus();
  };

  const headlineTop =
    promptMode === "remix"
      ? "How should we remix"
      : engineMode === "2d"
      ? "What 2D game"
      : engineMode === "auto"
      ? "What flagship game"
      : "What 3D game";

  const headlineBottom =
    promptMode === "remix" ? `${activeGameTitle}?` : "should we build?";

  return (
    <section
      aria-label="Create Flagship Game"
      className="fixed inset-0 top-14 bottom-[74px] z-40 flex flex-col overflow-hidden"
      style={{
        backgroundColor: "#070709",
        backgroundImage:
          "radial-gradient(circle at 50% 42%, rgba(196, 22, 44, 0.24) 0%, rgba(112, 12, 26, 0.09) 38%, rgba(7, 7, 9, 0) 70%)",
      }}
    >
      {/* Centered Proportional Studio Column */}
      <div className="flex-1 overflow-y-auto studio-scroll flex flex-col items-center justify-center px-4 sm:px-6 py-6">
        <div className="w-full max-w-[540px] space-y-5">
          {/* Hero Badge + Eyebrow + Bold 2-Line Headline */}
          <div className="flex items-center gap-4">
            <div className="shrink-0">
              <GameIconBadge
                blueprint={activeBlueprint}
                source={activeSource}
                size="lg"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-tight text-red-400/95 truncate">
                goar.app · Auto-Art 3D &amp; 2D Engine
              </p>
              <h1 className="font-display text-[24px] sm:text-[28px] font-extrabold text-white leading-[1.12] tracking-tight mt-0.5">
                <span className="block">{headlineTop}</span>
                <span className="block truncate">{headlineBottom}</span>
              </h1>
            </div>
          </div>

          {/* Live Progress Banner */}
          {isBusy && (
            <div className="rounded-2xl border border-red-500/40 bg-[#140d12]/95 p-3.5 space-y-2.5 shadow-[0_0_28px_rgba(239,68,68,0.16)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Loader2 className="w-4 h-4 text-red-400 animate-spin shrink-0" />
                  <span className="text-xs font-semibold text-white truncate">
                    {isTweaking
                      ? `Remixing ${activeGameTitle}…`
                      : buildProgress.statusText || "Coding your flagship game…"}
                  </span>
                </div>
                {buildProgress.active && (
                  <button
                    type="button"
                    onClick={onCancelBuild}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {buildProgress.active && (
                <div className="grid grid-cols-4 gap-1.5">
                  {PROGRESS_STAGES.map((stage, i) => (
                    <div key={stage} className="space-y-1">
                      <div
                        className={`h-1 rounded-full transition-colors ${
                          i <= buildProgress.stepIndex ? "bg-red-500" : "bg-zinc-800"
                        }`}
                      />
                      <div
                        className={`text-[10px] font-semibold truncate ${
                          i === buildProgress.stepIndex
                            ? "text-red-300"
                            : i < buildProgress.stepIndex
                            ? "text-zinc-300"
                            : "text-zinc-500"
                        }`}
                      >
                        {stage}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {activeError && !isBusy && (
            <div
              role="alert"
              className="rounded-2xl border border-red-500/40 bg-[#1c0f14] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-red-200"
            >
              <span className="leading-snug">{activeError}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="text-red-300 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Glowing Crimson-Bordered Prompt Card */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div
              className="rounded-[22px] border border-red-500/35 bg-[#111116]/95 overflow-hidden transition-colors focus-within:border-red-500/65"
              style={{
                boxShadow:
                  "0 0 42px rgba(220, 38, 38, 0.14), inset 0 1px 0 rgba(255,255,255,0.04)",
              }}
            >
              <textarea
                ref={textareaRef}
                rows={4}
                value={promptDraft}
                onChange={(e) => onChangePromptDraft(e.target.value)}
                disabled={isBusy}
                placeholder={
                  promptMode === "create"
                    ? "Make a snake, neon coastal drift racer, or 2D cyber-slasher…"
                    : `Describe what to remix inside ${activeGameTitle}…`
                }
                className="w-full bg-transparent px-4 pt-4 pb-3 text-[15px] text-white placeholder:text-zinc-500 outline-none resize-none leading-relaxed"
              />

              {/* Subtle Hairline Divider + Inline Bottom Controls */}
              <div className="mx-3.5 border-t border-white/[0.08] py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {/* Preset / Engine Selector Pill */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setShowEnginePicker((v) => !v)}
                    className="h-8 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                  >
                    <ActiveEngineIcon className="w-3.5 h-3.5 text-red-400" />
                    <span className="max-w-[116px] truncate">
                      {selectedPresetLabel || activeEngineMeta.short}
                    </span>
                    <SlidersHorizontal className="w-3 h-3 text-zinc-400 ml-0.5" />
                  </button>

                  {/* Surprise Pill */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleSurprise}
                    className="h-8 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-red-400" />
                    <span>Surprise</span>
                  </button>
                </div>

                {/* Right-Aligned Live Remix Toggle */}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    onChangePromptMode(promptMode === "remix" ? "create" : "remix");
                    textareaRef.current?.focus();
                  }}
                  className={`h-8 px-2.5 rounded-xl border inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    promptMode === "remix"
                      ? "bg-red-500/20 border-red-500/50 text-red-300"
                      : "bg-transparent border-white/10 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
                  }`}
                >
                  <Wand2 className="w-3 h-3" />
                  <span>{promptMode === "remix" ? "Remixing" : "Remix"}</span>
                </button>
              </div>

              {/* Compact Inline Engine Mode Picker (toggled from Preset Pill) */}
              {showEnginePicker && (
                <div className="mx-3.5 mb-3 pt-2 border-t border-white/[0.06] grid grid-cols-3 gap-1.5">
                  {ENGINE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = engineMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onChangeEngineMode(opt.id);
                          setSelectedPresetLabel(null);
                          setShowEnginePicker(false);
                        }}
                        className={`h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-red-600/20 border-red-500/60 text-white"
                            : "bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white"
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            active ? "text-red-400" : "text-zinc-400"
                          }`}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Procedural Engine Methods Row */}
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                  Procedural Engine Methods
                </span>
                <button
                  type="button"
                  onClick={handleBuildFromScratch}
                  className="text-[11px] font-semibold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                >
                  Build From Scratch
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {PROCEDURAL_ENGINE_METHODS.map((method) => {
                  const active = selectedPresetLabel === method.label;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSelectMethod(method)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-medium whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                        active
                          ? "bg-red-500/20 border-red-500/60 text-white"
                          : "bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-zinc-300 hover:text-white"
                      }`}
                    >
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vivid Red-to-Rose Full-Width Generate CTA */}
            <button
              type="submit"
              disabled={isBusy || !promptDraft.trim()}
              className="w-full h-[54px] rounded-[18px] bg-gradient-to-r from-[#ff1e1e] via-[#f4193a] to-[#e11d5c] hover:brightness-110 disabled:opacity-45 disabled:hover:brightness-100 text-[15px] font-extrabold text-white inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
              style={{
                boxShadow: "0 12px 36px rgba(244, 25, 58, 0.45)",
              }}
            >
              {isBusy ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : promptMode === "remix" ? (
                <Wand2 className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              <span>
                {isBusy
                  ? promptMode === "remix"
                    ? "Applying Remix…"
                    : "Generating Game…"
                  : promptMode === "remix"
                  ? "Apply Live Remix"
                  : "Generate Game"}
              </span>
            </button>
          </form>

          {/* Optional Collapsible Version History */}
          {versionHistory.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowHistory((s) => !s)}
                className="w-full flex items-center justify-center gap-1.5 text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-red-400" />
                <span>
                  {showHistory ? "Hide" : "Show"} Version History ({versionHistory.length})
                </span>
              </button>

              {showHistory && (
                <div className="mt-2.5 max-h-36 overflow-y-auto studio-scroll rounded-2xl border border-white/10 bg-[#0e0e13] p-2 space-y-1">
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-red-600 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
