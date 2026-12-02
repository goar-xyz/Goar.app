import React from "react";
import { Play, Shield, Sparkles, Trash2, X } from "lucide-react";
import type { GameRecord } from "../engine3d/types";
import { GENRE_META } from "../games3d";
import { getLightingPreset } from "../engine3d/lightingPresets";
import { resolveGameArtwork } from "../studio/showcaseArt";
import { GameIconBadge } from "./GameIconBadge";

interface LibraryDrawerProps {
  open: boolean;
  games: GameRecord[];
  activeGameId: string;
  onClose: () => void;
  onSelectGame: (game: GameRecord) => void;
  onDeleteGame: (id: string) => void;
  onCustomizeDecal?: (game: GameRecord) => void;
  onCreateNew?: () => void;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

export const LibraryDrawer: React.FC<LibraryDrawerProps> = ({
  open,
  games,
  activeGameId,
  onClose,
  onSelectGame,
  onDeleteGame,
  onCustomizeDecal,
  onCreateNew,
  onSwitchHub,
}) => {
  if (!open) return null;

  const customGames = games.filter((g) => !g.isShowcase);
  const showcaseGames = games.filter((g) => g.isShowcase);

  const renderRow = (game: GameRecord) => {
    const isActive = game.id === activeGameId;
    const genreLabel = GENRE_META[game.blueprint.genre]?.label || game.blueprint.genre;
    const lighting = getLightingPreset(game.blueprint.lighting);

    const keyArt = resolveGameArtwork(game.blueprint, game.id).bannerUrl;

    return (
      <div
        key={game.id}
        className={`relative overflow-hidden flex items-center justify-between gap-3.5 px-4 py-3.5 rounded-2xl border transition-colors ${
          isActive
            ? "border-red-500/60 bg-red-500/10"
            : "border-white/10 bg-zinc-900/70 hover:border-white/25"
        }`}
      >
        {keyArt && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(11,11,16,0.92) 0%, rgba(11,11,16,0.55) 55%, rgba(11,11,16,0.88) 100%), url(${keyArt})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}
        <div className="relative z-10 flex items-center gap-3.5 min-w-0 flex-1">
          <GameIconBadge
            blueprint={game.blueprint}
            gameId={game.id}
            source={game.source}
            size="md"
            onClick={
              onCustomizeDecal ? () => onCustomizeDecal(game) : undefined
            }
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-bold text-white truncate">
              {game.blueprint.title}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {genreLabel} · {lighting.label} · Best{" "}
              <span className="font-mono tabular-nums text-zinc-100">
                {game.bestScore.toLocaleString()}
              </span>
            </p>
            <p className="text-xs text-zinc-300 mt-0.5 truncate">
              {game.blueprint.tagline}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 shrink-0">
          {onCustomizeDecal && (
            <button
              type="button"
              onClick={() => onCustomizeDecal(game)}
              title="Customize App Icon & 3D World Decals"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-200 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline">Decal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectGame(game)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
              isActive
                ? "bg-zinc-800 text-zinc-100 border border-white/15"
                : "bg-red-600 text-white hover:bg-red-500"
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isActive ? "Playing" : "Play"}
          </button>

          {!game.isShowcase && (
            <button
              type="button"
              onClick={() => onDeleteGame(game.id)}
              aria-label={`Delete ${game.blueprint.title}`}
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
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
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">My 3D Games</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Your generated Three.js games and studio templates.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onCreateNew && (
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                New Game
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close library"
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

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
                  t.id === "library"
                    ? "bg-red-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto studio-scroll space-y-6">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 mb-3">
              Generated & Remixed Games ({customGames.length})
            </h3>
            {customGames.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-900/40 p-5 text-center space-y-3">
                <p className="text-xs text-zinc-400">
                  You haven&apos;t generated a custom 3D game yet. Tap Generate below to create one in seconds!
                </p>
                {onCreateNew && (
                  <button
                    type="button"
                    onClick={onCreateNew}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate First 3D Game
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">{customGames.map(renderRow)}</div>
            )}
          </section>

          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
              Studio 3D Templates ({showcaseGames.length})
            </h3>
            <div className="space-y-2.5">{showcaseGames.map(renderRow)}</div>
          </section>
        </div>
      </div>
    </div>
  );
};
