import { get as idbGet, set as idbSet } from "idb-keyval";
import type { Game3DBlueprint, GameRecord } from "../engine3d/types";
import { SHOWCASE_GAMES } from "../games3d";
import { loadCachedNanoBananaCovers, type CachedNanoCover } from "./nanoBananaCache";

const IDB_GAMES_KEY = "threeforge:custom-games";
const IDB_SCORES_KEY = "threeforge:best-scores";

async function safeGet<T>(key: string, fallback: T): Promise<T> {
  if (typeof indexedDB === "undefined") return fallback;
  try {
    const v = await idbGet<T>(key);
    return v !== undefined ? v : fallback;
  } catch {
    return fallback;
  }
}

async function safeSet<T>(key: string, value: T): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    await idbSet(key, value);
  } catch {
    // Ignore private mode / quota errors
  }
}

function applyCachedCover(
  g: GameRecord,
  cached: CachedNanoCover | undefined
): GameRecord {
  if (!cached || (!cached.bannerDataUrl && !cached.iconDataUrl)) return g;
  return {
    ...g,
    blueprint: {
      ...g.blueprint,
      decal: {
        symbol: "turbo-wing",
        pattern: "neon-grid",
        frame: "squircle-metallic",
        badgeText: g.blueprint.title.slice(0, 2).toUpperCase(),
        primaryColor: g.blueprint.accentColor || "#ef4444",
        accentColor: g.blueprint.secondaryColor || "#38bdf8",
        glowIntensity: 0.9,
        showFloorDecal: true,
        showHoloBanners: true,
        showHeroLivery: true,
        ...g.blueprint.decal,
        ...(cached.bannerDataUrl ? { artworkBannerUrl: cached.bannerDataUrl } : {}),
        ...(cached.iconDataUrl ? { artworkIconUrl: cached.iconDataUrl } : {}),
        ...(cached.modelUsed ? { artModel: cached.modelUsed } : {}),
      },
    },
  };
}

export async function loadAllGames(): Promise<GameRecord[]> {
  const [custom, scores, nanoCovers] = await Promise.all([
    safeGet<GameRecord[]>(IDB_GAMES_KEY, []),
    safeGet<Record<string, number>>(IDB_SCORES_KEY, {}),
    loadCachedNanoBananaCovers(),
  ]);

  const safeCustom = Array.isArray(custom) ? custom : [];
  const safeScores = scores && typeof scores === "object" ? scores : {};

  const hydratedCustom = safeCustom.map((g) =>
    applyCachedCover(
      {
        ...g,
        bestScore: Math.max(g.bestScore || 0, safeScores[g.id] || 0),
      },
      nanoCovers[g.id]
    )
  );

  const hydratedShowcase = SHOWCASE_GAMES.map((g) =>
    applyCachedCover(
      {
        ...g,
        bestScore: Math.max(g.bestScore || 0, safeScores[g.id] || 0),
      },
      nanoCovers[g.id]
    )
  );

  return [...hydratedCustom, ...hydratedShowcase];
}

export async function saveCustomGame(params: {
  id?: string;
  blueprint: Game3DBlueprint;
  source: string;
}): Promise<GameRecord> {
  const existing = await safeGet<GameRecord[]>(IDB_GAMES_KEY, []);
  const scores = await safeGet<Record<string, number>>(IDB_SCORES_KEY, {});
  const id = params.id || `forge-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const record: GameRecord = {
    id,
    blueprint: params.blueprint,
    source: params.source,
    bestScore: scores[id] || 0,
    isShowcase: false,
    createdAt: Date.now(),
  };

  const next = [record, ...existing.filter((g) => g.id !== id)].slice(0, 24);
  await safeSet(IDB_GAMES_KEY, next);
  return record;
}

export async function deleteCustomGame(id: string): Promise<void> {
  const existing = await safeGet<GameRecord[]>(IDB_GAMES_KEY, []);
  const next = existing.filter((g) => g.id !== id);
  await safeSet(IDB_GAMES_KEY, next);
}

export async function saveBestScore(gameId: string, score: number): Promise<number> {
  const clean = Math.max(0, Math.floor(score));
  const scores = await safeGet<Record<string, number>>(IDB_SCORES_KEY, {});
  const best = Math.max(scores[gameId] || 0, clean);
  scores[gameId] = best;
  await safeSet(IDB_SCORES_KEY, scores);
  return best;
}
