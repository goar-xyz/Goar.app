import React, { useMemo, useState } from "react";
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  Eye,
  Globe,
  Lock,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { ExportTarget, GameRecord } from "../engine3d/types";
import type { GameVisibility } from "../studio/socialFeed";
import { buildStandaloneHtml } from "../engine3d/exportHtml";
import { resolveGameArtwork } from "../studio/showcaseArt";
import { GameIconBadge } from "./GameIconBadge";

interface PublishDrawerProps {
  open: boolean;
  game: GameRecord;
  activeGameId: string;
  activeVisibility: GameVisibility;
  isSignedIn: boolean;
  isPublishing: boolean;
  bloomEnabled: boolean;
  onClose: () => void;
  onPublishGame: (visibility: GameVisibility) => Promise<void>;
  onCopyChallengeLink: () => void;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

const EXPORT_FORMATS: Array<{
  id: ExportTarget;
  label: string;
  subtitle: string;
  badge: string;
}> = [
  {
    id: "player-one-sdk",
    label: "Web Game Package",
    subtitle:
      "Commercial HTML5 build with full cover-art Start Screen, high scores, cloud saves, and Second Wind continue.",
    badge: "Ready for Web Publishing",
  },
  {
    id: "standalone",
    label: "Offline Single-File Game",
    subtitle:
      "Self-contained single HTML5 file you can open directly in any browser or share anywhere with zero setup.",
    badge: "100% Self-Contained",
  },
];

const VISIBILITY_OPTIONS: Array<{
  id: GameVisibility;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "public",
    label: "Public Feed",
    desc: "Featured in the Player One feed so anyone can play and remix.",
    icon: Globe,
  },
  {
    id: "unlisted",
    label: "Unlisted Link",
    desc: "Playable by anyone with your link; hidden from the public feed.",
    icon: Eye,
  },
  {
    id: "private",
    label: "Private Draft",
    desc: "Saved only to your account while you polish your world.",
    icon: Lock,
  },
];

function downloadHtmlFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const PublishDrawer: React.FC<PublishDrawerProps> = ({
  open,
  game,
  activeGameId,
  activeVisibility,
  isSignedIn,
  isPublishing,
  bloomEnabled,
  onClose,
  onPublishGame,
  onCopyChallengeLink,
  onSwitchHub,
}) => {
  const [target, setTarget] = useState<ExportTarget>("player-one-sdk");
  const [selectedVis, setSelectedVis] = useState<GameVisibility>(
    activeVisibility || "public"
  );
  const [exportBloom, setExportBloom] = useState(bloomEnabled);
  const [rewardedContinue, setRewardedContinue] = useState(true);
  const [downloadedNote, setDownloadedNote] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const artwork = useMemo(
    () => resolveGameArtwork(game.blueprint, game.id),
    [game.blueprint, game.id]
  );

  if (!open) return null;

  const slug =
    game.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "player-one-game";

  const origin =
    typeof window !== "undefined"
      ? window.location.origin + window.location.pathname
      : "";
  const liveShareUrl = `${origin}?game=${encodeURIComponent(activeGameId || game.id)}`;

  const handleCopyShareUrl = () => {
    void navigator.clipboard?.writeText(liveShareUrl).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyChallenge = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const handleDownloadGame = () => {
    const html = buildStandaloneHtml(game.blueprint, game.source, {
      target,
      enableBloom: exportBloom,
      interstitialOnReplay: false,
      rewardedContinue,
    });
    const suffix = target === "standalone" ? "-offline" : "-web";
    downloadHtmlFile(`${slug}${suffix}.html`, html);
    setDownloadedNote(
      `Downloaded ${slug}${suffix}.html (${Math.round(html.length / 1024)} KB)`
    );
    setTimeout(() => setDownloadedNote(null), 3200);
  };

  return (
    <div
      className="fixed inset-0 top-[52px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.86)" }}
    >
      <div
        className="w-full max-w-3xl max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {onSwitchHub && (
          <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0b0b0f]">
            {(
              [
                { id: "library", label: "My Games" },
                { id: "social", label: "Community" },
                { id: "publish", label: "Share & Export" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSwitchHub(t.id)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  t.id === "publish"
                    ? "bg-red-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Header with Commercial Cover Preview */}
        <div className="relative overflow-hidden px-5 sm:px-6 py-4 border-b border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(17,17,22,0.96) 0%, rgba(17,17,22,0.65) 55%, rgba(17,17,22,0.95) 100%), url(${artwork.bannerUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <GameIconBadge
                blueprint={game.blueprint}
                gameId={game.id}
                source={game.source}
                size="sm"
              />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-white truncate">
                  Share &amp; Download — {game.blueprint.title}
                </h2>
                <p className="text-xs text-zinc-300 mt-0.5 truncate">
                  Publish an instant playable link or download your standalone HTML5 game.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share drawer"
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Consumer Content — 100% Zero Code */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6 space-y-6">
          {/* 1. Publish & Share Playable Link */}
          <section className="rounded-2xl border border-red-500/35 bg-[#161014] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                  Instant Playable Link
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                  Publish to Player One
                </h3>
              </div>
              <span className="text-[11px] font-medium text-zinc-400">
                Current:{" "}
                <strong className="text-red-400 uppercase">{activeVisibility}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {VISIBILITY_OPTIONS.map((v) => {
                const Icon = v.icon;
                const active = selectedVis === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVis(v.id)}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "bg-red-600/20 border-red-500 text-white"
                        : "bg-zinc-900/90 border-white/10 text-zinc-300 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <Icon
                        className={`w-3.5 h-3.5 ${
                          active ? "text-red-400" : "text-zinc-400"
                        }`}
                      />
                      <span>{v.label}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                      {v.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 flex items-center gap-2 bg-[#0b0b0f] border border-white/10 rounded-xl px-3 py-2">
                <span className="text-xs text-zinc-300 truncate flex-1">
                  {liveShareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3 h-3 text-red-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={isPublishing}
                onClick={() => {
                  void onPublishGame(selectedVis);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {isPublishing
                  ? "Publishing…"
                  : isSignedIn
                  ? `Publish (${selectedVis})`
                  : "Sign In & Publish"}
              </button>

              <button
                type="button"
                onClick={handleCopyChallenge}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-red-500/40 text-xs font-bold text-red-300 whitespace-nowrap cursor-pointer"
              >
                {copiedChallenge ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-red-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-red-400" />
                    Challenge Link
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 2. Download Commercial HTML5 Game */}
          <section className="rounded-2xl border border-white/10 bg-[#0d0d12] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Download Playable HTML5 Game
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Includes your commercial cover art, 3D visuals, audio, and mobile touch controls.
                </p>
              </div>
              <Sparkles className="w-4 h-4 text-red-400 shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EXPORT_FORMATS.map((opt) => {
                const selected = target === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id)}
                    className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                      selected
                        ? "bg-red-600/15 border-red-500 text-white"
                        : "bg-zinc-900/70 border-white/10 text-zinc-300 hover:border-white/25"
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                      {opt.subtitle}
                    </p>
                    <div className="text-[11px] font-semibold text-red-400 mt-2">
                      {opt.badge}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportBloom}
                  onChange={(e) => setExportBloom(e.target.checked)}
                  className="accent-red-500 w-3.5 h-3.5"
                />
                Cinematic HDR Glow
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rewardedContinue}
                  onChange={(e) => setRewardedContinue(e.target.checked)}
                  className="accent-red-500 w-3.5 h-3.5"
                />
                Second Wind Continue
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadGame}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Game (.html)
              </button>

              {downloadedNote && (
                <span className="inline-flex items-center gap-1.5 text-xs text-red-300 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  {downloadedNote}
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
