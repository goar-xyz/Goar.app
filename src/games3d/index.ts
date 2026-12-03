import type { Game3DBlueprint, GameGenre3D, GameRecord } from "../engine3d/types";
import { SOLARIS_DRIFT_BLUEPRINT, SOLARIS_DRIFT_SOURCE } from "./solarisDrift";
import { AETHER_VANGUARD_BLUEPRINT, AETHER_VANGUARD_SOURCE } from "./aetherVanguard";
import { MONOLITH_ASCEND_BLUEPRINT, MONOLITH_ASCEND_SOURCE } from "./monolithAscend";
import { CHRONO_LABYRINTH_BLUEPRINT, CHRONO_LABYRINTH_SOURCE } from "./chronoLabyrinth";
import { PRISM_BREAKER_BLUEPRINT, PRISM_BREAKER_SOURCE } from "./prismBreaker";
import { METEOR_CANYON_BLUEPRINT, METEOR_CANYON_SOURCE } from "./meteorCanyon";

export const SHOWCASE_GAMES: GameRecord[] = [
  {
    id: "showcase-solaris-drift",
    blueprint: SOLARIS_DRIFT_BLUEPRINT,
    source: SOLARIS_DRIFT_SOURCE,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1730000006000,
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
    shortDesc: "High-speed anti-gravity track weaving & boost gates",
    samplePrompt: "a crimson solar hydrofoil racing through volcanic basalt sea arches",
  },
  shooter: {
    label: "Starfighter",
    shortDesc: "3D aerial combat, plasma cannons & enemy formations",
    samplePrompt: "a clockwork brass sky-glider battling obsidian storm drones above cloud spires",
  },
  platformer: {
    label: "3D Platformer",
    shortDesc: "Floating islands, double-jump physics & air-dash courses",
    samplePrompt: "an origami crane spirit leaping across floating glowing lantern pagodas",
  },
  maze: {
    label: "3D Labyrinth",
    shortDesc: "Architectural corridors, overcharge orbs & patrolling wardens",
    samplePrompt: "a luminous glass beetle navigating an ancient sunken marble aqueduct",
  },
  arena: {
    label: "Prism Arena",
    shortDesc: "Kinetic 3D paddle table, crystal fortresses & overdrive shots",
    samplePrompt: "a magnetic brushed-copper deflector shattering floating obsidian ice monoliths",
  },
  dodger: {
    label: "Meteor Survival",
    shortDesc: "Open plateau dodging, impact telegraphs & near-miss combos",
    samplePrompt: "a snow-fox automaton weaving between falling crystalline comets on a glacier ridge",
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
