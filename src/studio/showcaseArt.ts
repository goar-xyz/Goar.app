import type { Game3DBlueprint, GameGenre3D } from "../engine3d/types";
import solarisDriftArt from "../assets/images/art_solaris_drift_1796210703911.jpg";
import aetherVanguardArt from "../assets/images/art_aether_vanguard_1796210705044.jpg";
import monolithAscendArt from "../assets/images/art_monolith_ascend_1796210704037.jpg";
import chronoLabyrinthArt from "../assets/images/art_chrono_labyrinth_1796210706007.jpg";
import prismBreakerArt from "../assets/images/art_prism_breaker_1796210707343.jpg";
import meteorCanyonArt from "../assets/images/art_meteor_canyon_1796210707053.jpg";

export interface ResolvedGameArtwork {
  iconUrl: string;
  bannerUrl: string;
  isCustomArt: boolean;
}

export const SHOWCASE_ARTWORK_BY_ID: Record<string, string> = {
  "showcase-solaris-drift": solarisDriftArt,
  "showcase-aether-vanguard": aetherVanguardArt,
  "showcase-monolith-ascend": monolithAscendArt,
  "showcase-chrono-labyrinth": chronoLabyrinthArt,
  "showcase-prism-breaker": prismBreakerArt,
  "showcase-meteor-canyon": meteorCanyonArt,
};

const SHOWCASE_ARTWORK_BY_TITLE: Record<string, string> = {
  "solaris drift": solarisDriftArt,
  "aether vanguard": aetherVanguardArt,
  "monolith ascend": monolithAscendArt,
  "chrono labyrinth": chronoLabyrinthArt,
  "prism breaker": prismBreakerArt,
  "meteor canyon": meteorCanyonArt,
};

export const GENRE_FALLBACK_ARTWORK: Record<GameGenre3D, string> = {
  racer: solarisDriftArt,
  shooter: aetherVanguardArt,
  platformer: monolithAscendArt,
  maze: chronoLabyrinthArt,
  arena: prismBreakerArt,
  dodger: meteorCanyonArt,
};

/**
 * Resolves the highest-craft commercial icon and 16:9 start-screen artwork for any game.
 * Priority:
 * 1. Custom Nano Banana / ADK generated artwork on blueprint.decal
 * 2. Bespoke flagship artwork by showcase game ID or title
 * 3. Genre-matched commercial artwork fallback
 */
export function resolveGameArtwork(
  blueprint: Game3DBlueprint,
  gameId?: string
): ResolvedGameArtwork {
  const customIcon = blueprint.decal?.artworkIconUrl;
  const customBanner = blueprint.decal?.artworkBannerUrl;

  if (customIcon || customBanner) {
    const fallback = resolveBuiltInArtwork(blueprint, gameId);
    return {
      iconUrl: customIcon || customBanner || fallback,
      bannerUrl: customBanner || customIcon || fallback,
      isCustomArt: true,
    };
  }

  const builtIn = resolveBuiltInArtwork(blueprint, gameId);
  return {
    iconUrl: builtIn,
    bannerUrl: builtIn,
    isCustomArt: false,
  };
}

function resolveBuiltInArtwork(
  blueprint: Game3DBlueprint,
  gameId?: string
): string {
  if (gameId && SHOWCASE_ARTWORK_BY_ID[gameId]) {
    return SHOWCASE_ARTWORK_BY_ID[gameId];
  }
  const normalizedTitle = (blueprint.title || "")
    .replace(/\s+remix$/i, "")
    .trim()
    .toLowerCase();
  if (SHOWCASE_ARTWORK_BY_TITLE[normalizedTitle]) {
    return SHOWCASE_ARTWORK_BY_TITLE[normalizedTitle];
  }
  return GENRE_FALLBACK_ARTWORK[blueprint.genre] || solarisDriftArt;
}

/**
 * Returns a blueprint copy guaranteed to carry commercial icon & banner URLs
 * on blueprint.decal so both 2D UI and 3D arena projections render bespoke art.
 */
export function enrichBlueprintWithArtwork(
  blueprint: Game3DBlueprint,
  gameId?: string
): Game3DBlueprint {
  const art = resolveGameArtwork(blueprint, gameId);
  if (
    blueprint.decal?.artworkIconUrl === art.iconUrl &&
    blueprint.decal?.artworkBannerUrl === art.bannerUrl
  ) {
    return blueprint;
  }
  return {
    ...blueprint,
    decal: {
      symbol: blueprint.decal?.symbol || "turbo-wing",
      pattern: blueprint.decal?.pattern || "carbon-hex",
      frame: blueprint.decal?.frame || "squircle-metallic",
      badgeText: blueprint.decal?.badgeText || "",
      primaryColor: blueprint.decal?.primaryColor || blueprint.accentColor || "#ef4444",
      accentColor: blueprint.decal?.accentColor || blueprint.secondaryColor || "#f59e0b",
      glowIntensity: blueprint.decal?.glowIntensity ?? 0.85,
      showFloorDecal: blueprint.decal?.showFloorDecal ?? true,
      showHoloBanners: blueprint.decal?.showHoloBanners ?? true,
      showHeroLivery: blueprint.decal?.showHeroLivery ?? true,
      ...blueprint.decal,
      artworkIconUrl: blueprint.decal?.artworkIconUrl || art.iconUrl,
      artworkBannerUrl: blueprint.decal?.artworkBannerUrl || art.bannerUrl,
    },
  };
}
