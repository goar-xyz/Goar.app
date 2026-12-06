import type * as THREE from "three";

export type GameGenre3D =
  | "racer"
  | "shooter"
  | "platformer"
  | "maze"
  | "arena"
  | "dodger";

export type GameEngineMode = "3d" | "2d";

export type GameRuntimeKind = "cdn-html" | "three-module";

export type ExportTarget = "standalone" | "player-one-sdk" | "player-one" | "embed";

export type PlatformProvider = "sandbox" | "player-one" | "gamesnacks" | "playgama";

export interface PlatformSdkCompliance {
  provider: PlatformProvider;
  platformId: string;
  initialized: boolean;
  firstFrameReady: boolean;
  gameplayStarted: boolean;
  audioSubscribed: boolean;
  pauseResumeBound: boolean;
  scoreReported: boolean;
  storageAvailable: boolean;
  adBreakTested: boolean;
  rewardedTested: boolean;
  lastScoreSent: number;
}

export interface PlatformSdkEvent {
  id: number;
  time: string;
  provider: PlatformProvider;
  method: string;
  detail: string;
}

export interface PlatformSdkBridge {
  getProvider(): PlatformProvider;
  levelComplete(level: number): void;
  sendScore(score: number): void;
  showInterstitial(name?: string): Promise<boolean>;
  showRewarded(name?: string): Promise<boolean>;
  saveData(key: string, val: string): Promise<void>;
  loadData(key: string): Promise<string | null>;
}

export type LightingPresetId =
  | "golden-dusk"
  | "emerald-ruins"
  | "deep-orbital"
  | "alpine-twilight";

export type AvatarBodyId = "runner" | "knight" | "street" | "mecha" | "void";
export type AvatarHatId = "none" | "visor" | "crown" | "headphones" | "crest" | "halo";
export type AvatarBackId = "none" | "jetpack" | "cape" | "wings" | "pack";
export type EmoteId = "idle" | "wave" | "dance" | "cheer" | "sit";

export interface AvatarConfig {
  body: AvatarBodyId;
  hat: AvatarHatId;
  back: AvatarBackId;
  primary: string;
  accent: string;
  skin: string;
}

export type DecalSymbolId =
  | "cyber-wolf"
  | "turbo-wing"
  | "mecha-skull"
  | "nova-star"
  | "dragon-crest"
  | "laser-reticle"
  | "crown-shield"
  | "lightning-bolt"
  | "cobra-fang"
  | "orbital-ring";

export type DecalPatternId =
  | "neon-grid"
  | "hazard-stripe"
  | "carbon-hex"
  | "sunburst"
  | "cyber-circuit"
  | "topographical";

export type DecalFrameId =
  | "squircle-metallic"
  | "hex-armor"
  | "arcade-crest"
  | "neon-ring";

export interface GameArtDirection {
  summary: string;
  materialNotes: string;
  iconPrompt: string;
  bannerPrompt: string;
  modelUsed: string;
  adkPipeline?: string;
}

export interface GameDecalConfig {
  symbol: DecalSymbolId;
  pattern: DecalPatternId;
  frame: DecalFrameId;
  badgeText: string;
  primaryColor: string;
  accentColor: string;
  glowIntensity: number;
  showFloorDecal: boolean;
  showHoloBanners: boolean;
  showHeroLivery: boolean;
  artworkIconUrl?: string;
  artworkBannerUrl?: string;
  artModel?: string;
  artStyleNotes?: string;
}

export interface Game3DBlueprint {
  title: string;
  tagline: string;
  genre: GameGenre3D;
  engineMode?: GameEngineMode;
  runtime?: GameRuntimeKind;
  cdnStack?: string[];
  lighting: LightingPresetId;
  creator: string;
  heroName?: string;
  heroSpec?: string;
  worldSpec?: string;
  collectible?: string;
  enemies?: Array<{ name: string; visual: string; behavior: string }>;
  signatureMechanic: string;
  objective: string;
  controlsSummary: string;
  coreLoop?: string[];
  accentColor?: string;
  secondaryColor?: string;
  visualPalette?: {
    primary: string;
    secondary: string;
    accent: string;
    fog: string;
  };
  decal?: GameDecalConfig;
  hasNativeHud?: boolean;
  externalHtmlUrl?: string;
  gameConfig?: Record<string, unknown>;
  category?: string;
}

export interface GameRecord {
  id: string;
  blueprint: Game3DBlueprint;
  source: string;
  bestScore: number;
  isShowcase: boolean;
  createdAt: number;
}

export type PlayMode = "attract" | "playing" | "gameover";

export type CameraMode = "follow" | "wide" | "cinematic";

export interface HudSnapshot {
  score: number;
  best: number;
  lives: number;
  wave: number;
  combo: number;
  speed: number | null;
  energy: number;
  toast: string | null;
  gameOverReason: string | null;
  canContinue: boolean;
}

export interface HudBridge {
  setScore(n: number): void;
  addScore(delta: number): void;
  setLives(n: number): void;
  setWave(n: number): void;
  setCombo(n: number): void;
  setSpeed(n: number | null): void;
  setEnergy(pct: number): void;
  toast(msg: string): void;
  gameOver(reason?: string): void;
}

export interface StudioRuleBlocks {
  comboShield: boolean;
  slowMoImpact: boolean;
  doubleScore: boolean;
  extraLives: boolean;
  turboSpeed: boolean;
}

export type StudioGameRules = StudioRuleBlocks;

export interface StudioTuningState {
  timeScale: number;
  fov: number;
  exposure: number;
  fogMultiplier: number;
  bloomStrength: number;
  lightingOverride: LightingPresetId | null;
  weatherOverride: WeatherMode | null;
  dayCycleSpeed: number;
  rules: StudioRuleBlocks;
}

export const DEFAULT_STUDIO_TUNING: StudioTuningState = {
  timeScale: 1,
  fov: 60,
  exposure: 1.08,
  fogMultiplier: 1,
  bloomStrength: 0.45,
  lightingOverride: null,
  weatherOverride: null,
  dayCycleSpeed: 0,
  rules: {
    comboShield: false,
    slowMoImpact: false,
    doubleScore: false,
    extraLives: false,
    turboSpeed: false,
  },
};

export interface InputState3D {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  action: boolean;
  actionPressed: boolean;
  special: boolean;
  specialPressed: boolean;
  pointerX: number;
  pointerY: number;
  pointerDown: boolean;
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  gyroActive: boolean;
}

export interface LightingPreset {
  id: LightingPresetId;
  label: string;
  mood: string;
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  accentHex: string;
  secondaryHex: string;
  groundHex: string;
  swatches: string[];
}

export type LightingPalette = LightingPreset;

export type SfxName3D =
  | "click"
  | "jump"
  | "coin"
  | "laser"
  | "shoot"
  | "dash"
  | "shield"
  | "hit"
  | "explosion"
  | "boost"
  | "win"
  | "gameover"
  | "chime"
  | "reload"
  | "grind"
  | "splash"
  | "firework";

export type SoundscapePresetId =
  | "none"
  | "coastal"
  | "rain-city"
  | "forest-night"
  | "alpine-wind"
  | "arcade-hum"
  | "festival-twilight"
  | "highway-rain"
  | "ocean-surf"
  | "jungle-breeze"
  | "rain-squall"
  | "night-crickets"
  | "orbital-hum"
  | "city-dusk";

export type WeatherMode = "clear" | "rain" | "snow" | "petals" | "fireflies" | "storm" | "mist";

export type AnimatorClipType =
  | "hover"
  | "hoverBob"
  | "spin"
  | "pulse"
  | "sway"
  | "bob"
  | "wheelSpin"
  | "bipedStride"
  | "orbitHalo"
  | "wingFlap"
  | "portalPulse"
  | "beaconSpin";

export interface ProceduralAnimatorKit {
  attach(
    target: THREE.Object3D,
    clip: AnimatorClipType,
    opts?: {
      speed?: number;
      amplitude?: number;
      axis?: "x" | "y" | "z";
      phase?: number;
    }
  ): () => void;
  update(dt: number, speedFactor?: number): void;
  clear(): void;
}

export type StudioTextureFactory = ReturnType<
  typeof import("./proceduralTextures").createTextureFactory
>;

export interface StudioMaterialFactory {
  metal(hex: string | number, roughness?: number, metalness?: number): THREE.MeshStandardMaterial;
  painted(hex: string | number, clearcoat?: number, roughness?: number): THREE.MeshPhysicalMaterial;
  emissive(hex: string | number, intensity?: number): THREE.MeshStandardMaterial;
  glass(hex: string | number, opacity?: number): THREE.MeshPhysicalMaterial;
  matte(hex: string | number, roughness?: number): THREE.MeshStandardMaterial;
}

export type StudioPrefabFactory = ReturnType<
  typeof import("./prefabs").createPrefabFactory
>;

export interface StudioParticleSystem {
  burst(
    position: THREE.Vector3,
    colorHex?: string | number,
    count?: number,
    speed?: number
  ): void;
  ring(position: THREE.Vector3, colorHex?: string | number, maxScale?: number): void;
  update(dt: number): void;
  beginFrame(): void;
  stepIfIdle(dt: number): void;
  clear(): void;
}

export interface StudioCameraRig {
  follow(
    targetPos: THREE.Vector3,
    offset: THREE.Vector3,
    lookAhead: THREE.Vector3,
    dt: number,
    smooth?: number,
    bankAngle?: number
  ): void;
  chaseDrift(
    targetPos: THREE.Vector3,
    heading: number,
    speed01: number,
    steer: number,
    dt: number,
    opts?: { distance?: number; height?: number; baseFov?: number; boostFov?: number }
  ): void;
  tacticalFps(
    eyePos: THREE.Vector3,
    yaw: number,
    pitch: number,
    bobOffset: number,
    recoil: number,
    dt: number
  ): void;
  isometricAction(
    targetPos: THREE.Vector3,
    velX: number,
    velZ: number,
    dt: number,
    opts?: { height?: number; backOffset?: number }
  ): void;
  orbitAttract(
    center: THREE.Vector3,
    radius: number,
    height: number,
    speed: number,
    elapsed: number
  ): void;
  shake(intensity: number): void;
  setFov(targetFov: number, dt: number): void;
  getCameraMode(): CameraMode;
}

// =========================================================================
// WorldCraft Kit (Terrains, Dynamic Atmosphere, Procedural Roads, Tactical Yards)
// =========================================================================

export type TerrainStyleId =
  | "island"
  | "tropical-island"
  | "alpine-valley"
  | "desert-canyon"
  | "volcanic-ridge"
  | "coastal-bay"
  | "coastal-promenade"
  | "jungle-trail"
  | "skate-plaza";

export interface TerrainFieldHandle {
  group: THREE.Group;
  terrainMesh: THREE.Mesh;
  mesh?: THREE.Mesh;
  waterMesh?: THREE.Mesh | null;
  waterLevel: number;
  size: number;
  heightAt(x: number, z: number): number;
  update(dt: number, elapsed: number): void;
}

export interface AtmosphereControllerHandle {
  group?: THREE.Group;
  setTimeOfDay(hours0to24: number): void;
  getTimeOfDay(): number;
  getWeather(): WeatherMode;
  setWeather(mode: WeatherMode): void;
  setCycleSpeed(speed: number): void;
  update(dt: number, focusPos?: THREE.Vector3): void;
  dispose(): void;
}

export type RoadStyleId = "highway" | "coastal-boulevard" | "railway";

export interface ProceduralRoadHandle {
  group: THREE.Group;
  width: number;
  length: number;
  curveX(z: number): number;
  elevationY(z: number): number;
  tangentAngle(z: number): number;
  update(scrollZ: number): void;
}

export interface TacticalBoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  maxY?: number;
}

export interface TacticalYardHandle {
  group: THREE.Group;
  boundsRadius: number;
  colliders: TacticalBoxCollider[];
  spawnPoints: Array<{ x: number; z: number }>;
  resolveCollision(x: number, z: number, radius?: number): { x: number; z: number; hit: boolean };
  hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean;
}

export interface WorldCraftKit {
  createTerrainField(opts?: {
    style?: TerrainStyleId;
    size?: number;
    segments?: number;
    heightScale?: number;
    maxHeight?: number;
    waterLevel?: number;
    waterHex?: string;
    seed?: number;
    primaryHex?: string;
    secondaryHex?: string;
    accentHex?: string;
    includeWater?: boolean;
  }): TerrainFieldHandle;
  createAtmosphereController(opts?: {
    timeOfDay?: number;
    initialTimeOfDay?: number;
    weather?: WeatherMode;
    cycleSpeed?: number;
    dayCycleSpeed?: number;
    cloudCount?: number;
    particleCount?: number;
    accentHex?: string;
    keyLight?: THREE.DirectionalLight;
    hemiLight?: THREE.HemisphereLight;
    rimLight?: THREE.DirectionalLight;
  }): AtmosphereControllerHandle;
  createProceduralRoad(opts?: {
    style?: RoadStyleId;
    width?: number;
    length?: number;
    segments?: number;
    curveAmp?: number;
    curveAmplitude?: number;
    hillAmp?: number;
    includeLamps?: boolean;
    accentHex?: string;
    seed?: number;
  }): ProceduralRoadHandle;
  createTacticalYard(opts?: {
    size?: number;
    containerCount?: number;
    accentHex?: string;
    seed?: number;
  }): TacticalYardHandle;
}

// =========================================================================
// Shader Library Kit (Water, Volumetric Sky, Surface Shaders, Biomes, Festival)
// =========================================================================

export type SurfaceShaderPreset =
  | "energy-forcefield"
  | "hologram"
  | "lava-flow"
  | "crystal-refraction"
  | "iridescent-chrome";

export type InstancedBiomeKind =
  | "grass-meadow"
  | "wildflowers"
  | "alpine-pines"
  | "tropical-palms"
  | "basalt-rocks"
  | "crystal-spires"
  | "city-towers";

export interface ShaderWaterHandle {
  mesh: THREE.Mesh;
  waterLevel: number;
  heightAt(x: number, z: number, customElapsed?: number): number;
  setParams(next: {
    deepColor?: string | number;
    shallowColor?: string | number;
    foamColor?: string | number;
    waveHeight?: number;
    waveSpeed?: number;
  }): void;
  update(dt: number, customElapsed?: number): void;
  dispose(): void;
}

export interface VolumetricSkyHandle {
  mesh: THREE.Mesh;
  setTimeOfDay(hours0to24: number): void;
  setParams(next: {
    topColor?: string | number;
    horizonColor?: string | number;
    sunColor?: string | number;
    cloudDensity?: number;
    starIntensity?: number;
    auroraIntensity?: number;
  }): void;
  update(dt: number): void;
  dispose(): void;
}

export interface InstancedBiomeHandle {
  group: THREE.Group;
  count: number;
  setWind(strength: number, speed?: number): void;
  update(dt: number): void;
  dispose(): void;
}

export interface FestivalRigHandle {
  group: THREE.Group;
  fireflies: Array<{
    pos: THREE.Vector3;
    caught: boolean;
    phase: number;
  }>;
  launchFirework(origin?: THREE.Vector3, colorHex?: string | number): void;
  checkCatchFirefly(playerPos: THREE.Vector3, catchRadius?: number): number;
  update(dt: number): void;
  dispose(): void;
}

export interface ShaderWorldKit {
  createShaderWater(opts?: {
    size?: number;
    segments?: number;
    waterLevel?: number;
    yLevel?: number;
    deepColor?: string | number;
    shallowColor?: string | number;
    foamColor?: string | number;
    waveHeight?: number;
    waveSpeed?: number;
  }): ShaderWaterHandle;
  createVolumetricSky(opts?: {
    radius?: number;
    topColor?: string | number;
    horizonColor?: string | number;
    sunColor?: string | number;
    cloudDensity?: number;
    starIntensity?: number;
    auroraIntensity?: number;
    timeOfDay?: number;
  }): VolumetricSkyHandle;
  createSurfaceShader(
    preset: SurfaceShaderPreset,
    opts?: {
      primaryColor?: string | number;
      accentColor?: string | number;
      speed?: number;
      opacity?: number;
    }
  ): THREE.ShaderMaterial;
  createInstancedBiome(opts: {
    kind: InstancedBiomeKind;
    count?: number;
    radius?: number;
    innerClearRadius?: number;
    heightAt?: (x: number, z: number) => number;
    seed?: number;
    windStrength?: number;
    primaryColor?: string | number;
    accentColor?: string | number;
  }): InstancedBiomeHandle;
  createFestivalRig(opts?: {
    radius?: number;
    lanternCount?: number;
    fireflyCount?: number;
    autoFireworks?: boolean;
    fireworkInterval?: number;
    heightAt?: (x: number, z: number) => number;
    accentColor?: string | number;
    onFireworkBurst?: (pos: THREE.Vector3) => void;
  }): FestivalRigHandle;
  updateAll(dt: number, focusPos?: THREE.Vector3): void;
  disposeAll(): void;
}

// =========================================================================
// VFX & PostFX Kit (Motion Trails, GPU Particle Fields, Color Grading)
// =========================================================================

export type PostFxGradeId =
  | "crisp"
  | "golden-cinema"
  | "painterly-anime"
  | "twilight-bloom"
  | "retro-warmth";

export interface PostFxConfig {
  grade?: PostFxGradeId;
  vignette?: number;
  saturation?: number;
  contrast?: number;
  warmth?: number;
  bloomStrength?: number;
  chromatic?: number;
  chromaticAberration?: number;
  grain?: number;
}

export interface PostFxKit {
  configure(cfg: PostFxConfig): void;
  setGrade?(grade: PostFxGradeId, cfg?: Partial<PostFxConfig>): void;
  pulseChromatic(amount?: number): void;
  getGrade(): PostFxGradeId;
  reset(): void;
}

export interface MotionTrailHandle {
  mesh: THREE.Mesh;
  push(pos: THREE.Vector3, up?: THREE.Vector3): void;
  setColor(hex: string | number): void;
  clear(): void;
  dispose(): void;
}

export type GpuParticleFieldKind =
  | "rain"
  | "snow"
  | "fireflies"
  | "embers"
  | "petals"
  | "dust"
  | "bubbles"
  | "warp-stars"
  | "plasma-sparks";

export interface GpuParticleFieldHandle {
  points: THREE.Points;
  setParams(next: {
    speed?: number;
    size?: number;
    color?: string | number;
  }): void;
  update(dt: number, focusPos?: THREE.Vector3): void;
  dispose(): void;
}

export interface VfxKit {
  createMotionTrail(opts?: {
    color?: string | number;
    width?: number;
    maxPoints?: number;
    opacity?: number;
  }): MotionTrailHandle;
  createGpuParticleField(opts?: {
    kind?: GpuParticleFieldKind;
    count?: number;
    spread?: number;
    height?: number;
    speed?: number;
    size?: number;
    color?: string | number;
  }): GpuParticleFieldHandle;
  updateAll(dt: number, focusPos?: THREE.Vector3): void;
  disposeAll(): void;
}

// =========================================================================
// Anime.js Motion Studio Kit
// =========================================================================

export interface MotionHandle {
  pause(): void;
  play(): void;
  cancel(): void;
}

export interface MotionStudioKit {
  spring(
    target: Record<string, unknown> | THREE.Object3D,
    props: Record<string, unknown>,
    opts?: {
      stiffness?: number;
      damping?: number;
      mass?: number;
      velocity?: number;
      delay?: number;
      duration?: number;
      onComplete?: () => void;
    }
  ): MotionHandle;
  tween(
    target: Record<string, unknown> | THREE.Object3D,
    props: Record<string, unknown>,
    opts?: {
      duration?: number;
      ease?: string;
      delay?: number;
      loop?: boolean | number;
      alternate?: boolean;
      onComplete?: () => void;
    }
  ): MotionHandle;
  popIn(obj: THREE.Object3D, delayMs?: number, targetScale?: number): MotionHandle;
  squashLanding(obj: THREE.Object3D, intensity?: number): MotionHandle;
  cameraSweep(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    lookTarget: THREE.Vector3,
    durationMs?: number,
    onComplete?: () => void
  ): MotionHandle;
  pulseEmissive(
    material: THREE.MeshStandardMaterial,
    peakIntensity?: number,
    durationMs?: number
  ): MotionHandle;
  staggerReveal(objects: THREE.Object3D[], staggerMs?: number): MotionHandle[];
  disposeAll(): void;
}

// =========================================================================
// Awesome Systems Kit (Cloud Sea, Floating Islands, Boids, Paint, Spells, etc.)
// =========================================================================

export interface CloudSeaHandle {
  mesh: THREE.Mesh;
  setSpeed(s: number): void;
  dispose(): void;
}

export interface FloatingIslandsHandle {
  group: THREE.Group;
  islands: Array<{ center: THREE.Vector3; radius: number; group: THREE.Group }>;
  dispose(): void;
}

export interface BoidFlockHandle {
  mesh: THREE.InstancedMesh;
  setTarget(target: THREE.Vector3): void;
  dispose(): void;
}

export interface SurfacePaintGridHandle {
  mesh: THREE.Mesh;
  paintSplash(x: number, z: number, radiusWorld: number, colorHex: string): void;
  sampleColorAt(x: number, z: number): string | null;
  getCoverageRatio(colorHex?: string): number;
  clear(): void;
  dispose(): void;
}

export type SpellElement = "fire" | "frost" | "lightning";

export interface SpellReactionEvent {
  reaction: "steam-burst" | "superconduct" | "overload";
  position: THREE.Vector3;
  bonusMultiplier: number;
}

export interface SpellSystemHandle {
  cast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    element: SpellElement,
    optsCast?: { speed?: number; owner?: "player" | "enemy"; life?: number }
  ): void;
  checkHits(
    targets: Array<{ position: THREE.Vector3; radius: number; primedElement?: SpellElement | null }>,
    ownerFilter?: "player" | "enemy"
  ): Array<{ targetIndex: number; element: SpellElement; reaction: SpellReactionEvent | null }>;
  clear(): void;
  dispose(): void;
}

export interface ComboParryController {
  getState(): {
    comboStep: number;
    isAttacking: boolean;
    isParrying: boolean;
    swingArc: number;
  };
  update(
    dt: number,
    input: { actionPressed?: boolean; specialPressed?: boolean }
  ): {
    struck: boolean;
    comboStep: number;
    isFinisher: boolean;
    parryStarted: boolean | undefined;
  };
  tryParryIncoming(): boolean;
  reset(): void;
}

export interface AirshipFlightState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  energy: number;
}

export interface AirshipFlightController {
  state: AirshipFlightState;
  update(
    dt: number,
    input: {
      left?: boolean;
      right?: boolean;
      up?: boolean;
      down?: boolean;
      special?: boolean;
      moveX?: number;
      moveY?: number;
    },
    thermalLift?: number
  ): AirshipFlightState;
  reset(x?: number, y?: number, z?: number): void;
}

export interface PodRaceAIHandle {
  update(dt: number, playerSpeed: number, playerX: number): void;
  getPositions(): THREE.Vector3[];
  reset(): void;
}

export interface PhyllotaxisFloraHandle {
  group: THREE.Group;
  count: number;
  dispose(): void;
}

export interface StormLightningHandle {
  triggerBolt(originX?: number, originZ?: number): void;
  dispose(): void;
}

export interface AstrolabeMechanismHandle {
  group: THREE.Group;
  pulseSpeed(mult: number): void;
  dispose(): void;
}

export interface AwesomeSystemsKit {
  createCloudSea(opts?: {
    yLevel?: number;
    size?: number;
    baseColor?: string | number;
    highlightColor?: string | number;
    speed?: number;
  }): CloudSeaHandle;
  createFloatingIslands(opts?: {
    count?: number;
    radius?: number;
    minY?: number;
    maxY?: number;
    grassColor?: string | number;
    rockColor?: string | number;
    seed?: number;
  }): FloatingIslandsHandle;
  createBoidFlock(opts?: {
    count?: number;
    radius?: number;
    altitude?: number;
    color?: string | number;
    speed?: number;
  }): BoidFlockHandle;
  createSurfacePaintGrid(opts?: {
    size?: number;
    resolution?: number;
    baseColor?: string;
    yLevel?: number;
  }): SurfacePaintGridHandle;
  createSpellSystem(opts?: {
    maxSpells?: number;
    onReaction?: (evt: SpellReactionEvent) => void;
  }): SpellSystemHandle;
  createComboParryController(opts?: {
    comboWindow?: number;
    attackDuration?: number;
    parryWindow?: number;
    parryCooldown?: number;
  }): ComboParryController;
  createAirshipFlightController(opts?: {
    cruiseSpeed?: number;
    boostSpeed?: number;
    turnRate?: number;
    climbRate?: number;
    minY?: number;
    maxY?: number;
    boundsRadius?: number;
  }): AirshipFlightController;
  createPodRaceAI(opts: {
    racers: Array<{
      mesh: THREE.Object3D;
      laneOffset: number;
      baseSpeed: number;
      zStart: number;
    }>;
    roadWidth?: number;
    loopLength?: number;
    curveX: (z: number) => number;
    elevationY: (z: number) => number;
    tangentAngle: (z: number) => number;
  }): PodRaceAIHandle;
  createPhyllotaxisFlora(opts?: {
    count?: number;
    radius?: number;
    innerClearRadius?: number;
    heightAt?: (x: number, z: number) => number;
    petalColors?: string[];
    stemColor?: string;
    windStrength?: number;
  }): PhyllotaxisFloraHandle;
  createStormLightning(opts?: {
    radius?: number;
    interval?: number;
    boltColor?: string | number;
    onFlash?: () => void;
  }): StormLightningHandle;
  createAstrolabeMechanism(opts?: {
    radius?: number;
    bronzeColor?: string | number;
    glowColor?: string | number;
    yLevel?: number;
  }): AstrolabeMechanismHandle;
  updateAll(dt: number, focusPos?: THREE.Vector3): void;
  disposeAll(): void;
}

// =========================================================================
// Plug-and-Play Behaviors (Physics & AI Controllers)
// =========================================================================

export interface PlatformerBodyBehavior {
  vy: number;
  grounded: boolean;
  jumpsLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  step(
    dt: number,
    groundY: number,
    currentY: number,
    jumpPressed: boolean,
    jumpHeld: boolean
  ): { y: number; jumped: boolean; landed: boolean };
  reset(): void;
}

export interface TopDownMotorBehavior {
  vx: number;
  vz: number;
  dashTimer: number;
  dashCooldown: number;
  step(
    dt: number,
    inputX: number,
    inputZ: number,
    dashPressed: boolean
  ): { dx: number; dz: number; speed: number; heading: number; dashed: boolean };
  reset(): void;
}

export interface TurretBrainBehavior {
  update(
    dt: number,
    origin: THREE.Vector3,
    target: THREE.Vector3,
    targetVel?: THREE.Vector3
  ): { shouldFire: boolean; aimDir: THREE.Vector3; distance: number };
  reset(): void;
}

export interface HomingChaserBehavior {
  vx: number;
  vz: number;
  step(
    dt: number,
    pos: THREE.Vector3,
    target: THREE.Vector3
  ): { dx: number; dz: number; heading: number; distance: number };
  reset(): void;
}

export interface WaveDirectorBehavior {
  wave: number;
  elapsed: number;
  spawnTimer: number;
  update(dt: number): {
    shouldSpawn: boolean;
    waveChanged: boolean;
    isBossWave: boolean;
    wave: number;
    difficulty: number;
  };
  reset(): void;
}

export interface ExplorerControllerBehavior {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  speed: number;
  grounded: boolean;
  bobPhase: number;
  step(
    dt: number,
    input: { forward: number; strafe: number; sprint?: boolean; jumpPressed?: boolean },
    heightAt: (x: number, z: number) => number
  ): {
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    grounded: boolean;
    bobOffset: number;
    jumped: boolean;
  };
  reset(x?: number, z?: number, yaw?: number): void;
}

export interface SkateControllerBehavior {
  x: number;
  y: number;
  z: number;
  vy: number;
  heading: number;
  speed: number;
  grounded: boolean;
  grinding: boolean;
  airTime: number;
  flipAngle: number;
  spinAngle: number;
  trickCount: number;
  step(
    dt: number,
    input: { steer: number; pump: number; olliePressed?: boolean; trickHeld?: boolean },
    groundY: number,
    onRail?: boolean
  ): {
    x: number;
    y: number;
    z: number;
    heading: number;
    speed: number;
    grounded: boolean;
    grinding: boolean;
    flipAngle: number;
    spinAngle: number;
    ollied: boolean;
    landedScore: number;
    trickLabel: string | null;
  };
  launch(boostVy: number, boostSpeed?: number): void;
  reset(x?: number, z?: number, heading?: number): void;
}

export interface FpsControllerBehavior {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  pitch: number;
  speed: number;
  grounded: boolean;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadTimer: number;
  fireCooldown: number;
  recoil: number;
  bobPhase: number;
  step(
    dt: number,
    input: {
      turn: number;
      forward: number;
      aimY?: number;
      sprint?: boolean;
      fire?: boolean;
      reloadPressed?: boolean;
    },
    groundY: number
  ): {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    speed: number;
    fired: boolean;
    reloaded: boolean;
    recoil: number;
    bobOffset: number;
    ammo: number;
  };
  reset(x?: number, z?: number, yaw?: number): void;
}

export interface VehicleControllerBehavior {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  steerAngle: number;
  driftFactor: number;
  boostEnergy: number;
  boosting: boolean;
  step(
    dt: number,
    input: { throttle: number; steer: number; drift?: boolean; boost?: boolean },
    groundY?: number
  ): {
    x: number;
    y: number;
    z: number;
    heading: number;
    speed: number;
    steerAngle: number;
    driftFactor: number;
    bodyRoll: number;
    bodyPitch: number;
    boosting: boolean | undefined;
    boostEnergy: number;
  };
  reset(x?: number, z?: number, heading?: number): void;
}

export interface BoatControllerBehavior {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  rudder: number;
  boostEnergy: number;
  step(
    dt: number,
    elapsed: number,
    input: { throttle: number; steer: number; boost?: boolean },
    waterLevel?: number
  ): {
    x: number;
    y: number;
    z: number;
    heading: number;
    speed: number;
    pitch: number;
    roll: number;
    wakeStrength: number;
    boostEnergy: number;
  };
  update?: BoatControllerBehavior["step"];
  reset(x?: number, z?: number, heading?: number): void;
}

export interface HoverSpringRigBehavior {
  height: number;
  vy: number;
  pitch: number;
  roll: number;
  step(
    dt: number,
    targetHeight: number,
    steerInput: number,
    accelInput: number,
    speed01?: number
  ): { height: number; y: number; pitch: number; roll: number; bank: number };
  update: HoverSpringRigBehavior["step"];
  impulse(vyImpulse: number): void;
  reset(h?: number): void;
}

export interface KnockbackSolverBehavior {
  vx: number;
  vz: number;
  invulnTimer: number;
  apply(dirX: number, dirZ: number, force: number, invulnSeconds?: number): boolean;
  step(dt: number): { dx: number; dz: number; invulnerable: boolean };
  reset(): void;
}

export interface StudioBehaviors {
  createPlatformerBody(opts?: {
    gravity?: number;
    jumpSpeed?: number;
    maxJumps?: number;
    coyoteTime?: number;
    jumpBuffer?: number;
  }): PlatformerBodyBehavior;
  createTopDownMotor(opts?: {
    maxSpeed?: number;
    accel?: number;
    drag?: number;
    dashSpeed?: number;
    dashDuration?: number;
    dashCooldown?: number;
  }): TopDownMotorBehavior;
  createTurretBrain(opts?: {
    range?: number;
    fireInterval?: number;
    projectileSpeed?: number;
  }): TurretBrainBehavior;
  createHomingChaser(opts?: {
    maxSpeed?: number;
    turnRate?: number;
    orbitRadius?: number;
  }): HomingChaserBehavior;
  createWaveDirector(opts?: {
    baseSpawnInterval?: number;
    waveDuration?: number;
    bossEvery?: number;
  }): WaveDirectorBehavior;
  createExplorerController(opts?: {
    walkSpeed?: number;
    sprintSpeed?: number;
    turnSpeed?: number;
    jumpSpeed?: number;
    gravity?: number;
    boundsRadius?: number;
    minHeight?: number;
  }): ExplorerControllerBehavior;
  createSkateController(opts?: {
    maxSpeed?: number;
    pumpAccel?: number;
    turnRate?: number;
    ollieSpeed?: number;
    gravity?: number;
    boundsRadius?: number;
  }): SkateControllerBehavior;
  createFpsController(opts?: {
    walkSpeed?: number;
    sprintSpeed?: number;
    turnSpeed?: number;
    fireInterval?: number;
    maxAmmo?: number;
    reloadTime?: number;
    boundsRadius?: number;
  }): FpsControllerBehavior;
  createVehicleController(opts?: {
    maxSpeed?: number;
    boostSpeed?: number;
    accel?: number;
    brake?: number;
    turnRate?: number;
    boundsX?: number;
    boundsZ?: number;
  }): VehicleControllerBehavior;
  createBoatController(opts?: {
    maxSpeed?: number;
    boostSpeed?: number;
    accel?: number;
    turnRate?: number;
    boundsRadius?: number;
  }): BoatControllerBehavior;
  createHoverSpringRig(opts?: {
    restHeight?: number;
    stiffness?: number;
    damping?: number;
    maxBank?: number;
    maxPitch?: number;
  }): HoverSpringRigBehavior;
  createKnockbackSolver(opts?: { drag?: number }): KnockbackSolverBehavior;
  createWorldTasteRig(opts?: {
    radius?: number;
    accentHex?: string;
    silhouetteCount?: number;
    includeHorizonRing?: boolean;
  }): THREE.Group;
}

export interface StudioKit {
  setupLighting(presetId?: LightingPresetId): {
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    palette: LightingPalette;
  };
  textures: StudioTextureFactory;
  materials: StudioMaterialFactory;
  prefabs: StudioPrefabFactory;
  worldCraft: WorldCraftKit;
  behaviors: StudioBehaviors;
  shaders: ShaderWorldKit;
  vfx: VfxKit;
  postFx: PostFxKit;
  motion: MotionStudioKit;
  animator: ProceduralAnimatorKit;
  systems: AwesomeSystemsKit;
  createContactShadow(radius?: number): THREE.Mesh;
  hitStop(seconds?: number): void;
  particles: StudioParticleSystem;
  audio: {
    play(name: SfxName3D): void;
    setMuted(muted: boolean): void;
    isMuted(): boolean;
    setSoundscape(preset: SoundscapePresetId, volume?: number): void;
    setEngineRpm(rpm01: number): void;
    stopAmbience(): void;
  };
  cameraRig: StudioCameraRig;
}

export type GameSdkBridge = PlatformSdkBridge;

export interface GameContext3D {
  THREE: typeof THREE;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  blueprint: Game3DBlueprint;
  studio: StudioKit;
  hud: HudBridge;
  sdk: GameSdkBridge;
}

export type Game3DContext = GameContext3D;

export interface GameInstance3D {
  reset?(): void;
  update(dt: number, input: InputState3D, mode: PlayMode, elapsed?: number): void;
  continueRun?(): void;
  dispose?(): void;
}

export type Game3DModule = GameInstance3D;

export type CreateGame3DFn = (ctx: GameContext3D) => GameInstance3D;
