import express, { type Router } from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  runAdkArtDirectionStudio,
  type NanoBananaQuality,
} from "./adkArtStudio";

const MODEL_ID = "gemini-4-hydrogen";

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
  * ctx.studio.worldCraft (StarKnightt 100% procedural world-generation engine — zero external assets, deterministic math):
    - createTerrainField({ size=150, segments=96, maxHeight=14, waterLevel=0, seed=1.42, style="island"|"jungle-trail"|"coastal-bay"|"skate-plaza", includeWater=true, waterHex="#0e7490" }): returns { group, terrainMesh, waterMesh, waterLevel, size, heightAt(x, z), update(dt, elapsed) }. ALWAYS snap trees, cabins, collectibles, and actors to terrain.heightAt(x, z)!
    - createAtmosphereController({ keyLight, hemiLight, rimLight, initialTimeOfDay=15.5, cycleSpeed=0.25, weather="clear"|"rain"|"mist"|"fireflies", particleCount=260 }): autonomous Day/Night sky lighting cycle + GPU-instanced weather particles! Returns { getTimeOfDay(), setTimeOfDay(h), getWeather(), setWeather(mode), setCycleSpeed(s), update(dt, focusPos?), dispose() }. ALWAYS call atmosphere.dispose() inside dispose()!
    - createProceduralRoad({ style="highway"|"coastal-boulevard"|"railway", width=14, length=220, segments=72, curveAmplitude=13, accentHex="#ef4444", includeLamps=true }): endless curved asphalt highway, coastal boulevard, or twin-rail countryside railway! Returns { group, width, length, curveX(z), elevationY(z), tangentAngle(z), update(scrollZ) }. Call road.update(scrollZ) every frame and snap player car/train + traffic + roadside landmarks using road.curveX(z), road.elevationY(z), and road.tangentAngle(z)!
    - createTacticalYard({ size=74, containerCount=12, accentHex="#ef4444", seed=7.13 }): procedural Sector-7 FPS shipping container arena with floodlight towers, balanced sightlines, AABB cover collisions, and enemy flank spawn points! Returns { group, boundsRadius, colliders, spawnPoints, resolveCollision(x, z, radius=0.75) => { x, z, hit }, hasLineOfSight(ax, az, bx, bz) => boolean }.
  * ctx.studio.behaviors (Reusable zero-GC 3D gameplay controllers covering FPS, driving, boats, skate, exploration & arcade):
    - createFpsController({ walkSpeed=11.5, sprintSpeed=17.5, turnSpeed=2.35, fireInterval=0.14, maxAmmo=24, reloadTime=1.05, boundsRadius=44 }): tactical first-person shooter controller returning { x, y, z, yaw, pitch, ammo, reloading, recoil, step(dt, { forward, turn, sprint, fire, reloadPressed, aimY }, groundY) => { x, y, z, yaw, pitch, speed, fired, reloaded, recoil, bobOffset, ammo }, reset(x, z, yaw) }
    - createVehicleController({ maxSpeed=44, boostSpeed=64, accel=34, brake=42, turnRate=2.3, boundsX=0, boundsZ=0 }): 4-wheel sports car driving & drift physics returning { x, y, z, heading, speed, driftFactor, boostEnergy, boosting, step(dt, { throttle, steer, drift, boost }, groundY) => { x, y, z, heading, speed, steerAngle, driftFactor, bodyRoll, bodyPitch, boosting, boostEnergy }, reset(x, z, heading) }
    - createBoatController({ maxSpeed=24, boostSpeed=35, accel=18, turnRate=1.85, boundsRadius=78 }): buoyant motorboat rudder + wave bobbing physics returning { x, y, z, heading, speed, step(dt, elapsed, { throttle, steer, boost }, waterLevel) => { x, y, z, heading, speed, pitch, roll, wakeStrength }, reset(x, z, heading) }
    - createExplorerController({ walkSpeed=11.5, sprintSpeed=19.5, turnSpeed=2.6, jumpSpeed=12.2, gravity=28, boundsRadius=64, minHeight=-0.15 }): terrain-following island/jungle explorer returning { x, y, z, yaw, speed, grounded, step(dt, { forward, strafe, sprint, jumpPressed }, heightAt) => { x, y, z, yaw, speed, grounded, bobOffset, jumped }, reset(x, z, yaw) }
    - createSkateController({ maxSpeed=26, pumpAccel=22, turnRate=2.35, ollieSpeed=12.6, gravity=28, boundsRadius=42 }): third-person skate physics with carving, ollie, kickflips, 360 spins, ramp launches, and rail grinding returning { x, y, z, heading, speed, grounded, grinding, step(dt, { steer, pump, olliePressed, trickHeld }, groundY, onRail) => { x, y, z, heading, speed, grounded, grinding, flipAngle, spinAngle, ollied, landedScore, trickLabel }, launch(boostVy, boostSpeed), reset(x, z, heading) }
    - createPlatformerBody({ gravity=32, jumpSpeed=14.5, maxJumps=2, coyoteTime=0.14, jumpBuffer=0.14 }): returns { vy, grounded, jumpsLeft, step(dt, groundY, currentY, jumpPressed, jumpHeld) => { y, jumped, landed }, reset() }
    - createTopDownMotor({ maxSpeed=18, accel=58, drag=12, dashSpeed=36, dashDuration=0.18, dashCooldown=1.4 }): returns { vx, vz, dashTimer, dashCooldown, step(dt, inputX, inputZ, dashPressed) => { dx, dz, speed, heading, dashed }, reset() }
    - createTurretBrain({ range=42, fireInterval=1.1, projectileSpeed=38 }): predictive lead-aiming enemy brain returning { update(dt, origin, target, targetVel) => { shouldFire, aimDir, distance }, reset() }
    - createHomingChaser({ maxSpeed=13, turnRate=4.2, orbitRadius=0 }): smooth steering chaser returning { step(dt, pos, target) => { dx, dz, heading, distance }, reset() }
    - createWaveDirector({ baseSpawnInterval=1.6, waveDuration=22, bossEvery=3 }): automatic pacing & boss-wave director returning { wave, elapsed, update(dt) => { shouldSpawn, waveChanged, isBossWave, wave, difficulty }, reset() }
    - createWorldTasteRig({ radius=96, accentHex, silhouetteCount=14, includeHorizonRing=true }): StarKnightt world-taste spatial framing rig — distant horizon monoliths, geological ridges, and glowing framing arcs.
  * ctx.studio.createContactShadow(radius): Returns soft grounded shadow Mesh to attach under floating/ground actors.
  * ctx.studio.hitStop(seconds=0.055): Triggers a crisp AAA micro hit-stop freeze on heavy collisions, boss hits, or explosions!
  * ctx.studio.particles:
    - burst(positionVec3, colorHex, count=14, speed=8)
    - ring(positionVec3, colorHex, maxScale=4)
    - update(dt)  // MUST be called inside your update(dt) loop!
  * ctx.studio.audio:
    - play(name): "jump" | "shoot" | "hit" | "coin" | "boost" | "explosion" | "shield" | "dash" | "win" | "gameover"
  * ctx.studio.cameraRig:
    - follow(targetPosVec3, offsetVec3, lookAheadVec3, dt, smooth=6, bankAngle=0)
    - orbitAttract(centerVec3, radius, height, speed, elapsed)
    - shake(intensity)
    - setFov(targetFov, dt)
    - getCameraMode(): "follow" | "wide" | "cinematic"
- ctx.hud:
  * ctx.hud.setScore(n), addScore(delta), setLives(n), setWave(n), setCombo(n), setSpeed(n), setEnergy(pct0to100), toast(message), gameOver(reason)
- ctx.sdk:
  * ctx.sdk.levelComplete(level), saveData(key, value), loadData(key)

INPUT OBJECT passed into update(dt, input, mode):
- input.left, input.right, input.up, input.down (WASD + Arrow keys + Mobile Touch-Drag!)
- input.action (Space / Z / Left-Click / Mobile Action Button), input.actionPressed
- input.special (Shift / X / E / Right-Click / Mobile Boost Button), input.specialPressed
- input.pointerX (-1 to 1), input.pointerY (-1 to 1)
- mode: "attract" | "playing" | "gameover"
  * CRITICAL: When mode === "attract", animate the living 3D world beautifully and run an AI autopilot / scenic camera orbit so the very first frame looks cinematic!
  * When mode === "playing", obey player input responsively with tight, satisfying 60fps game feel!

STARKNIGHTT WORLD-TASTE & SYSTEM-BY-SYSTEM BUILD CONSTITUTION:
1. BUILD LAYER-BY-LAYER (6 Clean Systems in every game):
   (1) Sky & Atmosphere (ctx.studio.setupLighting + optional worldCraft.createAtmosphereController with calibrated time-of-day & dynamic weather),
   (2) Ground / Terrain / Endless Road / Tactical Cover Yard (worldCraft.createTerrainField, createProceduralRoad, or createTacticalYard),
   (3) Environmental Landmarks & Horizon Framing (palms, Art Deco skyline, lighthouses, waterfalls, cabins, tunnels, or createWorldTasteRig so NO world ever sits in an empty void),
   (4) Articulated Hero / Vehicle / First-Person Weapon Rig (composite 8-12 part prefab or bespoke PBR Group — ZERO bare single boxes/spheres),
   (5) Intelligent Enemies / Traffic / Objectives & Clean Collisions (cover occlusion, near-miss scoring, wave escalation, drift combos, or trick chains),
   (6) Camera Rig, Instanced Particles, Hit-Stop & Web Audio feedback.
2. CALIBRATED LIGHTING & SELECTIVE HDR BLOOM: Pair warm directional key sun with cool hemisphere/rim separation and horizon-matched FogExp2. Reserve studio.materials.emissive(hex, 1.6..2.6) strictly for headlights, taillights, muzzle flashes, visors, neon strips, and beacons.
3. ZERO GARBAGE COLLECTION IN update(dt): Pre-allocate reusable Vector3 / Object3D helpers outside update(dt). Always clamp dt (const step = Math.min(dt, 0.05)) and call ctx.studio.particles.update(step).
4. FIRST-PERSON SHOOTERS (FPS): Position ctx.camera directly at eye height (y + 1.65 + bobOffset), set camera.rotation.order = "YXZ", camera.rotation.y = yaw, camera.rotation.x = pitch + recoil * 0.06, and attach/position createFpsWeaponRig in camera-local space (e.g. offset (0.28, -0.26, -0.52 + recoil * 0.14)) with glowing center-screen reticle dot in 3D space! Use yard.resolveCollision and yard.hasLineOfSight for real cover combat.
5. ENDLESS HIGHWAY / CITY DRIVING / RAIL: Use worldCraft.createProceduralRoad or createTerrainField, spin vehicle wheels, tilt chassis with bodyRoll & bodyPitch, emit drift sparks, add oncoming traffic/barricades, and project volumetric headlight cones at dusk/night!
6. ZERO BROWSER GLOBALS: NEVER use window, document, fetch, import, export, or external asset URLs. 100% pure procedural Three.js code defining function createGame(ctx). Always return { update, reset, continueRun, dispose }. Keep code clean, bug-free, and between 280 and 520 lines.
`;

type WorldCraftMethodId =
  | "fps-tactical"
  | "highway-drive"
  | "coastal-drive"
  | "boat-bay"
  | "rail-train"
  | "island-jungle"
  | "skate-park"
  | "arcade-classic";

function detectWorldCraftMethod(text: string, genre: string): WorldCraftMethodId {
  const s = text.toLowerCase();
  if (
    /\b(fps|first[- ]?person|ironhold|tactical shooter|sniper|rifle|gun|swat|soldier|container yard|call of duty|counter[- ]?strike|doom|zombie shooter)\b/.test(
      s
    )
  ) {
    return "fps-tactical";
  }
  if (
    /\b(nightdrive|night drive|midnight highway|highway|freeway|autobahn|endless driv|synthwave drive|outrun|traffic racer|road trip)\b/.test(
      s
    )
  ) {
    return "highway-drive";
  }
  if (
    /\b(ocean drive|miami|boulevard|city driv|open[- ]?world car|supercar|sports car|car driv|driving|street drift|rally|offroad|cruis)\b/.test(
      s
    )
  ) {
    return "coastal-drive";
  }
  if (
    /\b(boat|bay[- ]?ride|motorboat|yacht|harbor|harbour|regatta|watercraft|jet ?ski|sail|pirate ship|ocean explorer)\b/.test(
      s
    )
  ) {
    return "boat-bay";
  }
  if (
    /\b(train|golden[- ]?line|locomotive|railway|railroad|express train|steam engine|subway|tram)\b/.test(
      s
    )
  ) {
    return "rail-train";
  }
  if (
    /\b(skate|skateboard|ollie|kickflip|halfpipe|quarter[- ]?pipe|grind rail|bmx|snowboard)\b/.test(
      s
    )
  ) {
    return "skate-park";
  }
  if (
    /\b(island|jungle|rainforest|waterfall|lighthouse|fishing village|hiking|trail|expedition|safari|open[- ]?world explor)\b/.test(
      s
    )
  ) {
    return "island-jungle";
  }
  if (genre === "shooter" && /\b(shoot|gun|combat|arena)\b/.test(s)) {
    return "fps-tactical";
  }
  return "arcade-classic";
}

const WORLD_CRAFT_METHOD_RECIPES: Record<WorldCraftMethodId, string> = {
  "fps-tactical": `
MANDATORY BUILD METHOD — FIRST-PERSON TACTICAL SHOOTER (Operation Ironhold Architecture):
- Build a true FIRST-PERSON SHOOTER (NOT a top-down or spaceship game!).
- World: Call ctx.studio.worldCraft.createTacticalYard({ size: 76, containerCount: 12, accentHex: blueprint.accentColor }) for shipping-container cover, floodlight towers, AABB collision resolution (yard.resolveCollision), and line-of-sight checks (yard.hasLineOfSight).
- Atmosphere: Optionally pair with createAtmosphereController({ cycleSpeed: 0.08, weather: "mist" or "rain" }).
- Controls & Viewmodel: Use ctx.studio.behaviors.createFpsController({ walkSpeed: 12, sprintSpeed: 18, fireInterval: 0.13, maxAmmo: 24 }). In playing mode, position ctx.camera directly at (fps.x, 1.7 + bobOffset, fps.z) with camera.rotation.order = "YXZ", camera.rotation.y = fps.yaw, camera.rotation.x = fps.pitch + recoil * 0.06.
- Attach ctx.studio.prefabs.createFpsWeaponRig(...) as a child of a weaponGroup synced to camera position/quaternion (or added to camera and camera added to scene!) at local offset (0.28, -0.25, -0.52 + recoil * 0.14) with an emissive muzzle flash toggled on fired frames and a tiny floating 3D holographic crosshair ring at (0, 0, -1.6) in front of camera.
- Enemies: Spawn flanking squads of ctx.studio.prefabs.createTacticalTrooper(...) from yard.spawnPoints using createWaveDirector. Move them with yard.resolveCollision, check yard.hasLineOfSight before they fire visible glowing tracer bolts at the player, and reward headshots/combos with hitStop, cameraRig.shake, particle bursts, and reload feedback via hud.setEnergy(ammo / maxAmmo * 100) and hud.toast("RELOADING...").
- Attract Mode: Orbit smoothly above the floodlit container yard while troopers patrol.`,

  "highway-drive": `
MANDATORY BUILD METHOD — ENDLESS NIGHT / HIGHWAY DRIVING (Nightdrive Architecture):
- Build an atmospheric endless highway driving game with real road curvature & rolling elevation!
- Road: Call ctx.studio.worldCraft.createProceduralRoad({ style: "highway", width: 15, length: 220, curveAmplitude: 14, accentHex: blueprint.accentColor, includeLamps: true }). Advance scrollZ -= car.speed * dt each frame and call road.update(scrollZ).
- Atmosphere: Call ctx.studio.worldCraft.createAtmosphereController({ initialTimeOfDay: 20.5, cycleSpeed: 0.22, weather: "rain" or "clear" }) for cinematic dusk-to-midnight skies and weather.
- Hero Vehicle: Build ctx.studio.prefabs.createSportsCar(...) driven with smooth lateral lane/steering control + nitro boost + drift bodyRoll/bodyPitch. Attach two translucent volumetric headlight beam cones pointing forward (-Z) into the fog! Spin each wheel cleanly around its own axle via wheels.children.forEach(w => { w.rotation.x -= speed * dt; }).
- Roadside Scenery & Traffic: Recycle roadside pine trees / rocky ridge monoliths along road.curveX(z) ± (road.width * 0.7 + offset) and spawn oncoming/same-direction traffic cars snapped to road.curveX(tz) + laneOffset and road.elevationY(tz). Award near-miss drift bonuses, speed telemetry (hud.setSpeed), and combo multipliers!`,

  "coastal-drive": `
MANDATORY BUILD METHOD — OPEN-WORLD COASTAL / CITY DRIVING (Ocean Drive Architecture):
- Build a golden-hour coastal boulevard driving & drifting sandbox!
- World: Combine ctx.studio.worldCraft.createProceduralRoad({ style: "coastal-boulevard", width: 16, length: 220, curveAmplitude: 9 }) OR createTerrainField({ style: "coastal-bay", size: 160, includeWater: true }) with glowing beachfront Art Deco towers (createArtDecoTower) on the inland side, curved tropical palms (createPalmTree), and shimmering ocean waves on the coastal side!
- Atmosphere: Use createAtmosphereController({ initialTimeOfDay: 6.8 or 17.2, cycleSpeed: 0.14, weather: "clear" }) for vivid golden sunrise/sunset reflections.
- Hero Vehicle: Use ctx.studio.prefabs.createSportsCar(...) + ctx.studio.behaviors.createVehicleController({ maxSpeed: 46, boostSpeed: 68 }). Support power-slide drifting (Action/Special), nitro bursts, wheel spin, chassis bodyRoll/bodyPitch, drift spark particles, glowing boulevard checkpoint arches (createEnergyGate), and cruising traffic to weave past!`,

  "boat-bay": `
MANDATORY BUILD METHOD — SEASIDE MOTORBOAT & ISLAND BAY (Bay Ride Architecture):
- Build an atmospheric coastal watercraft exploration & regatta game!
- World: Call ctx.studio.worldCraft.createTerrainField({ style: "island", size: 170, maxHeight: 14, waterLevel: 0, includeWater: true, waterHex: "#0284c7" }). Place a rotating summit lighthouse (createLighthouse), seaside fishing cabins (createCoastalCabin), wooden pier, waterfall cove, and palms snapped to terrain.heightAt(x, z).
- Atmosphere: Call createAtmosphereController({ initialTimeOfDay: 16.4, cycleSpeed: 0.18, weather: "clear" or "mist" }) for late-summer afternoon-to-dusk reflections.
- Hero Watercraft: Build ctx.studio.prefabs.createMotorboat(...) driven by ctx.studio.behaviors.createBoatController({ maxSpeed: 26, boostSpeed: 38, boundsRadius: 76 }). Prevent grounding on dry land (bounce gently off terrain.heightAt(x, z) > 0.15). Animate pitch/roll wave bobbing, spin the "prop" child, emit foamy white wake particles behind the stern, and place glowing harbor buoy slalom gates & floating treasure beacons across the bay!`,

  "rail-train": `
MANDATORY BUILD METHOD — CINEMATIC COUNTRYSIDE STEAM TRAIN RIDE (Golden Line Architecture):
- Build an atmospheric endless rail journey running from golden hour into starry dusk!
- Track: Call ctx.studio.worldCraft.createProceduralRoad({ style: "railway", width: 8.5, length: 220, curveAmplitude: 12, includeLamps: true }). Scroll endlessly with scrollZ -= trainSpeed * dt and call road.update(scrollZ).
- Atmosphere: Call createAtmosphereController({ initialTimeOfDay: 17.0, cycleSpeed: 0.16, weather: "fireflies" or "mist" }) so golden sunset transitions into twilight while the locomotive's brass headlamp & warm cab windows glow!
- Hero Locomotive: Build ctx.studio.prefabs.createSteamTrain(...) plus 1-2 trailing passenger coaches aligned to road.curveX(z), road.elevationY(z), and road.tangentAngle(z). Spin "wheels" and puff rising white steam particles from the "stack".
- Gameplay: Let players shift between parallel express rails / lean through bends, regulate steam pressure throttle (Up/Down), trigger Steam Whistle Overdrive (Action/Special) to blast through fallen timber barricades, pass stone tunnel arches & countryside pine forests, and collect glowing signal rings at rural stations!`,

  "island-jungle": `
MANDATORY BUILD METHOD — PROCEDURAL OPEN-WORLD ISLAND / JUNGLE TRAIL (Island & Jungle-Trail Architecture):
- Build a 100% procedural explorable tropical island or first-person jungle expedition!
- Terrain: Call ctx.studio.worldCraft.createTerrainField({ style: "island" or "jungle-trail", size: 150, maxHeight: 15, waterLevel: 0, includeWater: true }). Snap EVERY palm (createPalmTree), waterfall (createWaterfall), cabin (createCoastalCabin), temple pillar (createTemplePillar), and lighthouse (createLighthouse) cleanly to terrain.heightAt(x, z).
- Atmosphere: Call createAtmosphereController({ initialTimeOfDay: 15.5, cycleSpeed: 0.22, weather: "fireflies" or "rain" }). Let Special button cycle weather live (Clear -> Rain Squall -> Fireflies -> Mist) + sprint boost!
- Controller: Use ctx.studio.behaviors.createExplorerController({ walkSpeed: 12, sprintSpeed: 20, jumpSpeed: 13 }) with terrain height following, tall golden guiding light beacons over collectible shrines/totems, and patrolling wildlife/storm hazards.`,

  "skate-park": `
MANDATORY BUILD METHOD — GOLDEN-HOUR 3D SKATE PARK (Skate-Park Architecture):
- Build a painterly golden-hour coastal concrete skate plaza!
- World: Call ctx.studio.worldCraft.createTerrainField({ style: "skate-plaza", size: 136, waterLevel: -1.6, includeWater: true }) plus a wide concrete plaza deck (textures.stoneTile), 4-6 sculpted launch ramps (createSkateRamp), 4 steel grind rails (createGrindRail), surrounding palms (createPalmTree), and a distant bay lighthouse.
- Hero & Physics: Use ctx.studio.prefabs.createSkateboardRider(...) + ctx.studio.behaviors.createSkateController({ maxSpeed: 28, ollieSpeed: 13.5, boundsRadius: 38 }). Support carving, pump acceleration, ramp air launches (skate.launch), rail grinding with spark bursts, mid-air kickflips (rotate board.rotation.z = state.flipAngle) + 360 spins, and floating golden trick rings!`,

  "arcade-classic": ``,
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
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            "You are the lead 3D art & game director at Player One, an elite artisanal Three.js studio. Return only valid JSON matching the schema with vivid 3D visual details, layered silhouette depth, and concrete gameplay rules.",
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

      // When a specialized StarKnightt World-Craft method matches (FPS, highway/city driving,
      // boat, train, island/jungle, skate), build natively from the method recipe WITHOUT
      // anchoring to a mismatched legacy arcade referenceSource!
      const useLegacyRef = methodId === "arcade-classic" && Boolean(referenceSource);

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
        useLegacyRef
          ? `Here is a reference flagship game in a similar genre for architectural quality & API usage (build a genuinely bespoke, original 3D world and mechanics tailored to the blueprint above — do NOT merely rename variables):\n\n${String(referenceSource).slice(0, 9000)}`
          : "",
        `Follow the 6-layer World-Taste System-by-System architecture. Ensure the hero, enemies, landmarks, camera perspective, and mechanics authentically fulfill the blueprint's heroSpec, worldSpec, and signatureMechanic.`,
        `Output ONLY raw JavaScript defining function createGame(ctx) { ... } with no markdown fences and no explanation.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js graphics and gameplay engineer.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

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
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js debugger fixing a generated game module.\n${STUDIO_SDK_REFERENCE}`,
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
      const prompt = [
        `Apply the user's live remix request to this Three.js 3D game while keeping it 100% playable, visually cohesive, and bug-free:`,
        `USER REMIX REQUEST: ${String(instruction).slice(0, 400)}`,
        blueprint ? `GAME BLUEPRINT: ${JSON.stringify(blueprint)}` : "",
        `CURRENT GAME SOURCE:`,
        String(source),
        `Return ONLY the complete updated JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js gameplay & visual effects engineer applying a live creative remix to a 3D game.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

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
