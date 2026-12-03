import type { Game3DBlueprint, GameGenre3D, GameRecord } from "../engine3d/types";
import { SOLARIS_DRIFT_BLUEPRINT, SOLARIS_DRIFT_SOURCE } from "./solarisDrift";
import { AETHER_VANGUARD_BLUEPRINT, AETHER_VANGUARD_SOURCE } from "./aetherVanguard";
import { MONOLITH_ASCEND_BLUEPRINT, MONOLITH_ASCEND_SOURCE } from "./monolithAscend";
import { CHRONO_LABYRINTH_BLUEPRINT, CHRONO_LABYRINTH_SOURCE } from "./chronoLabyrinth";
import { PRISM_BREAKER_BLUEPRINT, PRISM_BREAKER_SOURCE } from "./prismBreaker";
import { METEOR_CANYON_BLUEPRINT, METEOR_CANYON_SOURCE } from "./meteorCanyon";
import { CORAL_BOULEVARD_BLUEPRINT, CORAL_BOULEVARD_SOURCE } from "./coralBoulevard";
import { IRON_SECTOR_FPS_BLUEPRINT, IRON_SECTOR_FPS_SOURCE } from "./ironSectorFps";
import { VELVET_HIGHWAY_BLUEPRINT, VELVET_HIGHWAY_SOURCE } from "./velvetHighway";
import { AZURE_COVE_BLUEPRINT, AZURE_COVE_SOURCE } from "./azureCove";
import { SOLSTICE_EXPRESS_BLUEPRINT, SOLSTICE_EXPRESS_SOURCE } from "./solsticeExpress";
import { SUNSET_CONCRETE_BLUEPRINT, SUNSET_CONCRETE_SOURCE } from "./sunsetConcrete";
import { VERDANT_DRIFTWOOD_BLUEPRINT, VERDANT_DRIFTWOOD_SOURCE } from "./verdantDriftwood";
import { BREEZE_PROMENADE_BLUEPRINT, BREEZE_PROMENADE_SOURCE } from "./breezePromenade";

export const SHOWCASE_GAMES: GameRecord[] = [
  {
    id: "showcase-solaris-drift",
    blueprint: SOLARIS_DRIFT_BLUEPRINT,
    source: SOLARIS_DRIFT_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000014000,
  },
  {
    id: "showcase-coral-boulevard",
    blueprint: CORAL_BOULEVARD_BLUEPRINT,
    source: CORAL_BOULEVARD_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000013000,
  },
  {
    id: "showcase-iron-sector-fps",
    blueprint: IRON_SECTOR_FPS_BLUEPRINT,
    source: IRON_SECTOR_FPS_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000012000,
  },
  {
    id: "showcase-velvet-highway",
    blueprint: VELVET_HIGHWAY_BLUEPRINT,
    source: VELVET_HIGHWAY_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000011000,
  },
  {
    id: "showcase-azure-cove",
    blueprint: AZURE_COVE_BLUEPRINT,
    source: AZURE_COVE_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000010000,
  },
  {
    id: "showcase-solstice-express",
    blueprint: SOLSTICE_EXPRESS_BLUEPRINT,
    source: SOLSTICE_EXPRESS_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000009000,
  },
  {
    id: "showcase-sunset-concrete",
    blueprint: SUNSET_CONCRETE_BLUEPRINT,
    source: SUNSET_CONCRETE_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000008000,
  },
  {
    id: "showcase-verdant-driftwood",
    blueprint: VERDANT_DRIFTWOOD_BLUEPRINT,
    source: VERDANT_DRIFTWOOD_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000007000,
  },
  {
    id: "showcase-breeze-promenade",
    blueprint: BREEZE_PROMENADE_BLUEPRINT,
    source: BREEZE_PROMENADE_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000006500,
  },
  {
    id: "showcase-aether-vanguard",
    blueprint: AETHER_VANGUARD_BLUEPRINT,
    source: AETHER_VANGUARD_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000005000,
  },
  {
    id: "showcase-monolith-ascend",
    blueprint: MONOLITH_ASCEND_BLUEPRINT,
    source: MONOLITH_ASCEND_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000004000,
  },
  {
    id: "showcase-chrono-labyrinth",
    blueprint: CHRONO_LABYRINTH_BLUEPRINT,
    source: CHRONO_LABYRINTH_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000003000,
  },
  {
    id: "showcase-prism-breaker",
    blueprint: PRISM_BREAKER_BLUEPRINT,
    source: PRISM_BREAKER_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000002000,
  },
  {
    id: "showcase-meteor-canyon",
    blueprint: METEOR_CANYON_BLUEPRINT,
    source: METEOR_CANYON_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000001000,
  },
];

export const GENRE_META: Record<
  GameGenre3D,
  { label: string; shortDesc: string; samplePrompt: string }
> = {
  racer: {
    label: "Hover Racer",
    shortDesc: "Curved canyon viaducts, rival AI pods & plasma boost gates",
    samplePrompt: "a crimson twin-nacelle hover-pod racing rival pods across a golden sandstone viaduct",
  },
  shooter: {
    label: "Sky Armada",
    shortDesc: "Floating sky islands, volumetric cloud seas & 6-DOF aerial combat",
    samplePrompt: "an ivory sky-fighter weaving through floating islands above a sunlit cloud sea",
  },
  platformer: {
    label: "Wind Glider",
    shortDesc: "Sculpted waterfalls, wildflower meadows & thermal wind-gliding",
    samplePrompt: "an emerald wind-glider soaring past canyon waterfalls and wildflower meadows",
  },
  maze: {
    label: "Arcane Arena",
    shortDesc: "Live turf rune-painting, rotating bronze astrolabes & spell reactions",
    samplePrompt: "a twilight temple courtyard with a giant bronze astrolabe and fire-frost spell combos",
  },
  arena: {
    label: "Blade Colosseum",
    shortDesc: "3-hit melee blade combos, timed golden parries & crystal monoliths",
    samplePrompt: "a twilight crystal colosseum over mirror water with golden parry shockwaves",
  },
  dodger: {
    label: "Coastal Voyage",
    shortDesc: "Gerstner ocean waves, island lighthouses, fireflies & lightning squalls",
    samplePrompt: "a wooden coastal boat carving turquoise ocean waves toward a twilight island lighthouse",
  },
};

export const GENRE_ORDER: GameGenre3D[] = [
  "racer",
  "shooter",
  "platformer",
  "maze",
  "arena",
  "dodger",
];

export function getShowcaseByGenre(genre: GameGenre3D): GameRecord {
  return (
    SHOWCASE_GAMES.find((g) => g.blueprint.genre === genre) || SHOWCASE_GAMES[0]
  );
}

export function buildFallbackBlueprint(params: {
  genre: GameGenre3D;
  concept: string;
  lighting: Game3DBlueprint["lighting"];
  creator: string;
  mechanic: string;
}): Game3DBlueprint {
  const base = getShowcaseByGenre(params.genre).blueprint;
  const words = params.concept
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2);
  const derivedTitle =
    words.length >= 2
      ? words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ")
      : base.title;

  return {
    ...base,
    title: derivedTitle,
    genre: params.genre,
    lighting: params.lighting,
    creator: params.creator.trim() || "Player 1",
    heroSpec: params.concept.trim() || base.heroSpec,
    signatureMechanic: params.mechanic.trim() || base.signatureMechanic,
  };
}
