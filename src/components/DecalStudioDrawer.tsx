import React, { useEffect, useState } from "react";
import {
  Check,
  Download,
  Layers,
  Palette,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import type {
  DecalFrameId,
  DecalPatternId,
  DecalSymbolId,
  Game3DBlueprint,
  GameDecalConfig,
} from "../engine3d/types";
import {
  DECAL_COLOR_PRESETS,
  DECAL_FRAMES,
  DECAL_PATTERNS,
  DECAL_SYMBOLS,
  computeDefaultBadgeText,
  extractDecalFromSource,
  getDefaultDecalForBlueprint,
  renderGameIconDataUrl,
} from "../engine3d/decalSystem";
import { GameIconBadge } from "./GameIconBadge";

interface DecalStudioDrawerProps {
  open: boolean;
  blueprint: Game3DBlueprint;
  source: string;
  onClose: () => void;
  onLivePreview: (decal: GameDecalConfig) => void;
  onSaveDecal: (decal: GameDecalConfig) => void;
}

export const DecalStudioDrawer: React.FC<DecalStudioDrawerProps> = ({
  open,
  blueprint,
  source,
  onClose,
  onLivePreview,
  onSaveDecal,
}) => {
  const [draft, setDraft] = useState<GameDecalConfig>(() =>
    extractDecalFromSource(source, blueprint)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      const resolved = extractDecalFromSource(source, blueprint);
      setDraft(resolved);
    }
  }, [open, source, blueprint]);

  if (!open) return null;

  const updateDraft = (patch: Partial<GameDecalConfig>) => {
    const next: GameDecalConfig = { ...draft, ...patch };
    setDraft(next);
    onLivePreview(next);
  };

  const handleRandomize = () => {
    const randomSymbol =
      DECAL_SYMBOLS[Math.floor(Math.random() * DECAL_SYMBOLS.length)].id;
    const randomPattern =
      DECAL_PATTERNS[Math.floor(Math.random() * DECAL_PATTERNS.length)].id;
    const randomFrame =
      DECAL_FRAMES[Math.floor(Math.random() * DECAL_FRAMES.length)].id;
    const randomPalette =
      DECAL_COLOR_PRESETS[Math.floor(Math.random() * DECAL_COLOR_PRESETS.length)];

    updateDraft({
      symbol: randomSymbol,
      pattern: randomPattern,
      frame: randomFrame,
      primaryColor: randomPalette.primary,
      accentColor: randomPalette.accent,
    });
  };

  const handleResetDefault = () => {
    const base = getDefaultDecalForBlueprint({
      ...blueprint,
      decal: undefined,
    });
    setDraft(base);
    onLivePreview(base);
  };

  const handleDownloadIcon = () => {
    const url = renderGameIconDataUrl(draft, blueprint.title, 512);
    if (!url) return;
    const slug =
      blueprint.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "player-one-game";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-icon-512.png`;
    a.click();
  };

  const handleSave = () => {
    onSaveDecal(draft);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 top-[56px] bottom-[76px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.78)" }}
    >
      <div
        className="w-full max-w-2xl max-h-full flex flex-col rounded-3xl border border-white/14 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/45 flex items-center justify-center text-red-400 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Icon &amp; 3D Game Decal Studio
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                Design a unique mobile App Icon &amp; live 3D arena decals for{" "}
                <span className="text-zinc-200 font-semibold">{blueprint.title}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-red-400" />
              <span>Randomize</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Icon and Decal Designer"
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Designer Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6 space-y-6">
          {/* 1. Live App Icon + 3D Decal Preview Showcase Card */}
          <div className="rounded-3xl border border-white/12 bg-[#0b0b10] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <GameIconBadge
                blueprint={blueprint}
                decalOverride={draft}
                size="xl"
              />
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-red-600/20 border border-red-500/40 text-[11px] font-bold text-red-300">
                  <Sparkles className="w-3 h-3 text-red-400" />
                  LIVE 3D &amp; MOBILE ICON
                </span>
                <h3 className="font-display text-xl font-extrabold text-white">
                  {blueprint.title}
                </h3>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  Appears on the TikTok feed card, My Apps grid, Discover feed, and projected as a 3D floor crest &amp; holographic stadium banners inside your 3D world.
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={handleDownloadIcon}
                className="flex-1 sm:w-40 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-red-400" />
                <span>512px PNG Icon</span>
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900/70 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer sm:w-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>

          {/* 2. Crest / Emblem Symbol Picker (10 Symbols) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-red-400" />
                1. Crest Emblem Symbol
              </label>
              <span className="text-xs text-zinc-400 font-mono">
                {DECAL_SYMBOLS.find((s) => s.id === draft.symbol)?.label}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {DECAL_SYMBOLS.map((sym) => {
                const active = draft.symbol === sym.id;
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => updateDraft({ symbol: sym.id as DecalSymbolId })}
                    className={`px-3 py-2.5 rounded-2xl border text-xs font-semibold transition-all flex items-center justify-center text-center cursor-pointer ${
                      active
                        ? "bg-red-600/20 border-red-500 text-white shadow-[0_0_16px_rgba(239,68,68,0.25)]"
                        : "bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white hover:border-white/25"
                    }`}
                  >
                    {sym.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Surface Decal Pattern & Frame Shape */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <section className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-red-400" />
                2. Surface Decal Pattern
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DECAL_PATTERNS.map((pat) => {
                  const active = draft.pattern === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => updateDraft({ pattern: pat.id as DecalPatternId })}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-red-600/20 border-red-500 text-white"
                          : "bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white"
                      }`}
                    >
                      {pat.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-red-400" />
                3. Mobile App Icon Frame
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DECAL_FRAMES.map((fr) => {
                  const active = draft.frame === fr.id;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => updateDraft({ frame: fr.id as DecalFrameId })}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-red-600/20 border-red-500 text-white"
                          : "bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white"
                      }`}
                    >
                      {fr.label}
                    </button>
                  );
                })}
              </div>

              {/* Monogram Badge Input */}
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs text-zinc-400 mb-1.5">
                  <span>Badge Monogram (1–4 chars)</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft({
                        badgeText: computeDefaultBadgeText(blueprint.title),
                      })
                    }
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Auto
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={4}
                  value={draft.badgeText}
                  onChange={(e) =>
                    updateDraft({ badgeText: e.target.value.toUpperCase().slice(0, 4) })
                  }
                  placeholder="P1"
                  className="w-full bg-zinc-900 border border-white/12 focus:border-red-500 rounded-xl px-3.5 py-2 text-sm font-mono font-bold uppercase text-white outline-none"
                />
              </div>
            </section>
          </div>

          {/* 4. Color Duo Swatches & Custom Color Pickers */}
          <section className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-red-400" />
              4. Brand Livery Color Duo
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DECAL_COLOR_PRESETS.map((preset) => {
                const active =
                  draft.primaryColor.toLowerCase() === preset.primary.toLowerCase() &&
                  draft.accentColor.toLowerCase() === preset.accent.toLowerCase();
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        primaryColor: preset.primary,
                        accentColor: preset.accent,
                      })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? "bg-red-600/20 border-red-500 text-white"
                        : "bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white"
                    }`}
                  >
                    <span className="truncate">{preset.label}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <span>Primary Hex</span>
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/15 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <span>Accent Hex</span>
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => updateDraft({ accentColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/15 cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* 5. 3D In-World Decal Projection Toggles */}
          <section className="rounded-2xl border border-white/10 bg-[#0b0b10] p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-red-400">
              5. Live 3D In-World Arena Decals
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateDraft({ showFloorDecal: !draft.showFloorDecal })}
                className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  draft.showFloorDecal
                    ? "bg-red-600/15 border-red-500/60 text-white"
                    : "bg-zinc-900/60 border-white/10 text-zinc-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">3D Center-Court Floor Decal</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      draft.showFloorDecal
                        ? "bg-red-600 text-white"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {draft.showFloorDecal ? "ON" : "OFF"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Projects your custom crest &amp; title onto the 3D arena floor.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateDraft({ showHoloBanners: !draft.showHoloBanners })
                }
                className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  draft.showHoloBanners
                    ? "bg-red-600/15 border-red-500/60 text-white"
                    : "bg-zinc-900/60 border-white/10 text-zinc-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    3D Holographic Stadium Banners
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      draft.showHoloBanners
                        ? "bg-red-600 text-white"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {draft.showHoloBanners ? "ON" : "OFF"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Surrounds the 3D horizon with 4 branded holographic jumbotrons.
                </p>
              </button>
            </div>
          </section>
        </div>

        {/* Footer Save Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-white/10 bg-[#0b0b10]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs sm:text-sm font-bold text-white shadow-[0_6px_20px_rgba(239,68,68,0.4)] transition-all cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved Icon &amp; 3D Decals!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Apply &amp; Save to Game</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
