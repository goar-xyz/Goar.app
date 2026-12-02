import type { GameGenre3D, LightingPresetId, WeatherMode } from "./types";

export interface DesignStylePack {
  id: string;
  name: string;
  tagline: string;
  lighting: LightingPresetId;
  weather: WeatherMode;
  primaryColor: string;
  accentColor: string;
  surfaceRecipe: string;
  artDirectionPrompt: string;
  recommendedGenres: GameGenre3D[];
}

export interface AnimationPreset {
  id: string;
  name: string;
  category: "locomotion" | "combat" | "camera" | "environment";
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
  kind: "world" | "behavior";
  summary: string;
  signature: string;
}

/**
 * First-Party Player One Visual Design Style Packs.
 * Combines calibrated 3D lighting, PBR surface palettes, weather mood,
 * and Nano Banana generative art direction prompts so every game looks distinct.
 */
export const DESIGN_STYLE_PACKS: DesignStylePack[] = [
  {
    id: "solaris-sandstone",
    name: "Solaris Sandstone",
    tagline: "Golden-hour canyon arches, crimson metallic paint & amber plasma thrusters",
    lighting: "golden-dusk",
    weather: "clear",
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
    primaryColor: "#38bdf8",
    accentColor: "#2563eb",
    surfaceRecipe: "Pearl white composite armor, brushed steel ribs, high-contrast cyan emissive rings",
    artDirectionPrompt: "Deep orbital space shipyard with glowing cyan hexagonal gates, pearl-white and cobalt craft, volumetric sun shafts, distant ringed planet, AAA sci-fi cover art",
    recommendedGenres: ["shooter", "racer"],
  },
  {
    id: "emerald-monolith",
    name: "Emerald Monolith",
    tagline: "Sunlit floating jungle ruins, weathered brass & glowing teal rune stone",
    lighting: "emerald-ruins",
    weather: "fireflies",
    primaryColor: "#10b981",
    accentColor: "#f59e0b",
    surfaceRecipe: "Moss-draped carved granite, tarnished bronze joints, luminous teal glyphs",
    artDirectionPrompt: "Ancient moss-draped floating stone monoliths with glowing teal runes, agile brass-and-emerald hero mid-leap above misty canyon waterfalls, golden sunbeams",
    recommendedGenres: ["platformer", "maze"],
  },
  {
    id: "alpine-prism",
    name: "Alpine Prism",
    tagline: "Twilight glacial stadium, brushed titanium & faceted amethyst-cyan crystals",
    lighting: "alpine-twilight",
    weather: "mist",
    primaryColor: "#a855f7",
    accentColor: "#38bdf8",
    surfaceRecipe: "Brushed titanium metal, translucent crystal facets, crisp twilight snow",
    artDirectionPrompt: "Alpine twilight glacial arena with shattering amethyst and ice-cyan crystal monoliths, brushed titanium striker, sharp specular reflections",
    recommendedGenres: ["arena", "dodger"],
  },
  {
    id: "coastal-sunset",
    name: "Coastal Sunset",
    tagline: "Tropical palm boulevard, turquoise ocean waves & sunset copper reflections",
    lighting: "golden-dusk",
    weather: "mist",
    primaryColor: "#fb7185",
    accentColor: "#14b8a6",
    surfaceRecipe: "Satin coral fiberglass, warm teak wood decks, shimmering ocean water shader",
    artDirectionPrompt: "Sun-drenched coastal highway and turquoise bay at golden sunset, sleek coral-and-white convertible or speedboat, palm silhouettes, vibrant commercial key art",
    recommendedGenres: ["racer", "platformer"],
  },
  {
    id: "industrial-sector-7",
    name: "Industrial Sector 7",
    tagline: "Rain-slick tactical shipyard, painted steel containers & amber floodlights",
    lighting: "deep-orbital",
    weather: "rain",
    primaryColor: "#f97316",
    accentColor: "#38bdf8",
    surfaceRecipe: "Corrugated painted steel, wet dark concrete asphalt, high-visibility safety stripes",
    artDirectionPrompt: "Rain-soaked tactical shipyard with stacked industrial containers, armored tactical vanguard, glowing amber floodlights and wet concrete reflections",
    recommendedGenres: ["shooter", "arena"],
  },
  {
    id: "golden-steamline",
    name: "Golden Steamline",
    tagline: "Art Deco metropolis towers, polished brass & amber express viaducts",
    lighting: "golden-dusk",
    weather: "clear",
    primaryColor: "#eab308",
    accentColor: "#dc2626",
    surfaceRecipe: "Fluted Art Deco limestone, mirror-polished brass trim, crimson lacquer stripes",
    artDirectionPrompt: "Grand Art Deco sunset skyline with soaring golden towers and a crimson-and-brass streamlined express craft crossing an elevated bridge",
    recommendedGenres: ["racer", "maze"],
  },
  {
    id: "glacier-vanguard",
    name: "Glacier Vanguard",
    tagline: "Indigo mountain storm, cobalt armored chassis & blazing meteor trails",
    lighting: "alpine-twilight",
    weather: "rain",
    primaryColor: "#3b82f6",
    accentColor: "#f97316",
    surfaceRecipe: "Matte basalt rock, frosted steel armor plating, incandescent magma cores",
    artDirectionPrompt: "Twilight snow-dusted basalt glacier plateau with armored cobalt rover dodging fiery amber-core crystalline meteors streaking across an indigo sky",
    recommendedGenres: ["dodger", "shooter"],
  },
];

/**
 * First-Party Procedural 3D Animation & Juice Library.
 * Zero-GC math snippets ready for both human creators and Builder MCP agents.
 */
export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: "hover-levitation",
    name: "Hover Levitation & Idle Bob",
    category: "locomotion",
    description: "Weightless sinusoidal vertical float with micro pitch-roll breathing.",
    params: "amplitude=0.14, freq=3.4",
    codeSnippet:
      "hero.position.y = baseHeight + Math.sin(elapsed * 3.4) * 0.14;\nhero.rotation.x = Math.cos(elapsed * 2.1) * 0.03;",
  },
  {
    id: "apex-banking-roll",
    name: "Apex Banking & Drift Roll",
    category: "locomotion",
    description: "Snappy damped lateral banking into turns with drift yaw counter-steer.",
    params: "maxBank=0.38, damp=10",
    codeSnippet:
      "const targetRoll = -steer * 0.38;\nhero.rotation.z += (targetRoll - hero.rotation.z) * Math.min(1, dt * 10);",
  },
  {
    id: "elastic-jump-squash",
    name: "Elastic Squash & Stretch",
    category: "locomotion",
    description: "Tactile landing compression and jump launch stretch with exponential recovery.",
    params: "squashY=0.76, stretchY=1.22",
    codeSnippet:
      "hero.scale.y += (1 - hero.scale.y) * Math.min(1, dt * 12);\nhero.scale.x = hero.scale.z = 1 / Math.sqrt(Math.max(0.5, hero.scale.y));",
  },
  {
    id: "recoil-muzzle-kick",
    name: "Weapon Recoil & Muzzle Kick",
    category: "combat",
    description: "Crisp Z-axis weapon kickback with rapid spring return and muzzle spark burst.",
    params: "kickZ=0.18, recovery=18",
    codeSnippet:
      "weaponRig.position.z = -0.65 + recoil * 0.18;\nweaponRig.rotation.x = recoil * 0.22;",
  },
  {
    id: "orbital-turret-sweep",
    name: "Orbital Sentinel Sweep",
    category: "combat",
    description: "Smoothly tracks player position while spinning outer energy halo rings.",
    params: "spinSpeed=2.8",
    codeSnippet:
      "drone.lookAt(playerPos.x, drone.position.y, playerPos.z);\ndrone.children[1].rotation.z += dt * 2.8;",
  },
  {
    id: "hitstop-impact-burst",
    name: "Hit-Stop & Shockwave Burst",
    category: "combat",
    description: "Micro 55ms freeze frame + radial shockwave ring + instanced spark shower.",
    params: "hitStop=0.055, shake=0.32",
    codeSnippet:
      "studio.hitStop(0.055);\nstudio.cameraRig.shake(0.32);\nstudio.particles.burst(pos, accentHex, 18, 10);\nstudio.particles.ring(pos, accentHex, 5.5);",
  },
  {
    id: "boost-fov-warp",
    name: "Turbo Overdrive FOV Warp",
    category: "camera",
    description: "Widens camera FOV smoothly during boost sprints for visceral speed sensation.",
    params: "baseFov=60, boostFov=74",
    codeSnippet:
      "studio.cameraRig.setFov(isBoosting ? 74 : 60, dt);",
  },
  {
    id: "weather-atmosphere-drift",
    name: "Living Day/Night & Weather",
    category: "environment",
    description: "Autonomous sky sun-arc and pooled rain, mist, or firefly particles around player.",
    params: "weather='fireflies', cycleSpeed=0.35",
    codeSnippet:
      "const atmo = studio.worldCraft.createAtmosphereController({ keyLight, hemiLight, rimLight, weather: 'fireflies', cycleSpeed: 0.35 });\n// inside update(dt): atmo.update(dt, hero.position);",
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
 * Procedural WorldCraft Generators & Zero-GC Gameplay Behaviors.
 */
export const WORLDCRAFT_MODULES: WorldCraftModuleSpec[] = [
  {
    id: "terrain-field",
    method: "studio.worldCraft.createTerrainField",
    kind: "world",
    summary: "Procedural heightmap terrain + animated water plane (island, jungle-trail, coastal-bay, skate-plaza).",
    signature: "createTerrainField({ size, style, maxHeight, waterLevel, includeWater })",
  },
  {
    id: "atmosphere-controller",
    method: "studio.worldCraft.createAtmosphereController",
    kind: "world",
    summary: "Autonomous day/night sun arc + pooled rain, mist, or fireflies weather system.",
    signature: "createAtmosphereController({ keyLight, hemiLight, rimLight, weather, cycleSpeed })",
  },
  {
    id: "procedural-road",
    method: "studio.worldCraft.createProceduralRoad",
    kind: "world",
    summary: "Endless winding spline highway, coastal boulevard, or elevated railway with streetlamps.",
    signature: "createProceduralRoad({ style, width, length, curveAmplitude, includeLamps })",
  },
  {
    id: "tactical-yard",
    method: "studio.worldCraft.createTacticalYard",
    kind: "world",
    summary: "Industrial arena with cover colliders, spawn points, and line-of-sight checks.",
    signature: "createTacticalYard({ size, containerCount, accentHex })",
  },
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
    id: "wave-director",
    method: "studio.behaviors.createWaveDirector",
    kind: "behavior",
    summary: "Escalating arcade wave timer, spawn cadence & boss wave trigger.",
    signature: "createWaveDirector({ baseSpawnInterval, waveDuration, bossEvery })",
  },
];

export function getDesignLibrarySnapshot(section?: string) {
  const key = (section || "all").toLowerCase();
  if (key === "styles") return { stylePacks: DESIGN_STYLE_PACKS };
  if (key === "animations") return { animations: ANIMATION_PRESETS };
  if (key === "prefabs") return { prefabs: PREFAB_MODULES };
  if (key === "worldcraft") return { worldCraftAndBehaviors: WORLDCRAFT_MODULES };
  return {
    platform: "Player One Studio",
    summary: {
      stylePacks: DESIGN_STYLE_PACKS.length,
      animationPresets: ANIMATION_PRESETS.length,
      prefabModules: PREFAB_MODULES.length,
      worldCraftAndBehaviors: WORLDCRAFT_MODULES.length,
    },
    stylePacks: DESIGN_STYLE_PACKS,
    animations: ANIMATION_PRESETS,
    prefabs: PREFAB_MODULES,
    worldCraftAndBehaviors: WORLDCRAFT_MODULES,
  };
}
