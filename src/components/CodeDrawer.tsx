import React, { useState } from "react";
import { Check, Copy, Download, Rocket, X } from "lucide-react";
import type { GameRecord } from "../engine3d/types";
import { buildStandaloneHtml } from "../engine3d/exportHtml";

interface CodeDrawerProps {
  open: boolean;
  game: GameRecord;
  onClose: () => void;
  onOpenPublish: () => void;
}

export const CodeDrawer: React.FC<CodeDrawerProps> = ({
  open,
  game,
  onClose,
  onOpenPublish,
}) => {
  const [tab, setTab] = useState<"source" | "blueprint">("source");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const displayText =
    tab === "source" ? game.source : JSON.stringify(game.blueprint, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleExportHtml = () => {
    const html = buildStandaloneHtml(game.blueprint, game.source);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = game.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "player-one-game"}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 top-[52px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.86)" }}
    >
      <div
        className="w-full max-w-4xl max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-white">
              {game.blueprint.title}
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-white/10">
              <button
                type="button"
                onClick={() => setTab("source")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  tab === "source"
                    ? "bg-red-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Three.js Code
              </button>
              <button
                type="button"
                onClick={() => setTab("blueprint")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  tab === "blueprint"
                    ? "bg-red-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                3D Blueprint
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-red-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={onOpenPublish}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 hover:text-white bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 rounded-xl transition-colors cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5" />
              SDKs
            </button>
            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export HTML5
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close source viewer"
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto studio-scroll p-5 text-xs font-mono leading-relaxed text-zinc-200 bg-[#09090d]">
          <code>{displayText}</code>
        </pre>
      </div>
    </div>
  );
};
