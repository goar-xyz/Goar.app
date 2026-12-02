import React, { useState } from "react";
import {
  Blocks,
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  Eye,
  FileJson,
  Gift,
  Globe,
  Layers,
  Lock,
  Pause,
  Play,
  Sparkles,
  Terminal,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from "lucide-react";
import type {
  ExportTarget,
  GameRecord,
  PlatformSdkCompliance,
  PlatformSdkEvent,
} from "../engine3d/types";
import type { GameVisibility } from "../studio/socialFeed";
import {
  buildPlayerOneManifest,
  buildStandaloneHtml,
} from "../engine3d/exportHtml";
import {
  ANIMATION_PRESETS,
  DESIGN_STYLE_PACKS,
  PREFAB_MODULES,
  WORLDCRAFT_MODULES,
} from "../engine3d/designLibrary";

interface PublishDrawerProps {
  open: boolean;
  game: GameRecord;
  activeDropId: string;
  activeVisibility: GameVisibility;
  isSignedIn: boolean;
  isPublishingDrop: boolean;
  compliance: PlatformSdkCompliance;
  events: PlatformSdkEvent[];
  muted: boolean;
  bloomEnabled: boolean;
  onClose: () => void;
  onPublishDrop: (visibility: GameVisibility) => Promise<void>;
  onCopyChallengeLink: () => void;
  onImportAgentSource: (source: string) => void;
  onApplyLibraryRemix?: (instruction: string) => void;
  onSimulatePause: () => void;
  onSimulateResume: () => void;
  onSimulateAudioToggle: (enabled: boolean) => void;
  onTestInterstitial: () => void;
  onTestRewarded: () => void;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

type PlatformSection = "sdk" | "mcp" | "design-library";

const TARGET_OPTIONS: Array<{
  id: ExportTarget;
  label: string;
  subtitle: string;
  sdkLine: string;
}> = [
  {
    id: "player-one-sdk",
    label: "Player One SDK Bundle",
    subtitle:
      "Production HTML5 Three.js package wired to window.PlayerOneSDK for instant cloud launch, scores, storage, and continue hooks.",
    sdkLine: "window.PlayerOneSDK + WebGL2 Three.js r170",
  },
  {
    id: "standalone",
    label: "Standalone HTML5",
    subtitle:
      "Zero-dependency single HTML file with local storage and built-in cover artwork start screen.",
    sdkLine: "Self-contained HTML5 · Zero external SDKs",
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
    desc: "Featured on the Player One feed and playable by anyone.",
    icon: Globe,
  },
  {
    id: "unlisted",
    label: "Unlisted Link",
    desc: "Direct link access only; hidden from the public feed.",
    icon: Eye,
  },
  {
    id: "private",
    label: "Private Draft",
    desc: "Visible only to your creator account during testing.",
    icon: Lock,
  },
];

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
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
  activeDropId,
  activeVisibility,
  isSignedIn,
  isPublishingDrop,
  compliance,
  events,
  muted,
  bloomEnabled,
  onClose,
  onPublishDrop,
  onCopyChallengeLink,
  onImportAgentSource,
  onApplyLibraryRemix,
  onSimulatePause,
  onSimulateResume,
  onSimulateAudioToggle,
  onTestInterstitial,
  onTestRewarded,
  onSwitchHub,
}) => {
  const [section, setSection] = useState<PlatformSection>("sdk");
  const [target, setTarget] = useState<ExportTarget>("player-one-sdk");
  const [selectedVis, setSelectedVis] = useState<GameVisibility>(activeVisibility || "public");
  const [exportBloom, setExportBloom] = useState(bloomEnabled);
  const [rewardedContinue, setRewardedContinue] = useState(true);
  const [exportedNote, setExportedNote] = useState<string | null>(null);
  const [copiedDropUrl, setCopiedDropUrl] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [copiedMcpConfig, setCopiedMcpConfig] = useState(false);
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const [mcpTestOutput, setMcpTestOutput] = useState<string | null>(null);
  const [testingMcp, setTestingMcp] = useState(false);
  const [agentImportOpen, setAgentImportOpen] = useState(false);
  const [agentCodeDraft, setAgentCodeDraft] = useState("");
  const [agentImportError, setAgentImportError] = useState<string | null>(null);

  if (!open) return null;

  const slug =
    game.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "player-one-game";

  const activeTargetInfo =
    TARGET_OPTIONS.find((t) => t.id === target) || TARGET_OPTIONS[0];

  const origin =
    typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  const liveShareUrl = `${origin}?game=${encodeURIComponent(activeDropId || game.id)}`;

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        "player-one-builder": {
          url: `${typeof window !== "undefined" ? window.location.origin : ""}/api/mcp`,
        },
      },
    },
    null,
    2
  );

  const handleCopyShareUrl = () => {
    void navigator.clipboard?.writeText(liveShareUrl).catch(() => {});
    setCopiedDropUrl(true);
    setTimeout(() => setCopiedDropUrl(false), 2000);
  };

  const handleCopyChallenge = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const handleCopyMcpConfig = () => {
    void navigator.clipboard?.writeText(mcpConfigJson).catch(() => {});
    setCopiedMcpConfig(true);
    setTimeout(() => setCopiedMcpConfig(false), 2000);
  };

  const handleCopySnippet = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSnippetId(id);
    setTimeout(() => setCopiedSnippetId(null), 1800);
  };

  const handleTestMcpEndpoint = async () => {
    setTestingMcp(true);
    setMcpTestOutput(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      });
      const data = await res.json();
      const toolNames = Array.isArray(data?.result?.tools)
        ? data.result.tools.map((t: { name: string }) => t.name).join(", ")
        : "Connected";
      setMcpTestOutput(`Player One Builder MCP Online · Tools: ${toolNames}`);
    } catch (err) {
      setMcpTestOutput(
        err instanceof Error ? err.message : "Could not reach /api/mcp"
      );
    } finally {
      setTestingMcp(false);
    }
  };

  const handleApplyAgentCode = () => {
    const trimmed = agentCodeDraft.trim();
    if (!trimmed.includes("function createGame")) {
      setAgentImportError("Script must define function createGame(ctx) { ... }");
      return;
    }
    setAgentImportError(null);
    onImportAgentSource(trimmed);
    setAgentImportOpen(false);
    setAgentCodeDraft("");
    setExportedNote("Mounted agent 3D script live in viewport.");
    setTimeout(() => setExportedNote(null), 3200);
  };

  const handleExportHtml = () => {
    const html = buildStandaloneHtml(game.blueprint, game.source, {
      target,
      enableBloom: exportBloom,
      interstitialOnReplay: false,
      rewardedContinue,
    });
    const suffix = target === "standalone" ? "-standalone" : "-p1sdk";
    downloadTextFile(`${slug}${suffix}.html`, html, "text/html;charset=utf-8");
    setExportedNote(`Exported ${slug}${suffix}.html (${Math.round(html.length / 1024)} KB)`);
    setTimeout(() => setExportedNote(null), 3200);
  };

  const handleExportManifest = () => {
    const json = buildPlayerOneManifest(game.blueprint, selectedVis);
    downloadTextFile("player-one-manifest.json", json, "application/json;charset=utf-8");
    setExportedNote("Downloaded player-one-manifest.json");
    setTimeout(() => setExportedNote(null), 2800);
  };

  const checklist = [
    {
      label: "First Frame Ready",
      api: "PlayerOneSDK.ready()",
      ok: compliance.firstFrameReady,
    },
    {
      label: "Audio Mute Sync",
      api: "PlayerOneSDK.onAudioChange()",
      ok: compliance.audioSubscribed,
    },
    {
      label: "Pause / Resume Lifecycle",
      api: "PlayerOneSDK.onPause() / onResume()",
      ok: compliance.pauseResumeBound,
    },
    {
      label: "Live Score Submission",
      api: "PlayerOneSDK.submitScore()",
      ok: compliance.scoreReported,
      note:
        compliance.lastScoreSent > 0
          ? `Last: ${compliance.lastScoreSent.toLocaleString()}`
          : "Play a run to verify",
    },
    {
      label: "Second Wind Continue Hook",
      api: "PlayerOneSDK.requestBreak('rewarded')",
      ok: compliance.rewardedTested,
      note: compliance.rewardedTested ? "Verified" : "Click Test below",
    },
  ];

  return (
    <div
      className="fixed inset-0 top-[52px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.86)" }}
    >
      <div
        className="w-full max-w-4xl max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {onSwitchHub && (
          <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0b0b0f]">
            {(
              [
                { id: "library", label: "My Games" },
                { id: "social", label: "Community" },
                { id: "publish", label: "SDK, MCP & Library" },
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

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Player One Platform — SDK, Builder MCP &amp; Design Library
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {game.blueprint.title} · First-party runtime SDK, structured agent MCP, and modular 3D asset library
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close platform drawer"
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 3-Section Switcher */}
        <div className="flex items-center gap-2 px-5 sm:px-6 py-3 border-b border-white/10 bg-[#0d0d12]">
          {(
            [
              { id: "sdk", label: "Player One SDK & Publish", icon: CloudUpload },
              { id: "mcp", label: "Builder MCP (Agents)", icon: Terminal },
              { id: "design-library", label: "Design & Animation Library", icon: Layers },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-red-600/20 text-white border border-red-500/60"
                    : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-white/10"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? "text-red-400" : "text-zinc-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6 space-y-6">
          {/* SECTION 1: PLAYER ONE SDK & CLOUD PUBLISH */}
          {section === "sdk" && (
            <>
              <section className="rounded-2xl border border-red-500/35 bg-[#161014] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                      Player One Cloud Publish
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                      Deploy Instant Playable Link
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">
                    Visibility:{" "}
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
                          <Icon className={`w-3.5 h-3.5 ${active ? "text-red-400" : "text-zinc-400"}`} />
                          <span>{v.label}</span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{v.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-[#0b0b0f] border border-white/10 rounded-xl px-3 py-2">
                    <span className="text-[11px] font-mono text-zinc-400 truncate flex-1">
                      {liveShareUrl}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyShareUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                    >
                      {copiedDropUrl ? (
                        <>
                          <Check className="w-3 h-3 text-red-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy URL
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isPublishingDrop}
                    onClick={() => {
                      void onPublishDrop(selectedVis);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    {isPublishingDrop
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

              {/* HTML5 Export */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-white">Export First-Party HTML5 Bundle</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TARGET_OPTIONS.map((opt) => {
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
                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{opt.subtitle}</p>
                        <div className="text-[10px] font-mono text-zinc-400 mt-2">{opt.sdkLine}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-zinc-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exportBloom}
                      onChange={(e) => setExportBloom(e.target.checked)}
                      className="accent-red-500 w-3.5 h-3.5"
                    />
                    HDR Selective Bloom
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rewardedContinue}
                      onChange={(e) => setRewardedContinue(e.target.checked)}
                      className="accent-red-500 w-3.5 h-3.5"
                    />
                    Second Wind Continue Hook
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleExportHtml}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export HTML5 Bundle ({activeTargetInfo.label.split(" ")[0]})
                  </button>

                  <button
                    type="button"
                    onClick={handleExportManifest}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5 text-red-400" />
                    player-one-manifest.json
                  </button>

                  {exportedNote && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-red-300 font-medium">
                      <Check className="w-3.5 h-3.5" />
                      {exportedNote}
                    </span>
                  )}
                </div>
              </section>

              <hr className="border-white/10" />

              {/* First-Party PlayerOneSDK Sandbox Tester */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-white">PlayerOneSDK Lifecycle</h3>
                    <span className="text-xs font-mono text-zinc-400">
                      {compliance.platformId}
                    </span>
                  </div>
                  <div className="mt-3 divide-y divide-white/8 border-t border-b border-white/8">
                    {checklist.map((item) => (
                      <div
                        key={item.label}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white">{item.label}</div>
                          <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                            {item.api}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                            item.ok ? "text-red-400" : "text-zinc-500"
                          }`}
                        >
                          {item.ok ? item.note || "Ready" : item.note || "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-semibold text-white">SDK Sandbox Tester</h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Verify pause, audio sync, and session break hooks against the live 3D game.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onSimulatePause}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                    <button
                      type="button"
                      onClick={onSimulateResume}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimulateAudioToggle(muted)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                    >
                      {muted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      {muted ? "Unmute" : "Mute"}
                    </button>
                    <button
                      type="button"
                      onClick={onTestInterstitial}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                    >
                      <Tv className="w-3.5 h-3.5" />
                      Test Break
                    </button>
                    <button
                      type="button"
                      onClick={onTestRewarded}
                      className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-red-300 hover:text-white bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 rounded-xl transition-colors cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Test Second Wind Continue
                    </button>
                  </div>

                  {events.length > 0 && (
                    <div className="mt-4 max-h-32 overflow-y-auto studio-scroll rounded-xl border border-white/8 bg-[#09090d] divide-y divide-white/6 font-mono text-[11px]">
                      {events.slice(0, 8).map((ev) => (
                        <div
                          key={ev.id}
                          className="px-3 py-1.5 flex items-baseline justify-between gap-2"
                        >
                          <span className="text-red-400 truncate">{ev.method}</span>
                          <span className="text-zinc-400 truncate flex-1 text-right">{ev.detail}</span>
                          <span className="text-zinc-500 tabular-nums shrink-0">{ev.time}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {/* SECTION 2: FIRST-PARTY PLAYER ONE BUILDER MCP */}
          {section === "mcp" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-[#0d0d12] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                      Player One Builder MCP (JSON-RPC 2.0)
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                      Structured Agent Protocol for Composing Unique 3D Games
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void handleTestMcpEndpoint();
                      }}
                      disabled={testingMcp}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-200 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5 text-red-400" />
                      {testingMcp ? "Checking…" : "Verify /api/mcp"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgentImportOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      Mount Agent Script
                    </button>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  Point any MCP-compatible agent at your first-party endpoint below to inspect the{" "}
                  <code className="text-red-300">list_design_library</code> catalog, paint bespoke artwork with{" "}
                  <code className="text-red-300">generate_artwork</code>, and build or remix playable worlds with{" "}
                  <code className="text-red-300">assemble_3d_game</code> and{" "}
                  <code className="text-red-300">remix_3d_game</code>.
                </p>

                <div className="relative rounded-xl border border-white/10 bg-[#08080b] p-3.5 font-mono text-[11px] text-zinc-300 overflow-x-auto">
                  <pre className="leading-relaxed">{mcpConfigJson}</pre>
                  <button
                    type="button"
                    onClick={handleCopyMcpConfig}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-sans font-semibold text-white cursor-pointer"
                  >
                    {copiedMcpConfig ? (
                      <>
                        <Check className="w-3 h-3 text-red-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy JSON
                      </>
                    )}
                  </button>
                </div>

                {mcpTestOutput && (
                  <div className="px-3.5 py-2.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs font-mono text-red-200">
                    {mcpTestOutput}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  {[
                    { name: "get_sdk_spec", desc: "Full createGame(ctx) + PlayerOneSDK contract" },
                    { name: "list_design_library", desc: "8 style packs, 8 animations, 24 prefabs, 11 behaviors" },
                    { name: "generate_artwork", desc: "ADK + Nano Banana 1:1 icon & 16:9 cover art" },
                    { name: "assemble_3d_game", desc: "Compose a unique playable 3D game from library parts" },
                    { name: "remix_3d_game", desc: "Apply surgical gameplay & visual edits to live code" },
                    { name: "list_showcase_templates", desc: "Inspect the 6 reference 3D game engines" },
                  ].map((tool) => (
                    <div
                      key={tool.name}
                      className="p-3 rounded-xl border border-white/8 bg-[#09090d]"
                    >
                      <div className="font-mono text-xs font-bold text-red-400">{tool.name}</div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{tool.desc}</p>
                    </div>
                  ))}
                </div>

                {agentImportOpen && (
                  <div className="rounded-xl border border-red-500/40 bg-[#130f12] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        Paste createGame(ctx) Script from Your Agent
                      </span>
                      <button
                        type="button"
                        onClick={() => setAgentImportOpen(false)}
                        className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <textarea
                      value={agentCodeDraft}
                      onChange={(e) => setAgentCodeDraft(e.target.value)}
                      rows={5}
                      placeholder="function createGame(ctx) { ... }"
                      className="w-full rounded-xl bg-[#09090d] border border-white/10 focus:border-red-500 p-2.5 font-mono text-xs text-zinc-200 outline-none"
                    />
                    {agentImportError && (
                      <p className="text-xs text-red-400">{agentImportError}</p>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleApplyAgentCode}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                      >
                        Verify &amp; Mount Live
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION 3: EXTENSIVE DESIGN, ANIMATION & MODULAR 3D LIBRARY */}
          {section === "design-library" && (
            <div className="space-y-6">
              {/* Visual Design Style Packs */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Design Style Packs ({DESIGN_STYLE_PACKS.length})
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Curated lighting, PBR material recipes, and Nano Banana art prompts.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DESIGN_STYLE_PACKS.map((pack) => (
                    <div
                      key={pack.id}
                      className="p-3.5 rounded-2xl border border-white/10 bg-[#0d0d12] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{pack.name}</span>
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: pack.primaryColor }}
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: pack.accentColor }}
                            />
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-300 mt-1 leading-snug">{pack.tagline}</p>
                        <p className="text-[10px] font-mono text-zinc-500 mt-1.5">
                          {pack.lighting} · {pack.weather}
                        </p>
                      </div>
                      {onApplyLibraryRemix && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyLibraryRemix(
                              `Restyle this 3D game using the "${pack.name}" Design Pack: lighting="${pack.lighting}", primary="${pack.primaryColor}", accent="${pack.accentColor}", weather="${pack.weather}". ${pack.surfaceRecipe}.`
                            );
                            onClose();
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-600 border border-white/10 text-[11px] font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <Wand2 className="w-3 h-3" />
                          Apply Style Pack to Game
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Procedural 3D Animation Presets */}
              <section className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    3D Animation &amp; Juice Library ({ANIMATION_PRESETS.length})
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Zero-GC motion presets ready to inject into any game or call via Builder MCP.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ANIMATION_PRESETS.map((anim) => (
                    <div
                      key={anim.id}
                      className="p-3.5 rounded-2xl border border-white/10 bg-[#0d0d12] space-y-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-white">{anim.name}</span>
                        <span className="text-[10px] font-mono uppercase text-red-400">
                          {anim.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-snug">{anim.description}</p>
                      <pre className="p-2.5 rounded-xl bg-[#07070a] border border-white/8 text-[10px] font-mono text-zinc-300 overflow-x-auto leading-relaxed">
                        {anim.codeSnippet}
                      </pre>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopySnippet(anim.id, anim.codeSnippet)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                        >
                          {copiedSnippetId === anim.id ? (
                            <>
                              <Check className="w-3 h-3 text-red-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy Code
                            </>
                          )}
                        </button>
                        {onApplyLibraryRemix && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyLibraryRemix(
                                `Add the "${anim.name}" animation preset (${anim.description}) cleanly into the active game's update loop.`
                              );
                              onClose();
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600 border border-red-500/40 text-[11px] font-bold text-red-200 hover:text-white transition-colors cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            Add to Game
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Modular 3D Prefabs & WorldCraft Kits */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Blocks className="w-4 h-4 text-red-400" />
                  <h3 className="text-sm font-bold text-white">
                    Modular 3D Prefabs ({PREFAB_MODULES.length}) &amp; WorldCraft Kits ({WORLDCRAFT_MODULES.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PREFAB_MODULES.map((p) => (
                    <div
                      key={p.id}
                      className="p-2.5 rounded-xl border border-white/8 bg-[#0b0b10]"
                    >
                      <div className="text-[11px] font-mono font-bold text-zinc-100 truncate">
                        {p.method}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{p.summary}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {WORLDCRAFT_MODULES.map((w) => (
                    <div
                      key={w.id}
                      className="p-2.5 rounded-xl border border-white/8 bg-[#0b0b10]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-red-400 truncate">
                          {w.method}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-zinc-500">
                          {w.kind}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{w.summary}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
