import React, { useEffect, useState } from "react";
import {
  ImagePlus,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { Game3DBlueprint, GameGenre3D, LightingPresetId } from "../engine3d/types";
import { GENRE_META, GENRE_ORDER, buildFallbackBlueprint } from "../games3d";
import { LIGHTING_PRESET_LIST } from "../engine3d/lightingPresets";
import { synthesizeBrandFromPrompt } from "../engine3d/decalSystem";
import { GameIconBadge } from "./GameIconBadge";

import type { NanoBananaQuality } from "../studio/forgeClient";

export interface ForgeFormValues {
  genre: GameGenre3D;
  concept: string;
  lighting: LightingPresetId;
  creator: string;
  mechanic: string;
  enableNanoBanana?: boolean;
  artQuality?: NanoBananaQuality;
}

export interface BuildProgressState {
  active: boolean;
  stepIndex: number; // 0: blueprint, 1: synthesis, 2: verify, 3: mount
  statusText: string;
  error: string | null;
}

interface ForgeDrawerProps {
  open: boolean;
  initialValues: ForgeFormValues;
  progress: BuildProgressState;
  onClose: () => void;
  onSubmit: (values: ForgeFormValues) => void;
  onCancelBuild: () => void;
}

const QUICK_PROMPTS: Array<{
  label: string;
  genre: GameGenre3D;
  lighting?: LightingPresetId;
  prompt: string;
}> = [
  {
    label: "Tactical FPS",
    genre: "shooter",
    lighting: "alpine-twilight",
    prompt:
      "First-person tactical shooter set in a floodlit Sector 7 shipping container yard with 3D rifle viewmodel, recoil, reload, cover sightlines, and flanking armored troopers",
  },
  {
    label: "Midnight Highway",
    genre: "racer",
    lighting: "deep-orbital",
    prompt:
      "Endless cinematic midnight highway driving game with curved asphalt road, glowing streetlamps, sports car headlight beams slicing fog, oncoming traffic, near-miss drifts, and rain squalls",
  },
  {
    label: "Coastal City Drive",
    genre: "racer",
    lighting: "golden-dusk",
    prompt:
      "Golden-hour Miami beachfront open-world driving sandbox with neon Art Deco hotel towers, palm boulevard, drift sports coupe, sunrise sky cycle, and ocean shoreline",
  },
  {
    label: "Bay Motorboat",
    genre: "racer",
    lighting: "golden-dusk",
    prompt:
      "Late-summer seaside bay motorboat ride carving shimmering waves past fishing cabins, wooden piers, palm islets, and a rotating island lighthouse into golden dusk",
  },
  {
    label: "Steam Train Ride",
    genre: "dodger",
    lighting: "golden-dusk",
    prompt:
      "Endless cinematic European steam train ride through rolling countryside hills, pine forests, stone tunnels, and glowing dusk villages with throttle control and steam whistle boost",
  },
  {
    label: "Tropical Island",
    genre: "platformer",
    lighting: "emerald-ruins",
    prompt:
      "Procedural open-world tropical island expedition with live day/night sky cycle, rain squalls, palm groves, cascading waterfall cove, fishing cabins, and a rotating summit lighthouse",
  },
  {
    label: "Jungle Trail FP",
    genre: "maze",
    lighting: "emerald-ruins",
    prompt:
      "Procedural first-person jungle trail winding through towering emerald palms, glowing dusk fireflies, cascading waterfalls, and ancient stone shrine ruins",
  },
  {
    label: "Sunset Skate Park",
    genre: "platformer",
    lighting: "golden-dusk",
    prompt:
      "Golden-hour oceanfront 3D skate park with concrete quarter-pipes, brushed steel grind rails, palms, ollie kickflip combos, and floating sunset trick rings",
  },
];

const MECHANIC_SUGGESTIONS = [
  "First-person tactical reload & recoil burst",
  "Power-slide drift nitro & near-miss multiplier",
  "Live weather shift (Rain Squall & Fireflies)",
  "Mega ramp kickflip & steel rail grind combo",
  "Autonomous Day/Night sky cycle",
];

function inferGenreFromPrompt(prompt: string, fallback: GameGenre3D): GameGenre3D {
  const lower = prompt.toLowerCase();
  if (
    /\b(fps|first[- ]?person|ironhold|tactical|sniper|rifle|gun|shoot|space|laser|alien)\b/.test(
      lower
    )
  ) {
    return "shooter";
  }
  if (
    /\b(nightdrive|highway|ocean drive|miami|car|drive|driving|boat|bay|motorboat|race|drift)\b/.test(
      lower
    )
  ) {
    return "racer";
  }
  if (/\b(train|golden line|locomotive|railway|snake|dodge|avoid)\b/.test(lower)) {
    return "dodger";
  }
  if (/\b(arena|mech|brawl|zombie)\b/.test(lower)) {
    return "arena";
  }
  if (
    /\b(skate|island|lighthouse|jump|run|parkour|platform)\b/.test(lower)
  ) {
    return "platformer";
  }
  if (
    /\b(jungle|trail|maze|dungeon|labyrinth|puzzle)\b/.test(lower)
  ) {
    return "maze";
  }
  return fallback;
}

export const ForgeDrawer: React.FC<ForgeDrawerProps> = ({
  open,
  initialValues,
  progress,
  onClose,
  onSubmit,
  onCancelBuild,
}) => {
  const [genre, setGenre] = useState<GameGenre3D>(initialValues.genre);
  const [concept, setConcept] = useState(initialValues.concept);
  const [lighting, setLighting] = useState<LightingPresetId>(initialValues.lighting);
  const [creator, setCreator] = useState(initialValues.creator);
  const [mechanic, setMechanic] = useState(initialValues.mechanic);
  const [enableNanoBanana, setEnableNanoBanana] = useState(
    initialValues.enableNanoBanana !== false
  );
  const [artQuality, setArtQuality] = useState<NanoBananaQuality>(
    initialValues.artQuality || "fast"
  );
  const [showOptions, setShowOptions] = useState(false);

  // Smooth animated percentage for the "AI Creating" circular progress modal (e.g., 19.7%)
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    setGenre(initialValues.genre);
    setConcept(initialValues.concept);
    setLighting(initialValues.lighting);
    setCreator(initialValues.creator);
    setMechanic(initialValues.mechanic);
    if (typeof initialValues.enableNanoBanana === "boolean") {
      setEnableNanoBanana(initialValues.enableNanoBanana);
    }
    if (initialValues.artQuality) {
      setArtQuality(initialValues.artQuality);
    }
  }, [initialValues]);

  useEffect(() => {
    if (!progress.active) {
      setPercent(0);
      return;
    }

    // Target bands per stepIndex: 0 -> 28%, 1 -> 74%, 2 -> 92%, 3 -> 99.4%
    const stepTargets = [28.4, 74.6, 92.3, 99.4];
    const stepFloors = [2.1, 24.0, 68.0, 90.0];
    const floor = stepFloors[Math.min(progress.stepIndex, 3)] ?? 2.1;
    const target = stepTargets[Math.min(progress.stepIndex, 3)] ?? 95;

    setPercent((prev) => Math.max(prev, floor));

    const timer = window.setInterval(() => {
      setPercent((prev) => {
        if (prev >= target) return prev;
        const remaining = target - prev;
        const step = Math.max(0.1, remaining * 0.065);
        return Math.min(target, Number((prev + step).toFixed(1)));
      });
    }, 120);

    return () => window.clearInterval(timer);
  }, [progress.active, progress.stepIndex]);

  const liveResolvedGenre = inferGenreFromPrompt(concept, genre);
  const livePreviewBlueprint: Game3DBlueprint = React.useMemo(
    () =>
      buildFallbackBlueprint({
        genre: liveResolvedGenre,
        concept: concept.trim() || "Crimson Neon Snake",
        lighting,
        creator: creator || "Player One",
        mechanic,
      }),
    [liveResolvedGenre, concept, lighting, creator, mechanic]
  );
  const livePreviewDecal = React.useMemo(
    () =>
      synthesizeBrandFromPrompt(
        concept.trim() || GENRE_META[liveResolvedGenre].samplePrompt,
        livePreviewBlueprint
      ),
    [concept, liveResolvedGenre, livePreviewBlueprint]
  );

  if (!open) return null;

  const handleRandomize = () => {
    const randGenre = GENRE_ORDER[Math.floor(Math.random() * GENRE_ORDER.length)];
    const randLight =
      LIGHTING_PRESET_LIST[Math.floor(Math.random() * LIGHTING_PRESET_LIST.length)].id;
    const randMech =
      MECHANIC_SUGGESTIONS[Math.floor(Math.random() * MECHANIC_SUGGESTIONS.length)];
    setGenre(randGenre);
    setLighting(randLight);
    setConcept(GENRE_META[randGenre].samplePrompt);
    setMechanic(randMech);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (progress.active) return;
    const trimmed = concept.trim() || "Make a 3D neon snake collecting crimson energy cores";
    const resolvedGenre = inferGenreFromPrompt(trimmed, genre);
    onSubmit({
      genre: resolvedGenre,
      concept: trimmed,
      lighting,
      creator: creator.trim() || "Player 1",
      mechanic: mechanic.trim(),
      enableNanoBanana,
      artQuality,
    });
  };

  // SVG circle geometry for the "AI Creating" circular progress ring
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div
      className="fixed inset-0 bottom-[74px] z-40 flex flex-col items-center justify-center px-5 py-6 overflow-y-auto"
      style={{
        background:
          "radial-gradient(circle at 50% 38%, rgba(239, 68, 68, 0.14) 0%, rgba(12, 12, 16, 0.94) 55%, rgba(7, 7, 9, 0.98) 100%)",
      }}
    >
      {/* Top-right subtle close to return to live 3D game viewport */}
      {!progress.active && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to 3D viewport"
          className="fixed top-4 right-4 z-50 w-9 h-9 rounded-full bg-zinc-900/90 border border-white/10 inline-flex items-center justify-center text-zinc-400 hover:text-white hover:border-red-500/40 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {progress.active ? (
        /* SCREENSHOT 1 DESIGN: "AI Creating" Centered Card with Circular % Ring & Progress Bar */
        <div
          className="w-full max-w-[360px] rounded-[28px] border border-white/10 px-7 py-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          style={{ backgroundColor: "#121217" }}
          role="status"
          aria-live="polite"
        >
          <h2 className="font-display text-xl font-bold text-white tracking-tight">
            AI Creating
          </h2>

          {/* Circular Progress Indicator with 19.7% Readout & Dual-Arc Glow */}
          <div className="relative w-36 h-36 mx-auto my-7 flex items-center justify-center">
            {/* Outer subtle rotating crimson arc */}
            <svg
              className="absolute inset-0 w-full h-full animate-spin-slow"
              viewBox="0 0 140 140"
              aria-hidden="true"
            >
              <circle
                cx="70"
                cy="70"
                r="64"
                fill="none"
                stroke="rgba(239, 68, 68, 0.35)"
                strokeWidth="2"
                strokeDasharray="75 320"
                strokeLinecap="round"
              />
            </svg>

            {/* Main Circular Progress Track & Value Stroke */}
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 140 140"
              aria-hidden="true"
            >
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#22222a"
                strokeWidth="7"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#ef4444"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: "stroke-dashoffset 160ms linear",
                  filter: "drop-shadow(0 0 8px rgba(239, 68, 68, 0.55))",
                }}
              />
            </svg>

            {/* Centered Live Percentage */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-2xl font-bold text-white tabular-nums tracking-tight">
                {percent.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Primary Status Message */}
          <p className="text-sm font-medium text-zinc-200">
            AI is generating code, please wait...
          </p>

          {/* Horizontal Progress Bar */}
          <div className="mt-4 w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-red-500 to-rose-400 rounded-full transition-all duration-150"
              style={{ width: `${Math.min(100, Math.max(4, percent))}%` }}
            />
          </div>

          {/* Live Stage Detail + Estimated Time */}
          <p className="mt-3.5 text-xs text-zinc-400 line-clamp-1">
            {progress.statusText || "Estimated time: a few moments, please wait..."}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Estimated time: under a minute, please wait...
          </p>

          {/* Cancel Generation Action */}
          <div className="mt-7">
            <button
              type="button"
              onClick={onCancelBuild}
              className="text-sm font-semibold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            >
              Cancel Generation
            </button>
          </div>
        </div>
      ) : (
        /* SCREENSHOT 2 DESIGN: Mobile-First Prompt Box + Glowing Red "Generate Game" Button */
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[400px] mx-auto flex flex-col items-stretch space-y-5"
        >
          {/* Compact Top Brand Header with Live Auto-Synthesized App Icon */}
          <div className="flex items-center justify-center gap-3.5 mb-1">
            <GameIconBadge
              blueprint={livePreviewBlueprint}
              decalOverride={livePreviewDecal}
              size="md"
              onClick={handleRandomize}
              titleAttr="Live AI App Icon & 3D Livery Preview (Tap to randomize)"
            />
            <div className="text-left">
              <div className="text-xs font-semibold text-red-400">
                Player One · 3D World &amp; Livery Engine
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                What 3D game should we build?
              </h1>
            </div>
          </div>

          {progress.error && (
            <div
              className="px-4 py-3 rounded-2xl border border-red-500/40 bg-red-500/10 text-xs text-red-200"
              role="alert"
            >
              {progress.error}
            </div>
          )}

          {/* Large Rounded Glowing Prompt Box (Matches Screenshot 2) */}
          <div
            className="relative rounded-[26px] border border-red-500/45 p-5 transition-all focus-within:border-red-500/80"
            style={{
              backgroundColor: "#14141a",
              boxShadow:
                "0 0 38px rgba(239, 68, 68, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
            }}
          >
            <label htmlFor="forge-mobile-prompt" className="sr-only">
              Describe the 3D game you want to generate
            </label>
            <textarea
              id="forge-mobile-prompt"
              rows={6}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Make a snake"
              className="w-full bg-transparent text-base text-white placeholder:text-zinc-400 outline-none resize-none leading-relaxed"
            />

            {/* Bottom Toolbar Inside Prompt Box (Bottom-Left Icon like Screenshot 2 + Quick Genre/Surprise Controls) */}
            <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowOptions((s) => !s)}
                  title="Customize 3D genre, lighting & mechanics"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    showOptions
                      ? "bg-red-500/20 border-red-500/45 text-red-300"
                      : "bg-zinc-800/80 border-white/10 text-zinc-300 hover:text-white"
                  }`}
                >
                  <ImagePlus className="w-4 h-4 text-red-400" />
                  <span>{GENRE_META[genre].label}</span>
                  <SlidersHorizontal className="w-3 h-3 opacity-70" />
                </button>

                <button
                  type="button"
                  onClick={handleRandomize}
                  title="Surprise 3D game idea"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-zinc-800/80 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-red-400" />
                  <span>Surprise</span>
                </button>
              </div>

              {concept.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setConcept("")}
                  className="text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Quick 1-Tap Procedural Build Method Starters */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Procedural Engine Methods
              </span>
              <span className="text-[10px] text-red-400 font-semibold">Build From Scratch</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll pb-1">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setGenre(item.genre);
                    if (item.lighting) setLighting(item.lighting);
                    setConcept(item.prompt);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 hover:border-red-500/35 text-xs text-zinc-200 hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Expandable 3D Genre & Lighting Drawer (when user taps the bottom-left preset icon) */}
          {showOptions && (
            <div
              className="rounded-2xl border border-white/10 p-4 space-y-4 text-left"
              style={{ backgroundColor: "#121217" }}
            >
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  3D Game Archetype
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {GENRE_ORDER.map((g) => {
                    const active = genre === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenre(g)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-medium border text-center transition-colors cursor-pointer ${
                          active
                            ? "bg-red-500/20 border-red-500 text-white"
                            : "bg-zinc-900 border-white/10 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {GENRE_META[g].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Atmosphere & Lighting
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {LIGHTING_PRESET_LIST.map((preset) => {
                    const active = lighting === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setLighting(preset.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? "bg-red-500/20 border-red-500 text-white"
                            : "bg-zinc-900 border-white/10 text-zinc-400 hover:text-white"
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                        <span className="flex items-center gap-0.5 shrink-0">
                          {preset.swatches.slice(0, 2).map((hex) => (
                            <span
                              key={hex}
                              className="w-2.5 h-2.5 rounded-full border border-white/20"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    ADK Art Director &amp; Nano Banana Art
                  </span>
                  <button
                    type="button"
                    onClick={() => setEnableNanoBanana((v) => !v)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                      enableNanoBanana
                        ? "bg-red-600 text-white"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {enableNanoBanana ? "ON" : "OFF"}
                  </button>
                </div>
                {enableNanoBanana && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setArtQuality("fast")}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        artQuality === "fast"
                          ? "bg-red-500/20 border-red-500 text-white"
                          : "bg-zinc-900 border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      Nano Banana Fast
                    </button>
                    <button
                      type="button"
                      onClick={() => setArtQuality("hd")}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        artQuality === "hd"
                          ? "bg-red-500/20 border-red-500 text-white"
                          : "bg-zinc-900 border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      Nano Banana 2.1 HD
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full-Width Glowing Crimson "Generate Game" Button (Matches Screenshot 2) */}
          <button
            type="submit"
            className="w-full py-4 px-6 rounded-[20px] font-display text-base font-bold text-white bg-gradient-to-r from-red-600 via-red-500 to-rose-600 hover:from-red-500 hover:to-red-600 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            style={{
              boxShadow:
                "0 10px 34px rgba(239, 68, 68, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
            }}
          >
            <Sparkles className="w-5 h-5 fill-white/20" />
            <span>Generate Game</span>
          </button>
        </form>
      )}
    </div>
  );
};
