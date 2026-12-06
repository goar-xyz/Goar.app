import { get as idbGet, set as idbSet } from "idb-keyval";
import type { Game3DBlueprint } from "../engine3d/types";
import { requestNanoBananaArt } from "./forgeClient";

const IDB_COVERS_KEY = "playerone:nano-banana-covers-v1";

export interface CachedNanoCover {
  bannerDataUrl?: string;
  iconDataUrl?: string;
  modelUsed?: string;
  generatedAt: number;
}

let memCache: Record<string, CachedNanoCover> | null = null;
const inflight = new Map<string, Promise<CachedNanoCover | null>>();

export async function loadCachedNanoBananaCovers(): Promise<Record<string, CachedNanoCover>> {
  if (memCache) return memCache;
  if (typeof indexedDB === "undefined") {
    memCache = {};
    return memCache;
  }
  try {
    const stored = await idbGet<Record<string, CachedNanoCover>>(IDB_COVERS_KEY);
    memCache = stored && typeof stored === "object" ? stored : {};
    return memCache;
  } catch {
    memCache = {};
    return memCache;
  }
}

export async function saveCachedNanoBananaCover(
  gameId: string,
  entry: Omit<CachedNanoCover, "generatedAt">
): Promise<CachedNanoCover> {
  const all = await loadCachedNanoBananaCovers();
  const next: CachedNanoCover = {
    ...all[gameId],
    ...entry,
    generatedAt: Date.now(),
  };
  all[gameId] = next;
  memCache = all;
  if (typeof indexedDB !== "undefined") {
    try {
      await idbSet(IDB_COVERS_KEY, all);
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function isBespokeNanoBananaCover(url: string | undefined | null): boolean {
  if (!url) return false;
  return url.startsWith("data:image/");
}

/**
 * Generates (and caches in IndexedDB) a 100% bespoke Nano Banana 16:9 cover + 1:1 icon
 * for any specific game blueprint via `/api/forge/nano-banana`.
 */
export async function generateAndCacheNanoBananaCover(
  gameId: string,
  blueprint: Game3DBlueprint,
  options: { force?: boolean; quality?: "fast" | "hd" } = {}
): Promise<CachedNanoCover | null> {
  const all = await loadCachedNanoBananaCovers();
  if (!options.force && all[gameId]?.bannerDataUrl) {
    return all[gameId];
  }

  const existingPromise = inflight.get(gameId);
  if (existingPromise && !options.force) {
    return existingPromise;
  }

  const promise = (async () => {
    try {
      const res = await requestNanoBananaArt({
        blueprint,
        stylePrompt: `${blueprint.title} — ${blueprint.tagline}. ${blueprint.category || blueprint.genre} flagship cover key art with ${blueprint.accentColor} and ${blueprint.secondaryColor} lighting.`,
        mode: "both",
        quality: options.quality || "fast",
      });
      if (!res.bannerDataUrl && !res.iconDataUrl) return null;
      return await saveCachedNanoBananaCover(gameId, {
        ...(res.bannerDataUrl ? { bannerDataUrl: res.bannerDataUrl } : {}),
        ...(res.iconDataUrl ? { iconDataUrl: res.iconDataUrl } : {}),
        modelUsed: res.modelUsed,
      });
    } catch {
      return null;
    } finally {
      inflight.delete(gameId);
    }
  })();

  inflight.set(gameId, promise);
  return promise;
}
