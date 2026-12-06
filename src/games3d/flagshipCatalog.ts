import type {
  DecalFrameId,
  DecalPatternId,
  DecalSymbolId,
  GameEngineMode,
  GameGenre3D,
  GameRecord,
  LightingPresetId,
} from "../engine3d/types";

interface FlagshipSpec {
  id: string;
  title: string;
  tagline: string;
  genre: GameGenre3D;
  category: "Racing" | "FPS & Action" | "Flight" | "Ocean" | "Parkour" | "2D Arcade" | "Coaster";
  engineMode: GameEngineMode;
  lighting: LightingPresetId;
  creator: string;
  url: string;
  coverUrl: string;
  cdnStack: string[];
  accent: string;
  secondary: string;
  fog: string;
  symbol: DecalSymbolId;
  pattern: DecalPatternId;
  frame: DecalFrameId;
  badgeText: string;
  controlsSummary: string;
  signatureMechanic: string;
  objective: string;
  config?: Record<string, unknown>;
}

function makeRecord(spec: FlagshipSpec, idx: number): GameRecord {
  return {
    id: spec.id,
    blueprint: {
      title: spec.title,
      tagline: spec.tagline,
      genre: spec.genre,
      category: spec.category,
      engineMode: spec.engineMode,
      runtime: "cdn-html",
      cdnStack: spec.cdnStack,
      lighting: spec.lighting,
      creator: spec.creator,
      signatureMechanic: spec.signatureMechanic,
      objective: spec.objective,
      controlsSummary: spec.controlsSummary,
      accentColor: spec.accent,
      secondaryColor: spec.secondary,
      hasNativeHud: true,
      externalHtmlUrl: spec.url,
      gameConfig: spec.config,
      visualPalette: {
        primary: spec.accent,
        secondary: spec.secondary,
        accent: spec.accent,
        fog: spec.fog,
      },
      decal: {
        symbol: spec.symbol,
        pattern: spec.pattern,
        frame: spec.frame,
        badgeText: spec.badgeText,
        primaryColor: spec.accent,
        accentColor: spec.secondary,
        glowIntensity: 0.9,
        showFloorDecal: true,
        showHoloBanners: true,
        showHeroLivery: true,
        artworkBannerUrl: spec.coverUrl,
        artModel: "nano-banana",
      },
    },
    source: `url:${spec.url}`,
    bestScore: 0,
    isShowcase: true,
    createdAt: 1750000000000 - idx * 1000,
  };
}

// 1. CROWN-JEWEL FLAGSHIPS (REAL-TIME 3D PvP ARENA + STANDALONE FLAGSHIPS)
const CROWN_STANDALONE: FlagshipSpec[] = [
  {
    id: "goar-pvp-arena",
    title: "GOAR Arena PvP",
    tagline: "Real-time 3D Cyber-Mech PvP Duel — battle live @goartag rivals head-to-head with twin plasma cannons & overdrive orbs",
    genre: "shooter",
    category: "FPS & Action",
    engineMode: "3d",
    lighting: "deep-orbital",
    creator: "goar.app Live PvP",
    url: "/games/goar_pvp_arena.html",
    coverUrl: "/covers/tactical-arena.jpg",
    cdnStack: ["Three.js r186", "GoarSDK.pvp", "Web Audio"],
    accent: "#ef4444",
    secondary: "#38bdf8",
    fog: "#070812",
    symbol: "laser-reticle",
    pattern: "cyber-hex",
    frame: "hex-armor",
    badgeText: "PVP",
    controlsSummary: "Stick / WASD Move · Fire Plasma · Shift Dash · Live 1v1–4P",
    signatureMechanic: "Real-time Firestore PvP cyber-mech combat with live @goartag rivals, synced plasma shots & KOs",
    objective: "Out-maneuver real opponents, grab the center Overdrive Orb, and rack up KOs before the match timer ends",
  },
  {
    id: "flagship-golden-hour",
    title: "Golden Hour",
    tagline: "Endless coastal supercar highway at golden sunset — drifting, slipstream & dusk-to-night cycle",
    genre: "racer",
    category: "Racing",
    engineMode: "3d",
    lighting: "golden-dusk",
    creator: "Player One Flagship",
    url: "/assets/aistudio/index__8__5709d3bd.html",
    coverUrl: "/covers/golden-hour.jpg",
    cdnStack: ["Three.js r186", "PBR Clearcoat", "Web Audio"],
    accent: "#f59e0b",
    secondary: "#fb7185",
    fog: "#2a1912",
    symbol: "turbo-wing",
    pattern: "sunburst",
    frame: "squircle-metallic",
    badgeText: "GH",
    controlsSummary: "Steer ◄/► · Gas · Drift · Nitro · Cam",
    signatureMechanic: "Real-time sunset-to-midnight road physics with articulated suspension & camera modes",
    objective: "Carve endless coastal expressways at 300+ KM/H while threading rush-hour traffic",
  },
  {
    id: "flagship-operation-ironhold",
    title: "Operation Ironhold",
    tagline: "Tactical warehouse district 3D FPS — smart cover-flanking squads, ADS iron sights & recoil physics",
    genre: "shooter",
    category: "FPS & Action",
    engineMode: "3d",
    lighting: "alpine-twilight",
    creator: "Player One Flagship",
    url: "/assets/aistudio/Ironhold_08335239.html",
    coverUrl: "/covers/ironhold-fps.jpg",
    cdnStack: ["Three.js WebGL", "Tactical AI", "Web Audio"],
    accent: "#ef4444",
    secondary: "#f97316",
    fog: "#161a22",
    symbol: "laser-reticle",
    pattern: "hazard-stripe",
    frame: "hex-armor",
    badgeText: "IH",
    controlsSummary: "Stick Move · Swipe Look · Fire · ADS · Reload",
    signatureMechanic: "First-person ballistic gunplay inside a dense industrial container warehouse",
    objective: "Clear enemy fireteams across the Ironhold cargo yard and survive escalating waves",
  },
];

// 2. FOURTEEN 3D HIGHWAY & DRIFT RACERS (/games/midnight-expressway.html)
const HIGHWAY_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Midnight Expressway", "Rain-soaked Tokyo Wangan drift coupe with wet PBR puddles & neon gantries", "#ff2e63", "#00e5ff", "deep-orbital", "Tokyo Drift Lab", { bgColor: "#050712", fogColor: "#070a18", skyZenith: "#050814", skyMid: "#0f1229", skyHorizon: "#3d1238", carPaint: "#e61c3d", railLeft: "#ff2e63", railRight: "#00e5ff", rainEnabled: true, rainColor: "#8cc8ff", speedScale: 1.0 }],
  ["Sunset Riviera GT", "Amber Côte d'Azur highway sprint under fiery Mediterranean dusk clouds", "#f97316", "#facc15", "golden-dusk", "Riviera Works", { bgColor: "#1a0d0a", fogColor: "#331710", skyZenith: "#191533", skyMid: "#7c2d12", skyHorizon: "#fb923c", carPaint: "#f59e0b", railLeft: "#fb923c", railRight: "#fde047", rainEnabled: false, speedScale: 1.06 }],
  ["Alpine Snowfall Drift", "Blizzard mountain expressway with ice-blue LED rails & rally turbo grip", "#38bdf8", "#e0f2fe", "alpine-twilight", "Nordic Apex", { bgColor: "#091524", fogColor: "#14263d", skyZenith: "#081426", skyMid: "#1e3a5f", skyHorizon: "#7dd3fc", carPaint: "#f8fafc", railLeft: "#38bdf8", railRight: "#bae6fd", rainEnabled: true, rainColor: "#ffffff", speedScale: 1.02 }],
  ["Neon Kowloon Run", "Electric emerald & magenta Hong Kong viaducts in monsoon downpour", "#10b981", "#ec4899", "deep-orbital", "Kowloon Night", { bgColor: "#04120e", fogColor: "#071f1a", skyZenith: "#03100d", skyMid: "#0d2b24", skyHorizon: "#10b981", carPaint: "#10b981", railLeft: "#10b981", railRight: "#ec4899", rainEnabled: true, rainColor: "#6ee7b7", speedScale: 1.08 }],
  ["Mojave Redline", "Scorching crimson desert interstate built for 350 KM/H slipstream runs", "#ef4444", "#fbbf24", "golden-dusk", "Redline Garage", { bgColor: "#1f0909", fogColor: "#3b110d", skyZenith: "#240a0e", skyMid: "#7f1d1d", skyHorizon: "#f97316", carPaint: "#dc2626", railLeft: "#ef4444", railRight: "#fbbf24", rainEnabled: false, speedScale: 1.14 }],
  ["Autobahn Storm", "No-limit German midnight highway in heavy thunderstorm & sapphire beacons", "#3b82f6", "#60a5fa", "alpine-twilight", "Stuttgart Lab", { bgColor: "#050b18", fogColor: "#0b162e", skyZenith: "#040814", skyMid: "#112247", skyHorizon: "#1d4ed8", carPaint: "#c0c8d8", railLeft: "#3b82f6", railRight: "#93c5fd", rainEnabled: true, rainColor: "#93c5fd", speedScale: 1.18 }],
  ["Sakura Touge Express", "Cherry-blossom twilight viaducts with rose-gold guardrails & drift combos", "#f472b6", "#fda4af", "golden-dusk", "Kyoto Drift", { bgColor: "#140812", fogColor: "#261022", skyZenith: "#180a1c", skyMid: "#4c1d45", skyHorizon: "#f472b6", carPaint: "#fb7185", railLeft: "#f472b6", railRight: "#fef08a", rainEnabled: true, rainColor: "#fbcfe8", speedScale: 1.04 }],
  ["Monaco Midnight GP", "Harborfront tunnel supercar blitz with gold apex arches & razor steering", "#eab308", "#f43f5e", "deep-orbital", "Monte Carlo", { bgColor: "#0b0912", fogColor: "#161224", skyZenith: "#090814", skyMid: "#1e1b38", skyHorizon: "#4f46e5", carPaint: "#eab308", railLeft: "#eab308", railRight: "#f43f5e", rainEnabled: false, speedScale: 1.15 }],
  ["Dubai Hyperstrip", "Chrome hypercar run through golden illuminated mega-tower canyons", "#fbbf24", "#22d3ee", "golden-dusk", "Mirage Motors", { bgColor: "#120e07", fogColor: "#241b0c", skyZenith: "#0d1324", skyMid: "#362712", skyHorizon: "#d97706", carPaint: "#38bdf8", railLeft: "#fbbf24", railRight: "#22d3ee", rainEnabled: false, speedScale: 1.16 }],
  ["Seoul Rain Express", "Violet neon rain highway with synthwave horizon glow & slick tarmac", "#a855f7", "#22d3ee", "deep-orbital", "Gangnam Velocity", { bgColor: "#0b0616", fogColor: "#180b2e", skyZenith: "#090414", skyMid: "#2e1065", skyHorizon: "#9333ea", carPaint: "#c084fc", railLeft: "#a855f7", railRight: "#22d3ee", rainEnabled: true, rainColor: "#d8b4fe", speedScale: 1.08 }],
  ["Pacific Coast Turbo", "Moonlit ocean cliff expressway with teal surf mist & twin-turbo flames", "#14b8a6", "#38bdf8", "alpine-twilight", "PCH Syndicate", { bgColor: "#041418", fogColor: "#09252c", skyZenith: "#061821", skyMid: "#0f3d47", skyHorizon: "#14b8a6", carPaint: "#f97316", railLeft: "#14b8a6", railRight: "#38bdf8", rainEnabled: false, speedScale: 1.05 }],
  ["Cyber Osaka Loop", "High-density Kansai orbital expressway with blazing crimson boost arches", "#f43f5e", "#facc15", "deep-orbital", "Kanjo Zero", { bgColor: "#12040a", fogColor: "#210712", skyZenith: "#0e0308", skyMid: "#3b0a1d", skyHorizon: "#e11d48", carPaint: "#facc15", railLeft: "#f43f5e", railRight: "#facc15", rainEnabled: true, rainColor: "#fda4af", speedScale: 1.12 }],
  ["Reykjavik Aurora Run", "Northern lights green & violet arctic superhighway in crystal sleet", "#34d399", "#818cf8", "emerald-ruins", "Borealis GT", { bgColor: "#041214", fogColor: "#082226", skyZenith: "#040d18", skyMid: "#064e3b", skyHorizon: "#34d399", carPaint: "#e2e8f0", railLeft: "#34d399", railRight: "#818cf8", rainEnabled: true, rainColor: "#a7f3d0", speedScale: 1.04 }],
  ["Sahara Mirage GT", "Copper twilight expressway slicing through blazing golden dust haze", "#ea580c", "#fde047", "golden-dusk", "Dune Velocity", { bgColor: "#1c0e06", fogColor: "#381c0b", skyZenith: "#1f1109", skyMid: "#7c2d12", skyHorizon: "#f59e0b", carPaint: "#ffffff", railLeft: "#ea580c", railRight: "#fde047", rainEnabled: false, speedScale: 1.1 }],
];

// 3. TEN 3D OCEAN & ARCHIPELAGO SPEEDBOATS (/games/azure-cove.html)
const OCEAN_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Azure Cove", "Sunlit Mediterranean speedboat carving 4-octave Gerstner waves & lighthouse slaloms", "#0ea5e9", "#fbbf24", "golden-dusk", "Cove Maritime", { fogColor: "#8fd4f2", skyZenith: "#1770d1", skyMid: "#6bc4f5", skyHorizon: "#f2e3c7", deepWater: "#053861", shallowWater: "#0d8fad", hullColor: "#f6f8fb", deckColor: "#7c361c", accentColor: "#0ea5e9", rockColor: "#c2b296", grassColor: "#3f8c54", waveScale: 1.0, speedScale: 1.0 }],
  ["Amalfi Hydrofoil", "Golden sunset Italian coast hydrofoil sprint with warm copper swells", "#f97316", "#fde047", "golden-dusk", "Amalfi Racing", { fogColor: "#f4b98c", skyZenith: "#3b3578", skyMid: "#d97757", skyHorizon: "#fde68a", deepWater: "#113254", shallowWater: "#2b7a8c", hullColor: "#fffbeb", deckColor: "#9a3412", accentColor: "#f97316", rockColor: "#b89f84", grassColor: "#4d7c3f", waveScale: 0.95, speedScale: 1.12 }],
  ["Emerald Atoll", "Crystal jade lagoon jetboat weaving between coral islands & palm coves", "#10b981", "#38bdf8", "emerald-ruins", "Lagoon Craft", { fogColor: "#7ce8d6", skyZenith: "#0c6e78", skyMid: "#4fd1c5", skyHorizon: "#d1fae5", deepWater: "#044e4a", shallowWater: "#10b981", hullColor: "#ffffff", deckColor: "#065f46", accentColor: "#34d399", rockColor: "#d6c9a5", grassColor: "#15803d", waveScale: 0.88, speedScale: 1.06 }],
  ["Nordic Fjord Surge", "Stormy steel-blue North Sea swells with towering slate cliffs & heavy chop", "#60a5fa", "#e2e8f0", "alpine-twilight", "Fjord Marine", { fogColor: "#64748b", skyZenith: "#1e293b", skyMid: "#475569", skyHorizon: "#94a3b8", deepWater: "#0f172a", shallowWater: "#1e40af", hullColor: "#e2e8f0", deckColor: "#334155", accentColor: "#38bdf8", rockColor: "#475569", grassColor: "#365314", waveScale: 1.45, speedScale: 1.08 }],
  ["Bora Bora Jet Sprint", "Turquoise South Pacific paradise with ultra-fast twin-turbine slalom runs", "#06b6d4", "#f472b6", "golden-dusk", "Pacific Pulse", { fogColor: "#89e5f5", skyZenith: "#0284c7", skyMid: "#38bdf8", skyHorizon: "#fef9c3", deepWater: "#0369a1", shallowWater: "#22d3ee", hullColor: "#ffffff", deckColor: "#ec4899", accentColor: "#06b6d4", rockColor: "#d4c49c", grassColor: "#22c55e", waveScale: 0.92, speedScale: 1.16 }],
  ["Monsoon Tempest Run", "Violent midnight cyclone waves lit by blazing orange beacon arches", "#fb923c", "#38bdf8", "deep-orbital", "Tempest Crew", { fogColor: "#1e293b", skyZenith: "#020617", skyMid: "#0f172a", skyHorizon: "#334155", deepWater: "#020617", shallowWater: "#0f3d56", hullColor: "#f97316", deckColor: "#1e293b", accentColor: "#fb923c", rockColor: "#334155", grassColor: "#14532d", sunIntensity: 1.2, waveScale: 1.65, speedScale: 1.1 }],
  ["Santorini Sunburst", "White-cliff Aegean archipelago race with sapphire swells & rose horizon", "#3b82f6", "#fb7185", "golden-dusk", "Aegean Blue", { fogColor: "#bae6fd", skyZenith: "#1d4ed8", skyMid: "#60a5fa", skyHorizon: "#fecdd3", deepWater: "#1e3a8a", shallowWater: "#2563eb", hullColor: "#ffffff", deckColor: "#1d4ed8", accentColor: "#fb7185", rockColor: "#e2e8f0", grassColor: "#65a30d", waveScale: 1.02, speedScale: 1.05 }],
  ["Kyoto Harbor Drift", "Dusk lantern-lit bay with indigo mirror swells & crimson speedboat hull", "#f43f5e", "#f59e0b", "deep-orbital", "Kansai Wave", { fogColor: "#312e81", skyZenith: "#0f172a", skyMid: "#312e81", skyHorizon: "#f472b6", deepWater: "#0f172a", shallowWater: "#3730a3", hullColor: "#e11d48", deckColor: "#1e1b4b", accentColor: "#f59e0b", rockColor: "#475569", grassColor: "#166534", waveScale: 1.1, speedScale: 1.12 }],
  ["Caribbean Reef Dash", "Sun-drenched aquamarine shoals with golden sandbars & hydrofoil jumps", "#2dd4bf", "#facc15", "emerald-ruins", "Reef Runners", { fogColor: "#99f6e4", skyZenith: "#0d9488", skyMid: "#5eead4", skyHorizon: "#fef3c7", deepWater: "#115e59", shallowWater: "#2dd4bf", hullColor: "#fef08a", deckColor: "#b45309", accentColor: "#0d9488", rockColor: "#e7d5a8", grassColor: "#16a34a", waveScale: 1.15, speedScale: 1.08 }],
  ["Arctic Icebreaker Jet", "Glacial cyan sea swells with snow-capped monoliths & crisp polar sky", "#7dd3fc", "#ffffff", "alpine-twilight", "Polar Wake", { fogColor: "#cbd5e1", skyZenith: "#1e3a8a", skyMid: "#64748b", skyHorizon: "#e2e8f0", deepWater: "#0c4a6e", shallowWater: "#38bdf8", hullColor: "#ef4444", deckColor: "#f8fafc", accentColor: "#38bdf8", rockColor: "#f1f5f9", grassColor: "#94a3b8", waveScale: 1.25, speedScale: 1.06 }],
];

// 4. TWELVE 3D SKY ARMADA & ORBITAL DOGFIGHTERS (/games/sky-armada.html)
const FLIGHT_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Neon Valkyrie", "Supersonic jet dogfights above volumetric cloud seas & Sky Dreadnought bosses", "#38bdf8", "#f43f5e", "deep-orbital", "Aether Wing", { skyTop: "#0a1d3d", skyHorizon: "#f97316", cloudBase: "#d8e6f8", cloudHighlight: "#ffedd5", jetPrimary: "#f8fafc", jetAccent: "#38bdf8", laserColor: "#38bdf8", bossColor: "#f43f5e", mode: "sky" }],
  ["Solaris Sky Armada", "Golden-hour aerial carrier defense across floating monolith islands", "#f59e0b", "#fef08a", "golden-dusk", "Solaris Air", { skyTop: "#1e1b4b", skyHorizon: "#f59e0b", cloudBase: "#fde68a", cloudHighlight: "#ffffff", jetPrimary: "#fffbeb", jetAccent: "#f59e0b", laserColor: "#fde047", bossColor: "#ea580c", mode: "sky" }],
  ["Crimson Cloudfront", "Storm-lit red dusk interceptor missions through volcanic sky spires", "#ef4444", "#fb923c", "golden-dusk", "Red Squadron", { skyTop: "#240a12", skyHorizon: "#ef4444", cloudBase: "#7f1d1d", cloudHighlight: "#fca5a5", jetPrimary: "#1f2937", jetAccent: "#ef4444", laserColor: "#fb923c", bossColor: "#facc15", mode: "sky" }],
  ["Orbital Titan Assault", "Deep-space starfighter strike through glowing orbital defense rings", "#a855f7", "#22d3ee", "deep-orbital", "Orbital Ops", { skyTop: "#03030a", skyHorizon: "#1e1b4b", cloudBase: "#1e1b4b", cloudHighlight: "#818cf8", jetPrimary: "#e2e8f0", jetAccent: "#a855f7", laserColor: "#22d3ee", bossColor: "#ec4899", mode: "orbital" }],
  ["Stratosphere Interceptor", "High-altitude cobalt sky combat at Mach 3 with twin plasma volleys", "#0ea5e9", "#67e8f9", "alpine-twilight", "Mach Seven", { skyTop: "#04122b", skyHorizon: "#38bdf8", cloudBase: "#e0f2fe", cloudHighlight: "#ffffff", jetPrimary: "#cbd5e1", jetAccent: "#0ea5e9", laserColor: "#67e8f9", bossColor: "#ef4444", mode: "sky" }],
  ["Aurora Wing Command", "Northern-lights emerald twilight dogfights over glowing ice clouds", "#34d399", "#818cf8", "emerald-ruins", "Aurora Fleet", { skyTop: "#04161e", skyHorizon: "#10b981", cloudBase: "#064e3b", cloudHighlight: "#6ee7b7", jetPrimary: "#ecfdf5", jetAccent: "#34d399", laserColor: "#a7f3d0", bossColor: "#f43f5e", mode: "sky" }],
  ["Nebula Starfighter", "Violet-magenta deep-space squadron skirmish against dreadnought cores", "#ec4899", "#38bdf8", "deep-orbital", "Nebula Nine", { skyTop: "#0c0414", skyHorizon: "#6b21a8", cloudBase: "#3b0764", cloudHighlight: "#f0abfc", jetPrimary: "#f8fafc", jetAccent: "#ec4899", laserColor: "#38bdf8", bossColor: "#facc15", mode: "orbital" }],
  ["Sunset Canyon Ace", "Warm terracotta cloud deck dogfighting with tight barrel-roll evasion", "#fb923c", "#f43f5e", "golden-dusk", "Canyon Aces", { skyTop: "#271429", skyHorizon: "#fb923c", cloudBase: "#fed7aa", cloudHighlight: "#fff7ed", jetPrimary: "#fef3c7", jetAccent: "#ea580c", laserColor: "#f43f5e", bossColor: "#7c3aed", mode: "sky" }],
  ["Stormfront Squadron", "Thunderhead aerial combat with electric cyan tracers & heavy flak", "#22d3ee", "#94a3b8", "alpine-twilight", "Thunder Wing", { skyTop: "#0f172a", skyHorizon: "#475569", cloudBase: "#334155", cloudHighlight: "#94a3b8", jetPrimary: "#94a3b8", jetAccent: "#22d3ee", laserColor: "#22d3ee", bossColor: "#f97316", mode: "sky" }],
  ["Hyperion Void Strike", "Zero-gravity gold & obsidian space interceptors versus mega-carriers", "#eab308", "#f43f5e", "deep-orbital", "Hyperion Zero", { skyTop: "#050508", skyHorizon: "#422006", cloudBase: "#1c1917", cloudHighlight: "#facc15", jetPrimary: "#292524", jetAccent: "#eab308", laserColor: "#facc15", bossColor: "#ef4444", mode: "orbital" }],
  ["Emerald Sky Raiders", "Jade floating-island sky armada with nimble swept-wing fighters", "#10b981", "#fbbf24", "emerald-ruins", "Jade Wings", { skyTop: "#062c2b", skyHorizon: "#34d399", cloudBase: "#d1fae5", cloudHighlight: "#ffffff", jetPrimary: "#f0fdf4", jetAccent: "#10b981", laserColor: "#fbbf24", bossColor: "#e11d48", mode: "sky" }],
  ["Valkyrie Zero-G", "Cryo-blue orbital ring interceptor blitz with blazing plasma contrails", "#60a5fa", "#f472b6", "deep-orbital", "Zero-G Labs", { skyTop: "#030712", skyHorizon: "#1d4ed8", cloudBase: "#172554", cloudHighlight: "#93c5fd", jetPrimary: "#ffffff", jetAccent: "#3b82f6", laserColor: "#f472b6", bossColor: "#ef4444", mode: "orbital" }],
];

// 5. TWELVE 2D NEON CYBER-SLASHERS (/games/ronin-protocol.html)
const RONIN_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Ronin Protocol", "HiDPI 2D cyber-katana dash slasher with Verlet flowing scarf & bullet-deflect parries", "#ff2a5f", "#38bdf8", "deep-orbital", "Kuro Blade", { skyTop: "#070914", skyBot: "#1b102c", accent: "#ff2a5f", secondary: "#38bdf8", moonColor: "#ff3d68", scarfColor: "#ff2a5f", rain: true }],
  ["Crimson Katana Zero", "Blood-moon rooftop duels with razor hit-stop & SSS combo rank mastery", "#ef4444", "#fbbf24", "golden-dusk", "Zero Dojo", { skyTop: "#140407", skyBot: "#3b0a14", accent: "#ef4444", secondary: "#fbbf24", moonColor: "#f87171", scarfColor: "#fbbf24", rain: true }],
  ["Shibuya Blade Rain", "Electric cyan monsoon alleyways & supersonic sniper-line deflects", "#22d3ee", "#ec4899", "deep-orbital", "Shibuya Cut", { skyTop: "#040d1a", skyBot: "#0e2942", accent: "#22d3ee", secondary: "#ec4899", moonColor: "#67e8f9", scarfColor: "#22d3ee", rain: true }],
  ["Frostbite Ronin", "Glacial winter shrine slasher with sapphire ice trails & crisp parries", "#60a5fa", "#e0f2fe", "alpine-twilight", "Yukiguni", { skyTop: "#061021", skyBot: "#163052", accent: "#60a5fa", secondary: "#ffffff", moonColor: "#bae6fd", scarfColor: "#38bdf8", rain: true }],
  ["Jade Temple Dash", "Emerald pagoda rooftops under a glowing jade harvest moon", "#10b981", "#fde047", "emerald-ruins", "Jade Fang", { skyTop: "#03140e", skyBot: "#0b3626", accent: "#10b981", secondary: "#fde047", moonColor: "#6ee7b7", scarfColor: "#34d399", rain: false }],
  ["Solar Samurai 2D", "Blazing golden eclipse katana action with amber slash ribbons", "#f59e0b", "#f43f5e", "golden-dusk", "Helios Blade", { skyTop: "#1a0b05", skyBot: "#4a1d0b", accent: "#f59e0b", secondary: "#f43f5e", moonColor: "#fde047", scarfColor: "#f59e0b", rain: false }],
  ["Phantom Kunoichi", "Ultraviolet shadow-step blade runner weaving through laser sights", "#a855f7", "#22d3ee", "deep-orbital", "Kage Studio", { skyTop: "#0c051a", skyBot: "#260f47", accent: "#a855f7", secondary: "#22d3ee", moonColor: "#d8b4fe", scarfColor: "#c084fc", rain: true }],
  ["Obsidian Dojo Blitz", "Stark noir monochrome arena pierced by vivid scarlet blade arcs", "#f43f5e", "#ffffff", "deep-orbital", "Noir Steel", { skyTop: "#050507", skyBot: "#18181f", accent: "#f43f5e", secondary: "#f8fafc", moonColor: "#e2e8f0", scarfColor: "#f43f5e", rain: true }],
  ["Neon Oni Hunter", "Hot-pink cyber-shrine boss rush against armored Mecha Shoguns", "#ec4899", "#facc15", "deep-orbital", "Oni Works", { skyTop: "#140414", skyBot: "#3b0a33", accent: "#ec4899", secondary: "#facc15", moonColor: "#f472b6", scarfColor: "#facc15", rain: true }],
  ["Volt Saber Protocol", "High-voltage lime & cyan katana reflexes in a storming cyber city", "#84cc16", "#22d3ee", "emerald-ruins", "Volt Edge", { skyTop: "#071406", skyBot: "#183310", accent: "#84cc16", secondary: "#22d3ee", moonColor: "#bef264", scarfColor: "#84cc16", rain: true }],
  ["Eclipse Blade Runner", "Amber-red dusk silhouettes & ruthless multi-dash execution chains", "#fb923c", "#38bdf8", "golden-dusk", "Eclipse Cut", { skyTop: "#170907", skyBot: "#3d1812", accent: "#fb923c", secondary: "#38bdf8", moonColor: "#fdba74", scarfColor: "#fb923c", rain: false }],
  ["Sakura Steel 2D", "Soft rose-petal twilight swordplay with lightning-fast parry timing", "#f472b6", "#fda4af", "golden-dusk", "Hanami Blade", { skyTop: "#140712", skyBot: "#36122c", accent: "#f472b6", secondary: "#fef08a", moonColor: "#fbcfe8", scarfColor: "#f472b6", rain: true }],
];

// 6. TWELVE 3D TACTICAL FPS ARENAS (/games/tactical-arena.html)
const FPS_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Iron Sector Vanguard", "3D tactical compound FPS with ADS iron sights, radar & flanking fireteams", "#ef4444", "#f97316", "alpine-twilight", "Iron Sector", { weaponName: "VX-7 TACTICAL RIFLE", skyTop: "#0d1828", skyBottom: "#23354d", fogColor: "#1b2a3e", floorColor: "#2a303a", floorAccent: "#4b5563", wallColor: "#374151", crateColor: "#7c5c3e", accentColor: "#ff4d4d", enemyColor: "#ef4444" }],
  ["Arctic Outpost Zero", "Sub-zero polar research base assault with crisp frost lighting & burst carbines", "#38bdf8", "#e0f2fe", "alpine-twilight", "Polar Ops", { weaponName: "K-14 FROST CARBINE", skyTop: "#0c223d", skyBottom: "#648cb5", fogColor: "#53799e", floorColor: "#cbd5e1", floorAccent: "#94a3b8", wallColor: "#475569", crateColor: "#334155", accentColor: "#38bdf8", enemyColor: "#f97316", sunColor: "#e0f2fe" }],
  ["Red Sand Compound", "Sun-baked desert fort CQB with warm sandstone cover & heavy assault rifles", "#f59e0b", "#ef4444", "golden-dusk", "Dune Strike", { weaponName: "SCAR-H DESERT", skyTop: "#362013", skyBottom: "#c48447", fogColor: "#a86e39", floorColor: "#a67c52", floorAccent: "#7c5834", wallColor: "#8c6239", crateColor: "#5c4028", accentColor: "#f59e0b", enemyColor: "#dc2626", sunColor: "#ffe4b5" }],
  ["Cyber Foundry Breach", "Neon-lit industrial steelworks skirmish with high-RPM pulse rifles", "#22d3ee", "#f43f5e", "deep-orbital", "Foundry 9", { weaponName: "PULSE-99 SMG", skyTop: "#050712", skyBottom: "#171c36", fogColor: "#0e1226", floorColor: "#161a24", floorAccent: "#22d3ee", wallColor: "#1e2436", crateColor: "#2b3248", accentColor: "#22d3ee", enemyColor: "#f43f5e", fireRate: 0.075, magSize: 40 }],
  ["Orbital Station Siege", "Zero-atmosphere lunar deck defense with precision plasma marksman fire", "#a855f7", "#38bdf8", "deep-orbital", "Lunar Guard", { weaponName: "ASTRA RAIL CARBINE", skyTop: "#020208", skyBottom: "#130f2b", fogColor: "#0c091c", floorColor: "#1f2430", floorAccent: "#6366f1", wallColor: "#2c3245", crateColor: "#3e4661", accentColor: "#a855f7", enemyColor: "#ec4899", damage: 46 }],
  ["Neon Docks Assault", "Nighttime shipping port container maze with emerald beacons & heavy squads", "#10b981", "#fbbf24", "emerald-ruins", "Harbor Force", { weaponName: "M4-C SPEC OPS", skyTop: "#041412", skyBottom: "#0e332c", fogColor: "#09211d", floorColor: "#1e292b", floorAccent: "#10b981", wallColor: "#26383b", crateColor: "#14532d", accentColor: "#10b981", enemyColor: "#f59e0b" }],
  ["Blackout Bunker CQB", "High-contrast underground vault breach lit by emergency crimson strips", "#f43f5e", "#fda4af", "deep-orbital", "Vault Zero", { weaponName: "MPX BREACHER", skyTop: "#0a0406", skyBottom: "#240a10", fogColor: "#17070b", floorColor: "#1c191c", floorAccent: "#ef4444", wallColor: "#292226", crateColor: "#3f2e34", accentColor: "#f43f5e", enemyColor: "#fb923c", fireRate: 0.08 }],
  ["Alpine Radar Strike", "Twilight mountain comms station overrun by elite shock troopers", "#60a5fa", "#fbbf24", "alpine-twilight", "Summit Recon", { weaponName: "ACR ALPINE", skyTop: "#0a162b", skyBottom: "#2e486e", fogColor: "#203654", floorColor: "#3b4757", floorAccent: "#64748b", wallColor: "#475569", crateColor: "#6e553b", accentColor: "#60a5fa", enemyColor: "#ef4444" }],
  ["Helipad Extraction", "Golden rooftop landing deck holdout against relentless hostile waves", "#fb923c", "#facc15", "golden-dusk", "Apex Extract", { weaponName: "HK-416 GOLD", skyTop: "#1f1224", skyBottom: "#a84a2a", fogColor: "#693221", floorColor: "#383436", floorAccent: "#facc15", wallColor: "#4a4347", crateColor: "#784c2b", accentColor: "#fb923c", enemyColor: "#ef4444" }],
  ["Solar Reactor Defense", "High-energy fusion hall CQB with blazing amber pylons & heavy armor bots", "#eab308", "#22d3ee", "golden-dusk", "Fusion Core", { weaponName: "HELIOS PULSE", skyTop: "#140e04", skyBottom: "#452e09", fogColor: "#2b1d06", floorColor: "#292524", floorAccent: "#eab308", wallColor: "#44403c", crateColor: "#78350f", accentColor: "#eab308", enemyColor: "#06b6d4" }],
  ["Cargo Yard Recon", "Overcast industrial rail yard firefight with tight sightlines & rapid reloads", "#94a3b8", "#ef4444", "alpine-twilight", "Yard Dogs", { weaponName: "AK-12 TACTICAL", skyTop: "#1e293b", skyBottom: "#475569", fogColor: "#334155", floorColor: "#3f3f46", floorAccent: "#71717a", wallColor: "#52525b", crateColor: "#9a3412", accentColor: "#ef4444", enemyColor: "#f59e0b" }],
  ["Velvet Casino Raid", "Violet-gold penthouse atrium shootout with rapid-fire tactical pistols", "#c084fc", "#facc15", "deep-orbital", "Velvet Six", { weaponName: "VIPER PDW", skyTop: "#12071c", skyBottom: "#381252", fogColor: "#230b36", floorColor: "#22162b", floorAccent: "#c084fc", wallColor: "#321f40", crateColor: "#581c87", accentColor: "#c084fc", enemyColor: "#facc15", fireRate: 0.08 }],
];

// 7. TWELVE 3D SKY PARKOUR & PLATFORMERS (/games/horizon-climb.html)
const PARKOUR_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Horizon Cloudspire", "Sunlit 3D sky-island parkour with coyote double-jumps, air-dash & boost pads", "#38bdf8", "#f59e0b", "golden-dusk", "Cloudspire", { skyTop: "#0b1e3d", skyHorizon: "#4ea8de", fogColor: "#3675a8", platformColor: "#e2e8f0", platformEdge: "#38bdf8", accentColor: "#f59e0b", heroColor: "#f8fafc" }],
  ["Emerald Sky Ruins", "Ancient mossy monoliths floating above emerald valleys & golden rings", "#10b981", "#fbbf24", "emerald-ruins", "Verdant Leap", { skyTop: "#062c2b", skyHorizon: "#34d399", fogColor: "#145348", platformColor: "#d6d3d1", platformEdge: "#10b981", accentColor: "#fbbf24", heroColor: "#ecfdf5" }],
  ["Golden Citadels", "Amber sunset temple ascent with high-lift jump pads & soaring vistas", "#f59e0b", "#fb7185", "golden-dusk", "Sun Temple", { skyTop: "#271436", skyHorizon: "#fb923c", fogColor: "#8f3f26", platformColor: "#fef3c7", platformEdge: "#f59e0b", accentColor: "#fb7185", heroColor: "#ffffff" }],
  ["Neon Rooftop Ascent", "Cyberpunk midnight skyline leaping across holographic hover-pads", "#ec4899", "#22d3ee", "deep-orbital", "Skyline Parkour", { skyTop: "#050614", skyHorizon: "#3b0764", fogColor: "#170b2e", platformColor: "#1e293b", platformEdge: "#ec4899", accentColor: "#22d3ee", heroColor: "#f8fafc", cloudColor: "#312e81" }],
  ["Crystal Peak Dash", "Frost-blue glacier spires with low-gravity super jumps & diamond rings", "#60a5fa", "#a5f3fc", "alpine-twilight", "Glacier Run", { skyTop: "#0c2240", skyHorizon: "#93c5fd", fogColor: "#507eb0", platformColor: "#e0f2fe", platformEdge: "#60a5fa", accentColor: "#38bdf8", heroColor: "#ffffff", gravity: 24 }],
  ["Astral Sanctuary", "Starlit indigo cosmic platforms with violet nebula clouds & low gravity", "#818cf8", "#f472b6", "deep-orbital", "Astral Path", { skyTop: "#03030d", skyHorizon: "#312e81", fogColor: "#151238", platformColor: "#312e81", platformEdge: "#818cf8", accentColor: "#f472b6", heroColor: "#e0e7ff", cloudColor: "#4338ca", gravity: 23 }],
  ["Sakura Sky Islands", "Rose-blossom floating shrines bathed in soft pink dawn clouds", "#f472b6", "#fde047", "golden-dusk", "Sakura Drift", { skyTop: "#2e1038", skyHorizon: "#f9a8d4", fogColor: "#8c4270", platformColor: "#fdf2f8", platformEdge: "#f472b6", accentColor: "#fde047", heroColor: "#ffffff", cloudColor: "#fce7f3" }],
  ["Obsidian Rift Leap", "Volcanic basalt stepping stones suspended above glowing magma mist", "#ef4444", "#fbbf24", "golden-dusk", "Magma Leap", { skyTop: "#140606", skyHorizon: "#7f1d1d", fogColor: "#3b0f0f", platformColor: "#292524", platformEdge: "#ef4444", accentColor: "#fbbf24", heroColor: "#fef2f2", cloudColor: "#7f1d1d" }],
  ["Glacier Summit Run", "Crisp alpine ascent across ice bridges & blazing orange checkpoint beacons", "#38bdf8", "#f97316", "alpine-twilight", "Alpine Pulse", { skyTop: "#0f2942", skyHorizon: "#cbd5e1", fogColor: "#64748b", platformColor: "#f1f5f9", platformEdge: "#38bdf8", accentColor: "#f97316", heroColor: "#f8fafc" }],
  ["Sunset Canyon Leap", "Red-rock desert mesa towers with fast air-dash chains & wind gusts", "#ea580c", "#fde047", "golden-dusk", "Mesa Jump", { skyTop: "#2b1218", skyHorizon: "#f97316", fogColor: "#9a3412", platformColor: "#fed7aa", platformEdge: "#ea580c", accentColor: "#fde047", heroColor: "#fff7ed", moveSpeed: 10.8 }],
  ["Cyber Tower Climb", "Electric lime & cyan holographic scaffold ascent at blinding speed", "#84cc16", "#22d3ee", "deep-orbital", "Grid Climber", { skyTop: "#050d0a", skyHorizon: "#14532d", fogColor: "#0a291b", platformColor: "#18181b", platformEdge: "#84cc16", accentColor: "#22d3ee", heroColor: "#ecfccb", cloudColor: "#14532d", moveSpeed: 11.0 }],
  ["Aurora Archway Run", "Teal northern-lights sky bridges with bouncy boost pads & serene glow", "#2dd4bf", "#a855f7", "emerald-ruins", "Aurora Leap", { skyTop: "#041624", skyHorizon: "#2dd4bf", fogColor: "#0f4c5c", platformColor: "#ccfbf1", platformEdge: "#2dd4bf", accentColor: "#a855f7", heroColor: "#ffffff", cloudColor: "#99f6e4" }],
];

// 8. TWELVE 2D NEON SURVIVORS & BULLET HEAVENS (/games/bullet-heaven-2d.html)
const SURVIVOR_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Vortex Swarm Zero", "2D neon bullet-heaven with auto-aiming plasma cannons, orbiting blades & chain lightning", "#22d3ee", "#f43f5e", "deep-orbital", "Vortex 2D", { bg: "#070914", grid: "rgba(56,189,248,0.09)", accent: "#22d3ee", secondary: "#f43f5e", enemyColor: "#fb7185", bossColor: "#f59e0b", gemColor: "#4ade80" }],
  ["Nova Core Survivors", "Blazing amber-gold starship swarm arena with hyper-magnetic XP cascades", "#f59e0b", "#38bdf8", "golden-dusk", "Nova Arcade", { bg: "#0f0905", grid: "rgba(245,158,11,0.09)", accent: "#f59e0b", secondary: "#38bdf8", enemyColor: "#ef4444", bossColor: "#a855f7", gemColor: "#fde047" }],
  ["Crimson Horde Blitz", "Relentless blood-red cyber swarm demanding razor kiting & overdrive upgrades", "#ef4444", "#facc15", "deep-orbital", "Red Swarm", { bg: "#120507", grid: "rgba(239,68,68,0.1)", accent: "#facc15", secondary: "#ef4444", enemyColor: "#f43f5e", bossColor: "#fb923c", gemColor: "#38bdf8", spawnRate: 0.58 }],
  ["Cyber Hive Overdrive", "Emerald matrix arena with six-blade orbital rings & high-voltage arcs", "#10b981", "#22d3ee", "emerald-ruins", "Hive Mind", { bg: "#04100c", grid: "rgba(16,185,129,0.1)", accent: "#10b981", secondary: "#22d3ee", enemyColor: "#f97316", bossColor: "#ec4899", gemColor: "#a7f3d0" }],
  ["Quantum Arena 2D", "Ultraviolet particle storm where chain lightning leaps across 6 targets", "#a855f7", "#ec4899", "deep-orbital", "Quantum Bit", { bg: "#0a0514", grid: "rgba(168,85,247,0.1)", accent: "#a855f7", secondary: "#ec4899", enemyColor: "#38bdf8", bossColor: "#facc15", gemColor: "#4ade80" }],
  ["Plasma Storm Reaver", "Electric blue interceptor tearing through dense geometric drone waves", "#3b82f6", "#f43f5e", "alpine-twilight", "Reaver 2D", { bg: "#050a18", grid: "rgba(59,130,246,0.1)", accent: "#60a5fa", secondary: "#f43f5e", enemyColor: "#fb923c", bossColor: "#ef4444", gemColor: "#34d399" }],
  ["Emerald Bio-Swarm", "Toxic lime & emerald neon grid with rapid boss spawns & big combos", "#84cc16", "#f43f5e", "emerald-ruins", "Bio Arcade", { bg: "#071005", grid: "rgba(132,204,22,0.1)", accent: "#84cc16", secondary: "#f43f5e", enemyColor: "#c084fc", bossColor: "#facc15", gemColor: "#22d3ee" }],
  ["Solar Flare Vanguard", "Corona-orange bullet storm with blazing gold dreadnought bosses", "#fb923c", "#fde047", "golden-dusk", "Solar 2D", { bg: "#140904", grid: "rgba(251,146,60,0.1)", accent: "#fde047", secondary: "#fb923c", enemyColor: "#f43f5e", bossColor: "#38bdf8", gemColor: "#4ade80" }],
  ["Shadow Crypt Survivors", "Indigo gothic-neon survival arena with rose-red spectral swarms", "#818cf8", "#fb7185", "deep-orbital", "Crypt Wave", { bg: "#070612", grid: "rgba(129,140,248,0.09)", accent: "#818cf8", secondary: "#fb7185", enemyColor: "#e11d48", bossColor: "#f59e0b", gemColor: "#67e8f9" }],
  ["Volt Grid Overload", "Ultra-fast cyan & pink arcade overdrive with boosted thruster speed", "#ec4899", "#22d3ee", "deep-orbital", "Volt 2D", { bg: "#100512", grid: "rgba(236,72,153,0.1)", accent: "#ec4899", secondary: "#22d3ee", enemyColor: "#fbbf24", bossColor: "#ef4444", gemColor: "#34d399", playerSpeed: 345 }],
  ["Starfall Legion 2D", "Deep-space starlight swarm survival with crisp turquoise laser volleys", "#2dd4bf", "#f59e0b", "alpine-twilight", "Starfall", { bg: "#040d14", grid: "rgba(45,212,191,0.09)", accent: "#2dd4bf", secondary: "#f59e0b", enemyColor: "#fb7185", bossColor: "#a855f7", gemColor: "#fde047" }],
  ["Hyperion Core Defense", "Gold & obsidian elite survival protocol with relentless wave scaling", "#eab308", "#ef4444", "golden-dusk", "Hyperion 2D", { bg: "#0d0a04", grid: "rgba(234,179,8,0.1)", accent: "#eab308", secondary: "#ef4444", enemyColor: "#38bdf8", bossColor: "#f43f5e", gemColor: "#4ade80", spawnRate: 0.6 }],
];

// 9. FOURTEEN 3D 360° BANKED TUBE & COASTER RUNNERS (/games/apex-coaster.html)
const COASTER_SPECS: Array<[string, string, string, string, LightingPresetId, string, Record<string, unknown>]> = [
  ["Apex Hyperloop", "360° wall-riding neon cyber-tube runner with UnrealBloom glow & warp speed", "#ec4899", "#22d3ee", "deep-orbital", "Hyperloop Lab", { bg: "#060612", tubeColor: "#12132a", ribColor: "#ec4899", secondaryColor: "#22d3ee", obstacleColor: "#ff3b5c", craftColor: "#f8fafc", baseSpeed: 64 }],
  ["Prism Warp Tunnel", "Iridescent violet-cyan hyperspace conduit with rapid 360° barrel orbits", "#a855f7", "#38bdf8", "deep-orbital", "Prism Labs", { bg: "#080414", tubeColor: "#190c2e", ribColor: "#a855f7", secondaryColor: "#38bdf8", obstacleColor: "#f43f5e", craftColor: "#ffffff", baseSpeed: 68 }],
  ["Solar Core Coaster", "Blazing golden fusion conduit built for extreme velocity & nitro chains", "#f59e0b", "#fef08a", "golden-dusk", "Solar Tube", { bg: "#120904", tubeColor: "#291508", ribColor: "#f59e0b", secondaryColor: "#fef08a", obstacleColor: "#ef4444", craftColor: "#fffbeb", baseSpeed: 70 }],
  ["Cyber Metro 3099", "Subterranean emerald-lit maglev transit tunnel packed with laser barriers", "#10b981", "#34d399", "emerald-ruins", "Metro 3099", { bg: "#030e0a", tubeColor: "#09211a", ribColor: "#10b981", secondaryColor: "#22d3ee", obstacleColor: "#fb7185", craftColor: "#ecfdf5", baseSpeed: 66 }],
  ["Quantum Wormhole", "Deep indigo spacetime vortex with electric blue plasma rings", "#3b82f6", "#67e8f9", "alpine-twilight", "Wormhole FX", { bg: "#040814", tubeColor: "#0c1833", ribColor: "#3b82f6", secondaryColor: "#67e8f9", obstacleColor: "#f97316", craftColor: "#f8fafc", baseSpeed: 72 }],
  ["Neon Maglev Rush", "Crimson-gold high-speed rail tube with intense FOV warp acceleration", "#ef4444", "#fbbf24", "golden-dusk", "Maglev X", { bg: "#120406", tubeColor: "#260a0e", ribColor: "#ef4444", secondaryColor: "#fbbf24", obstacleColor: "#38bdf8", craftColor: "#ffffff", baseSpeed: 74 }],
  ["Emerald Conduit", "Bio-luminescent jade tunnel with smooth wide banking curves", "#2dd4bf", "#a7f3d0", "emerald-ruins", "Jade Loop", { bg: "#041212", tubeColor: "#0a2928", ribColor: "#2dd4bf", secondaryColor: "#fde047", obstacleColor: "#f43f5e", craftColor: "#f0fdfa", baseSpeed: 64 }],
  ["Crimson Reactor Tube", "Overheating scarlet core accelerator with high-risk nitro orbs", "#f43f5e", "#fb923c", "deep-orbital", "Core Breach", { bg: "#140409", tubeColor: "#2b0915", ribColor: "#f43f5e", secondaryColor: "#fb923c", obstacleColor: "#facc15", craftColor: "#fff1f2", baseSpeed: 75 }],
  ["Cryo Pipeline Sprint", "Sub-zero ice-blue accelerator tube with crystal bloom reflections", "#38bdf8", "#e0f2fe", "alpine-twilight", "Cryo Speed", { bg: "#050f1a", tubeColor: "#0d233a", ribColor: "#38bdf8", secondaryColor: "#e0f2fe", obstacleColor: "#f43f5e", craftColor: "#ffffff", baseSpeed: 68 }],
  ["Void Singularity Run", "Black-hole event horizon corridor lined with magenta energy ribs", "#d946ef", "#22d3ee", "deep-orbital", "Event Horizon", { bg: "#07030d", tubeColor: "#170826", ribColor: "#d946ef", secondaryColor: "#22d3ee", obstacleColor: "#fb923c", craftColor: "#f8fafc", baseSpeed: 76 }],
  ["Volt Accelerator", "Electric lime particle collider sprint at hyper-velocity", "#84cc16", "#22d3ee", "emerald-ruins", "Collider 3D", { bg: "#061004", tubeColor: "#13290a", ribColor: "#84cc16", secondaryColor: "#22d3ee", obstacleColor: "#ef4444", craftColor: "#f7fee7", baseSpeed: 70 }],
  ["Gold Rush Coaster", "Opulent gold-and-noir rollercoaster tube with blinding speed boosts", "#eab308", "#f472b6", "golden-dusk", "Gold Velocity", { bg: "#100c04", tubeColor: "#241b09", ribColor: "#eab308", secondaryColor: "#f472b6", obstacleColor: "#ef4444", craftColor: "#fefce8", baseSpeed: 68 }],
  ["Mirage Optical Tube", "Sunset coral & turquoise synth-tunnel with hypnotic banking curves", "#fb7185", "#2dd4bf", "golden-dusk", "Mirage 360", { bg: "#12070c", tubeColor: "#29101b", ribColor: "#fb7185", secondaryColor: "#2dd4bf", obstacleColor: "#facc15", craftColor: "#ffffff", baseSpeed: 66 }],
  ["Omega Velocity 360", "Extreme Mach-class cobalt & neon-red endgame tunnel challenge", "#6366f1", "#f43f5e", "deep-orbital", "Omega Labs", { bg: "#050614", tubeColor: "#111333", ribColor: "#6366f1", secondaryColor: "#f43f5e", obstacleColor: "#fbbf24", craftColor: "#ffffff", baseSpeed: 80 }],
];

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function badgeFrom(title: string): string {
  const parts = title.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

const highwayGames: FlagshipSpec[] = HIGHWAY_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "racer",
  category: "Racing",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/midnight-expressway.html",
  coverUrl: "/covers/midnight-expressway.jpg",
  cdnStack: ["Three.js r186", "UnrealBloom", "PBR Wet Asphalt", "Web Audio"],
  accent,
  secondary,
  fog: String(config.fogColor || "#070a18"),
  symbol: "turbo-wing",
  pattern: "neon-grid",
  frame: "squircle-metallic",
  badgeText: badgeFrom(title),
  controlsSummary: "A/D or Drag Steer · Shift/Space Nitro · C Camera",
  signatureMechanic: "Wet PBR highway drifting with near-miss turbo chains & apex gates",
  objective: "Thread traffic at 300+ KM/H and stack near-miss drift multipliers",
  config,
}));

const oceanGames: FlagshipSpec[] = OCEAN_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "dodger",
  category: "Ocean",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/azure-cove.html",
  coverUrl: "/covers/azure-cove.jpg",
  cdnStack: ["Three.js r186", "Gerstner GLSL", "4-Point Buoyancy", "Web Audio"],
  accent,
  secondary,
  fog: String(config.fogColor || "#8fd4f2"),
  symbol: "orbital-ring",
  pattern: "topographical",
  frame: "neon-ring",
  badgeText: badgeFrom(title),
  controlsSummary: "A/D or Drag Steer · W Throttle · Space Hydrofoil Boost",
  signatureMechanic: "Real-time 4-octave Gerstner wave physics with hydrofoil wave jumps",
  objective: "Carve through archipelago buoy slalom gates before the clock runs out",
  config,
}));

const flightGames: FlagshipSpec[] = FLIGHT_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "shooter",
  category: "Flight",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/sky-armada.html",
  coverUrl: "/covers/sky-armada.jpg",
  cdnStack: ["Three.js r186", "Cloud Sea GLSL", "Boss AI", "Web Audio"],
  accent,
  secondary,
  fog: String(config.skyTop || "#0a1d3d"),
  symbol: "nova-star",
  pattern: "cyber-circuit",
  frame: "arcade-crest",
  badgeText: badgeFrom(title),
  controlsSummary: "WASD / Drag Fly · Auto/Space Fire · Shift Barrel Roll",
  signatureMechanic: "Swept-wing supersonic combat with aim-assisted twin cannons & Dreadnought bosses",
  objective: "Intercept hostile squadrons and dismantle the Sky Dreadnought core",
  config,
}));

const roninGames: FlagshipSpec[] = RONIN_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "arena",
  category: "2D Arcade",
  engineMode: "2d",
  lighting,
  creator,
  url: "/games/ronin-protocol.html",
  coverUrl: "/covers/ronin-protocol.jpg",
  cdnStack: ["Canvas 2D HiDPI", "Verlet Cloth", "Hit-Stop Combat", "Web Audio"],
  accent,
  secondary,
  fog: String(config.skyTop || "#070914"),
  symbol: "dragon-crest",
  pattern: "carbon-hex",
  frame: "hex-armor",
  badgeText: badgeFrom(title),
  controlsSummary: "WASD Move · Click/Space Dash-Slash · RMB/Shift Bullet Parry",
  signatureMechanic: "Directional katana dash-slash with ghost afterimages & bullet-deflect parries",
  objective: "Deflect sniper rounds back at Mecha Shoguns and climb to SSS Rank",
  config,
}));

const fpsGames: FlagshipSpec[] = FPS_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "shooter",
  category: "FPS & Action",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/tactical-arena.html",
  coverUrl: "/covers/tactical-arena.jpg",
  cdnStack: ["Three.js r186", "Hitscan Ballistics", "Tactical Radar", "Web Audio"],
  accent,
  secondary,
  fog: String(config.fogColor || "#1b2a3e"),
  symbol: "laser-reticle",
  pattern: "hazard-stripe",
  frame: "hex-armor",
  badgeText: badgeFrom(title),
  controlsSummary: "Click Lock Aim · WASD Move · LMB Shoot · RMB ADS · R Reload",
  signatureMechanic: "Precision first-person gunplay with headshot multipliers, ADS zoom & live radar",
  objective: "Outmaneuver tactical cover squads and survive escalating enemy waves",
  config,
}));

const parkourGames: FlagshipSpec[] = PARKOUR_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "platformer",
  category: "Parkour",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/horizon-climb.html",
  coverUrl: "/covers/horizon-climb.jpg",
  cdnStack: ["Three.js r186", "Instanced Clouds", "Coyote Physics", "Web Audio"],
  accent,
  secondary,
  fog: String(config.fogColor || "#3675a8"),
  symbol: "crown-shield",
  pattern: "sunburst",
  frame: "squircle-metallic",
  badgeText: badgeFrom(title),
  controlsSummary: "WASD / Stick Move · Space Double-Jump · Shift Air Dash",
  signatureMechanic: "Responsive coyote-time double-jumps, mid-air dashes & spring boost pads",
  objective: "Scale floating sky islands, collect glowing rings & reach record altitude",
  config,
}));

const survivorGames: FlagshipSpec[] = SURVIVOR_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "maze",
  category: "2D Arcade",
  engineMode: "2d",
  lighting,
  creator,
  url: "/games/bullet-heaven-2d.html",
  coverUrl: "/covers/bullet-heaven.jpg",
  cdnStack: ["Canvas 2D HiDPI", "Chain Lightning", "Auto-Evolution", "Web Audio"],
  accent,
  secondary,
  fog: String(config.bg || "#070914"),
  symbol: "lightning-bolt",
  pattern: "cyber-circuit",
  frame: "neon-ring",
  badgeText: badgeFrom(title),
  controlsSummary: "WASD / Drag Move · Auto-Fire Plasma, Orbital Blades & Chain Lightning",
  signatureMechanic: "Automatic weapon evolutions combining multi-shot plasma, blades & lightning arcs",
  objective: "Harvest magnetic XP gems, evolve your arsenal & defeat Dreadnought swarms",
  config,
}));

const coasterGames: FlagshipSpec[] = COASTER_SPECS.map(([title, tagline, accent, secondary, lighting, creator, config]) => ({
  id: `flagship-${slugify(title)}`,
  title,
  tagline,
  genre: "racer",
  category: "Coaster",
  engineMode: "3d",
  lighting,
  creator,
  url: "/games/apex-coaster.html",
  coverUrl: "/covers/apex-coaster.jpg",
  cdnStack: ["Three.js r186", "UnrealBloom", "360° Tunnel Physics", "Web Audio"],
  accent,
  secondary,
  fog: String(config.bg || "#060612"),
  symbol: "cobra-fang",
  pattern: "neon-grid",
  frame: "arcade-crest",
  badgeText: badgeFrom(title),
  controlsSummary: "A/D or Drag Orbit 360° · Space Nitro Warp",
  signatureMechanic: "Seamless 360° curved tunnel wall-riding with combo boost orbs & FOV warp",
  objective: "Chain nitro orbs and dodge laser ribs at 500+ KM/H inside the neon conduit",
  config,
}));

// Curated showcase order: Lead with the top 10 genre flagships, then interleave the remaining 90 so every swipe feels fresh!
const LEAD_10: FlagshipSpec[] = [
  CROWN_STANDALONE[0], // 1. Golden Hour
  CROWN_STANDALONE[1], // 2. Operation Ironhold
  highwayGames[0],     // 3. Midnight Expressway
  oceanGames[0],       // 4. Azure Cove
  flightGames[0],      // 5. Neon Valkyrie
  roninGames[0],       // 6. Ronin Protocol
  fpsGames[0],         // 7. Iron Sector Vanguard
  parkourGames[0],     // 8. Horizon Cloudspire
  survivorGames[0],    // 9. Vortex Swarm Zero
  coasterGames[0],     // 10. Apex Hyperloop
];

const REMAINING_POOLS: FlagshipSpec[][] = [
  highwayGames.slice(1),
  fpsGames.slice(1),
  oceanGames.slice(1),
  flightGames.slice(1),
  roninGames.slice(1),
  parkourGames.slice(1),
  survivorGames.slice(1),
  coasterGames.slice(1),
];

const INTERLEAVED_90: FlagshipSpec[] = [];
const maxLen = Math.max(...REMAINING_POOLS.map((p) => p.length));
for (let i = 0; i < maxLen; i++) {
  for (const pool of REMAINING_POOLS) {
    if (pool[i]) INTERLEAVED_90.push(pool[i]);
  }
}

const ALL_100_SPECS: FlagshipSpec[] = [...LEAD_10, ...INTERLEAVED_90];

export const FLAGSHIP_100_GAMES: GameRecord[] = ALL_100_SPECS.map((spec, idx) =>
  makeRecord(spec, idx)
);

export const FLAGSHIP_CATEGORIES = [
  "All",
  "Racing",
  "FPS & Action",
  "Flight",
  "Ocean",
  "Parkour",
  "2D Arcade",
  "Coaster",
] as const;
