import type * as THREE from "three";

export type GameGenre3D =
  | "racer"
  | "shooter"
  | "platformer"
  | "maze"
  | "arena"
  | "dodger";

export type LightingPresetId =
  | "golden-dusk"
  | "emerald-ruins"
  | "deep-orbital"
  | "alpine-twilight";

export type PlayMode = "attract" | "playing" | "gameover";

export type CameraMode = "follow" | "wide" | "cinematic";

export type ExportTarget = "player-one-sdk" | "standalone";

export type PlatformProvider = "player-one" | "sandbox";

export type AvatarBodyId = "runner" | "knight" | "street" | "mecha" | "void";
export type AvatarHatId = "none" | "visor" | "crown" | "headphones" | "crest" | "halo";
export type AvatarBackId = "none" | "jetpack" | "cape" | "wings" | "pack";
export type EmoteId = "idle" | "wave" | "dance" | "sit" | "cheer";

export interface AvatarConfig {
  body: AvatarBodyId;
  hat: AvatarHatId;
  back: AvatarBackId;
  primary: string;
  accent: string;
  skin: string;
}

export interface StudioRuleBlocks {
  comboShield: boolean;
  slowMoImpact: boolean;
  doubleScore: boolean;
  extraLives: boolean;
  turboSpeed: boolean;
}

export type WeatherMode = "clear" | "rain" | "mist" | "fireflies";

export interface StudioTuningState {
  timeScale: number;        // 0.5 .. 2.0
  fov: number;              // 48 .. 82
  exposure: number;         // 0.75 .. 1.55
  fogMultiplier: number;    // 0.2 .. 2.2
  bloomStrength: number;    // 0 .. 1.15
  lightingOverride: LightingPresetId | null;
  weatherOverride: WeatherMode | null;
  dayCycleSpeed: number;    // 0 = static, 0.35 = slow, 1.0 = live, 2.5 = timelapse
  rules: StudioRuleBlocks;
}

export const DEFAULT_STUDIO_TUNING: StudioTuningState = {
  timeScale: 1.0,
  fov: 60,
  exposure: 1.08,
  fogMultiplier: 1.0,
  bloomStrength: 0.34,
  lightingOverride: null,
  weatherOverride: null,
  dayCycleSpeed: 0,
  rules: {
    comboShield: false,
    slowMoImpact: true,
    doubleScore: false,
    extraLives: false,
    turboSpeed: false,
  },
};

export interface PlatformSdkEvent {
  id: number;
  time: string;
  provider: PlatformProvider;
  method: string;
  detail: string;
}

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

export interface PlatformSdkBridge {
  getProvider(): PlatformProvider;
  levelComplete(level: number): void;
  sendScore(score: number): void;
  showInterstitial(placementName?: string): Promise<boolean>;
  showRewarded(placementName?: string): Promise<boolean>;
  saveData(key: string, value: string): Promise<void>;
  loadData(key: string): Promise<string | null>;
}

export interface EnemySpec3D {
  name: string;
  visual: string;
  behavior: string;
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
  modelUsed?: string;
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
  showHeroLivery?: boolean;
  artworkIconUrl?: string;
  artworkBannerUrl?: string;
  artStyleNotes?: string;
  artModel?: string;
}

export interface Game3DBlueprint {
  title: string;
  tagline: string;
  genre: GameGenre3D;
  lighting: LightingPresetId;
  creator: string;
  heroName: string;
  heroSpec: string;
  worldSpec: string;
  enemies: EnemySpec3D[];
  collectible: string;
  signatureMechanic: string;
  controlsSummary: string;
  objective: string;
  accentColor: string;
  secondaryColor: string;
  decal?: GameDecalConfig;
  artDirection?: GameArtDirection;
}

export interface GameRecord {
  id: string;
  blueprint: Game3DBlueprint;
  source: string;
  bestScore: number;
  isShowcase: boolean;
  createdAt: number;
}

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
}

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
  toast(message: string): void;
  gameOver(reason?: string): void;
}

export type SfxName3D =
  | "jump"
  | "shoot"
  | "hit"
  | "coin"
  | "boost"
  | "explosion"
  | "shield"
  | "dash"
  | "win"
  | "gameover"
  | "click";

export interface LightingPreset {
  id: LightingPresetId;
  label: string;
  mood: string;
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  accentHex: string;
  secondaryHex: string;
  groundHex: string;
  swatches: [string, string, string, string];
}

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

export type TerrainStyleId = "island" | "jungle-trail" | "coastal-bay" | "skate-plaza";

export interface TerrainFieldHandle {
  group: THREE.Group;
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh | null;
  waterLevel: number;
  size: number;
  heightAt(x: number, z: number): number;
  update(dt: number, elapsed: number): void;
}

export interface AtmosphereControllerHandle {
  getTimeOfDay(): number;
  setTimeOfDay(hours0to24: number): void;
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
    size?: number;
    segments?: number;
    maxHeight?: number;
    waterLevel?: number;
    seed?: number;
    style?: TerrainStyleId;
    includeWater?: boolean;
    waterHex?: string | number;
  }): TerrainFieldHandle;
  createAtmosphereController(opts?: {
    keyLight?: THREE.DirectionalLight;
    hemiLight?: THREE.HemisphereLight;
    rimLight?: THREE.DirectionalLight;
    initialTimeOfDay?: number;
    cycleSpeed?: number;
    weather?: WeatherMode;
    particleCount?: number;
  }): AtmosphereControllerHandle;
  createProceduralRoad(opts?: {
    style?: RoadStyleId;
    width?: number;
    length?: number;
    segments?: number;
    curveAmplitude?: number;
    accentHex?: string | number;
    includeLamps?: boolean;
  }): ProceduralRoadHandle;
  createTacticalYard(opts?: {
    size?: number;
    containerCount?: number;
    accentHex?: string | number;
    seed?: number;
  }): TacticalYardHandle;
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
    input: {
      forward: number;
      strafe: number;
      sprint: boolean;
      jumpPressed: boolean;
    },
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
    input: {
      steer: number;
      pump: number;
      olliePressed: boolean;
      trickHeld: boolean;
    },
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
      forward: number;
      turn: number;
      sprint: boolean;
      fire: boolean;
      reloadPressed: boolean;
      aimX?: number;
      aimY?: number;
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
    input: {
      throttle: number;
      steer: number;
      drift: boolean;
      boost: boolean;
    },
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
    boosting: boolean;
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
  step(
    dt: number,
    elapsed: number,
    input: {
      throttle: number;
      steer: number;
      boost: boolean;
    },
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
  };
  reset(x?: number, z?: number, heading?: number): void;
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
    palette: LightingPreset;
  };
  textures: {
    asphalt(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    gridFloor(accentHex?: string, bgHex?: string, repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    stoneTile(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    sandstone(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    brushedMetal(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    carbonFiber(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    woodPlank(repeatX?: number, repeatY?: number): THREE.CanvasTexture;
    contactShadow(): THREE.CanvasTexture;
  };
  materials: {
    metal(hex: string | number, roughness?: number, metalness?: number): THREE.MeshStandardMaterial;
    painted(hex: string | number, clearcoat?: number, roughness?: number): THREE.MeshPhysicalMaterial;
    emissive(hex: string | number, intensity?: number): THREE.MeshStandardMaterial;
    glass(hex: string | number, opacity?: number): THREE.MeshPhysicalMaterial;
    matte(hex: string | number, roughness?: number): THREE.MeshStandardMaterial;
  };
  prefabs: {
    createHoverRacer(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createStarfighter(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createExplorerBot(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createGuardianDrone(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createMeteorRock(coreHex?: string | number): THREE.Group;
    createPineTree(foliageHex?: string | number, trunkHex?: string | number): THREE.Group;
    createCrystalCluster(hex?: string | number): THREE.Group;
    createTemplePillar(stoneHex?: string | number, accentHex?: string | number): THREE.Group;
    createEnergyGate(accentHex?: string | number): THREE.Group;
    createCollectibleShard(hex?: string | number): THREE.Group;
    createPalmTree(frondHex?: string | number, trunkHex?: string | number): THREE.Group;
    createLighthouse(wallHex?: string | number, accentHex?: string | number): THREE.Group;
    createCoastalCabin(woodHex?: string | number, roofHex?: string | number): THREE.Group;
    createWaterfall(width?: number, height?: number, waterHex?: string | number): THREE.Group;
    createSkateRamp(width?: number, height?: number, accentHex?: string | number): THREE.Group;
    createGrindRail(length?: number, height?: number, accentHex?: string | number): THREE.Group;
    createSkateboardRider(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createSportsCar(primaryHex?: string | number, accentHex?: string | number): THREE.Group;
    createMotorboat(hullHex?: string | number, accentHex?: string | number): THREE.Group;
    createSteamTrain(bodyHex?: string | number, accentHex?: string | number): THREE.Group;
    createShippingContainer(colorHex?: string | number): THREE.Group;
    createTacticalTrooper(armorHex?: string | number, visorHex?: string | number): THREE.Group;
    createFpsWeaponRig(bodyHex?: string | number, accentHex?: string | number): THREE.Group;
    createArtDecoTower(wallHex?: string | number, neonHex?: string | number): THREE.Group;
  };
  worldCraft: WorldCraftKit;
  behaviors: StudioBehaviors;
  createContactShadow(radius?: number): THREE.Mesh;
  hitStop(seconds?: number): void;
  particles: {
    burst(position: THREE.Vector3, colorHex?: string | number, count?: number, speed?: number): void;
    ring(position: THREE.Vector3, colorHex?: string | number, maxScale?: number): void;
    update(dt: number): void;
    clear(): void;
  };
  audio: {
    play(name: SfxName3D): void;
    setMuted(muted: boolean): void;
    isMuted(): boolean;
  };
  cameraRig: {
    follow(
      targetPos: THREE.Vector3,
      offset: THREE.Vector3,
      lookAhead: THREE.Vector3,
      dt: number,
      smooth?: number,
      bankAngle?: number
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
  };
}

export interface GameContext3D {
  THREE: typeof THREE;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  blueprint: Game3DBlueprint;
  studio: StudioKit;
  hud: HudBridge;
  sdk: PlatformSdkBridge;
}

export interface GameInstance3D {
  update(dt: number, input: InputState3D, mode: PlayMode): void;
  reset?(): void;
  continueRun?(): void;
  dispose?(): void;
}
