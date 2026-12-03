import type { Game3DBlueprint } from "../engine3d/types";
import coverSolarisDrift from "../assets/images/cover_solaris_drift_1796222652372.jpg";
import coverAetherVanguard from "../assets/images/cover_aether_vanguard_1796222651779.jpg";
import coverMonolithAscend from "../assets/images/cover_monolith_ascend_1796222652295.jpg";
import coverChronoLabyrinth from "../assets/images/cover_chrono_labyrinth_1796222653200.jpg";
import coverPrismBreaker from "../assets/images/cover_prism_breaker_1796222656155.jpg";
import coverMeteorCanyon from "../assets/images/cover_meteor_canyon_1796222655546.jpg";
import coverCoralBoulevard from "../assets/images/cover_coral_boulevard_1796238209557.jpg";
import coverIronSectorFps from "../assets/images/cover_iron_sector_fps_1796238210883.jpg";
import coverVelvetHighway from "../assets/images/cover_velvet_highway_1796238212213.jpg";
import coverAzureCove from "../assets/images/cover_azure_cove_1796238214226.jpg";
import coverSolsticeExpress from "../assets/images/cover_solstice_express_1796238213215.jpg";
import coverSunsetConcrete from "../assets/images/cover_sunset_concrete_1796238217063.jpg";
import coverVerdantDriftwood from "../assets/images/cover_verdant_driftwood_1796238217313.jpg";
import coverBreezePromenade from "../assets/images/cover_breeze_promenade_1796238217572.jpg";

export interface ResolvedGameArtwork {
  iconUrl: string;
  bannerUrl: string;
  accentColor: string;
  secondaryColor: string;
}

const SHOWCASE_ART_BY_ID: Record<string, ResolvedGameArtwork> = {
  "showcase-solaris-drift": {
    iconUrl: coverSolarisDrift,
    bannerUrl: coverSolarisDrift,
    accentColor: "#ef4444",
    secondaryColor: "#f59e0b",
  },
  "showcase-coral-boulevard": {
    iconUrl: coverCoralBoulevard,
    bannerUrl: coverCoralBoulevard,
    accentColor: "#fb7185",
    secondaryColor: "#2dd4bf",
  },
  "showcase-iron-sector-fps": {
    iconUrl: coverIronSectorFps,
    bannerUrl: coverIronSectorFps,
    accentColor: "#38bdf8",
    secondaryColor: "#f59e0b",
  },
  "showcase-velvet-highway": {
    iconUrl: coverVelvetHighway,
    bannerUrl: coverVelvetHighway,
    accentColor: "#a855f7",
    secondaryColor: "#38bdf8",
  },
  "showcase-azure-cove": {
    iconUrl: coverAzureCove,
    bannerUrl: coverAzureCove,
    accentColor: "#0ea5e9",
    secondaryColor: "#f59e0b",
  },
  "showcase-solstice-express": {
    iconUrl: coverSolsticeExpress,
    bannerUrl: coverSolsticeExpress,
    accentColor: "#f59e0b",
    secondaryColor: "#ef4444",
  },
  "showcase-sunset-concrete": {
    iconUrl: coverSunsetConcrete,
    bannerUrl: coverSunsetConcrete,
    accentColor: "#f97316",
    secondaryColor: "#38bdf8",
  },
  "showcase-verdant-driftwood": {
    iconUrl: coverVerdantDriftwood,
    bannerUrl: coverVerdantDriftwood,
    accentColor: "#10b981",
    secondaryColor: "#fbbf24",
  },
  "showcase-breeze-promenade": {
    iconUrl: coverBreezePromenade,
    bannerUrl: coverBreezePromenade,
    accentColor: "#f472b6",
    secondaryColor: "#fde047",
  },
  "showcase-aether-vanguard": {
    iconUrl: coverAetherVanguard,
    bannerUrl: coverAetherVanguard,
    accentColor: "#38bdf8",
    secondaryColor: "#f59e0b",
  },
  "showcase-monolith-ascend": {
    iconUrl: coverMonolithAscend,
    bannerUrl: coverMonolithAscend,
    accentColor: "#10b981",
    secondaryColor: "#fbbf24",
  },
  "showcase-chrono-labyrinth": {
    iconUrl: coverChronoLabyrinth,
    bannerUrl: coverChronoLabyrinth,
    accentColor: "#f59e0b",
    secondaryColor: "#38bdf8",
  },
  "showcase-prism-breaker": {
    iconUrl: coverPrismBreaker,
    bannerUrl: coverPrismBreaker,
    accentColor: "#38bdf8",
    secondaryColor: "#f59e0b",
  },
  "showcase-meteor-canyon": {
    iconUrl: coverMeteorCanyon,
    bannerUrl: coverMeteorCanyon,
    accentColor: "#f97316",
    secondaryColor: "#14b8a6",
  },
};

const GENRE_FALLBACK_ART: Record<string, ResolvedGameArtwork> = {
  racer: SHOWCASE_ART_BY_ID["showcase-solaris-drift"],
  shooter: SHOWCASE_ART_BY_ID["showcase-aether-vanguard"],
  platformer: SHOWCASE_ART_BY_ID["showcase-monolith-ascend"],
  maze: SHOWCASE_ART_BY_ID["showcase-chrono-labyrinth"],
  arena: SHOWCASE_ART_BY_ID["showcase-prism-breaker"],
  dodger: SHOWCASE_ART_BY_ID["showcase-meteor-canyon"],
};

export function resolveGameArtwork(
  blueprint: Partial<Game3DBlueprint>,
  gameId?: string
): ResolvedGameArtwork {
  const decal = blueprint.decal;
  const fallback =
    (gameId && SHOWCASE_ART_BY_ID[gameId]) ||
    GENRE_FALLBACK_ART[blueprint.genre || "racer"] ||
    SHOWCASE_ART_BY_ID["showcase-solaris-drift"];

  return {
    iconUrl: decal?.artworkIconUrl || fallback.iconUrl,
    bannerUrl: decal?.artworkBannerUrl || decal?.artworkIconUrl || fallback.bannerUrl,
    accentColor: decal?.primaryColor || blueprint.accentColor || fallback.accentColor,
    secondaryColor: decal?.accentColor || blueprint.secondaryColor || fallback.secondaryColor,
  };
}

export function enrichBlueprintWithArtwork(
  blueprint: Game3DBlueprint,
  gameId?: string
): Game3DBlueprint {
  const art = resolveGameArtwork(blueprint, gameId);
  if (blueprint.decal?.artworkIconUrl && blueprint.decal?.artworkBannerUrl) {
    return blueprint;
  }
  const existingDecal = blueprint.decal;
  return {
    ...blueprint,
    decal: {
      symbol: existingDecal?.symbol || "turbo-wing",
      pattern: existingDecal?.pattern || "carbon-hex",
      frame: existingDecal?.frame || "squircle-metallic",
      badgeText: existingDecal?.badgeText || blueprint.title.slice(0, 12).toUpperCase(),
      primaryColor: existingDecal?.primaryColor || art.accentColor,
      accentColor: existingDecal?.accentColor || art.secondaryColor,
      glowIntensity: existingDecal?.glowIntensity ?? 0.85,
      showFloorDecal: existingDecal?.showFloorDecal ?? false,
      showHoloBanners: existingDecal?.showHoloBanners ?? true,
      showHeroLivery: existingDecal?.showHeroLivery ?? true,
      artworkIconUrl: existingDecal?.artworkIconUrl || art.iconUrl,
      artworkBannerUrl: existingDecal?.artworkBannerUrl || art.bannerUrl,
      artStyleNotes: existingDecal?.artStyleNotes,
      artModel: existingDecal?.artModel,
    },
  };
}
