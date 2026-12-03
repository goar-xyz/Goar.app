import express, { type Router } from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  runAdkArtDirectionStudio,
  type NanoBananaQuality,
} from "./adkArtStudio";
import { getCustomModulesPromptBlock } from "./moduleNormalizer";

const DIRECTOR_MODEL = "gemini-4-hydrogen";
const COMPOSER_MODEL = "gemini-4-neon";

const PLACEHOLDER_KEYS = new Set([
  "",
  "MY_GEMINI_API_KEY",
  "PLACEHOLDER_API_KEY",
  "YOUR_GEMINI_API_KEY",
  "YOUR_API_KEY",
  "unused",
]);

export function getApiKey(): string | undefined {
  const candidates = [process.env.GEMINI_API_KEY, process.env.API_KEY];
  for (const c of candidates) {
    if (typeof c === "string" && !PLACEHOLDER_KEYS.has(c.trim())) {
      return c.trim();
    }
  }
  return undefined;
}

export function hasGeminiKey(): boolean {
  return Boolean(getApiKey());
}

function createClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "title",
    "tagline",
    "genre",
    "lighting",
    "creator",
    "heroName",
    "heroSpec",
    "worldSpec",
    "enemies",
    "collectible",
    "signatureMechanic",
    "controlsSummary",
    "objective",
    "accentColor",
    "secondaryColor",
  ],
  properties: {
    title: {
      type: Type.STRING,
      description: "Bold 2-3 word title in Title Case, e.g. Solaris Drift or Obsidian Sky",
    },
    tagline: {
      type: Type.STRING,
      description: "Punchy 5-10 word hook describing the 3D action",
    },
    genre: {
      type: Type.STRING,
      enum: ["racer", "shooter", "platformer", "maze", "arena", "dodger"],
    },
    lighting: {
      type: Type.STRING,
      enum: ["golden-dusk", "emerald-ruins", "deep-orbital", "alpine-twilight"],
    },
    creator: { type: Type.STRING },
    heroName: { type: Type.STRING },
    heroSpec: {
      type: Type.STRING,
      description: "Detailed 3D silhouette & material description for composite 6-10 part PBR hero",
    },
    worldSpec: {
      type: Type.STRING,
      description: "3D environment landmarks, terrain, and natural horizon perimeter",
    },
    enemies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["name", "visual", "behavior"],
        properties: {
          name: { type: Type.STRING },
          visual: { type: Type.STRING },
          behavior: { type: Type.STRING },
        },
      },
    },
    collectible: { type: Type.STRING },
    signatureMechanic: { type: Type.STRING },
    controlsSummary: { type: Type.STRING },
    objective: { type: Type.STRING },
    accentColor: {
      type: Type.STRING,
      description: "Hex color like #f59e0b for hero/accent PBR highlights",
    },
    secondaryColor: {
      type: Type.STRING,
      description: "Complementary hex color like #38bdf8 for energy/emissives",
    },
  },
};

const STUDIO_SDK_REFERENCE = `
AVAILABLE RUNTIME CONTRACT:
You MUST return ONLY pure JavaScript code (no markdown fences, no import/export statements) defining a single function:
function createGame(ctx) { ... return { update(dt, input, mode) {}, reset() {}, dispose() {} }; }

Inside createGame(ctx), you receive:
- ctx.THREE: Full Three.js r170 namespace (Scene, Group, Mesh, InstancedMesh, Vector3, Quaternion, Color, MathUtils, ExtrudeGeometry, LatheGeometry, TubeGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry, PlaneGeometry, Shape, CatmullRomCurve3, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, PointLight, SpotLight, etc.)
- ctx.scene: THREE.Scene (already configured with studio RoomEnvironment reflections!)
- ctx.camera: THREE.PerspectiveCamera (manage smoothly via ctx.studio.cameraRig or damped Vector3 lerps)
- ctx.renderer: THREE.WebGLRenderer (ACESFilmicToneMapping, SRGBColorSpace, shadows enabled on GPU)
- ctx.isSoftwareGl: boolean (true on software WebGL — NEVER change geometry/logic based on it)
- ctx.blueprint: The Game3DBlueprint JSON object
- ctx.studio:
  * ctx.studio.setupLighting(lightingPresetId): Sets up calibrated 3-point warm/cool lighting, shadow frustum, horizon-matched FogExp2, and procedural gradient SkyDome. Returns { keyLight, hemiLight, rimLight, palette }.
  * ctx.studio.textures: Procedural high-res PBR CanvasTextures (already SRGBColorSpace + max anisotropy):
    - asphalt(repeatX, repeatY)
    - gridFloor(accentHex, bgHex, repeatX, repeatY)
    - stoneTile(repeatX, repeatY)
    - sandstone(repeatX, repeatY)
    - brushedMetal(repeatX, repeatY)
    - carbonFiber(repeatX, repeatY)
    - woodPlank(repeatX, repeatY)
    - contactShadow()
  * ctx.studio.materials:
    - metal(hex, roughness=0.22, metalness=0.88)
    - painted(hex, clearcoat=0.85, roughness=0.28)
    - emissive(hex, intensity=1.6)
    - glass(hex, opacity=0.4)
    - matte(hex, roughness=0.82)
  * ctx.studio.prefabs: Composite 6-10 part PBR THREE.Group builders (bottom-center pivoted, castShadow/receiveShadow enabled):
    - createHoverRacer(primaryHex, accentHex)
    - createStarfighter(primaryHex, accentHex)
    - createExplorerBot(primaryHex, accentHex)
    - createGuardianDrone(primaryHex, accentHex)
    - createMeteorRock(coreHex)
    - createPineTree(foliageHex, trunkHex)
    - createCrystalCluster(hex)
    - createTemplePillar(stoneHex, accentHex)
    - createEnergyGate(accentHex)
    - createCollectibleShard(hex)
    - createPalmTree(frondHex, trunkHex) — curved tropical palm with arched fronds & coconuts
    - createLighthouse(wallHex, accentHex) — striped coastal lighthouse with rotating beacon (animate group.getObjectByName("beam").rotation.y)
    - createCoastalCabin(woodHex, roofHex) — timber stilt fishing cabin with warm lantern glow
    - createWaterfall(width, height, waterHex) — basalt cliff cascade with animated foam ring ("foam")
    - createSkateRamp(width, height, accentHex) — sculpted concrete quarter-pipe/launch ramp with steel coping
    - createGrindRail(length, height, accentHex) — brushed steel grind rail with neon edge guide
    - createSkateboardRider(primaryHex, accentHex) — third-person skater with animated "board" group for kickflips & livery decal anchor
    - createSportsCar(primaryHex, accentHex) — sleek low-slung supercar coupe with "wheels" group (spin each child: wheels.children.forEach(w => w.rotation.x -= speed * dt)), headlights, taillights, and hood decal anchor
    - createMotorboat(hullHex, accentHex) — coastal teak-deck runabout with windshield, outboard motor ("prop"), and bow decal anchor
    - createSteamTrain(bodyHex, accentHex) — European brass-and-iron steam locomotive with boiler, smokestack ("stack"), "wheels" (spin each child: wheels.children.forEach(w => w.rotation.x -= speed * dt)), glowing headlamp & cab
    - createShippingContainer(colorHex) — corrugated steel Sector-7 shipping container for FPS tactical cover
    - createTacticalTrooper(armorHex, visorHex) — armored tactical FPS enemy soldier with glowing visor & rifle
    - createFpsWeaponRig(bodyHex, accentHex) — first-person tactical rifle viewmodel with holo sight and "muzzle" flash node (attach directly via ctx.camera.add(weaponRig); camera is already in scene!)
    - createArtDecoTower(wallHex, neonHex) — Miami Beach Art Deco beachfront tower with neon strips & crown
  * ctx.studio.shaders (First-Party GLSL Shaders, Water, Volumetric Skies, Wind-Swayed Biomes & Festival Rigs — auto-updated & auto-disposed!):
    - createShaderWater({ size=240, waterLevel=0, deepColor="#0b3b5c", shallowColor="#14b8a6", foamColor="#e0f2fe", waveHeight=0.34, waveSpeed=1.25 }): Multi-octave Gerstner wave water with Fresnel sky reflection, sun sparkle & heightAt(x, z, elapsed)!
    - createVolumetricSky({ timeOfDay=17.2, cloudDensity=0.52, starIntensity=0.25, auroraIntensity=0.0, topColor, horizonColor, sunColor }): Atmospheric Rayleigh sky dome with solar disc, drifting volumetric clouds, twinkling stars & aurora ribbons! Call sky.setTimeOfDay(hours0to24) to transition dawn/day/dusk/night!
    - createSurfaceShader(preset, { primaryColor, accentColor, speed=1.0, opacity }): Custom animated GLSL materials for "energy-forcefield" | "hologram" | "lava-flow" | "crystal-refraction" | "iridescent-chrome"!
    - createInstancedBiome({ kind, count=180, radius=68, innerClearRadius=8, heightAt, primaryColor, accentColor, windStrength=0.24 }): 1-draw-call GPU wind-swayed instanced "grass-meadow" | "wildflowers" | "alpine-pines" | "tropical-palms" | "basalt-rocks" | "crystal-spires" | "city-towers" with per-instance scale & color tint variation!
    - createFestivalRig({ radius=34, lanternCount=20, fireflyCount=42, autoFireworks=true, fireworkInterval=3.6, heightAt, accentColor, onFireworkBurst }): Warm glowing paper-lantern garlands, catchable curl-drift fireflies (rig.checkCatchFirefly(playerPos, radius)), and multi-stage sky fireworks (rig.launchFirework(pos, color))!
  * ctx.studio.vfx (Zero-GC GPU Motion Trails & Particle Fields — auto-updated & auto-disposed!):
    - createMotionTrail({ maxPoints=24, width=0.45, color="#38bdf8", opacity=0.78 }): Vertex-streamed glowing ribbon trail — call trail.push(posVec3) each frame behind racers, boats, fighters, skateboards, or projectiles!
    - createGpuParticleField({ kind, count=220, spread=58, height=24, color, speed, size }): Vertex-shader atmospheric particles ("embers" | "snow" | "warp-stars" | "fireflies" | "petals" | "plasma-sparks") with zero per-frame JS GC!
  * ctx.studio.postFx (Hardware GPU Stylized & Cinematic Post-Processing — auto-bypassed on software WebGL):
    - configure({ grade: "crisp" | "golden-cinema" | "painterly-anime" | "twilight-bloom" | "retro-warmth", bloomStrength?, vignette?, chromaticAberration?, saturation?, warmth? }): Sets the artistic visual color grade for the entire world!
    - pulseChromatic(amount=0.0085): Triggers crisp edge chromatic-aberration kick on collisions, explosions, or boost activation!
  * ctx.studio.motion (Single-Loop Synchronized Anime.js Motion & Spring Choreography — auto-cancelled on game switch!):
    - popIn(obj3D, delayMs=0, targetScale=1): Elastic spring entrance for spawned coins, landmarks, or enemies!
    - squashLanding(obj3D, intensity=0.24): Tactile Anime.js spring squash-and-stretch on jumps/landings!
    - spring(target, props, { mass, stiffness, damping, delay, onComplete }): Real Anime.js spring physics on any THREE.Object3D.position / .rotation / .scale or numeric state!
    - tween(target, props, { duration, ease, delay, loop, alternate, onComplete }): Smooth Anime.js easing ("outQuad", "outExpo", "inOutCubic", "outBack")!
    - cameraSweep(fromPos, toPos, lookTarget, durationMs=1100, onComplete): Choreographed opening or boss camera glide!
    - pulseEmissive(material, peakIntensity=2.8, durationMs=340): Reactive hit/pickup emissive glow pulse!
    - staggerReveal(objectsArray, staggerMs=55): Cascading spring entrance for wave spawns or gates!
  * ctx.studio.animator (Centralized Zero-GC Procedural Clip Engine — auto-updated!):
    - attach(obj3D, clip, { amplitude, speed, axis, phase }): Clips: "hoverBob" | "wheelSpin" | "bipedStride" | "orbitHalo" | "wingFlap" | "portalPulse" | "beaconSpin".
  * ctx.studio.worldCraft (100% procedural world-generation engine — zero external assets, deterministic math):
    - createTerrainField({ size=150, segments=96, maxHeight=14, waterLevel=0, seed=1.42, style="island"|"jungle-trail"|"coastal-bay"|"skate-plaza", includeWater=true, waterHex="#0e7490" }): returns { group, terrainMesh, waterMesh, waterLevel, size, heightAt(x, z), update(dt, elapsed) }. ALWAYS snap trees, cabins, collectibles, and actors to terrain.heightAt(x, z)!
    - createAtmosphereController({ keyLight, hemiLight, rimLight, initialTimeOfDay=15.5, cycleSpeed=0.25, weather="clear"|"rain"|"mist"|"fireflies", particleCount=260 }): autonomous Day/Night sky lighting cycle + GPU-instanced weather particles! Returns { getTimeOfDay(), setTimeOfDay(h), getWeather(), setWeather(mode), setCycleSpeed(s), update(dt, focusPos?), dispose() }. ALWAYS call atmosphere.dispose() inside dispose()!
    - createProceduralRoad({ style="highway"|"coastal-boulevard"|"railway", width=14, length=220, segments=72, curveAmplitude=13, accentHex="#ef4444", includeLamps=true }): endless curved asphalt highway, coastal boulevard, or twin-rail countryside railway! Returns { group, width, length, curveX(z), elevationY(z), tangentAngle(z), update(scrollZ) }. Call road.update(scrollZ) every frame and snap player car/train + traffic + roadside landmarks using road.curveX(z), road.elevationY(z), and road.tangentAngle(z)!
    - createTacticalYard({ size=74, containerCount=12, accentHex="#ef4444", seed=7.13 }): procedural industrial shipping container arena with floodlight towers, balanced sightlines, AABB cover collisions, and enemy flank spawn points! Returns { group, boundsRadius, colliders, spawnPoints, resolveCollision(x, z, radius=0.75) => { x, z, hit }, hasLineOfSight(ax, az, bx, bz) => boolean }.
  * ctx.studio.behaviors (Reusable zero-GC 3D gameplay controllers — IMPORTANT: ALWAYS use .step(...) on controllers, NEVER .update(...) except on turretBrain & waveDirector!):
    - createFpsController({ walkSpeed=11.5, sprintSpeed=17.5, turnSpeed=2.35, fireInterval=0.14, maxAmmo=24, reloadTime=1.05, boundsRadius=44 }) -> .step(dt, { forward, turn, sprint, fire, reloadPressed, aimY }, groundY)
    - createVehicleController({ maxSpeed=44, boostSpeed=64, accel=34, brake=42, turnRate=2.3, boundsX=0, boundsZ=0 }) -> .step(dt, { throttle, steer, drift, boost }, groundY)
    - createBoatController({ maxSpeed=24, boostSpeed=35, accel=18, turnRate=1.85, boundsRadius=78 }) -> .step(dt, elapsed, { throttle, steer, boost }, waterLevel)
    - createExplorerController({ walkSpeed=11.5, sprintSpeed=19.5, turnSpeed=2.6, jumpSpeed=12.2, gravity=28, boundsRadius=64, minHeight=-0.15 }) -> .step(dt, { forward, strafe, sprint, jumpPressed }, heightAt)
    - createSkateController({ maxSpeed=26, pumpAccel=22, turnRate=2.35, ollieSpeed=12.6, gravity=28, boundsRadius=42 }) -> .step(dt, { steer, pump, olliePressed, trickHeld }, groundY, onRail) + .launch(boostVy, boostSpeed)
    - createPlatformerBody({ gravity=32, jumpSpeed=14.5, maxJumps=2, coyoteTime=0.14, jumpBuffer=0.14 }) -> .step(dt, groundY, currentY, jumpPressed, jumpHeld) -> { y, jumped, landed }; properties: .vy, .grounded, .reset()
    - createTopDownMotor({ maxSpeed=18, accel=58, drag=12, dashSpeed=36, dashDuration=0.18, dashCooldown=1.4 }) -> .step(dt, inputX, inputZ, dashPressed) -> { dx, dz, speed, heading, dashed }
    - createTurretBrain({ range=42, fireInterval=1.1, projectileSpeed=38 }) -> .update(dt, origin, target, targetVel)
    - createHomingChaser({ maxSpeed=13, turnRate=4.2, orbitRadius=0 }) -> .step(dt, pos, target) -> { dx, dz, heading, distance }
    - createWaveDirector({ baseSpawnInterval=1.6, waveDuration=22, bossEvery=3 }) -> .update(dt)
    - createHoverSpringRig({ restHeight=1.1, stiffness=36, damping=7.5, maxBank=0.42, maxPitch=0.2 }) -> .step(dt, targetHeight, steerInput, accelInput, speed01) -> { height, y, pitch, roll, bank }
    - createKnockbackSolver({ drag=10 }) -> .apply(dirX, dirZ, force, invulnSeconds), .step(dt) -> { dx, dz, invulnerable }
    - createWorldTasteRig({ radius=96, accentHex, silhouetteCount=14, includeHorizonRing=true })
  * ctx.studio.systems (10 Deep Technique Domains Distilled from World-Class Three.js Games — auto-updated & auto-disposed!):
    - createCloudSea({ size=340, yLevel=-8, sunColor="#fde68a", cloudColor="#f8fafc", shadowColor="#64748b", speed=0.55 }): Volumetric multi-layer drifting GLSL cloud sea!
    - createFloatingIslands({ count=9, radius=56, minY=2, maxY=22, grassColor="#22c55e", rockColor="#57534e" }): Sculpted floating sky archipelago islands with emerald tops & crystal anchors!
    - createBoidFlock({ count=36, radius=44, altitude=14, color="#f8fafc", speed=13.5 }): GPU-instanced soaring bird/drone flock with wing-flapping & boid steering (call flock.setTarget(pos))!
    - createSurfacePaintGrid({ size=56, resolution=512, baseColor="#1c2233", yLevel=0.03 }): Live dynamic paintable arena floor — call paintSplash(x, z, radius, colorHex), sampleColorAt(x, z), getCoverageRatio(), clear()!
    - createSpellSystem({ maxSpells=36, onReaction(evt) }): Pooled fire/frost/lightning spell projectiles (cast(origin, dir, element, opts)) with automatic combo reactions ("steam-burst", "superconduct", "overload") via checkHits(targets, owner)!
    - createComboParryController({ comboWindow=0.68, attackDuration=0.24, parryWindow=0.28 }): 3-hit melee blade combo & timed golden parry shockwave controller (update(dt, input), tryParryIncoming())!
    - createAirshipFlightController({ cruiseSpeed=22, boostSpeed=39, turnRate=2.1, climbRate=14 }): Smooth 6-DOF arcade sky-fighter / airship flight physics!
    - createPodRaceAI({ racers, roadWidth, loopLength, curveX, elevationY, tangentAngle }): Spline-following rival pod/kart AI pack with dynamic overtaking lanes & lateral banking!
    - createPhyllotaxisFlora({ count=260, radius=46, innerClearRadius=5, heightAt, petalColors, stemColor, windStrength }): Golden-angle (137.508 deg) procedural wildflower meadow & spiral flora!
    - createStormLightning({ radius=72, interval=5.5, boltColor="#bae6fd", onFlash }): Branching sky lightning bolts with directional flash illumination decay!
    - createAstrolabeMechanism({ radius=7.5, bronzeColor="#b45309", glowColor="#38bdf8", yLevel=9.5 }): Rotating multi-ring antique bronze astrolabe & luminous core mechanism!
  * ctx.studio.createContactShadow(radius): Returns soft grounded shadow Mesh to attach under floating/ground actors.
  * ctx.studio.hitStop(seconds=0.055): Triggers a crisp micro hit-stop freeze on heavy collisions, boss hits, or explosions!
  * ctx.studio.particles:
    - burst(positionVec3, colorHex, count=14, speed=8)
    - ring(positionVec3, colorHex, maxScale=4)
    - update(dt)  // MUST be called inside your update(dt) loop!
  * ctx.studio.audio (100% Procedural Web Audio SFX & Layered Ambient Soundscapes):
    - play(name): "jump" | "shoot" | "hit" | "coin" | "boost" | "explosion" | "shield" | "dash" | "win" | "gameover" | "firework" | "splash" | "chime" | "grind" | "reload"
    - setSoundscape(preset, volume=0.22): "none" | "ocean-surf" | "jungle-breeze" | "rain-squall" | "night-crickets" | "orbital-hum" | "city-dusk"
    - setEngineRpm(rpm01): Continuous speed-modulated vehicle/hover/locomotive hum!
  * ctx.studio.cameraRig:
    - follow(targetPosVec3, offsetVec3, lookAheadVec3, dt, smooth=6, bankAngle=0)
    - chaseDrift(targetPos, heading, speed01, steer, dt, { distance, height, baseFov, boostFov })
    - tacticalFps(eyePos, yaw, pitch, bobOffset, recoil, dt)
    - isometricAction(targetPos, velX, velZ, dt, { height, backOffset })
    - orbitAttract(centerVec3, radius, height, speed, elapsed)
    - shake(intensity)
    - setFov(targetFov, dt)
    - getCameraMode(): "follow" | "wide" | "cinematic"
- ctx.hud:
  * ctx.hud.setScore(n), addScore(delta), setLives(n), setWave(n), setCombo(n), setSpeed(n), setEnergy(pct0to100), toast(message), gameOver(reason)
- ctx.sdk:
  * ctx.sdk.levelComplete(level), saveData(key, value), loadData(key)

INPUT OBJECT passed into update(dt, input, mode):
- input.moveX (-1..+1), input.moveY (-1..+1): PREFER THESE proportional axes! Driven seamlessly by the Play Store virtual analog joystick, device gyroscope tilt-axis steering, Bluetooth/USB gamepads, AND WASD/Arrow keys!
- input.lookX (-1..+1), input.lookY (-1..+1): Right-thumb look pad / right gamepad stick camera & FPS aim deltas!
- input.left, input.right, input.up, input.down (boolean fallbacks synced with moveX/moveY)
- input.action (Space / Z / Left-Click / Primary Action Trigger), input.actionPressed
- input.special (Shift / X / E / Right-Click / Secondary Trigger), input.specialPressed
- input.pointerX (-1 to 1), input.pointerY (-1 to 1)
- mode: "attract" | "playing" | "gameover"
  * CRITICAL: When mode === "attract", animate the living 3D world beautifully and run an AI autopilot / scenic camera orbit so the very first frame looks cinematic!
  * When mode === "playing", obey player input responsively with tight, satisfying 60fps game feel!

PLAYER ONE COMMERCIAL CRAFT & 6-PILLAR COMPOSITION CONSTITUTION:
1. COMPOSE ACROSS ALL 6 ENGINE PILLARS (Never build flat plastic primitive arenas!):
   (1) Atmosphere & Shaders: Pair ctx.studio.setupLighting(...) with ctx.studio.shaders.createVolumetricSky(...) + ctx.studio.postFx.configure({ grade: ... }) (e.g. "painterly-anime" for coastal/festival/island, "golden-cinema" for desert/sunset/train, "twilight-bloom" for sci-fi/aurora, "crisp" for tactical FPS). Add createShaderWater for bays/islands/rivers and createInstancedBiome for GPU wind-swayed grass, palms, pines, wildflowers, crystals, or skyline towers!
   (2) Terrain, Roads & Natural Horizon Perimeters: Use worldCraft.createTerrainField, createProceduralRoad, createTacticalYard, or createWorldTasteRig so NO world ever sits in an empty void.
   (3) Composite PBR Hero & Landmarks: Use studio.prefabs (6–12 part PBR groups) or bespoke multi-part Groups enhanced with studio.shaders.createSurfaceShader(...) for shields, holograms, crystals, or lava.
   (4) Tactile Motion & Anime.js Juice: Trigger studio.motion.popIn / staggerReveal on spawns, studio.motion.squashLanding on landings, studio.vfx.createMotionTrail behind fast heroes/projectiles, studio.vfx.createGpuParticleField for atmospheric depth, studio.animator.attach for continuous idle/spin loops, and studio.hitStop + studio.postFx.pulseChromatic on big hits!
   (5) Dynamic Camera & Tight Physics: Pair the right studio.behaviors controller with studio.cameraRig.chaseDrift / tacticalFps / isometricAction / follow.
   (6) Layered Soundscapes: Call ctx.studio.audio.setSoundscape(...) on setup to match the biome ("ocean-surf", "jungle-breeze", "rain-squall", "night-crickets", "orbital-hum", "city-dusk") and pair with SFX + setEngineRpm!
2. ZERO GARBAGE COLLECTION IN update(dt): Pre-allocate reusable Vector3 / Object3D helpers outside update(dt). Always clamp dt (const step = Math.min(dt, 0.05)) and call ctx.studio.particles.update(step).
3. ZERO BROWSER GLOBALS: NEVER use window, document, fetch, import, export, or external asset URLs. 100% pure procedural Three.js code defining function createGame(ctx). Always return { update, reset, continueRun, dispose }. Keep code clean, bug-free, and between 260 and 520 lines.
`;

type WorldCraftMethodId =
  | "fps-tactical"
  | "highway-drive"
  | "coastal-drive"
  | "boat-bay"
  | "rail-train"
  | "island-jungle"
  | "skate-park"
  | "festival-firefly"
  | "cloudkeep-sky"
  | "turf-paint-arena"
  | "elemental-spells"
  | "blade-parry-colosseum"
  | "pod-racer-canyon"
  | "arcade-classic";

function detectWorldCraftMethod(text: string, genre: string): WorldCraftMethodId {
  const s = text.toLowerCase();
  if (
    /\b(fps|first[- ]?person|tactical shooter|sniper|rifle|gun|swat|soldier|container yard|zombie shooter)\b/.test(
      s
    )
  ) {
    return "fps-tactical";
  }
  if (
    /\b(cloudkeep|floating island|sky island|airship|cloud sea|sky armada|bird flock|dogfight|starfighter|sky[- ]?fighter)\b/.test(
      s
    )
  ) {
    return "cloudkeep-sky";
  }
  if (
    /\b(paint|ink|turf|splat|graffiti|color war|paintball|rune trail)\b/.test(s)
  ) {
    return "turf-paint-arena";
  }
  if (
    /\b(spell|wizard|mage|arcane|elemental|fireball|frost|astrolabe|antikythera|alchemy|sorcerer)\b/.test(s)
  ) {
    return "elemental-spells";
  }
  if (
    /\b(sword|blade|parry|melee|katana|knight|samurai|colosseum|boss duel|hack and slash|combo)\b/.test(s)
  ) {
    return "blade-parry-colosseum";
  }
  if (
    /\b(pod ?racer|hover[- ]?pod|hover[- ]?racer|viaduct|canyon race|kart|sunsprint|scorch|f-zero|wipeout)\b/.test(s)
  ) {
    return "pod-racer-canyon";
  }
  if (
    /\b(midnight highway|highway|freeway|autobahn|endless driv|synthwave drive|outrun|traffic racer|punk drive|neon drift)\b/.test(
      s
    )
  ) {
    return "highway-drive";
  }
  if (
    /\b(ocean drive|miami|boulevard|city driv|open[- ]?world car|supercar|sports car|car driv|driving|street drift|rally|offroad)\b/.test(
      s
    )
  ) {
    return "coastal-drive";
  }
  if (
    /\b(boat|bay|motorboat|yacht|harbor|harbour|regatta|watercraft|jet ?ski|sail|pirate|river|mangrove|fishing|tidewater)\b/.test(
      s
    )
  ) {
    return "boat-bay";
  }
  if (
    /\b(train|locomotive|railway|railroad|express train|steam engine|station|tram)\b/.test(s)
  ) {
    return "rail-train";
  }
  if (
    /\b(skate|skateboard|ollie|kickflip|halfpipe|quarter[- ]?pipe|grind rail|bmx|snowboard)\b/.test(s)
  ) {
    return "skate-park";
  }
  if (
    /\b(festival|lantern|firework|firefly|fireflies|matsuri|summer evening|seaside town)\b/.test(s)
  ) {
    return "festival-firefly";
  }
  if (
    /\b(island|jungle|rainforest|waterfall|glider|wind|wildflower|flower|meadow|botanic|bubble|hiking|trail|expedition|safari)\b/.test(
      s
    )
  ) {
    return "island-jungle";
  }
  if (genre === "shooter" && /\b(shoot|gun|combat)\b/.test(s)) {
    return "fps-tactical";
  }
  return "arcade-classic";
}

const WORLD_CRAFT_METHOD_RECIPES: Record<WorldCraftMethodId, string> = {
  "fps-tactical": `
MANDATORY BUILD METHOD — FIRST-PERSON TACTICAL SHOOTER:
- World: Call ctx.studio.worldCraft.createTacticalYard({ size: 76, containerCount: 12, accentHex: blueprint.accentColor }) + createAtmosphereController({ weather: "rain" or "mist" }).
- Controls & Viewmodel: Use ctx.studio.behaviors.createFpsController + attach ctx.studio.prefabs.createFpsWeaponRig(...) directly to ctx.camera at (0.28, -0.25, -0.52).
- Enemies: Spawn flanking squads of createTacticalTrooper from yard.spawnPoints using createWaveDirector with yard.resolveCollision and yard.hasLineOfSight.`,

  "cloudkeep-sky": `
MANDATORY BUILD METHOD — FLOATING SKY-ISLANDS & VOLUMETRIC CLOUD SEA (Cloudkeep Architecture):
- World: Pair ctx.studio.systems.createCloudSea({ yLevel: -8 }) + ctx.studio.systems.createFloatingIslands({ count: 10, radius: 66 }) + ctx.studio.systems.createBoidFlock({ count: 34, altitude: 17 }) + createVolumetricSky({ timeOfDay: 15.8 }) + postFx.configure({ grade: "painterly-anime" }).
- Flight & Combat: Use ctx.studio.systems.createAirshipFlightController(...) on createStarfighter(...) with dual wingtip createMotionTrail ribbons, floating sky-rings, and enemy guardian drones engaged via ctx.studio.systems.createSpellSystem(...).`,

  "turf-paint-arena": `
MANDATORY BUILD METHOD — LIVE SURFACE TURF PAINTING & DIVE ARENA (INKWAVE Architecture):
- World: Call ctx.studio.systems.createSurfacePaintGrid({ size: 54, resolution: 512 }) framed by temple pillars and createVolumetricSky + postFx.configure({ grade: "twilight-bloom" }).
- Gameplay: Use createTopDownMotor + paintGrid.paintSplash(x, z, radius, colorHex) on movement, dashes, and splat shots. Boost movement speed when sampleColorAt(x, z) matches player ink and track turf coverage via paintGrid.getCoverageRatio()!`,

  "elemental-spells": `
MANDATORY BUILD METHOD — ELEMENTAL SPELL DUEL & BRONZE ASTROLABE TEMPLE (Vox Arcana / Antikythera Architecture):
- World: Combine ctx.studio.systems.createAstrolabeMechanism({ radius: 8.5, yLevel: 10.5 }) + createSurfacePaintGrid + createFestivalRig lanterns + createVolumetricSky({ starIntensity: 0.85, auroraIntensity: 0.45 }).
- Combat: Use ctx.studio.systems.createSpellSystem({ onReaction }) cycling fire, frost, and lightning spells so hitting primed targets detonates steam-burst, superconduct, and overload chain reactions with hitStop, cameraRig.shake, and postFx.pulseChromatic!`,

  "blade-parry-colosseum": `
MANDATORY BUILD METHOD — 3-HIT MELEE COMBO & TIMED GOLDEN PARRY COLOSSEUM (Arkenfall Architecture):
- World: Build an elevated crystal colosseum over createShaderWater using createSurfaceShader("crystal-refraction") & ("iridescent-chrome") + createVolumetricSky({ auroraIntensity: 0.6 }).
- Combat: Use ctx.studio.systems.createComboParryController(...) + createTopDownMotor + createKnockbackSolver. Give enemies a visible golden attack telegraph ring so pressing Shift triggers tryParryIncoming() for a Perfect Parry Shockwave with hitStop(0.075), ring VFX, and stun counter-damage!`,

  "pod-racer-canyon": `
MANDATORY BUILD METHOD — SPLINE VIADUCT POD / KART RACER WITH AI PACK (SCORCH / Sunsprint Architecture):
- World: Call ctx.studio.worldCraft.createProceduralRoad({ style: "highway", width: 16, length: 220, curveAmplitude: 13.5 }) + createVolumetricSky + sandstone mesas / roadside biome + postFx.configure({ grade: "golden-cinema" }).
- Vehicles & AI: Drive createHoverRacer or createSportsCar with HoverSpringRig + dual createMotionTrail + ctx.studio.systems.createPodRaceAI({ racers, curveX, elevationY, tangentAngle }) for overtaking rival AI racers + audio.setEngineRpm!`,

  "highway-drive": `
MANDATORY BUILD METHOD — RAINY MIDNIGHT NEON HIGHWAY DRIFT (Threejs-Punk Drive Architecture):
- Road: Call createProceduralRoad({ style: "highway", width: 15, length: 220, curveAmplitude: 14, includeLamps: true }) + createStormLightning + createAtmosphereController({ initialTimeOfDay: 21.0, weather: "rain" }).
- Hero Vehicle: Build createSportsCar with spinning wheels (wheels.children.forEach(w => w.rotation.x -= speed * dt)), volumetric headlight cones, createPodRaceAI traffic, and audio.setEngineRpm!`,

  "coastal-drive": `
MANDATORY BUILD METHOD — OPEN-WORLD COASTAL BOULEVARD DRIVING:
- World: Combine createProceduralRoad({ style: "coastal-boulevard", width: 16, length: 220 }) with createArtDecoTower inland, createInstancedBiome("tropical-palms"), and createShaderWater ocean!
- Hero Vehicle: Use createSportsCar + createVehicleController + drift motion trails + createEnergyGate checkpoints!`,

  "boat-bay": `
MANDATORY BUILD METHOD — COASTAL BAY / RIVER BOAT VOYAGE & STORM SQUALL (Tidewater / Tupi / Hanakawa Architecture):
- World: Pair createTerrainField({ style: "island", size: 165, includeWater: false }) + ctx.studio.shaders.createShaderWater({ waveHeight: 0.36 }) + createLighthouse + createCoastalCabin + createInstancedBiome("tropical-palms") + createStormLightning.
- Watercraft: Drive createMotorboat with createBoatController, sync boat Y to water.heightAt(x, z, elapsed), attach dual white-water createMotionTrail wakes, and add harbor buoys + catchable fireflies!`,

  "rail-train": `
MANDATORY BUILD METHOD — CINEMATIC COUNTRYSIDE STEAM TRAIN & STATION:
- Track: Call createProceduralRoad({ style: "railway", width: 8.5, length: 220, curveAmplitude: 12, includeLamps: true }) + createVolumetricSky({ timeOfDay: 17.2 }) + createFestivalRig fireflies.
- Locomotive: Build createSteamTrain aligned to road.curveX/elevationY/tangentAngle, spin wheels, puff steam particles, and collect station signal rings!`,

  "island-jungle": `
MANDATORY BUILD METHOD — SCULPTED HIGHLAND / WILDFLOWER MEADOW & WIND GLIDER (Everdrift / FABOTANIC Architecture):
- Terrain: Call createTerrainField({ style: "jungle-trail" or "island", size: 140, includeWater: false }) + createShaderWater + createWaterfall + ctx.studio.systems.createPhyllotaxisFlora({ count: 240, heightAt }) + createInstancedBiome("tropical-palms").
- Gameplay: Use createPlatformerBody or createExplorerController with updraft wind thermals, golden wind createMotionTrail, Anime.js squashLanding, and collectible shrines!`,

  "skate-park": `
MANDATORY BUILD METHOD — GOLDEN-HOUR COASTAL SKATE PLAZA:
- World: Call createTerrainField({ style: "skate-plaza", size: 136, includeWater: true }) + createSkateRamp + createGrindRail + createInstancedBiome("tropical-palms").
- Hero & Physics: Use createSkateboardRider + createSkateController with kickflips, rail grinding sparks, and Anime.js squashLanding!`,

  "festival-firefly": `
MANDATORY BUILD METHOD — TWILIGHT HARBOR FESTIVAL, LANTERNS & FIREWORKS:
- Visuals: Call postFx.configure({ grade: "painterly-anime" }) + createVolumetricSky({ timeOfDay: 20.2, starIntensity: 0.85 }) + createShaderWater + createFestivalRig({ lanternCount: 24, fireflyCount: 48, autoFireworks: true }) + createPhyllotaxisFlora.
- Gameplay: Roam the lantern-lit bay with createExplorerController catching fireflies (festival.checkCatchFirefly) and launching sky fireworks!`,

  "arcade-classic": `
HIGH-CRAFT COMMERCIAL POLISH:
- Compose across ALL engine pillars: setupLighting + createVolumetricSky + postFx.configure + audio.setSoundscape + createMotionTrail + createGpuParticleField + studio.systems.* + Anime.js studio.motion.popIn / squashLanding + hitStop + pulseChromatic!`,
};

function extractCleanJs(raw: string): string {
  let code = (raw || "").trim();
  const fenced = code.match(/```(?:javascript|js)?\s*\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    code = fenced[1].trim();
  }
  code = code
    .replace(/^import\s+.*?;?\s*$/gm, "")
    .replace(/^\s*export\s+default\s+/gm, "")
    .replace(/^\s*export\s+(?=function|const|let|var)/gm, "")
    .trim();
  return code;
}

export function createForgeRouter(): Router {
  const router = express.Router();

  // 1. Generate structured 3D Game Blueprint
  router.post("/blueprint", async (req, res) => {
    try {
      const { genre, concept, lighting, creator, mechanic } = req.body || {};
      const ai = createClient();

      const prompt = [
        `Design an ultra-high-craft Player One Three.js 3D game blueprint from these creator inputs:`,
        `- Genre: ${String(genre || "racer").slice(0, 32)}`,
        `- Hero & World Concept: ${String(concept || "a sleek obsidian-crimson hover-craft racing through desert sandstone arches").slice(0, 260)}`,
        `- Lighting & Atmosphere: ${String(lighting || "golden-dusk").slice(0, 32)}`,
        `- Creator Name: ${String(creator || "Player One").slice(0, 24)}`,
        mechanic ? `- Requested Signature Mechanic: ${String(mechanic).slice(0, 120)}` : "",
        `Make it imaginative, cohesive, and tailored for layered world-taste 3D PBR art direction, sculpted landmarks, dynamic lighting, and crisp 60fps arcade-3D gameplay.`,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: DIRECTOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are Stage 1 Game & World Director at Player One, an elite artisanal Three.js + Anime.js studio. Return only valid JSON matching the schema with vivid 3D visual details, sculpted world landmarks, shader/post-FX atmosphere, and concrete gameplay rules.",
          responseMimeType: "application/json",
          responseSchema: BLUEPRINT_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = (response.text || "").trim();
      const parsed = JSON.parse(text);
      res.json({ blueprint: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/blueprint] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Synthesize complete playable Three.js 3D game code
  router.post("/build", async (req, res) => {
    try {
      const { blueprint, referenceSource } = req.body || {};
      if (!blueprint || typeof blueprint !== "object") {
        res.status(400).json({ error: "Missing blueprint object" });
        return;
      }

      const ai = createClient();
      const blueprintText = [
        blueprint.title,
        blueprint.tagline,
        blueprint.heroName,
        blueprint.heroSpec,
        blueprint.worldSpec,
        blueprint.signatureMechanic,
      ]
        .filter(Boolean)
        .join(" ");
      const methodId = detectWorldCraftMethod(blueprintText, String(blueprint.genre || ""));
      const methodRecipe = WORLD_CRAFT_METHOD_RECIPES[methodId];

      // When a specialized World-Craft archetype matches (FPS, highway/city driving,
      // boat, train, island/jungle, skate, festival), build natively from the method recipe
      // without anchoring to a mismatched legacy arcade referenceSource.
      const useLegacyRef = methodId === "arcade-classic" && Boolean(referenceSource);
      const customModulesBlock = getCustomModulesPromptBlock();

      const artDir = blueprint.artDirection as
        | { summary?: string; materialNotes?: string }
        | undefined;
      const artDirectionBlock =
        artDir && (artDir.summary || artDir.materialNotes)
          ? [
              `ADK ART DIRECTOR VISUAL STYLING DIRECTIVE:`,
              artDir.summary ? `- Style Vision: ${String(artDir.summary).slice(0, 320)}` : "",
              artDir.materialNotes
                ? `- 3D PBR Material & Atmosphere Guidance: ${String(artDir.materialNotes).slice(0, 420)}`
                : "",
              `- Enforce cohesive livery accents matching ${blueprint.accentColor} (primary) and ${blueprint.secondaryColor} (secondary emissive/energy).`,
            ]
              .filter(Boolean)
              .join("\n")
          : "";

      // Strip any large base64 data URLs from blueprint JSON before sending to Gemini text build
      const compactBlueprint = {
        ...blueprint,
        decal: blueprint.decal
          ? {
              ...blueprint.decal,
              artworkIconUrl: undefined,
              artworkBannerUrl: undefined,
            }
          : undefined,
      };

      const prompt = [
        `Build an extremely high-quality, visually stunning, 60fps playable Three.js 3D game implementing this Game3DBlueprint:`,
        JSON.stringify(compactBlueprint, null, 2),
        artDirectionBlock,
        methodRecipe ? methodRecipe : "",
        customModulesBlock ? customModulesBlock : "",
        useLegacyRef
          ? `Here is a reference flagship game in a similar genre for architectural quality & API usage (build a genuinely bespoke, original 3D world and mechanics tailored to the blueprint above — do NOT merely rename variables):\n\n${String(referenceSource).slice(0, 9000)}`
          : "",
        `Follow the 6-Pillar World-Taste architecture (shaders, GPU VFX, postFx, Anime.js motion, procedural audio soundscapes, and physics rigs). Ensure the hero, enemies, landmarks, camera perspective, and mechanics authentically fulfill the blueprint's heroSpec, worldSpec, and signatureMechanic.`,
        `Output ONLY raw JavaScript defining function createGame(ctx) { ... } with no markdown fences and no explanation.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      let response;
      try {
        response = await ai.models.generateContent({
          model: COMPOSER_MODEL,
          contents: prompt,
          config: {
            systemInstruction: `You are Stage 2 Principal Three.js + Anime.js World & Mechanics Composer.\n${STUDIO_SDK_REFERENCE}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });
      } catch {
        response = await ai.models.generateContent({
          model: DIRECTOR_MODEL,
          contents: prompt,
          config: {
            systemInstruction: `You are Stage 2 Principal Three.js + Anime.js World & Mechanics Composer.\n${STUDIO_SDK_REFERENCE}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });
      }

      const code = extractCleanJs(response.text || "");
      if (!code.includes("function createGame")) {
        throw new Error("Generated script did not define createGame(ctx)");
      }
      res.json({ source: code });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/build] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 3. Auto-repair if client 30-tick verification catches a syntax/runtime issue
  router.post("/repair", async (req, res) => {
    try {
      const { source, error, blueprint } = req.body || {};
      if (!source || !error) {
        res.status(400).json({ error: "Missing source or error for repair" });
        return;
      }

      const ai = createClient();
      const prompt = [
        `The following Three.js game failed verification with this exact error:`,
        `ERROR: ${String(error)}`,
        blueprint ? `BLUEPRINT TITLE: ${blueprint.title} (${blueprint.genre})` : "",
        `CURRENT CODE:`,
        String(source),
        `Fix the root cause cleanly while preserving all 3D visual richness and gameplay mechanics. Return ONLY the complete fixed JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: DIRECTOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction: `You are Stage 3 Principal Three.js Debugger fixing a generated game module.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const fixed = extractCleanJs(response.text || "");
      if (!fixed.includes("function createGame")) {
        throw new Error("Repaired script did not define createGame(ctx)");
      }
      res.json({ source: fixed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/repair] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 4. Live Tweak / Remix an active 3D game via natural language
  router.post("/tweak", async (req, res) => {
    try {
      const { source, instruction, blueprint } = req.body || {};
      if (!source || !instruction) {
        res.status(400).json({ error: "Missing source or tweak instruction" });
        return;
      }

      const ai = createClient();
      const customModulesBlock = getCustomModulesPromptBlock();
      const prompt = [
        `Apply the user's live remix request to this Three.js 3D game while keeping it 100% playable, visually cohesive, and bug-free:`,
        `USER REMIX REQUEST: ${String(instruction).slice(0, 400)}`,
        blueprint ? `GAME BLUEPRINT: ${JSON.stringify(blueprint)}` : "",
        customModulesBlock ? customModulesBlock : "",
        `CURRENT GAME SOURCE:`,
        String(source),
        `Return ONLY the complete updated JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      let response;
      try {
        response = await ai.models.generateContent({
          model: COMPOSER_MODEL,
          contents: prompt,
          config: {
            systemInstruction: `You are a principal Three.js + Anime.js gameplay & visual effects engineer applying a live creative remix to a 3D game.\n${STUDIO_SDK_REFERENCE}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });
      } catch {
        response = await ai.models.generateContent({
          model: DIRECTOR_MODEL,
          contents: prompt,
          config: {
            systemInstruction: `You are a principal Three.js + Anime.js gameplay & visual effects engineer applying a live creative remix to a 3D game.\n${STUDIO_SDK_REFERENCE}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });
      }

      const updated = extractCleanJs(response.text || "");
      if (!updated.includes("function createGame")) {
        throw new Error("Tweaked script did not define createGame(ctx)");
      }
      res.json({ source: updated });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/tweak] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 5. Google ADK Multi-Agent Art Direction + Nano Banana Artwork & Styling Pipeline
  router.post("/art-studio", async (req, res) => {
    try {
      const { concept, blueprint, stylePrompt, quality, generateBanner } = req.body || {};
      const apiKey = getApiKey();
      if (!apiKey) {
        res
          .status(500)
          .json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
        return;
      }

      const safeBlueprint =
        blueprint && typeof blueprint === "object"
          ? {
              ...blueprint,
              decal: undefined,
            }
          : {
              title: String(concept || "Arcade 3D").slice(0, 48),
              genre: "racer",
              lighting: "golden-dusk",
            };

      const resolvedQuality: NanoBananaQuality = quality === "hd" ? "hd" : "fast";
      const result = await runAdkArtDirectionStudio({
        apiKey,
        concept: typeof concept === "string" ? concept.slice(0, 320) : undefined,
        blueprint: safeBlueprint,
        stylePrompt: typeof stylePrompt === "string" ? stylePrompt.slice(0, 320) : undefined,
        quality: resolvedQuality,
        generateBanner: generateBanner !== false,
      });

      res.json(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/art-studio] error:", message);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
