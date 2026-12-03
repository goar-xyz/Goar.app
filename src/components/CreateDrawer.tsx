import React, { useRef } from "react";
import {
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type { BuildProgressState, GameVersionSnapshot } from "./BottomDock";

interface CreateDrawerProps {
  open: boolean;
  activeGameTitle: string;
  promptMode: "create" | "remix";
  promptDraft: string;
  buildProgress: BuildProgressState;
  isTweaking: boolean;
  tweakError: string | null;
  versionHistory: GameVersionSnapshot[];
  onClose: () => void;
  onChangePromptMode: (next: "create" | "remix") => void;
  onChangePromptDraft: (val: string) => void;
  onSubmitCreate: (prompt: string) => void;
  onCancelBuild: () => void;
  onSubmitRemix: (instruction: string) => void;
  onDismissError: () => void;
  onRestoreVersion: (snapshot: GameVersionSnapshot) => void;
}

const CREATE_IDEAS = [
  "Golden-hour Miami beachfront Art Deco supercar drift along ocean waves",
  "Rainy midnight mountain highway street racer with twin headlights and lightning",
  "Sunlit tropical island explorer with roaring waterfall, palms, and rune shrines",
  "Twilight coastal lantern festival scooter cruise with catchable fireflies and fireworks",
  "Tactical first-person rain-soaked shipping container yard battle",
  "Golden-hour concrete coastal skate park with quarter-pipes and glowing grind rails",
];

const REMIX_IDEAS = [
  "Switch weather to a dramatic midnight rainstorm with cyan lightning",
  "Add glowing paper lanterns, floating fireflies, and celebratory fireworks",
  "Double the top speed and add sharper drift boost trails",
  "Transform the world into golden-hour coastal sunset lighting",
];

const PROGRESS_STAGES = [
  "Directing World",
  "Sculpting 3D & Physics",
  "Playtesting 60fps",
  "Painting Cover Art",
];

export const CreateDrawer: React.FC<CreateDrawerProps> = ({
  open,
  activeGameTitle,
  promptMode,
  promptDraft,
  buildProgress,
  isTweaking,
  tweakError,
  versionHistory,
  onClose,
  onChangePromptMode,
  onChangePromptDraft,
  onSubmitCreate,
  onCancelBuild,
  onSubmitRemix,
  onDismissError,
  onRestoreVersion,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  if (!open) return null;

  const isBusy = buildProgress.active || isTweaking;
  const activeError = buildProgress.error || tweakError;
  const chips = promptMode === "create" ? CREATE_IDEAS : REMIX_IDEAS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptDraft.trim();
    if (!cleaned || isBusy) return;
    if (promptMode === "create") {
      onSubmitCreate(cleaned);
    } else {
      onSubmitRemix(cleaned);
    }
    onChangePromptDraft("");
  };

  return (
    <div
      className="fixed inset-0 top-[52px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.86)" }}
    >
      <div
        className="w-full max-w-2xl max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Create &amp; Remix 3D Studio
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Describe any 3D game in plain English — zero code required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Create Studio"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clear Mode Switcher: Create New Game vs Live Remix Active World */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0b0b0f]">
          <button
            type="button"
            onClick={() => {
              onChangePromptMode("create");
              textareaRef.current?.focus();
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              promptMode === "create"
                ? "bg-red-600 text-white"
                : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Create New Game</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangePromptMode("remix");
              textareaRef.current?.focus();
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              promptMode === "remix"
                ? "bg-red-600 text-white"
                : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Remix &ldquo;{activeGameTitle}&rdquo;</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto studio-scroll space-y-5">
          {isBusy && (
            <div className="rounded-2xl border border-red-500/40 bg-[#18111b] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Loader2 className="w-4 h-4 text-red-400 animate-spin shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-white truncate">
                    {isTweaking
                      ? `Remixing ${activeGameTitle}…`
                      : buildProgress.statusText || "Directing your 3D world…"}
                  </span>
                </div>
                {buildProgress.active && (
                  <button
                    type="button"
                    onClick={onCancelBuild}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {buildProgress.active && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PROGRESS_STAGES.map((stage, i) => (
                    <div key={stage} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          i <= buildProgress.stepIndex ? "bg-red-500" : "bg-zinc-800"
                        }`}
                      />
                      <div
                        className={`text-[10px] font-semibold ${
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

          {activeError && !isBusy && (
            <div
              role="alert"
              className="rounded-2xl border border-red-500/40 bg-[#1c1015] px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-200"
            >
              <span>{activeError}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="text-red-300 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
              {promptMode === "create"
                ? "Describe Your 3D Game Idea"
                : `What should change inside ${activeGameTitle}?`}
            </label>
            <textarea
              ref={textareaRef}
              rows={3}
              value={promptDraft}
              onChange={(e) => onChangePromptDraft(e.target.value)}
              disabled={isBusy}
              placeholder={
                promptMode === "create"
                  ? "e.g. A sunlit coastal island boat race past a striped lighthouse and cliff waterfall with glowing harbor buoys..."
                  : "e.g. Make it twilight with falling rain, glowing lanterns, and 50% faster boost speed..."
              }
              className="w-full rounded-2xl bg-[#0a0b10] border border-white/12 focus:border-red-500 px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none resize-none transition-colors"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={isBusy || !promptDraft.trim()}
                className="h-11 px-6 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-45 text-sm font-bold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : promptMode === "create" ? (
                  <Sparkles className="w-4 h-4" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>
                  {promptMode === "create" ? "Generate 3D Game" : "Apply Live Remix"}
                </span>
              </button>
            </div>
          </form>

          {/* 1-Click Starter Prompts */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              {promptMode === "create" ? "Instant Idea Starters" : "Quick Remix Ideas"}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {chips.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onChangePromptDraft(idea)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 hover:border-red-500/40 text-xs text-zinc-200 leading-snug transition-colors cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          {/* Version History Restore */}
          {versionHistory.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                <History className="w-3.5 h-3.5 text-red-400" />
                <span>Version History ({versionHistory.length})</span>
              </div>
              <div className="space-y-1.5">
                {versionHistory.map((snap, idx) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900/70 border border-white/10 text-xs"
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
