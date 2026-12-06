import type { Game3DBlueprint, GameGenre3D, GameRecord } from "../engine3d/types";
import { FLAGSHIP_100_GAMES } from "./flagshipCatalog";

export { FLAGSHIP_100_GAMES, FLAGSHIP_CATEGORIES } from "./flagshipCatalog";

export const SHOWCASE_GAMES: GameRecord[] = FLAGSHIP_100_GAMES;

export const GENRE_META: Record<
  GameGenre3D,
  { label: string; shortDesc: string; samplePrompt: string }
> = {
  racer: {
    label: "Hover Racer",
    shortDesc: "Wet PBR highways, sunset coastal supercars & 360° neon tube coasters",
    samplePrompt: "a rain-soaked Tokyo neon expressway drift racer with wet asphalt reflections and twin-turbo flames",
  },
  shooter: {
    label: "Tactical FPS & Flight",
    shortDesc: "First-person tactical arenas, ADS iron sights & volumetric sky dogfights",
    samplePrompt: "a tactical industrial warehouse 3D FPS with flanking cover squads, ADS zoom, and recoil",
  },
  platformer: {
    label: "Sky Parkour",
    shortDesc: "Floating sky islands, coyote-time double-jumps & mid-air dash chains",
    samplePrompt: "a sunlit 3D sky-island parkour adventure with boost pads, glowing rings, and air-dash chains",
  },
  maze: {
    label: "2D Bullet Heaven",
    shortDesc: "HiDPI neon survivors with auto-evolving plasma cannons & chain lightning",
    samplePrompt: "a vibrant 2D neon bullet-heaven survivor with orbiting energy blades, chain lightning, and giant bosses",
  },
  arena: {
    label: "2D Cyber Slasher",
    shortDesc: "Verlet scarf katana dash-slasher with bullet-deflect parries & SSS ranks",
    samplePrompt: "a rainy cyberpunk rooftop 2D katana slasher with directional dash-slashes and bullet parries",
  },
  dodger: {
    label: "Ocean Speedboat",
    shortDesc: "4-octave Gerstner ocean waves, lighthouse archipelagos & hydrofoil jumps",
    samplePrompt: "a sunlit Mediterranean mahogany speedboat carving 3D Gerstner waves through buoy slalom gates",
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
