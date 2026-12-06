import React, { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { Game3DBlueprint, GameDecalConfig } from "../engine3d/types";
import {
  DECAL_COLOR_PRESETS,
  extractDecalFromSource,
  getDefaultDecalForBlueprint,
  renderGameIconDataUrl,
} from "../engine3d/decalSystem";
import { requestNanoBananaArt } from "../studio/forgeClient";
import { GameIconBadge } from "./GameIconBadge";

interface DecalStudioDrawerProps {
  open: boolean;
  blueprint: Game3DBlueprint;
  source: string;
  onClose: () => void;
  onLivePreview: (decal: GameDecalConfig) => void;
  onSaveDecal: (decal: GameDecalConfig) => void;
}

const STYLE_CHIPS = [
  "AAA Console Key Art",
  "Golden-Hour Painterly",
  "Cyberpunk Neon Noir",
  "Vibrant Toy Diorama",
  "Cel-Shaded Anime Action",
  "Retro Arcade Poster",
];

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
  const [stylePrompt, setStylePrompt] = useState("");
  const [quality, setQuality] = useState<"fast" | "hd">("fast");
  const [generatingMode, setGeneratingMode] = useState<null | "both" | "cover" | "icon">(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [show3DLivery, setShow3DLivery] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(extractDecalFromSource(source, blueprint));
      setErrorMsg(null);
    }
  }, [open, source, blueprint]);

  if (!open) return null;

  const updateDraft = (patch: Partial<GameDecalConfig>) => {
    const next: GameDecalConfig = { ...draft, ...patch };
    setDraft(next);
    onLivePreview(next);
  };

  const handleGenerate = async (mode: "both" | "cover" | "icon") => {
    if (generatingMode) return;
    setGeneratingMode(mode);
    setErrorMsg(null);
    try {
      const res = await requestNanoBananaArt({
        blueprint,
        stylePrompt: stylePrompt.trim(),
        mode,
        quality,
      });
      const patch: Partial<GameDecalConfig> = {
        artModel: res.modelUsed,
      };
      if (res.iconDataUrl) patch.artworkIconUrl = res.iconDataUrl;
      if (res.bannerDataUrl) patch.artworkBannerUrl = res.bannerDataUrl;
      updateDraft(patch);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to generate artwork with Nano Banana."
      );
    } finally {
      setGeneratingMode(null);
    }
  };

  const getSlug = () =>
    blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "player-one-game";

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadIcon = () => {
    const url = draft.artworkIconUrl || renderGameIconDataUrl(draft, blueprint.title, 512);
    if (!url) return;
    const ext = url.startsWith("data:image/webp") ? "webp" : url.startsWith("data:image/jpeg") ? "jpg" : "png";
    triggerDownload(url, `${getSlug()}-icon.${ext}`);
  };

  const handleDownloadCover = () => {
    if (!draft.artworkBannerUrl) return;
    const ext = draft.artworkBannerUrl.startsWith("data:image/webp")
      ? "webp"
      : draft.artworkBannerUrl.startsWith("data:image/jpeg")
      ? "jpg"
      : "png";
    triggerDownload(draft.artworkBannerUrl, `${getSlug()}-cover-16x9.${ext}`);
  };

  const handleClearArt = () => {
    const next: GameDecalConfig = {
      ...draft,
      artworkIconUrl: undefined,
      artworkBannerUrl: undefined,
      artModel: undefined,
    };
    setDraft(next);
    onLivePreview(next);
  };

  const handleResetAll = () => {
    const base = getDefaultDecalForBlueprint({
      ...blueprint,
      decal: undefined,
    });
    setDraft(base);
    onLivePreview(base);
  };

  const handleSave = () => {
    onSaveDecal(draft);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 550);
  };

  const isGenerating = generatingMode !== null;

  return (
    <div
      className="fixed inset-0 top-[56px] bottom-[74px] z-40 flex items-center justify-center p-2.5 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.84)" }}
    >
      <div
        className="w-full max-w-xl max-h-full flex flex-col rounded-3xl border border-white/14 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                Nano Banana Art Studio
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                Commercial 16:9 covers &amp; 1:1 icons for{" "}
                <span className="text-zinc-200 font-semibold">{blueprint.title}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Art Studio"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 space-y-4">
          {/* 1. Live 16:9 Cover + 1:1 Icon Preview Card */}
          <div className="rounded-2xl border border-white/12 bg-[#0b0b10] overflow-hidden">
            <div className="relative w-full aspect-[16/9] bg-gradient-to-br from-zinc-900 via-[#121018] to-zinc-950 flex items-center justify-center overflow-hidden">
              {draft.artworkBannerUrl ? (
                <img
                  src={draft.artworkBannerUrl}
                  alt={`${blueprint.title} 16:9 cover`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-6 space-y-1.5">
                  <Sparkles className="w-7 h-7 text-amber-400/75 mx-auto" />
                  <p className="text-xs font-semibold text-zinc-200">
                    No 16:9 cover art yet
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Tap Generate below to create key art &amp; icon with Nano Banana
                  </p>
                </div>
              )}

              {isGenerating && (
                <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-center px-4">
                  <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
                  <span className="text-xs font-bold text-white">
                    {generatingMode === "both"
                      ? "Generating 16:9 Cover & 1:1 Icon…"
                      : generatingMode === "cover"
                      ? "Generating 16:9 Cover Art…"
                      : "Generating 1:1 Game Icon…"}
                  </span>
                  <span className="text-[10px] text-amber-300/80 font-mono">
                    {quality === "hd" ? "Nano Banana 2.1 HD" : "Nano Banana Fast"}
                  </span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b0b10] to-transparent pointer-events-none" />
            </div>

            {/* Paired 1:1 App Icon & Downloads Row */}
            <div className="px-4 pb-4 -mt-9 relative z-10 flex items-end justify-between gap-3">
              <div className="flex items-end gap-3 min-w-0">
                <GameIconBadge
                  blueprint={blueprint}
                  decalOverride={draft}
                  size="lg"
                />
                <div className="min-w-0 pb-0.5">
                  <h3 className="font-display text-base font-extrabold text-white truncate">
                    {blueprint.title}
                  </h3>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {draft.artModel ? `Rendered by ${draft.artModel}` : "1:1 Icon + 16:9 Cover"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
                <button
                  type="button"
                  onClick={handleDownloadIcon}
                  title="Download 1:1 Icon"
                  className="h-9 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Icon</span>
                </button>
                {draft.artworkBannerUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadCover}
                    title="Download 16:9 Cover"
                    className="h-9 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cover</span>
                  </button>
                )}
                {(draft.artworkIconUrl || draft.artworkBannerUrl) && (
                  <button
                    type="button"
                    onClick={handleClearArt}
                    title="Clear generated artwork"
                    className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-red-600/20 border border-white/10 text-zinc-400 hover:text-red-400 inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 2. Nano Banana Controls */}
          <section className="rounded-2xl border border-amber-400/25 bg-[#121016] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                Art Direction Prompt
              </span>

              {/* Fast vs HD Quality Pill */}
              <div className="inline-flex items-center p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setQuality("fast")}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    quality === "fast"
                      ? "bg-amber-500 text-black font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Fast
                </button>
                <button
                  type="button"
                  onClick={() => setQuality("hd")}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    quality === "hd"
                      ? "bg-amber-500 text-black font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  HD 2.1
                </button>
              </div>
            </div>

            <input
              type="text"
              value={stylePrompt}
              onChange={(e) => setStylePrompt(e.target.value)}
              disabled={isGenerating}
              placeholder="Optional mood or style (e.g. Studio Ghibli coastal sunset, dark metallic visor)…"
              className="w-full bg-zinc-900 border border-white/12 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {STYLE_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setStylePrompt(chip)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    stylePrompt === chip
                      ? "bg-amber-500/20 border-amber-400 text-amber-200 font-semibold"
                      : "bg-zinc-900 border-white/10 text-zinc-300 hover:text-white hover:border-white/25"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            {/* Primary Nano Banana Generation Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => {
                  void handleGenerate("both");
                }}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:brightness-110 disabled:opacity-50 text-xs sm:text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(245,158,11,0.3)] transition-all cursor-pointer"
              >
                {generatingMode === "both" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Cover &amp; Icon…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Cover + Icon (Nano Banana)
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    void handleGenerate("cover");
                  }}
                  className="h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 disabled:opacity-50 text-xs font-semibold text-zinc-200 hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {generatingMode === "cover" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  Cover Only (16:9)
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    void handleGenerate("icon");
                  }}
                  className="h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 disabled:opacity-50 text-xs font-semibold text-zinc-200 hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {generatingMode === "icon" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  Icon Only (1:1)
                </button>
              </div>
            </div>
          </section>

          {/* 3. Collapsible 3D Livery & World Decals */}
          <section className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
            <button
              type="button"
              onClick={() => setShow3DLivery((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Palette className="w-4 h-4 text-red-400" />
                3D Hero Livery &amp; Arena Colors
              </span>
              {show3DLivery ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              )}
            </button>

            {show3DLivery && (
              <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/10">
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
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-red-600/20 border-red-500 text-white"
                            : "bg-zinc-900 border-white/10 text-zinc-300"
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                        <span className="flex items-center gap-0.5 shrink-0">
                          <span
                            className="w-3 h-3 rounded-full border border-white/25"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-white/25"
                            style={{ backgroundColor: preset.accent }}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft({ showHeroLivery: !(draft.showHeroLivery ?? true) })
                    }
                    className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      draft.showHeroLivery !== false
                        ? "bg-red-600/15 border-red-500/60 text-white"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    Hero Paint: {draft.showHeroLivery !== false ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDraft({ showFloorDecal: !draft.showFloorDecal })}
                    className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      draft.showFloorDecal
                        ? "bg-red-600/15 border-red-500/60 text-white"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    Floor Crest: {draft.showFloorDecal ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDraft({ showHoloBanners: !draft.showHoloBanners })}
                    className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      draft.showHoloBanners
                        ? "bg-red-600/15 border-red-500/60 text-white"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    Holograms: {draft.showHoloBanners ? "ON" : "OFF"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Livery Defaults
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Footer Save Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-white/10 bg-[#0b0b10]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleSave}
            className="h-10 inline-flex items-center gap-2 px-5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs sm:text-sm font-bold text-white shadow-[0_6px_18px_rgba(239,68,68,0.35)] transition-all cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Save Cover &amp; Icon</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
