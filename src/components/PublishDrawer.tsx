import React, { useState } from "react";
import {
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Gift,
  Globe,
  Lock,
  Pause,
  Play,
  Terminal,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  ExportTarget,
  GameRecord,
  PlatformSdkCompliance,
  PlatformSdkEvent,
} from "../engine3d/types";
import type { PlayDropVisibility } from "../studio/socialFeed";
import {
  buildGameSnacksManifest,
  buildPlaydropManifest,
  buildPlaygamaBridgeConfig,
  buildStandaloneHtml,
} from "../engine3d/exportHtml";

interface PublishDrawerProps {
  open: boolean;
  game: GameRecord;
  activeDropId: string;
  activeVisibility: PlayDropVisibility;
  isSignedIn: boolean;
  isPublishingDrop: boolean;
  compliance: PlatformSdkCompliance;
  events: PlatformSdkEvent[];
  muted: boolean;
  bloomEnabled: boolean;
  onClose: () => void;
  onPublishDrop: (visibility: PlayDropVisibility) => Promise<void>;
  onCopyChallengeLink: () => void;
  onImportAgentSource: (source: string) => void;
  onSimulatePause: () => void;
  onSimulateResume: () => void;
  onSimulateAudioToggle: (enabled: boolean) => void;
  onTestInterstitial: () => void;
  onTestRewarded: () => void;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

const TARGET_OPTIONS: Array<{
  id: ExportTarget;
  label: string;
  subtitle: string;
  sdkLine: string;
}> = [
  {
    id: "playdrop",
    label: "PlayDrop Cloud",
    subtitle:
      "Instant PlayDrop HTML5 bundle with PlayDrop challenge link support, cloud score hooks, and zero-config browser launch.",
    sdkLine: "PlayDrop Instant Cloud + mcp.playdrop.ai/mcp",
  },
  {
    id: "dual",
    label: "Dual-SDK Universal",
    subtitle:
      "Auto-detects Google GameSnacks or Playgama Bridge at runtime, plus standalone fallback.",
    sdkLine: "GameSnacks Developer SDK v2 + Playgama Bridge v1",
  },
  {
    id: "gamesnacks",
    label: "Google GameSnacks",
    subtitle:
      "Injects official GameSnacks SDK v2 with firstFrameReady, audio.subscribe, onPause/onResume, score.update, and ad.break.",
    sdkLine: "sdks.gamesnacks.com/developer/v2/index.js",
  },
  {
    id: "playgama",
    label: "Playgama Bridge",
    subtitle:
      "Ships with playgama-bridge.js and playgama-bridge-config.json for CrazyGames, Poki, Yandex, Telegram, VK, and MSN.",
    sdkLine: "bridge.playgama.com/v1/stable/playgama-bridge.js",
  },
  {
    id: "standalone",
    label: "Standalone HTML5",
    subtitle:
      "Single self-contained HTML5 Three.js file with zero external portal scripts.",
    sdkLine: "Self-contained WebGL2 + Three.js r170",
  },
];

const VISIBILITY_OPTIONS: Array<{
  id: PlayDropVisibility;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "public",
    label: "Public Feed",
    desc: "Featured in the global Player One × PlayDrop 3D feed & playable by everyone.",
    icon: Globe,
  },
  {
    id: "unlisted",
    label: "Unlisted Link",
    desc: "Hidden from the public feed; instant-play for anyone with your ?drop= link.",
    icon: Eye,
  },
  {
    id: "private",
    label: "Private Draft",
    desc: "Locked to your creator account for private testing before dropping live.",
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
  onSimulatePause,
  onSimulateResume,
  onSimulateAudioToggle,
  onTestInterstitial,
  onTestRewarded,
  onSwitchHub,
}) => {
  const [target, setTarget] = useState<ExportTarget>("playdrop");
  const [selectedVis, setSelectedVis] = useState<PlayDropVisibility>(activeVisibility || "public");
  const [exportBloom, setExportBloom] = useState(bloomEnabled);
  const [interstitialOnReplay, setInterstitialOnReplay] = useState(true);
  const [rewardedContinue, setRewardedContinue] = useState(true);
  const [exportedNote, setExportedNote] = useState<string | null>(null);
  const [copiedDropUrl, setCopiedDropUrl] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [copiedMcpConfig, setCopiedMcpConfig] = useState(false);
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
  const liveDropUrl = `${origin}?drop=${encodeURIComponent(activeDropId || game.id)}`;

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        "player-one-playdrop": {
          url: `${typeof window !== "undefined" ? window.location.origin : ""}/api/mcp`,
        },
        "playdrop-cloud": {
          url: "https://mcp.playdrop.ai/mcp",
        },
      },
    },
    null,
    2
  );

  const handleCopyDropUrl = () => {
    void navigator.clipboard?.writeText(liveDropUrl).catch(() => {});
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
    setTimeout(() => setCopiedMcpConfig(false), 2200);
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
      setMcpTestOutput(`PlayDrop MCP Online (JSON-RPC 2.0) · Tools: ${toolNames}`);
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
      setAgentImportError("Code must define function createGame(ctx) { ... }");
      return;
    }
    setAgentImportError(null);
    onImportAgentSource(trimmed);
    setAgentImportOpen(false);
    setAgentCodeDraft("");
    setExportedNote("Mounted external PlayDrop / Claude Code 3D script live!");
    setTimeout(() => setExportedNote(null), 3200);
  };

  const handleExportHtml = () => {
    const html = buildStandaloneHtml(game.blueprint, game.source, {
      target,
      enableBloom: exportBloom,
      interstitialOnReplay,
      rewardedContinue,
    });
    const suffix = target === "standalone" ? "" : `-${target}`;
    downloadTextFile(`${slug}${suffix}.html`, html, "text/html;charset=utf-8");
    setExportedNote(`Exported ${slug}${suffix}.html (${Math.round(html.length / 1024)} KB)`);
    setTimeout(() => setExportedNote(null), 3200);
  };

  const handleExportPlaydropManifest = () => {
    const json = buildPlaydropManifest(game.blueprint, selectedVis);
    downloadTextFile("playdrop-manifest.json", json, "application/json;charset=utf-8");
    setExportedNote("Downloaded playdrop-manifest.json");
    setTimeout(() => setExportedNote(null), 2800);
  };

  const handleExportPlaygamaConfig = () => {
    const json = buildPlaygamaBridgeConfig(game.blueprint);
    downloadTextFile("playgama-bridge-config.json", json, "application/json;charset=utf-8");
    setExportedNote("Downloaded playgama-bridge-config.json");
    setTimeout(() => setExportedNote(null), 2800);
  };

  const handleExportGameSnacksManifest = () => {
    const json = buildGameSnacksManifest(game.blueprint);
    downloadTextFile("gamesnacks-manifest.json", json, "application/json;charset=utf-8");
    setExportedNote("Downloaded gamesnacks-manifest.json");
    setTimeout(() => setExportedNote(null), 2800);
  };

  const checklist = [
    {
      label: "First Frame Ready",
      api: "GameSnacks.game.firstFrameReady() · bridge game_ready",
      ok: compliance.firstFrameReady,
    },
    {
      label: "Host Audio Mute Sync",
      api: "GameSnacks.audio.subscribe() · visibility mute",
      ok: compliance.audioSubscribed,
    },
    {
      label: "Pause / Resume Lifecycle",
      api: "GameSnacks.game.onPause/onResume · visibility_state_changed",
      ok: compliance.pauseResumeBound,
    },
    {
      label: "Live Score Reporting",
      api: "GameSnacks.score.update() · bridge.leaderboard",
      ok: compliance.scoreReported,
      note:
        compliance.lastScoreSent > 0
          ? `Last: ${compliance.lastScoreSent.toLocaleString()}`
          : "Play a run to verify",
    },
    {
      label: "Interstitial Ad Break",
      api: "GameSnacks.ad.break('next') · bridge.advertisement.showInterstitial",
      ok: compliance.adBreakTested,
      note: compliance.adBreakTested ? "Verified" : "Click Test below",
    },
    {
      label: "Rewarded Second Wind",
      api: "GameSnacks.ad.break('reward') · bridge.advertisement.showRewarded",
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
                { id: "publish", label: "PlayDrop & SDKs" },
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
              PlayDrop Cloud, MCP Agent Plugin & Distribution SDKs
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {game.blueprint.title} · Instant Cloud Drops (Public / Unlisted / Private), PlayDrop MCP & GameSnacks/Playgama
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish panel"
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6 space-y-6">
          {/* 1. PlayDrop Instant Cloud Drop & Visibility Controls (Public / Unlisted / Private) */}
          <section className="rounded-2xl border border-red-500/35 bg-[#161014] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                  PlayDrop Instant Cloud Drop
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                  Deploy & Share Instant Playable URL
                </h3>
              </div>
              <span className="text-[11px] font-mono text-zinc-400">
                Current visibility:{" "}
                <strong className="text-red-400 uppercase">{activeVisibility}</strong>
              </span>
            </div>

            {/* Visibility Mode Selector */}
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

            {/* Instant Drop URL + Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 flex items-center gap-2 bg-[#0b0b0f] border border-white/10 rounded-xl px-3 py-2">
                <span className="text-[11px] font-mono text-zinc-400 truncate flex-1">
                  {liveDropUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyDropUrl}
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
                      Copy Drop URL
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
                  ? "Dropping…"
                  : isSignedIn
                  ? `Publish ${selectedVis.toUpperCase()} Drop`
                  : "Sign In & Publish Drop"}
              </button>

              <button
                type="button"
                onClick={handleCopyChallenge}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-red-500/40 text-xs font-bold text-red-300 whitespace-nowrap cursor-pointer"
              >
                {copiedChallenge ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-red-400" />
                    Challenge Link Copied
                  </>
                ) : (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-red-400" />
                    Drop Challenge Link
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 2. PlayDrop MCP Server & External AI Agent Connector (Claude Code / Cursor / Codex) */}
          <section className="rounded-2xl border border-white/10 bg-[#0d0d12] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                  PlayDrop MCP Server & Agent Plugin (playdrop-ai)
                </div>
                <h3 className="text-sm font-bold text-white mt-0.5">
                  Connect Claude Code, Cursor, Codex, or ChatGPT via Model Context Protocol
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
                  {testingMcp ? "Probing MCP…" : "Verify /api/mcp"}
                </button>
                <button
                  type="button"
                  onClick={() => setAgentImportOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Import Agent Code
                </button>
              </div>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Add this MCP block to <code className="text-zinc-200">.cursor/mcp.json</code> or{" "}
              <code className="text-zinc-200">claude_desktop_config.json</code> to let external coding agents call{" "}
              <code className="text-red-300">get_documentation</code>,{" "}
              <code className="text-red-300">generate_3d_game</code>, and{" "}
              <code className="text-red-300">tweak_3d_game</code> directly against Player One & PlayDrop:
            </p>

            <div className="relative rounded-xl border border-white/10 bg-[#08080b] p-3 font-mono text-[11px] text-zinc-300 overflow-x-auto">
              <pre className="leading-relaxed">{mcpConfigJson}</pre>
              <button
                type="button"
                onClick={handleCopyMcpConfig}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-sans font-semibold text-white cursor-pointer"
              >
                {copiedMcpConfig ? (
                  <>
                    <Check className="w-3 h-3 text-red-400" />
                    Copied MCP Config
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
              <div className="px-3 py-2 rounded-xl border border-red-500/40 bg-red-500/10 text-xs font-mono text-red-200">
                {mcpTestOutput}
              </div>
            )}

            {agentImportOpen && (
              <div className="rounded-xl border border-red-500/40 bg-[#130f12] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Paste 3D Game Script from Claude Code / Cursor / PlayDrop MCP
                  </span>
                  <button
                    type="button"
                    onClick={() => setAgentImportOpen(false)}
                    className="text-xs text-zinc-400 hover:text-white"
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
                    Mount & Verify in 3D Engine
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 3. Target Platform Selector */}
          <section>
            <h3 className="text-sm font-semibold text-white">HTML5 Distribution Bundle Target</h3>
            <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-5 gap-2 p-1 rounded-2xl bg-zinc-900 border border-white/10">
              {TARGET_OPTIONS.map((opt) => {
                const selected = target === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id)}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap truncate cursor-pointer ${
                      selected
                        ? "bg-red-600 text-white"
                        : "text-zinc-300 hover:text-white hover:bg-white/6"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-zinc-400">
              <p>{activeTargetInfo.subtitle}</p>
              <span className="font-mono text-[11px] text-zinc-300 shrink-0">
                {activeTargetInfo.sdkLine}
              </span>
            </div>

            {/* Build Options */}
            <div className="mt-4 flex flex-wrap items-center gap-5 pt-3 border-t border-white/8 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportBloom}
                  onChange={(e) => setExportBloom(e.target.checked)}
                  className="accent-red-500 w-3.5 h-3.5"
                />
                GPU HDR Selective Bloom
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={interstitialOnReplay}
                  onChange={(e) => setInterstitialOnReplay(e.target.checked)}
                  className="accent-red-500 w-3.5 h-3.5"
                />
                Interstitial Break Between Runs
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rewardedContinue}
                  onChange={(e) => setRewardedContinue(e.target.checked)}
                  className="accent-red-500 w-3.5 h-3.5"
                />
                Rewarded Second Wind Continue
              </label>
            </div>

            {/* Export Actions */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportHtml}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Production HTML5
              </button>

              {(target === "playdrop" || target === "dual") && (
                <button
                  type="button"
                  onClick={handleExportPlaydropManifest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-red-400" />
                  playdrop-manifest.json
                </button>
              )}

              {(target === "playgama" || target === "dual") && (
                <button
                  type="button"
                  onClick={handleExportPlaygamaConfig}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-red-400" />
                  playgama-bridge-config.json
                </button>
              )}

              {(target === "gamesnacks" || target === "dual") && (
                <button
                  type="button"
                  onClick={handleExportGameSnacksManifest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-red-400" />
                  gamesnacks-manifest.json
                </button>
              )}

              {exportedNote && (
                <span className="inline-flex items-center gap-1.5 text-xs text-red-300 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  {exportedNote}
                </span>
              )}
            </div>
          </section>

          <hr className="border-white/10" />

          {/* 4. Live Compliance Audit + Interactive Sandbox Tester */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section>
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-white">SDK Lifecycle Readiness</h3>
                <span className="text-xs font-mono text-zinc-400">
                  Host: {compliance.platformId}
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
              <h3 className="text-sm font-semibold text-white">
                Interactive Host Sandbox
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Trigger real GameSnacks and Playgama Bridge callbacks against the live 3D game to verify pause, mute, and ad-break compliance.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onSimulatePause}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Host Pause
                </button>
                <button
                  type="button"
                  onClick={onSimulateResume}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Host Resume
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateAudioToggle(muted)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  {muted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {muted ? "Host Unmute" : "Host Mute"}
                </button>
                <button
                  type="button"
                  onClick={onTestInterstitial}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <Tv className="w-3.5 h-3.5" />
                  Test Interstitial
                </button>
                <button
                  type="button"
                  onClick={onTestRewarded}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-red-300 hover:text-white bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 rounded-xl transition-colors cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" />
                  Test Rewarded Ad Break (Second Wind)
                </button>
              </div>

              {/* Recent SDK Event Trace */}
              <div className="mt-4">
                <div className="text-xs font-medium text-zinc-300 mb-1.5">
                  Recent SDK Calls
                </div>
                <div className="max-h-36 overflow-y-auto studio-scroll rounded-xl border border-white/8 bg-[#09090d] divide-y divide-white/6 font-mono text-[11px]">
                  {events.length === 0 ? (
                    <div className="px-3 py-3 text-zinc-500">
                      No SDK events recorded yet.
                    </div>
                  ) : (
                    events.slice(0, 12).map((ev) => (
                      <div
                        key={ev.id}
                        className="px-3 py-1.5 flex items-baseline justify-between gap-2"
                      >
                        <span className="text-red-400 truncate">{ev.method}</span>
                        <span className="text-zinc-400 truncate flex-1 text-right">
                          {ev.detail}
                        </span>
                        <span className="text-zinc-500 tabular-nums shrink-0">{ev.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
