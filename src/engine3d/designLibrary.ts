import type { GameGenre3D, LightingPresetId, WeatherMode } from "./types";

export interface DesignStylePack {
  id: string;
  name: string;
  tagline: string;
  lighting: LightingPresetId;
  weather: WeatherMode;
  postFxGrade: "crisp" | "golden-cinema" | "painterly-anime" | "twilight-bloom" | "retro-warmth";
  soundscape: "none" | "ocean-surf" | "jungle-breeze" | "rain-squall" | "night-crickets" | "orbital-hum" | "city-dusk";
  primaryColor: string;
  accentColor: string;
  surfaceRecipe: string;
  artDirectionPrompt: string;
  recommendedGenres: GameGenre3D[];
}

export interface AnimationPreset {
  id: string;
  name: string;
  category: "locomotion" | "combat" | "camera" | "environment" | "animejs";
  description: string;
  params: string;
  codeSnippet: string;
}

export interface PrefabModuleSpec {
  id: string;
  method: string;
  category: "vehicles" | "characters" | "world" | "landmarks" | "combat";
  summary: string;
  defaultColors: [string, string];
}

export interface WorldCraftModuleSpec {
  id: string;
  method: string;
  kind: "world" | "behavior" | "shader" | "vfx" | "motion" | "audio" | "systems";
  summary: string;
  signature: string;
}

export interface GameArchetypeSpec {
  id: string;
  title: string;
  genre: GameGenre3D;
  techniqueDomain: string;
  coreLoop: string;
  recommendedModules: string[];
}

/**
 * 18 First-Party Playable 3D Archetypes distilled from world-class Three.js games (Agent-Only Catalog).
 */
export const AWESOME_ARCHETYPES: GameArchetypeSpec[] = [
  { id: "river-cargo-voyage", title: "River Cargo Buoyancy", genre: "dodger", techniqueDomain: "Gerstner Water & Buoyancy", coreLoop: "Steer cargo watercraft down winding river rapids while balancing buoyant waves and collecting river buoys", recommendedModules: ["studio.shaders.createShaderWater", "studio.behaviors.createBoatController", "studio.audio.setSoundscape"] },
  { id: "wilds-streaming-tour", title: "Streaming Highland Wilds", genre: "platformer", techniqueDomain: "Procedural Terrain & Exploration", coreLoop: "Roam sculpted highland ridges, waterfalls, and wildflower meadows with walk/fly tour camera", recommendedModules: ["studio.worldCraft.createTerrainField", "studio.systems.createPhyllotaxisFlora", "studio.behaviors.createExplorerController"] },
  { id: "turf-paint-arena", title: "Turf Paint & Dive Arena", genre: "maze", techniqueDomain: "Live Surface Painting & 3C Locomotion", coreLoop: "Splash luminous paint across the courtyard floor, dive-boost across owned color, and outscore rivals", recommendedModules: ["studio.systems.createSurfacePaintGrid", "studio.behaviors.createTopDownMotor", "studio.vfx.createMotionTrail"] },
  { id: "mech-combat-yard", title: "Armored Mech Combat Yard", genre: "arena", techniqueDomain: "Tactical Cover & Kinetic Combat", coreLoop: "Pilot an articulated combat mech dashing between cover bays and unleashing shockwave strikes", recommendedModules: ["studio.worldCraft.createTacticalYard", "studio.systems.createComboParryController", "studio.behaviors.createKnockbackSolver"] },
  { id: "elemental-spell-clash", title: "Elemental Spell Duel", genre: "maze", techniqueDomain: "Elemental Spells & Combo Reactions", coreLoop: "Weave fire, frost, and lightning spells to trigger steam-burst, superconduct, and overload chain reactions", recommendedModules: ["studio.systems.createSpellSystem", "studio.systems.createAstrolabeMechanism", "studio.postFx.configure"] },
  { id: "sunset-station-town", title: "Sunlit Station & Town Roam", genre: "platformer", techniqueDomain: "Procedural Towns & Painterly Grading", coreLoop: "Explore stylized hillside rail stations, lantern plazas, and scenic bridges at golden hour", recommendedModules: ["studio.worldCraft.createProceduralRoad", "studio.shaders.createFestivalRig", "studio.postFx.configure"] },
  { id: "cozy-town-sandbox", title: "Cozy Coastal Town Plaza", genre: "platformer", techniqueDomain: "Stylized Architecture & Skate/Explore", coreLoop: "Carve, jump, and discover hidden beacons across stylized coastal town plazas", recommendedModules: ["studio.worldCraft.createTerrainField", "studio.behaviors.createSkateController", "studio.shaders.createInstancedBiome"] },
  { id: "wind-glider-ascent", title: "Wind-Controlled Glider Ascent", genre: "platformer", techniqueDomain: "Wind Gliding & Vertical Platforming", coreLoop: "Ride updraft thermals and double-jump across canyon waterfalls and floating highland shrines", recommendedModules: ["studio.behaviors.createPlatformerBody", "studio.systems.createPhyllotaxisFlora", "studio.prefabs.createWaterfall"] },
  { id: "canyon-pod-racer", title: "Canyon Viaduct Pod Racer", genre: "racer", techniqueDomain: "Spline Track Physics & Pod Racing AI", coreLoop: "Pilot twin-nacelle hover-pods at 300+ km/h along curving canyon viaducts overtaking rival AI pods", recommendedModules: ["studio.worldCraft.createProceduralRoad", "studio.systems.createPodRaceAI", "studio.behaviors.createHoverSpringRig"] },
  { id: "sunsprint-kart-circuit", title: "Sunsprint Drift Kart Circuit", genre: "racer", techniqueDomain: "Arcade Drift Physics & Boost Pads", coreLoop: "Power-slide through sunlit coastal switchbacks chaining drift boosts past rival karts", recommendedModules: ["studio.worldCraft.createProceduralRoad", "studio.behaviors.createVehicleController", "studio.systems.createPodRaceAI"] },
  { id: "summer-coastal-bay", title: "Summer Coastal Bay Expedition", genre: "dodger", techniqueDomain: "Gerstner Ocean, Lighthouse & Fireflies", coreLoop: "Navigate a wooden coastal boat across turquoise Gerstner swells toward a striped island lighthouse", recommendedModules: ["studio.shaders.createShaderWater", "studio.behaviors.createBoatController", "studio.prefabs.createLighthouse"] },
  { id: "tidewater-harbor-regatta", title: "Tidewater Regatta & Fishing Cove", genre: "dodger", techniqueDomain: "Buoyant Watercraft & Harbor Landmarks", coreLoop: "Thread glowing harbor slalom buoys around seaside cabins while dodging rising coastal squalls", recommendedModules: ["studio.worldCraft.createTerrainField", "studio.shaders.createShaderWater", "studio.systems.createStormLightning"] },
  { id: "iridescent-bubble-breeze", title: "Iridescent Bubble Wind Garden", genre: "platformer", techniqueDomain: "Thin-Film Iridescent Shaders & Wind", coreLoop: "Guide iridescent crystal orbs and glowing bubbles along wind currents through sunlit blossoms", recommendedModules: ["studio.shaders.createSurfaceShader", "studio.systems.createPhyllotaxisFlora", "studio.vfx.createGpuParticleField"] },
  { id: "crystal-parry-colosseum", title: "Melee Combo & Parry Colosseum", genre: "arena", techniqueDomain: "3-Hit Melee Combo & Timed Parry", coreLoop: "Chain 3-hit blade combos and nail timed golden parry shockwaves against crystal sentinels", recommendedModules: ["studio.systems.createComboParryController", "studio.shaders.createSurfaceShader", "studio.shaders.createShaderWater"] },
  { id: "cloudkeep-sky-armada", title: "Floating Sky-Islands Airship Flight", genre: "shooter", techniqueDomain: "Cloud Sea, Floating Islands & Boid Flock", coreLoop: "Bank a sky-fighter through floating archipelago islands above a volumetric cloud sea alongside soaring birds", recommendedModules: ["studio.systems.createCloudSea", "studio.systems.createFloatingIslands", "studio.systems.createBoidFlock", "studio.systems.createAirshipFlightController"] },
  { id: "antikythera-astrolabe-temple", title: "Bronze Astrolabe Mechanism Temple", genre: "maze", techniqueDomain: "Rotating Mechanism & Underwater/Twilight Depth", coreLoop: "Unlock rotating antique bronze astrolabe rings while mastering rune floor zones and temple guardians", recommendedModules: ["studio.systems.createAstrolabeMechanism", "studio.systems.createSurfacePaintGrid", "studio.systems.createSpellSystem"] },
  { id: "midnight-neon-drift", title: "Rainy Midnight Neon City Drift", genre: "racer", techniqueDomain: "Rain Squall, Neon Towers & RPM Audio", coreLoop: "Drift through a rain-slick midnight city boulevard with dynamic engine RPM audio and branching lightning", recommendedModules: ["studio.worldCraft.createProceduralRoad", "studio.systems.createStormLightning", "studio.audio.setEngineRpm"] },
  { id: "mangrove-squall-river", title: "Stormy Mangrove River Paddle", genre: "dodger", techniqueDomain: "Branching Lightning & Tropical Flora", coreLoop: "Weave through rain-swept river channels under flashing storm lightning and swaying palms", recommendedModules: ["studio.shaders.createShaderWater", "studio.systems.createStormLightning", "studio.shaders.createInstancedBiome"] },
];

/**
 * First-Party Player One Internal Visual Design Style Packs (Agent-Only Catalog).
 * Pairs calibrated 3D lighting, PBR surfaces, stylized post-FX grades, procedural soundscapes,
 * and Nano Banana generative art direction prompts so every one-prompt game looks unique.
 */
export const DESIGN_STYLE_PACKS: DesignStylePack[] = [
  {
    id: "solaris-sandstone",
    name: "Solaris Sandstone",
    tagline: "Golden-hour canyon arches, crimson metallic paint & amber plasma thrusters",
    lighting: "golden-dusk",
    weather: "clear",
    postFxGrade: "golden-cinema",
    soundscape: "city-dusk",
    primaryColor: "#ef4444",
    accentColor: "#f59e0b",
    surfaceRecipe: "Clearcoat crimson chassis, warm sandstone strata, brushed dark titanium vents",
    artDirectionPrompt: "Golden hour desert sandstone canyon, sleek crimson-and-obsidian silhouette, fiery amber thruster trails, dramatic rim lighting, AAA commercial cover art",
    recommendedGenres: ["racer", "maze"],
  },
  {
    id: "orbital-cobalt",
    name: "Orbital Cobalt",
    tagline: "Deep-space shipyard, pearl-white hulls & electric cyan energy gates",
    lighting: "deep-orbital",
    weather: "clear",
    postFxGrade: "twilight-bloom",
    soundscape: "orbital-hum",
    primaryColor: "#38bdf8",
    accentColor: "#2563eb",
    surfaceRecipe: "Pearl white composite armor, brushed steel ribs, high-contrast cyan emissive rings",
    artDirectionPrompt: "Deep orbital space shipyard with glowing cyan hexagonal gates, pearl-white and cobalt craft, volumetric sun shafts, distant ringed planet, AAA sci-fi cover art",
    recommendedGenres: ["shooter", "racer"],
  },
  {
    id: "emerald-monolith",
    name: "Emerald Monolith",
    tagline: "Sunlit floating jungle ruins, wind-swayed foliage & glowing teal rune stone",
    lighting: "emerald-ruins",
    weather: "fireflies",
    postFxGrade: "painterly-anime",
    soundscape: "jungle-breeze",
    primaryColor: "#10b981",
    accentColor: "#f59e0b",
    surfaceRecipe: "Moss-draped carved granite, tarnished bronze joints, luminous teal glyphs",
    artDirectionPrompt: "Ancient moss-draped floating stone monoliths with glowing teal runes, agile brass-and-emerald hero mid-leap above misty canyon waterfalls, golden sunbeams",
    recommendedGenres: ["platformer", "maze"],
  },
  {
    id: "alpine-prism",
    name: "Alpine Prism",
    tagline: "Twilight glacial stadium, aurora sky, brushed titanium & faceted amethyst crystals",
    lighting: "alpine-twilight",
    weather: "mist",
    postFxGrade: "twilight-bloom",
    soundscape: "night-crickets",
    primaryColor: "#a855f7",
    accentColor: "#38bdf8",
    surfaceRecipe: "Brushed titanium metal, translucent crystal facets, crisp twilight snow",
    artDirectionPrompt: "Alpine twilight glacial arena with shattering amethyst and ice-cyan crystal monoliths, brushed titanium striker, sharp specular reflections",
    recommendedGenres: ["arena", "dodger"],
  },
  {
    id: "coastal-sunset",
    name: "Coastal Sunset",
    tagline: "Painterly seaside bay, turquoise Gerstner ocean waves & sunset copper reflections",
    lighting: "golden-dusk",
    weather: "mist",
    postFxGrade: "painterly-anime",
    soundscape: "ocean-surf",
    primaryColor: "#fb7185",
    accentColor: "#14b8a6",
    surfaceRecipe: "Satin coral fiberglass, warm teak wood decks, shimmering Fresnel ocean water",
    artDirectionPrompt: "Sun-drenched coastal highway and turquoise bay at golden sunset, sleek coral-and-white craft, palm silhouettes, painterly commercial key art",
    recommendedGenres: ["racer", "platformer"],
  },
  {
    id: "summer-lantern-festival",
    name: "Summer Lantern Festival",
    tagline: "Twilight harbor promenade, glowing paper lanterns, fireflies & sky fireworks",
    lighting: "alpine-twilight",
    weather: "fireflies",
    postFxGrade: "painterly-anime",
    soundscape: "night-crickets",
    primaryColor: "#f59e0b",
    accentColor: "#fb7185",
    surfaceRecipe: "Warm cedar stalls, glowing paper lanterns, reflective midnight harbor water",
    artDirectionPrompt: "Atmospheric seaside summer festival at twilight with glowing warm lanterns, drifting golden fireflies, and vibrant fireworks bursting over the calm sea, painterly anime key art",
    recommendedGenres: ["platformer", "maze", "dodger"],
  },
  {
    id: "industrial-sector-7",
    name: "Industrial Sector 7",
    tagline: "Rain-slick tactical shipyard, painted steel containers & amber floodlights",
    lighting: "deep-orbital",
    weather: "rain",
    postFxGrade: "crisp",
    soundscape: "rain-squall",
    primaryColor: "#f97316",
    accentColor: "#38bdf8",
    surfaceRecipe: "Corrugated painted steel, wet dark concrete asphalt, high-visibility safety stripes",
    artDirectionPrompt: "Rain-soaked tactical shipyard with stacked industrial containers, armored tactical vanguard, glowing amber floodlights and wet concrete reflections",
    recommendedGenres: ["shooter", "arena"],
  },
  {
    id: "golden-steamline",
    name: "Golden Steamline",
    tagline: "Art Deco countryside viaduct, polished brass & sunset express railway",
    lighting: "golden-dusk",
    weather: "clear",
    postFxGrade: "golden-cinema",
    soundscape: "city-dusk",
    primaryColor: "#eab308",
    accentColor: "#dc2626",
    surfaceRecipe: "Fluted Art Deco limestone, mirror-polished brass trim, crimson lacquer stripes",
    artDirectionPrompt: "Grand Art Deco sunset skyline with soaring golden towers and a crimson-and-brass streamlined express craft crossing an elevated bridge",
    recommendedGenres: ["racer", "maze"],
  },
];

/**
 * First-Party Procedural & Anime.js v4 Motion Presets (Agent-Only Internal Catalog).
 */
export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: "anime-spring-popin",
    name: "Anime.js Elastic Spring Pop-In",
    category: "animejs",
    description: "Zero-loop-conflict Anime.js spring pop-in for spawning coins, enemies, and landmarks.",
    params: "delayMs=0, targetScale=1",
    codeSnippet: "studio.motion.popIn(mesh, idx * 45, 1);",
  },
  {
    id: "anime-squash-landing",
    name: "Anime.js Landing Squash & Stretch",
    category: "animejs",
    description: "Tactile spring-driven impact squash whenever a skater, hero, or racer lands.",
    params: "intensity=0.24",
    codeSnippet: "studio.motion.squashLanding(hero, 0.24);",
  },
  {
    id: "anime-camera-sweep",
    name: "Anime.js Cinematic Intro Camera Sweep",
    category: "animejs",
    description: "Smooth inOutCubic opening or boss-reveal camera sweep synced to the WebGL render loop.",
    params: "durationMs=1100",
    codeSnippet: "studio.motion.cameraSweep(startPos, endPos, hero.position, 1100);",
  },
  {
    id: "anime-stagger-reveal",
    name: "Anime.js Staggered Wave Cascade",
    category: "animejs",
    description: "Cascading spring entrance for wave enemies, festival lanterns, or collectible rings.",
    params: "staggerMs=55",
    codeSnippet: "studio.motion.staggerReveal(waveMeshes, 55);",
  },
  {
    id: "hover-levitation",
    name: "Procedural Hover Levitation",
    category: "locomotion",
    description: "Centralized zero-GC sinusoidal levitation bound via studio.animator.",
    params: "amplitude=0.16, speed=3.2",
    codeSnippet: "studio.animator.attach(hero, 'hoverBob', { amplitude: 0.16, speed: 3.2 });",
  },
  {
    id: "orbital-turret-halo",
    name: "Orbital Sentinel Halo Spin",
    category: "combat",
    description: "Continuous multi-axis energy ring spin driven by studio.animator.",
    params: "speed=2.8",
    codeSnippet: "studio.animator.attach(droneHalo, 'orbitHalo', { speed: 2.8 });",
  },
  {
    id: "hitstop-chromatic-burst",
    name: "Hit-Stop + Chromatic Impact Burst",
    category: "combat",
    description: "55ms micro freeze + chromatic aberration edge pulse + camera shake + instanced spark burst.",
    params: "hitStop=0.055, shake=0.35",
    codeSnippet:
      "studio.hitStop(0.055);\nstudio.postFx.pulseChromatic(0.009);\nstudio.cameraRig.shake(0.35);\nstudio.particles.burst(pos, accentHex, 18, 10);",
  },
  {
    id: "chase-drift-camera",
    name: "Chase Drift Speed-FOV Camera",
    category: "camera",
    description: "Heading-aligned damped chase camera with apex offset, banking roll, and boost FOV warp.",
    params: "distance=9.5, height=4.2, boostFov=74",
    codeSnippet: "studio.cameraRig.chaseDrift(hero.position, heading, speed01, steer, dt);",
  },
];

/**
 * Complete Catalog of Modular 3D PBR Prefabs exposed in ctx.studio.prefabs.
 */
export const PREFAB_MODULES: PrefabModuleSpec[] = [
  { id: "hover-racer", method: "createHoverRacer(primary, accent)", category: "vehicles", summary: "Anti-gravity twin-thruster canyon racer", defaultColors: ["#ef4444", "#f59e0b"] },
  { id: "sports-car", method: "createSportsCar(primary, accent)", category: "vehicles", summary: "Low-slung clearcoat roadster with glowing tail-bar", defaultColors: ["#ef4444", "#fbbf24"] },
  { id: "starfighter", method: "createStarfighter(primary, accent)", category: "vehicles", summary: "Swept-wing orbital interceptor with wingtip pods", defaultColors: ["#e2e8f0", "#38bdf8"] },
  { id: "motorboat", method: "createMotorboat(hull, accent)", category: "vehicles", summary: "Sleek coastal speedboat with tinted windshield", defaultColors: ["#f8fafc", "#ef4444"] },
  { id: "steam-train", method: "createSteamTrain(body, accent)", category: "vehicles", summary: "Art Deco streamlined brass-and-crimson locomotive", defaultColors: ["#dc2626", "#f59e0b"] },
  { id: "explorer-bot", method: "createExplorerBot(primary, accent)", category: "characters", summary: "Articulated exploration automaton with glowing visor", defaultColors: ["#10b981", "#fbbf24"] },
  { id: "skateboard-rider", method: "createSkateboardRider(primary, accent)", category: "characters", summary: "Stylized street skater with board & grip deck", defaultColors: ["#ef4444", "#38bdf8"] },
  { id: "tactical-trooper", method: "createTacticalTrooper(armor, visor)", category: "characters", summary: "Armored tactical unit with luminous visor", defaultColors: ["#334155", "#f97316"] },
  { id: "guardian-drone", method: "createGuardianDrone(primary, accent)", category: "combat", summary: "Hovering sentinel drone with orbiting energy ring", defaultColors: ["#ef4444", "#fbbf24"] },
  { id: "fps-weapon-rig", method: "createFpsWeaponRig(body, accent)", category: "combat", summary: "First-person precision rifle viewmodel with holographic sight", defaultColors: ["#1e293b", "#ef4444"] },
  { id: "meteor-rock", method: "createMeteorRock(core)", category: "combat", summary: "Volcanic faceted meteor with incandescent core veins", defaultColors: ["#4b4642", "#f97316"] },
  { id: "collectible-shard", method: "createCollectibleShard(hex)", category: "combat", summary: "Floating faceted energy shard with metallic halo", defaultColors: ["#fbbf24", "#ffffff"] },
  { id: "energy-gate", method: "createEnergyGate(accent)", category: "landmarks", summary: "Twin-pylon luminous checkpoint portal arch", defaultColors: ["#263042", "#38bdf8"] },
  { id: "temple-pillar", method: "createTemplePillar(stone, accent)", category: "landmarks", summary: "Carved monolith column with glowing rune band", defaultColors: ["#8d7c68", "#f59e0b"] },
  { id: "lighthouse", method: "createLighthouse(wall, accent)", category: "landmarks", summary: "Tall striped coastal beacon tower with rotating lantern", defaultColors: ["#f8fafc", "#ef4444"] },
  { id: "art-deco-tower", method: "createArtDecoTower(wall, neon)", category: "landmarks", summary: "Stepped spire skyscraper with vertical neon accent ribs", defaultColors: ["#334155", "#f59e0b"] },
  { id: "coastal-cabin", method: "createCoastalCabin(wood, roof)", category: "landmarks", summary: "Timber lodge cabin with warm lantern windows", defaultColors: ["#78350f", "#dc2626"] },
  { id: "shipping-container", method: "createShippingContainer(color)", category: "world", summary: "Ribbed tactical cover cargo container", defaultColors: ["#b91c1c", "#1e293b"] },
  { id: "skate-ramp", method: "createSkateRamp(width, height, accent)", category: "world", summary: "Quarter-pipe launch ramp with coping lip", defaultColors: ["#475569", "#ef4444"] },
  { id: "grind-rail", method: "createGrindRail(length, height, accent)", category: "world", summary: "Tubular steel trick rail with glowing supports", defaultColors: ["#e2e8f0", "#f59e0b"] },
  { id: "pine-tree", method: "createPineTree(foliage, trunk)", category: "world", summary: "Layered alpine evergreen tree", defaultColors: ["#2f5d42", "#5c3d28"] },
  { id: "palm-tree", method: "createPalmTree(frond, trunk)", category: "world", summary: "Curved coastal palm with fanned fronds", defaultColors: ["#16a34a", "#78350f"] },
  { id: "crystal-cluster", method: "createCrystalCluster(hex)", category: "world", summary: "Cluster of glowing geometric crystal spires", defaultColors: ["#38bdf8", "#a855f7"] },
  { id: "waterfall", method: "createWaterfall(width, height, waterHex)", category: "world", summary: "Animated cascading cliff waterfall with foam pool", defaultColors: ["#38bdf8", "#e0f2fe"] },
];

/**
 * 6-Pillar Swappable Engine Modules (Shaders, Biomes, VFX, Post-FX, Anime.js Motion,
 * WorldCraft, Physics Rigs & Procedural Soundscapes) — Agent-Only Internal Registry.
 */
export const WORLDCRAFT_MODULES: WorldCraftModuleSpec[] = [
  // Pillar 1: GLSL Shaders, Water, Volumetric Skies, Wind Foliage & Festival Worlds
  {
    id: "shader-water",
    method: "studio.shaders.createShaderWater",
    kind: "shader",
    summary: "Multi-octave Gerstner wave ocean/bay shader with Fresnel reflection, sun sparkle, foam & heightAt(x,z).",
    signature: "createShaderWater({ size, waterLevel, deepColor, shallowColor, foamColor, waveHeight, waveSpeed })",
  },
  {
    id: "volumetric-sky",
    method: "studio.shaders.createVolumetricSky",
    kind: "shader",
    summary: "Atmospheric Rayleigh sky dome with solar disc, drifting volumetric clouds, twilight stars & aurora bands.",
    signature: "createVolumetricSky({ timeOfDay, cloudDensity, starIntensity, auroraIntensity })",
  },
  {
    id: "surface-shader",
    method: "studio.shaders.createSurfaceShader",
    kind: "shader",
    summary: "Animated GLSL surface materials: energy-forcefield, hologram, lava-flow, crystal-refraction, iridescent-chrome.",
    signature: "createSurfaceShader(preset, { primaryColor, accentColor, speed, opacity })",
  },
  {
    id: "instanced-wind-biome",
    method: "studio.shaders.createInstancedBiome",
    kind: "shader",
    summary: "1-draw-call GPU wind-swayed instanced grass-meadow, wildflowers, alpine-pines, tropical-palms, rocks, crystals, or city-towers.",
    signature: "createInstancedBiome({ kind, count, radius, innerClearRadius, heightAt, primaryColor, accentColor, windStrength })",
  },
  {
    id: "festival-fireworks-rig",
    method: "studio.shaders.createFestivalRig",
    kind: "shader",
    summary: "Twilight paper-lantern garlands, catchable curl-drift fireflies & multi-stage sky fireworks.",
    signature: "createFestivalRig({ radius, lanternCount, fireflyCount, autoFireworks, heightAt, onFireworkBurst })",
  },
  // Pillar 2: GPU VFX, Ribbon Trails & Stylized Post-Processing
  {
    id: "motion-ribbon-trail",
    method: "studio.vfx.createMotionTrail",
    kind: "vfx",
    summary: "Zero-GC additive vertex-streamed glowing ribbon trail for racers, boats, fighters, skateboards & projectiles.",
    signature: "createMotionTrail({ maxPoints, width, color, opacity })",
  },
  {
    id: "gpu-particle-field",
    method: "studio.vfx.createGpuParticleField",
    kind: "vfx",
    summary: "Vertex-shader GPU atmosphere particles: embers, snow, warp-stars, fireflies, petals, plasma-sparks.",
    signature: "createGpuParticleField({ kind, count, spread, height, color, speed, size })",
  },
  {
    id: "stylized-post-fx",
    method: "studio.postFx.configure",
    kind: "vfx",
    summary: "Unified GPU post-processing grades: crisp, golden-cinema, painterly-anime, twilight-bloom, retro-warmth + chromatic impact pulses.",
    signature: "postFx.configure({ grade, bloomStrength, vignette, chromaticAberration, saturation, warmth })",
  },
  // Pillar 3: Anime.js v4 Single-Loop Motion & Choreography
  {
    id: "anime-motion-studio",
    method: "studio.motion",
    kind: "motion",
    summary: "Single-loop synchronized Anime.js spring physics, timelines, popIn, squashLanding, cameraSweep, pulseEmissive & staggerReveal.",
    signature: "studio.motion.popIn(obj) | squashLanding(obj) | spring(target, props) | cameraSweep(...) | staggerReveal(objs)",
  },
  {
    id: "procedural-animator",
    method: "studio.animator.attach",
    kind: "motion",
    summary: "Declarative zero-GC clip engine (hoverBob, wheelSpin, bipedStride, orbitHalo, wingFlap, portalPulse, beaconSpin).",
    signature: "studio.animator.attach(obj, clip, { amplitude, speed, axis })",
  },
  // Pillar 4: Procedural WorldCraft Generators
  {
    id: "terrain-field",
    method: "studio.worldCraft.createTerrainField",
    kind: "world",
    summary: "Deterministic heightmap terrain + water plane (island, jungle-trail, coastal-bay, skate-plaza).",
    signature: "createTerrainField({ size, style, maxHeight, waterLevel, includeWater })",
  },
  {
    id: "atmosphere-controller",
    method: "studio.worldCraft.createAtmosphereController",
    kind: "world",
    summary: "Autonomous day/night sun arc + GPU-instanced rain, mist, or fireflies weather system.",
    signature: "createAtmosphereController({ keyLight, hemiLight, rimLight, weather, cycleSpeed })",
  },
  {
    id: "procedural-road",
    method: "studio.worldCraft.createProceduralRoad",
    kind: "world",
    summary: "Endless winding spline highway, coastal boulevard, or countryside railway with roadside lamps.",
    signature: "createProceduralRoad({ style, width, length, curveAmplitude, includeLamps })",
  },
  {
    id: "tactical-yard",
    method: "studio.worldCraft.createTacticalYard",
    kind: "world",
    summary: "Industrial arena with cover colliders, flank spawn points, and line-of-sight checks.",
    signature: "createTacticalYard({ size, containerCount, accentHex })",
  },
  // Pillar 5: Vehicle, FPS, Boat, Skate, Explorer, Platformer & Combat Physics Rigs
  {
    id: "vehicle-controller",
    method: "studio.behaviors.createVehicleController",
    kind: "behavior",
    summary: "Arcade drift-racing vehicle physics with boost energy, body roll & steering.",
    signature: "createVehicleController({ maxSpeed, boostSpeed, turnRate, boundsX })",
  },
  {
    id: "fps-controller",
    method: "studio.behaviors.createFpsController",
    kind: "behavior",
    summary: "First-person movement, recoil, magazine ammo & reload state machine.",
    signature: "createFpsController({ walkSpeed, fireInterval, maxAmmo, reloadTime })",
  },
  {
    id: "platformer-body",
    method: "studio.behaviors.createPlatformerBody",
    kind: "behavior",
    summary: "Coyote-time, jump-buffer, double-jump 3D character vertical physics.",
    signature: "createPlatformerBody({ gravity, jumpSpeed, maxJumps, coyoteTime })",
  },
  {
    id: "skate-controller",
    method: "studio.behaviors.createSkateController",
    kind: "behavior",
    summary: "Momentum pumping, ollie launches, rail grinding & flip-trick scoring.",
    signature: "createSkateController({ maxSpeed, ollieSpeed, gravity })",
  },
  {
    id: "boat-controller",
    method: "studio.behaviors.createBoatController",
    kind: "behavior",
    summary: "Wave-buoyant water steering, hull pitch/roll & wake thrust.",
    signature: "createBoatController({ maxSpeed, boostSpeed, turnRate })",
  },
  {
    id: "explorer-controller",
    method: "studio.behaviors.createExplorerController",
    kind: "behavior",
    summary: "3D terrain-following character locomotion with sprint & stride bob.",
    signature: "createExplorerController({ walkSpeed, sprintSpeed, jumpSpeed })",
  },
  {
    id: "hover-spring-rig",
    method: "studio.behaviors.createHoverSpringRig",
    kind: "behavior",
    summary: "Second-order anti-gravity hover suspension with banking roll & pitch response.",
    signature: "createHoverSpringRig({ restHeight, stiffness, damping, maxBank })",
  },
  {
    id: "knockback-solver",
    method: "studio.behaviors.createKnockbackSolver",
    kind: "behavior",
    summary: "Impact knockback impulse decay with automatic invulnerability frames.",
    signature: "createKnockbackSolver({ drag })",
  },
  {
    id: "wave-director",
    method: "studio.behaviors.createWaveDirector",
    kind: "behavior",
    summary: "Escalating arcade wave timer, spawn cadence & boss wave trigger.",
    signature: "createWaveDirector({ baseSpawnInterval, waveDuration, bossEvery })",
  },
  // Pillar 6: Layered Procedural Web Audio Soundscapes
  {
    id: "procedural-soundscapes",
    method: "studio.audio.setSoundscape",
    kind: "audio",
    summary: "Zero-asset Web Audio ambient soundscapes (ocean-surf, jungle-breeze, rain-squall, night-crickets, orbital-hum, city-dusk) + RPM hum.",
    signature: "studio.audio.setSoundscape(preset, volume) | studio.audio.setEngineRpm(rpm01)",
  },
  // Pillar 7: Awesome-Threejs-Games Distilled Deep Technique Systems (studio.systems)
  {
    id: "volumetric-cloud-sea",
    method: "studio.systems.createCloudSea",
    kind: "systems",
    summary: "Volumetric multi-layer drifting GLSL cloud sea with sunlit billow crests and horizon fade.",
    signature: "studio.systems.createCloudSea({ size, yLevel, sunColor, cloudColor, shadowColor, speed })",
  },
  {
    id: "floating-sky-islands",
    method: "studio.systems.createFloatingIslands",
    kind: "systems",
    summary: "Sculpted floating sky archipelago islands with emerald meadow caps, rock undersides & crystal anchors.",
    signature: "studio.systems.createFloatingIslands({ count, radius, minY, maxY, grassColor, rockColor })",
  },
  {
    id: "gpu-boid-flock",
    method: "studio.systems.createBoidFlock",
    kind: "systems",
    summary: "GPU-instanced soaring bird/creature flock with wing flap and cohesion/swirl/separation steering.",
    signature: "studio.systems.createBoidFlock({ count, radius, altitude, color, speed })",
  },
  {
    id: "surface-paint-grid",
    method: "studio.systems.createSurfacePaintGrid",
    kind: "systems",
    summary: "Live dynamic CanvasTexture paintable arena grid with paintSplash, sampleColorAt & getCoverageRatio.",
    signature: "studio.systems.createSurfacePaintGrid({ size, resolution, baseColor, yLevel })",
  },
  {
    id: "elemental-spell-system",
    method: "studio.systems.createSpellSystem",
    kind: "systems",
    summary: "Pooled fire/frost/lightning spell projectiles with automatic steam-burst, superconduct & overload combo reactions.",
    signature: "studio.systems.createSpellSystem({ maxSpells, onReaction })",
  },
  {
    id: "combo-parry-controller",
    method: "studio.systems.createComboParryController",
    kind: "systems",
    summary: "3-hit melee combo state machine, timed parry window & perfect-parry shockwave counter.",
    signature: "studio.systems.createComboParryController({ comboWindow, attackDuration, parryWindow })",
  },
  {
    id: "airship-flight-controller",
    method: "studio.systems.createAirshipFlightController",
    kind: "systems",
    summary: "Smooth 6-DOF arcade sky-fighter / airship flight physics with pitch, roll, yaw, thermal lift & boost.",
    signature: "studio.systems.createAirshipFlightController({ cruiseSpeed, boostSpeed, turnRate, climbRate })",
  },
  {
    id: "pod-race-ai",
    method: "studio.systems.createPodRaceAI",
    kind: "systems",
    summary: "Look-ahead spline-following rival racing AI pack with overtaking lanes and lateral banking.",
    signature: "studio.systems.createPodRaceAI({ racers, roadWidth, loopLength, curveX, elevationY, tangentAngle })",
  },
  {
    id: "phyllotaxis-flora",
    method: "studio.systems.createPhyllotaxisFlora",
    kind: "systems",
    summary: "Golden-angle (137.508 deg) procedural spiral wildflower meadow & flora instancer with gentle wind sway.",
    signature: "studio.systems.createPhyllotaxisFlora({ count, radius, innerClearRadius, heightAt, petalColors })",
  },
  {
    id: "storm-lightning",
    method: "studio.systems.createStormLightning",
    kind: "systems",
    summary: "Branching sky lightning bolts with directional flash illumination decay and thunder hook.",
    signature: "studio.systems.createStormLightning({ radius, interval, boltColor, onFlash })",
  },
  {
    id: "astrolabe-mechanism",
    method: "studio.systems.createAstrolabeMechanism",
    kind: "systems",
    summary: "Rotating multi-ring antique bronze astrolabe & luminous core mechanism for temple/underwater arenas.",
    signature: "studio.systems.createAstrolabeMechanism({ radius, bronzeColor, glowColor, yLevel })",
  },
];

export function getDesignLibrarySnapshot(section?: string) {
  const key = (section || "all").toLowerCase();
  if (key === "styles") return { stylePacks: DESIGN_STYLE_PACKS };
  if (key === "animations" || key === "motion") return { animations: ANIMATION_PRESETS };
  if (key === "prefabs") return { prefabs: PREFAB_MODULES };
  if (key === "archetypes") return { archetypes: AWESOME_ARCHETYPES };
  if (key === "systems") {
    return { awesomeSystems: WORLDCRAFT_MODULES.filter((m) => m.kind === "systems") };
  }
  if (key === "shaders") {
    return { shadersAndWorlds: WORLDCRAFT_MODULES.filter((m) => m.kind === "shader" || m.kind === "world") };
  }
  if (key === "vfx") {
    return { vfxAndPostFx: WORLDCRAFT_MODULES.filter((m) => m.kind === "vfx") };
  }
  if (key === "worldcraft" || key === "modules") return { engineModules: WORLDCRAFT_MODULES };
  return {
    platform: "Player One Engine (Agent-Only Internal Library)",
    summary: {
      stylePacks: DESIGN_STYLE_PACKS.length,
      archetypes: AWESOME_ARCHETYPES.length,
      motionPresets: ANIMATION_PRESETS.length,
      prefabModules: PREFAB_MODULES.length,
      engineModules: WORLDCRAFT_MODULES.length,
    },
    stylePacks: DESIGN_STYLE_PACKS,
    archetypes: AWESOME_ARCHETYPES,
    animations: ANIMATION_PRESETS,
    prefabs: PREFAB_MODULES,
    engineModules: WORLDCRAFT_MODULES,
  };
}
