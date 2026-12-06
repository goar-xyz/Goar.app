import React, { useMemo, useState } from "react";
import {
  Car,
  Check,
  Compass,
  Crosshair,
  FolderHeart,
  Gamepad2,
  Globe,
  Heart,
  Mountain,
  Orbit,
  Plane,
  Play,
  Search,
  Share2,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Wand2,
  Waves,
  X,
  Zap,
} from "lucide-react";
import type { GameRecord } from "../engine3d/types";
import type { SocialFeedGame } from "../studio/socialFeed";
import { FLAGSHIP_CATEGORIES, GENRE_META } from "../games3d";
import { GameIconBadge } from "./GameIconBadge";

interface LibraryDrawerProps {
  open: boolean;
  games: GameRecord[];
  feedGames: SocialFeedGame[];
  activeGameId: string;
  onClose: () => void;
  onSelectGame: (game: GameRecord) => void;
  onSelectFeedGame?: (game: SocialFeedGame) => void;
  onDeleteGame: (id: string) => void;
  onForkRemix?: (game: GameRecord) => void;
  onShareGame?: (game: GameRecord) => void;
  onCreateNew?: () => void;
}

type ExploreScope = "all" | "my-games" | "community";

function getCategoryIcon(category: string): React.ComponentType<{ className?: string }> {
  const c = category.toLowerCase();
  if (c === "all") return Compass;
  if (c.includes("racing") || c.includes("drive")) return Car;
  if (c.includes("fps") || c.includes("shoot")) return Crosshair;
  if (c.includes("ocean") || c.includes("boat") || c.includes("sea")) return Waves;
  if (c.includes("flight") || c.includes("sky") || c.includes("jet")) return Plane;
  if (c.includes("parkour") || c.includes("climb")) return Mountain;
  if (c.includes("slasher") || c.includes("cyber") || c.includes("ronin")) return Swords;
  if (c.includes("survivor") || c.includes("bullet")) return Zap;
  if (c.includes("coaster") || c.includes("warp")) return Orbit;
  return Gamepad2;
}

interface UnifiedExploreItem {
  id: string;
  record: GameRecord;
  feedGame?: SocialFeedGame;
  authorHandle: string;
  likesCount: number;
  playsCount: number;
  highScore: number;
  isCommunity: boolean;
  isCustomLocal: boolean;
}

export const LibraryDrawer: React.FC<LibraryDrawerProps> = ({
  open,
  games,
  feedGames,
  activeGameId,
  onSelectGame,
  onSelectFeedGame,
  onDeleteGame,
  onForkRemix,
  onShareGame,
  onCreateNew,
}) => {
  const [scope, setScope] = useState<ExploreScope>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const unifiedItems = useMemo<UnifiedExploreItem[]>(() => {
    const feedMap = new Map<string, SocialFeedGame>();
    for (const fg of feedGames) {
      feedMap.set(fg.id, fg);
    }

    const seen = new Set<string>();
    const list: UnifiedExploreItem[] = [];

    // 1. User's own generated & remixed games first
    for (const g of games) {
      if (g.isShowcase) continue;
      seen.add(g.id);
      const fg = feedMap.get(g.id);
      list.push({
        id: g.id,
        record: g,
        feedGame: fg,
        authorHandle: fg?.authorHandle || "you",
        likesCount: fg?.likesCount ?? 0,
        playsCount: fg?.playsCount ?? 1,
        highScore: Math.max(g.bestScore || 0, fg?.highScore || 0),
        isCommunity: Boolean(fg && !fg.isShowcase),
        isCustomLocal: true,
      });
    }

    // 2. Live community published games from Firestore
    for (const fg of feedGames) {
      if (fg.isShowcase || seen.has(fg.id)) continue;
      seen.add(fg.id);
      list.push({
        id: fg.id,
        record: {
          id: fg.id,
          blueprint: fg.blueprint,
          source: fg.source,
          bestScore: fg.highScore,
          isShowcase: false,
          createdAt: fg.createdAtMs,
        },
        feedGame: fg,
        authorHandle: fg.authorHandle,
        likesCount: fg.likesCount,
        playsCount: fg.playsCount,
        highScore: fg.highScore,
        isCommunity: true,
        isCustomLocal: false,
      });
    }

    // 3. All 100 flagship games
    for (const g of games) {
      if (!g.isShowcase || seen.has(g.id)) continue;
      seen.add(g.id);
      const fg = feedMap.get(g.id);
      list.push({
        id: g.id,
        record: g,
        feedGame: fg,
        authorHandle: fg?.authorHandle || "goar",
        likesCount: fg?.likesCount ?? 0,
        playsCount: fg?.playsCount ?? 0,
        highScore: Math.max(g.bestScore || 0, fg?.highScore || 0),
        isCommunity: false,
        isCustomLocal: false,
      });
    }

    return list;
  }, [games, feedGames]);

  const counts = useMemo(() => {
    let myCount = 0;
    let communityCount = 0;
    for (const item of unifiedItems) {
      if (item.isCustomLocal) myCount++;
      if (item.isCommunity) communityCount++;
    }
    return {
      all: unifiedItems.length,
      my: myCount,
      community: communityCount,
    };
  }, [unifiedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedItems.filter((item) => {
      if (scope === "my-games" && !item.isCustomLocal) return false;
      if (scope === "community" && !item.isCommunity) return false;
      if (
        selectedCategory !== "All" &&
        item.record.blueprint.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const bp = item.record.blueprint;
      return (
        bp.title.toLowerCase().includes(q) ||
        bp.tagline.toLowerCase().includes(q) ||
        (bp.category || "").toLowerCase().includes(q) ||
        item.authorHandle.toLowerCase().includes(q)
      );
    });
  }, [unifiedItems, scope, selectedCategory, searchQuery]);

  if (!open) return null;

  const handlePlayItem = (item: UnifiedExploreItem) => {
    if (item.feedGame && onSelectFeedGame && !item.isCustomLocal) {
      onSelectFeedGame(item.feedGame);
    } else {
      onSelectGame(item.record);
    }
  };

  const handleQuickShare = (item: UnifiedExploreItem) => {
    const url = `${window.location.origin}${window.location.pathname}?drop=${encodeURIComponent(
      item.id
    )}`;
    void navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    onShareGame?.(item.record);
  };

  return (
    <section
      aria-label="Explore goar.app games"
      className="fixed inset-0 top-14 bottom-[74px] z-40 bg-[#08080c] flex flex-col overflow-hidden"
    >
      {/* Full-Width Proportional Filter & Search Header */}
      <div className="shrink-0 border-b border-white/[0.08] bg-[#0b0b10]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
          {/* Top Row: Scope Switcher + Search + New Game */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08] shrink-0">
              {(
                [
                  { id: "all", label: "All Games", count: counts.all, icon: Compass },
                  { id: "my-games", label: "My Games", count: counts.my, icon: FolderHeart },
                  { id: "community", label: "Community", count: counts.community, icon: Globe },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = scope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScope(tab.id)}
                    className={`flex-1 md:flex-none h-9 px-3 sm:px-3.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-red-600 text-white shadow-[0_4px_16px_rgba(239,68,68,0.32)]"
                        : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                        active ? "bg-black/25 text-white" : "bg-white/[0.06] text-zinc-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 3D & 2D games, genres, or creators…"
                  className="w-full h-10 pl-10 pr-9 rounded-xl bg-white/[0.05] border border-white/10 focus:border-red-500/65 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {onCreateNew && (
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 shrink-0 shadow-[0_6px_20px_rgba(239,68,68,0.3)] transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">Create Game</span>
                  <span className="sm:hidden">Create</span>
                </button>
              )}
            </div>
          </div>

          {/* Bottom Row: Category Pills with Crisp Genre Icons */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {FLAGSHIP_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              const CatIcon = getCategoryIcon(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                    active
                      ? "bg-white text-black border-white shadow-sm"
                      : "bg-white/[0.04] text-zinc-300 border-white/[0.09] hover:text-white hover:bg-white/[0.09]"
                  }`}
                >
                  <CatIcon
                    className={`w-3.5 h-3.5 ${active ? "text-red-600" : "text-red-400"}`}
                  />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-Screen Spacious Multi-Column Card Grid */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {filteredItems.length === 0 ? (
            <div className="my-12 max-w-md mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto">
                <Gamepad2 className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {scope === "my-games"
                  ? "No custom games yet"
                  : scope === "community"
                  ? "No community games match yet"
                  : "No games found"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {scope === "my-games"
                  ? "Create your first flagship 3D or 2D game in one prompt on goar.app."
                  : "Try another category or clear your search filter."}
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                {(searchQuery || selectedCategory !== "All" || scope !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                      setScope("all");
                    }}
                    className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-zinc-200 cursor-pointer"
                  >
                    Show All {counts.all} Games
                  </button>
                )}
                {onCreateNew && (
                  <button
                    type="button"
                    onClick={onCreateNew}
                    className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Create Game
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {filteredItems.map((item, idx) => {
                const { record } = item;
                const bp = record.blueprint;
                const isActive = record.id === activeGameId;
                const coverUrl = bp.decal?.artworkBannerUrl;
                const dimBadge = (bp.engineMode || "3d").toUpperCase();
                const genreLabel =
                  bp.category || GENRE_META[bp.genre]?.label || bp.genre;
                const GenreIcon = getCategoryIcon(genreLabel);
                const isCopied = copiedId === record.id;

                return (
                  <article
                    key={record.id}
                    className={`group rounded-2xl border overflow-hidden flex flex-col transition-all ${
                      isActive
                        ? "border-red-500/70 bg-[#150e12] shadow-[0_0_28px_rgba(239,68,68,0.18)]"
                        : "border-white/[0.09] bg-[#111117] hover:border-white/25 hover:bg-[#14141c]"
                    }`}
                  >
                    {/* Crisp 16:9 Nano Banana Cover Banner */}
                    <div
                      onClick={() => handlePlayItem(item)}
                      className="relative w-full aspect-[16/9] overflow-hidden bg-zinc-950 cursor-pointer"
                    >
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={`${bp.title} cover art`}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{
                            background: `linear-gradient(135deg, ${
                              bp.accentColor || "#ef4444"
                            }40, #09090f)`,
                          }}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111117] via-black/15 to-black/30" />

                      {/* Top Left: Rank + Engine Dim + Custom Tag */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-black/65 border border-white/15 backdrop-blur-md text-[10px] font-mono font-bold text-white">
                          #{idx + 1} · {dimBadge}
                        </span>
                        {item.isCustomLocal && (
                          <span className="px-2 py-0.5 rounded-lg bg-red-600/90 text-[10px] font-bold text-white">
                            Yours
                          </span>
                        )}
                      </div>

                      {/* Top Right: Quick Share Icon Button */}
                      <div
                        className="absolute top-2.5 right-2.5 flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleQuickShare(item)}
                          title="Copy goar.app share link"
                          aria-label={`Share ${bp.title}`}
                          className="w-8 h-8 rounded-xl bg-black/60 hover:bg-white/25 border border-white/15 text-zinc-100 backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Proportional Card Body */}
                    <div className="px-4 pb-4 pt-1 flex-1 flex flex-col justify-between gap-3">
                      <div className="flex items-start gap-3 -mt-6 relative z-10">
                        <div className="shrink-0">
                          <GameIconBadge
                            blueprint={bp}
                            source={record.source}
                            size="md"
                          />
                        </div>
                        <div className="min-w-0 flex-1 pt-5">
                          <h3 className="font-display text-base font-extrabold text-white truncate leading-tight">
                            {bp.title}
                          </h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5 truncate">
                            <GenreIcon className="w-3 h-3 text-red-400 shrink-0" />
                            <span className="truncate">{genreLabel}</span>
                            <span className="text-zinc-600">·</span>
                            <span className="truncate">@{item.authorHandle}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-300/90 line-clamp-2 leading-relaxed">
                        {bp.tagline}
                      </p>

                      {/* Clean Footer Stats + Action Row */}
                      <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-zinc-400 min-w-0">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 text-red-400" />
                            {item.likesCount}
                          </span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <Trophy className="w-3 h-3 text-amber-400" />
                            {item.highScore.toLocaleString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.isCustomLocal && (
                            <button
                              type="button"
                              onClick={() => onDeleteGame(record.id)}
                              aria-label={`Delete ${bp.title}`}
                              title="Delete game"
                              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-red-600/20 border border-white/10 text-zinc-400 hover:text-red-400 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onForkRemix && (
                            <button
                              type="button"
                              onClick={() => onForkRemix(record)}
                              title="Remix with AI"
                              aria-label={`Remix ${bp.title}`}
                              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-zinc-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Wand2 className="w-3.5 h-3.5 text-red-400" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handlePlayItem(item)}
                            className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                              isActive
                                ? "bg-white text-black hover:bg-zinc-200"
                                : "bg-red-600 hover:bg-red-500 text-white shadow-[0_4px_14px_rgba(239,68,68,0.28)]"
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>{isActive ? "Active" : "Play"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
