import React, { useState } from "react";
import {
  Check,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Trophy,
  X,
} from "lucide-react";
import type { GameRecord } from "../engine3d/types";
import type { GameVisibility } from "../studio/socialFeed";
import { buildStandaloneHtml } from "../engine3d/exportHtml";
import {
  bakeConfigIntoHtml,
  isHtmlGameSource,
  resolveHtmlGameSource,
} from "../engine3d/cdnLibraryRegistry";
import { GameIconBadge } from "./GameIconBadge";

interface PublishDrawerProps {
  open: boolean;
  game: GameRecord;
  activeDropId: string;
  activeVisibility: GameVisibility;
  isSignedIn: boolean;
  isPublishingDrop: boolean;
  bloomEnabled: boolean;
  onClose: () => void;
  onPublishDrop: (visibility: GameVisibility) => Promise<void>;
  onCopyChallengeLink: () => void;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

const VISIBILITY_OPTIONS: Array<{
  id: GameVisibility;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "public",
    label: "Public",
    desc: "Featured in the global feed for everyone to play.",
    icon: Globe,
  },
  {
    id: "unlisted",
    label: "Unlisted",
    desc: "Only playable via your direct share link.",
    icon: Eye,
  },
  {
    id: "private",
    label: "Private",
    desc: "Saved to your account only.",
    icon: EyeOff,
  },
];

function triggerFileDownload(filename: string, content: string, mime = "text/html") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const PublishDrawer: React.FC<PublishDrawerProps> = ({
  open,
  game,
  activeDropId,
  activeVisibility,
  isSignedIn,
  isPublishingDrop,
  bloomEnabled,
  onClose,
  onPublishDrop,
  onCopyChallengeLink,
  onSwitchHub,
}) => {
  const [visibility, setVisibility] = useState<GameVisibility>(
    activeVisibility || "public"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [publishedToast, setPublishedToast] = useState(false);

  if (!open) return null;

  const slug =
    game.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "player-one-game";

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}?drop=${encodeURIComponent(
          activeDropId
        )}`
      : "";

  const coverUrl = game.blueprint.decal?.artworkBannerUrl;

  const handlePublish = async () => {
    await onPublishDrop(visibility);
    setPublishedToast(true);
    setTimeout(() => setPublishedToast(false), 2400);
  };

  const handleCopyLink = () => {
    if (!shareUrl) return;
    void navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyChallenge = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const handleDownloadStandalone = async () => {
    let html: string;
    if (isHtmlGameSource(game.source)) {
      const resolved = await resolveHtmlGameSource(game.source);
      html = bakeConfigIntoHtml(resolved, game.blueprint.gameConfig);
    } else {
      html = buildStandaloneHtml(game.blueprint, game.source, {
        target: "standalone",
        enableBloom: bloomEnabled,
        interstitialOnReplay: false,
        rewardedContinue: false,
      });
    }
    triggerFileDownload(`${slug}.html`, html, "text/html;charset=utf-8");
  };

  return (
    <div
      className="fixed inset-0 top-[56px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.85)" }}
    >
      <div
        className="w-full max-w-lg max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Share &amp; Export
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Publish to feed, challenge friends, or download ad-free HTML5.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share drawer"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Hub Switcher */}
        {onSwitchHub && (
          <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0b0b0f]">
            {(
              [
                { id: "library", label: "My Games" },
                { id: "social", label: "Community" },
                { id: "publish", label: "Share" },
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

        {/* Body */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-5">
          {/* Active Game Card with Nano Banana Cover & Icon */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
            {coverUrl && (
              <div className="w-full aspect-[16/8] overflow-hidden border-b border-white/10">
                <img
                  src={coverUrl}
                  alt={`${game.blueprint.title} cover`}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-3.5 flex items-center gap-3">
              <GameIconBadge blueprint={game.blueprint} source={game.source} size="md" />
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-bold text-white truncate">
                  {game.blueprint.title}
                </h3>
                <p className="text-xs text-zinc-400 truncate mt-0.5">
                  {game.blueprint.tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Visibility & Cloud Publish */}
          <section className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Publish Visibility
            </label>
            <div className="grid grid-cols-3 gap-2">
              {VISIBILITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = visibility === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id)}
                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-red-600/15 border-red-500 text-white"
                        : "bg-zinc-900/70 border-white/10 text-zinc-300 hover:border-white/25"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mb-1.5 ${
                        active ? "text-red-400" : "text-zinc-400"
                      }`}
                    />
                    <div className="text-xs font-bold">{opt.label}</div>
                    <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={isPublishingDrop}
              onClick={() => {
                void handlePublish();
              }}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-sm font-bold text-white shadow-[0_6px_20px_rgba(239,68,68,0.35)] transition-colors cursor-pointer"
            >
              {publishedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  Published Live!
                </>
              ) : (
                <>
                  <CloudUpload className="w-4 h-4" />
                  {isPublishingDrop
                    ? "Publishing…"
                    : isSignedIn
                    ? "Publish to Cloud Feed"
                    : "Sign In & Publish"}
                </>
              )}
            </button>
          </section>

          {/* Instant Share Links */}
          <section className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Instant Links
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-11 px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    Playable Link Copied
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 text-red-400" />
                    Copy Playable Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyChallenge}
                className="h-11 px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedChallenge ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    Challenge Link Copied
                  </>
                ) : (
                  <>
                    <Trophy className="w-4 h-4 text-amber-400" />
                    Copy Score Challenge
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Clean Standalone Export */}
          <section className="rounded-2xl border border-white/10 bg-[#0b0b10] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-white">Standalone HTML5 Export</h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Single clean file with zero ads or third-party SDK scripts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void handleDownloadStandalone();
              }}
              className="w-full h-11 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/12 text-xs font-bold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-red-400" />
              Download {slug}.html
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
