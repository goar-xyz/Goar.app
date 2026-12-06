export type GameEngineMode = "3d" | "2d";

export interface CdnLibraryEntry {
  id: string;
  name: string;
  category: "3d-render" | "3d-physics" | "2d-engine" | "2d-physics" | "animation" | "procedural" | "fx";
  engine: "3d" | "2d" | "both";
  version: string;
  esmUrl?: string;
  umdUrl?: string;
  importMapEntries?: Record<string, string>;
  usageHint: string;
  bestFor: string;
}

export const CDN_LIBRARY_CATALOG: CdnLibraryEntry[] = [
  {
    id: "three",
    name: "Three.js r186 + Addons",
    category: "3d-render",
    engine: "3d",
    version: "0.186.0",
    esmUrl: "https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js",
    importMapEntries: {
      three: "https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/",
    },
    usageHint:
      'import * as THREE from "three"; import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"; import { RenderPass } from "three/addons/postprocessing/RenderPass.js"; import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"; import { OutputPass } from "three/addons/postprocessing/OutputPass.js"; import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";',
    bestFor: "Flagship 3D worlds, custom GLSL shaders, PBR lighting, HDR bloom, vehicles, FPS, open islands",
  },
  {
    id: "cannon-es",
    name: "Cannon-es 3D Physics",
    category: "3d-physics",
    engine: "3d",
    version: "0.20.0",
    esmUrl: "https://esm.sh/cannon-es@0.20.0",
    importMapEntries: {
      "cannon-es": "https://esm.sh/cannon-es@0.20.0",
    },
    usageHint: 'import * as CANNON from "cannon-es";',
    bestFor: "Real 3D rigid-body physics, suspension cars, marble coasters, destructible blocks, sports",
  },
  {
    id: "phaser",
    name: "Phaser 3.87",
    category: "2d-engine",
    engine: "2d",
    version: "3.87.0",
    umdUrl: "https://cdn.jsdelivr.net/npm/phaser@3.87.0/dist/phaser.min.js",
    usageHint:
      '<script src="https://cdn.jsdelivr.net/npm/phaser@3.87.0/dist/phaser.min.js"></script> // global Phaser.Game with Arcade or Matter physics, graphics.generateTexture(), particle emitters, camera shake',
    bestFor: "Flagship 2D platformers, roguelikes, metroidvanias, top-down shooters, RPGs, arcade games",
  },
  {
    id: "pixi.js",
    name: "PixiJS 8 WebGL 2D",
    category: "2d-engine",
    engine: "2d",
    version: "8.6.6",
    esmUrl: "https://esm.sh/pixi.js@8.6.6",
    importMapEntries: {
      "pixi.js": "https://esm.sh/pixi.js@8.6.6",
    },
    usageHint: 'import * as PIXI from "pixi.js"; const app = new PIXI.Application(); await app.init({ resizeTo: window, antialias: true });',
    bestFor: "Ultra-crisp 2D neon/vector action games, bullet hells, shader-rich 2D visuals, thousands of particles",
  },
  {
    id: "matter-js",
    name: "Matter.js 2D Physics",
    category: "2d-physics",
    engine: "2d",
    version: "0.20.0",
    esmUrl: "https://esm.sh/matter-js@0.20.0",
    importMapEntries: {
      "matter-js": "https://esm.sh/matter-js@0.20.0",
    },
    usageHint: 'import Matter from "matter-js";',
    bestFor: "2D physics vehicles, hill climbers, slingshots, pinball, ragdolls, destructible bridges",
  },
  {
    id: "simplex-noise",
    name: "Simplex Noise 4",
    category: "procedural",
    engine: "both",
    version: "4.0.3",
    esmUrl: "https://esm.sh/simplex-noise@4.0.3",
    importMapEntries: {
      "simplex-noise": "https://esm.sh/simplex-noise@4.0.3",
    },
    usageHint: 'import { createNoise2D, createNoise3D } from "simplex-noise";',
    bestFor: "Procedural terrain heightfields, islands, caves, organic clouds, waves, and biomes",
  },
  {
    id: "gsap",
    name: "GSAP 3 Motion",
    category: "animation",
    engine: "both",
    version: "3.12.7",
    esmUrl: "https://esm.sh/gsap@3.12.7",
    importMapEntries: {
      gsap: "https://esm.sh/gsap@3.12.7",
    },
    usageHint: 'import gsap from "gsap";',
    bestFor: "Elastic camera punches, boss intros, smooth UI/object timelines, impact squash-and-stretch",
  },
  {
    id: "animejs",
    name: "Anime.js v4",
    category: "animation",
    engine: "both",
    version: "4.0.0",
    esmUrl: "https://esm.sh/animejs@4.0.0",
    importMapEntries: {
      animejs: "https://esm.sh/animejs@4.0.0",
    },
    usageHint: 'import { animate, createSpring } from "animejs";',
    bestFor: "Spring-driven HUD/world animation, staggered reveals, bouncy micro-interactions",
  },
  {
    id: "canvas-confetti",
    name: "Canvas Confetti",
    category: "fx",
    engine: "both",
    version: "1.9.3",
    esmUrl: "https://esm.sh/canvas-confetti@1.9.3",
    importMapEntries: {
      "canvas-confetti": "https://esm.sh/canvas-confetti@1.9.3",
    },
    usageHint: 'import confetti from "canvas-confetti";',
    bestFor: "High-score celebrations, boss victories, finish-line bursts",
  },
];

export const DEFAULT_IMPORT_MAP: Record<string, string> = CDN_LIBRARY_CATALOG.reduce(
  (acc, lib) => {
    if (lib.importMapEntries) {
      Object.assign(acc, lib.importMapEntries);
    }
    return acc;
  },
  {} as Record<string, string>
);

const htmlFetchCache = new Map<string, string>();

/**
 * Returns true if the game source is a full standalone HTML5 / CDN ES-Module document
 * (inline or url-backed via `url:/games/...`) rather than a legacy `function createGame(ctx)` module.
 */
export function isHtmlGameSource(source: string | undefined | null): boolean {
  if (!source || typeof source !== "string") return false;
  const trimmed = source.trimStart();
  return (
    trimmed.startsWith("url:") ||
    /^<!doctype\s+html/i.test(trimmed) ||
    /^<html[\s>]/i.test(trimmed) ||
    (trimmed.includes("<canvas") && trimmed.includes("<script")) ||
    (trimmed.includes("<script") && trimmed.includes("</script>"))
  );
}

/**
 * Resolves a `url:/...` standalone HTML5 game reference into its raw HTML document
 * with an in-memory cache so switching between flagship games is instant.
 */
export async function resolveHtmlGameSource(source: string): Promise<string> {
  const trimmed = (source || "").trim();
  if (!trimmed.startsWith("url:")) {
    return source;
  }
  const url = trimmed.slice(4).trim();
  const cached = htmlFetchCache.get(url);
  if (cached) return cached;

  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) {
    throw new Error(`Failed to load flagship game engine (${url}): HTTP ${res.status}`);
  }
  const html = await res.text();
  htmlFetchCache.set(url, html);
  return html;
}

/**
 * Bakes a game's `PLAYER_ONE_CONFIG` JSON object directly into `<head>` so
 * standalone downloaded HTML files retain their exact biome, physics, and palette profile.
 */
export function bakeConfigIntoHtml(
  rawHtml: string,
  gameConfig?: Record<string, unknown>
): string {
  if (!gameConfig || Object.keys(gameConfig).length === 0) {
    return rawHtml;
  }
  const safeCfg = JSON.stringify(gameConfig).replace(/</g, "\\u003c");
  const configTag = `<script data-p1-config="1">window.PLAYER_ONE_CONFIG = ${safeCfg};</script>`;
  const cleaned = rawHtml.replace(/<script data-p1-config="1">[\s\S]*?<\/script>/gi, "");
  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head[^>]*>/i, (match) => `${match}\n${configTag}\n`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html[^>]*>/i, (match) => `${match}\n<head>\n${configTag}\n</head>\n`);
  }
  return `<!DOCTYPE html><html><head>${configTag}</head><body>${cleaned}</body></html>`;
}

/**
 * Static pre-flight sanity check for generated CDN HTML5 games before mounting.
 */
export function verifyHtmlGameSource(source: string): { ok: true } | { ok: false; error: string } {
  const trimmed = (source || "").trim();
  if (trimmed.startsWith("url:") && trimmed.length > 8) {
    return { ok: true };
  }
  if (trimmed.length < 220) {
    return { ok: false, error: "Generated HTML5 game source is too short or incomplete." };
  }
  if (!/<script\b/i.test(trimmed) || !/<\/script>/i.test(trimmed)) {
    return { ok: false, error: "Generated HTML5 game is missing a complete <script> block." };
  }
  if (!/PlayerOne/i.test(trimmed)) {
    return {
      ok: false,
      error: "Generated game must integrate window.PlayerOne host lifecycle hooks (onPlay / setScore / gameOver).",
    };
  }
  return { ok: true };
}

/**
 * Builds the curated CDN Library & Architecture prompt reference for the AI Coding Agent.
 */
export function buildCdnAgentPromptReference(): string {
  const catalogLines = CDN_LIBRARY_CATALOG.map(
    (lib) =>
      `- **${lib.name}** (${lib.engine.toUpperCase()} · ${lib.category}): ${lib.bestFor}\n  Import: ${lib.usageHint}`
  ).join("\n");

  return `
PLAYER ONE FLAGSHIP CUSTOM GAME RUNTIME (FULL HTML5 + JS CDN LIBRARIES · THREE.JS r186):
You are an elite, award-winning indie & AAA web game engineer (Three.js r186, GLSL shaders, Phaser 3, PixiJS, Matter.js, Cannon-es, Canvas2D, Web Audio).
You MUST output a COMPLETE, SELF-CONTAINED, SINGLE-FILE HTML5 game (\`<!DOCTYPE html>...</html>\`) that runs at a locked 60 FPS on both mobile phones and desktop browsers.

VERIFIED JS CDN LIBRARIES AVAILABLE (Use the best combination for the requested 3D or 2D game!):
An \`<script type="importmap">\` mapping these packages is auto-provided (and you should ALSO include the exact \`<script type="importmap">\` block in your \`<head>\` so the file also works standalone when downloaded!):
${catalogLines}

You may also combine these with custom GLSL shaders (\`ShaderMaterial\`), procedural high-res Canvas PBR textures / 2D pixel or vector sprite sheets generated in code via offscreen canvas, \`window.PLAYER_ONE_ASSETS\` (if needed), and procedural Web Audio API soundscapes & SFX.

MANDATORY \`window.PlayerOne\` HOST BRIDGE CONTRACT:
The host automatically injects \`window.PlayerOne\` before your scripts execute. You MUST wire your game cleanly to it:
1. \`PlayerOne.ready()\` — call as soon as your world/scene is initialized and rendering its live animated attract preview!
2. \`PlayerOne.onPlay(() => { ... })\` — called when the user taps "Play Now" or "Play Again" on the host HUD. Start/restart a fresh run immediately!
3. \`PlayerOne.onPause((isPaused) => { ... })\` — pause/resume simulation & audio cleanly.
4. \`PlayerOne.onMute((isMuted) => { ... })\` — mute/unmute all Web Audio sound effects & music.
5. \`PlayerOne.onRestart(() => { ... })\` — immediately reset and begin a fresh run.
6. Live HUD telemetry calls during gameplay:
   - \`PlayerOne.setScore(n)\` (integer score)
   - \`PlayerOne.setLives(n)\`
   - \`PlayerOne.setWave(n)\`
   - \`PlayerOne.setCombo(n)\`
   - \`PlayerOne.setSpeed(n)\` (optional number or null)
   - \`PlayerOne.setEnergy(pct)\` (0..100)
   - \`PlayerOne.toast(message)\` (short dramatic event banner, e.g. "BOSS WAVE!", "PERFECT DRIFT!")
   - \`PlayerOne.gameOver(reason)\` (triggers the host's clean Run Complete modal)
7. Check \`PlayerOne.isPlaying()\` (boolean):
   - While \`!PlayerOne.isPlaying()\` (Attract Mode), DO NOT show a blocking "Click to Start" overlay of your own! Instead, render your breathtaking living 3D or 2D game world in live cinematic attract/autopilot mode right behind the host's clean cover card!
   - When \`PlayerOne.onPlay\` fires, transition smoothly into responsive player control immediately!
   - NEVER render duplicate score bars, pause buttons, or game-over popups that fight the host HUD — let \`PlayerOne.setScore / setLives / gameOver\` drive the host HUD cleanly (you may draw diegetic in-world elements like health bars over enemies, floating damage numbers, speed lines, crosshairs, or reticles inside the canvas!).

MANDATORY \`window.GoarSDK\` PLAYER IDENTITY & CLOUD SAVE CONTRACT (FIREBASE-BACKED):
The host also automatically injects \`window.GoarSDK\` (mirrored on \`window.PlayerOne\`) so EVERY game remembers the player's \`@goartag\` and persists gameplay across sessions and devices:
1. \`const player = GoarSDK.getPlayer()\` -> \`{ signedIn, uid, goarTag, displayName, avatarColor }\`. Optionally show their \`@\${player.goarTag}\` cleanly on diegetic in-world elements (e.g. hull decal, cockpit tag, or local leaderboard).
2. \`const save = GoarSDK.loadSave()\` -> \`{ bestScore, lastScore, bestWave, playsCount, achievements, data }\` (where \`save.data\` is your game's persisted custom JSON object: unlocked levels, coins, upgrades, checkpoints, skins).
3. \`GoarSDK.saveProgress({ level, coins, upgrades, checkpoint, ... })\` -> merges and syncs your custom JSON state directly to Firestore under the player's GoarTag (safe to call on wave clear, shop upgrade, checkpoint, or game over).
4. \`GoarSDK.unlockAchievement(id, title)\` -> unlocks a persistent cloud achievement badge and triggers a celebratory toast.
5. \`GoarSDK.onPlayerChange((player) => { ... })\` and \`GoarSDK.onSaveUpdate((save) => { ... })\` -> react cleanly if the player signs in mid-session.
6. \`GoarSDK.requestSignIn()\` -> optional helper if your game offers an in-world "Sign in with GoarTag" prompt.

REAL-TIME PvP MULTIPLAYER CONTRACT (\`window.GoarSDK.pvp\`):
When the player joins a live PvP match on goar.app, \`window.GoarSDK.pvp\` connects the game to real opponents in real time:
1. \`const pvp = GoarSDK.pvp.getMatch()\` -> \`{ active, matchId, roomCode, mode, status, isHost, myUid, endsAtMs, players: [{ uid, goarTag, displayName, avatarColor, alive, score, lives, hp, kills, deaths, state }] }\`.
2. \`GoarSDK.pvp.onMatchUpdate((pvp) => { ... })\` -> fires live whenever rivals move, shoot, score, take damage, or respawn. Render rival avatars using \`p.state\` (\`x, y, z, rotY\`) with their \`@\${p.goarTag}\` and \`p.avatarColor\`.
3. \`GoarSDK.pvp.sendState({ x, y, z, rotY, vx, vz, hp, action })\` -> broadcasts your real-time transform/state to opponents (auto-throttled safely by the bridge).
4. \`GoarSDK.pvp.sendAction("hit" | "ko" | "shoot" | "pickup" | "emote", targetUid, damage, payload)\` -> sends instant combat hit/KO/projectile events to rivals.
5. \`GoarSDK.pvp.onAction((act) => { ... })\` -> reacts immediately when an opponent hits you (\`act.targetUid === myUid\`) or fires a weapon.
6. \`GoarSDK.pvp.reportStats({ score, hp, lives, kills, deaths, alive })\` -> keeps the live VS battle bar and scoreboard synced.
If \`!GoarSDK.pvp.isActive()\`, fall back cleanly to solo / sparring bot mode so the game is always instantly playable!

CONTROLS (MOBILE + DESKTOP FIRST-CLASS):
- Support full keyboard controls (\`WASD\` / \`ArrowKeys\` / \`Space\` / \`Shift\` / mouse aim & click).
- ALSO support direct touch/pointer controls on the canvas (drag-to-steer/aim, tap/hold) AND standard \`keydown\`/\`keyup\` events for \`ArrowUp\`, \`ArrowDown\`, \`ArrowLeft\`, \`ArrowRight\`, \`Space\`, \`ShiftLeft\` (the host's mobile arcade controls dispatch those exact KeyboardEvents into your window!).
- Set \`html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #07070b; touch-action: none; user-select: none; }\` and resize canvas cleanly on \`window.resize\`.

THREE.JS r186 MODERN ENGINEERING STANDARDS (MANDATORY FOR 3D):
- Always pin \`three@0.186.0\` in the importmap (\`https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js\` and \`three/addons/\` -> \`https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/\`).
- Use \`const timer = new THREE.Timer(); timer.connect(document);\` and \`timer.update(timestamp); const dt = Math.min(timer.getDelta(), 0.05);\` (NEVER deprecated \`THREE.Clock\`).
- Use \`renderer.setAnimationLoop((timestamp) => { ... })\` (NOT raw \`requestAnimationFrame\`).
- Use \`renderer.shadowMap.type = THREE.PCFShadowMap\` (NEVER deprecated \`PCFSoftShadowMap\`).
- Use \`renderer.toneMapping = THREE.ACESFilmicToneMapping\`, \`renderer.outputColorSpace = THREE.SRGBColorSpace\`, and \`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))\`.
- Set \`texture.colorSpace = THREE.SRGBColorSpace\` on albedo/emissive textures and \`THREE.NoColorSpace\` on roughness/metalness/normal/AO maps.
- Use \`RoomEnvironment\` via \`PMREMGenerator\` with \`scene.environmentIntensity = 0.7\` (and dispose \`pmrem\` and \`roomEnv\` after \`fromScene\`).
- When using \`EffectComposer\` + \`UnrealBloomPass\` (restrained threshold ~0.88–0.92), ALWAYS end the pass chain with \`new OutputPass()\` for accurate tone mapping & sRGB output.
- In every custom \`ShaderMaterial\` fragment shader, end with \`#include <tonemapping_fragment>\` and \`#include <colorspace_fragment>\`.
- Use \`THREE.InstancedMesh\` for repeated props/trees/buildings/particles, reuse scratch \`Vector3\`/\`Object3D\` outside the animation loop (zero per-frame heap allocations), and build rich multi-part silhouettes.

FLAGSHIP 2D & AUDIO STANDARDS:
- **2D Games**:
  * Use **Phaser 3**, **PixiJS 8**, **Matter.js**, or **ultra-crisp HiDPI Canvas2D** with parallax multi-layer backgrounds, rich procedural sprite sheets / glowing neon vector art / pixel-art canvases, dynamic lighting/glows, squash-and-stretch animation, hit-stop frames, screen shake, floating damage/combo popups, telegraphing enemy attacks, boss phases, and tight coyote-time + jump-buffer physics.
- **Audio**:
  * Synthesize punchy Web Audio API sound effects (laser, jump, drift tire screech, explosion, coin chime, combo pitch-climb, boss horn) unlocked cleanly on first user interaction and respecting \`PlayerOne.onMute\`.
- **Reliability**:
  * ZERO external image/audio/GLTF URLs that could 404 or fail CORS (generate all textures/sprites/audio procedurally or via CDN JS code!).
  * Output ONLY raw HTML starting with \`<!DOCTYPE html>\` — NO markdown fences, NO commentary.
`.trim();
}

export interface GoarPlayerContext {
  signedIn: boolean;
  uid: string | null;
  goarTag: string;
  displayName: string;
  avatarColor: string;
}

export interface GoarSavePayload {
  bestScore: number;
  lastScore: number;
  bestWave: number;
  playsCount: number;
  achievements: string[];
  data: Record<string, unknown>;
}

export interface GoarPvpPlayerSnapshot {
  uid: string;
  goarTag: string;
  displayName: string;
  avatarColor: string;
  alive: boolean;
  score: number;
  lives: number;
  hp: number;
  kills: number;
  deaths: number;
  state: Record<string, unknown>;
}

export interface GoarPvpContext {
  active: boolean;
  matchId: string | null;
  roomCode: string | null;
  mode: string;
  status: string;
  isHost: boolean;
  myUid: string | null;
  startedAtMs: number;
  endsAtMs: number;
  players: GoarPvpPlayerSnapshot[];
}

export interface GoarPvpActionSnapshot {
  id: string;
  fromUid: string;
  fromGoarTag: string;
  targetUid: string;
  type: string;
  damage: number;
  payload: Record<string, unknown>;
  createdAtMs: number;
}

export interface BridgeInjectOptions {
  coverUrl?: string;
  iconUrl?: string;
  gameConfig?: Record<string, unknown>;
  player?: GoarPlayerContext | null;
  cloudSave?: GoarSavePayload | null;
  pvp?: GoarPvpContext | null;
  initialMuted?: boolean;
  startPlaying?: boolean;
}

/**
 * Injects the lightweight `window.PlayerOne` + `window.GoarSDK` postMessage Host Bridge
 * + GoarTag identity + Firebase Cloud Save hydration + PLAYER_ONE_CONFIG + importmap fallback
 * into every existing & user-generated HTML5 game document.
 */
export function prepareSandboxedGameHtml(
  rawHtml: string,
  options: BridgeInjectOptions = {}
): string {
  const safeAssets = JSON.stringify({
    coverUrl: options.coverUrl || null,
    iconUrl: options.iconUrl || null,
  }).replace(/</g, "\\u003c");

  const safeConfig = JSON.stringify(options.gameConfig || {}).replace(/</g, "\\u003c");

  const safePlayer = JSON.stringify(
    options.player || {
      signedIn: false,
      uid: null,
      goarTag: "guest",
      displayName: "Guest",
      avatarColor: "#ef4444",
    }
  ).replace(/</g, "\\u003c");

  const safeSave = JSON.stringify(
    options.cloudSave || {
      bestScore: 0,
      lastScore: 0,
      bestWave: 1,
      playsCount: 0,
      achievements: [],
      data: {},
    }
  ).replace(/</g, "\\u003c");

  const safePvp = JSON.stringify(
    options.pvp || {
      active: false,
      matchId: null,
      roomCode: null,
      mode: "solo",
      status: "idle",
      isHost: false,
      myUid: null,
      startedAtMs: 0,
      endsAtMs: 0,
      players: [],
    }
  ).replace(/</g, "\\u003c");

  const importMapJson = JSON.stringify({ imports: DEFAULT_IMPORT_MAP }, null, 2).replace(
    /</g,
    "\\u003c"
  );

  const hasImportMap = /<script\s+type=["']importmap["']/i.test(rawHtml);
  const usesUmdThree = /three(?:\.min)?\.js/i.test(rawHtml);

  const mobilePolishStyle = `
<style data-p1-polish="1">
  html, body, canvas {
    touch-action: none !important;
    -webkit-user-select: none !important;
    user-select: none !important;
    -webkit-tap-highlight-color: transparent !important;
  }
  /* Keep inner engine top HUDs clear of Player One's 56px TopBar */
  .hud-top, .top-bar, #radar, #killFeed, .cam-hint, #hudTop, .hud-tl, .hud-tr {
    top: 64px !important;
  }
  /* Keep inner bottom telemetry clear of BottomDock + transparent glass controls */
  .hud-bottom, .hud-bot, .hud-br, .hud-bl, #hudBot, #hudBottom, .controls-hint {
    bottom: 92px !important;
  }
  @media (max-width: 768px) {
    .hud-bottom, .hud-bot, .hud-br, .hud-bl, #hudBot, #hudBottom {
      bottom: 196px !important;
    }
  }
  /* Hide redundant opaque inner touch buttons & pointer-lock prompts in favor of unified glass controls */
  #touchControls, #touch, #lockPrompt, .touch-controls, .hint, #hint {
    display: none !important;
    pointer-events: none !important;
  }
</style>`.trim();

  const bridgeScript = `
${mobilePolishStyle}
${hasImportMap || usesUmdThree ? "" : `<script type="importmap">\n${importMapJson}\n</script>`}
<script data-p1-bridge="1">
(function() {
  if (window.PlayerOne && window.PlayerOne.__bridged) return;
  window.PLAYER_ONE_ASSETS = ${safeAssets};
  window.PLAYER_ONE_CONFIG = Object.assign({}, window.PLAYER_ONE_CONFIG || {}, ${safeConfig});
  window.GOAR_PLAYER = ${safePlayer};
  window.GOAR_SAVE = ${safeSave};
  window.GOAR_PVP = ${safePvp};

  var _playing = ${Boolean(options.startPlaying)};
  var _paused = false;
  var _muted = ${Boolean(options.initialMuted)};
  var _playCbs = [];
  var _pauseCbs = [];
  var _muteCbs = [];
  var _restartCbs = [];
  var _playerCbs = [];
  var _saveCbs = [];
  var _pvpMatchCbs = [];
  var _pvpActionCbs = [];
  var _lastPvpStateSentAt = 0;
  var _lastScore = 0;
  var _readySent = false;

  function send(type, payload) {
    try {
      window.parent.postMessage({ source: "player-one-sandbox", type: type, payload: payload || {} }, "*");
    } catch (e) {}
  }

  function cloneObj(o) {
    try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; }
  }

  var _pvpApi = {
    isActive: function() {
      return Boolean(window.GOAR_PVP && window.GOAR_PVP.active);
    },
    getMatch: function() {
      return cloneObj(window.GOAR_PVP);
    },
    onMatchUpdate: function(cb) {
      if (typeof cb === "function") {
        _pvpMatchCbs.push(cb);
        try { cb(cloneObj(window.GOAR_PVP)); } catch (e) {}
      }
    },
    onAction: function(cb) {
      if (typeof cb === "function") _pvpActionCbs.push(cb);
    },
    sendState: function(stateObj) {
      if (!stateObj || typeof stateObj !== "object") return;
      var now = Date.now();
      if (now - _lastPvpStateSentAt < 110) return;
      _lastPvpStateSentAt = now;
      send("PVP_STATE", { state: stateObj });
    },
    sendAction: function(type, targetUid, damage, payload) {
      send("PVP_ACTION", {
        type: String(type || "emote"),
        targetUid: String(targetUid || ""),
        damage: Math.max(0, Math.floor(Number(damage) || 0)),
        payload: payload && typeof payload === "object" ? payload : {}
      });
    },
    reportStats: function(stats) {
      if (!stats || typeof stats !== "object") return;
      send("PVP_STATS", stats);
    },
  };

  var _goarSdk = {
    getPlayer: function() { return cloneObj(window.GOAR_PLAYER); },
    onPlayerChange: function(cb) {
      if (typeof cb === "function") {
        _playerCbs.push(cb);
        try { cb(cloneObj(window.GOAR_PLAYER)); } catch (e) {}
      }
    },
    loadSave: function() { return cloneObj(window.GOAR_SAVE); },
    onSaveLoaded: function(cb) {
      if (typeof cb === "function") {
        _saveCbs.push(cb);
        try { cb(cloneObj(window.GOAR_SAVE)); } catch (e) {}
      }
    },
    onSaveUpdate: function(cb) {
      if (typeof cb === "function") {
        _saveCbs.push(cb);
        try { cb(cloneObj(window.GOAR_SAVE)); } catch (e) {}
      }
    },
    saveProgress: function(partialData) {
      if (!partialData || typeof partialData !== "object") return;
      window.GOAR_SAVE.data = Object.assign({}, window.GOAR_SAVE.data || {}, partialData);
      send("SAVE_PROGRESS", { data: partialData });
    },
    unlockAchievement: function(id, title) {
      var cleanId = String(id || "").trim().slice(0, 48);
      if (!cleanId) return;
      if (!Array.isArray(window.GOAR_SAVE.achievements)) window.GOAR_SAVE.achievements = [];
      if (window.GOAR_SAVE.achievements.indexOf(cleanId) === -1) {
        window.GOAR_SAVE.achievements.push(cleanId);
        send("UNLOCK_ACHIEVEMENT", { id: cleanId, title: String(title || cleanId) });
      }
    },
    requestSignIn: function() { send("REQUEST_SIGN_IN", {}); },
    pvp: _pvpApi,
  };
  window.GoarSDK = _goarSdk;

  window.PlayerOne = {
    __bridged: true,
    isPlaying: function() { return _playing && !_paused; },
    isPaused: function() { return _paused; },
    isMuted: function() { return _muted; },
    getPlayer: _goarSdk.getPlayer,
    onPlayerChange: _goarSdk.onPlayerChange,
    loadSave: _goarSdk.loadSave,
    onSaveLoaded: _goarSdk.onSaveLoaded,
    onSaveUpdate: _goarSdk.onSaveUpdate,
    saveProgress: _goarSdk.saveProgress,
    unlockAchievement: _goarSdk.unlockAchievement,
    requestSignIn: _goarSdk.requestSignIn,
    pvp: _pvpApi,
    ready: function() {
      _readySent = true;
      send("READY", {});
    },
    setScore: function(n) {
      var v = Math.max(0, Math.floor(Number(n) || 0));
      _lastScore = v;
      send("HUD", { score: v });
    },
    addScore: function(delta) {
      _lastScore = Math.max(0, _lastScore + Math.floor(Number(delta) || 0));
      send("HUD", { score: _lastScore });
    },
    setLives: function(n) { send("HUD", { lives: Math.max(0, Math.floor(Number(n) || 0)) }); },
    setWave: function(n) { send("HUD", { wave: Math.max(1, Math.floor(Number(n) || 1)) }); },
    setCombo: function(n) { send("HUD", { combo: Math.max(1, Math.floor(Number(n) || 1)) }); },
    setSpeed: function(n) { send("HUD", { speed: n === null || n === undefined ? null : Math.round(Number(n) || 0) }); },
    setEnergy: function(pct) { send("HUD", { energy: Math.max(0, Math.min(100, Math.round(Number(pct) || 0))) }); },
    toast: function(message) { send("TOAST", { message: String(message || "") }); },
    gameOver: function(reason) {
      _playing = false;
      send("GAMEOVER", { reason: String(reason || "Run Complete"), score: _lastScore });
    },
    onPlay: function(cb) {
      if (typeof cb === "function") {
        _playCbs.push(cb);
        if (_playing) { try { cb(); } catch (e) {} }
      }
    },
    onPause: function(cb) { if (typeof cb === "function") _pauseCbs.push(cb); },
    onMute: function(cb) {
      if (typeof cb === "function") {
        _muteCbs.push(cb);
        try { cb(_muted); } catch (e) {}
      }
    },
    onRestart: function(cb) { if (typeof cb === "function") _restartCbs.push(cb); },
  };

  // Standalone flagship compatibility adapter (for bespoke HTML5 games like Golden Hour & Operation Ironhold)
  function syncStandaloneCompat(action) {
    try {
      // 1. Golden Hour (window.__game + #start)
      var gh = window.__game;
      if (gh && typeof gh.begin === "function") {
        var startEl = document.getElementById("start");
        if (action === "attract") {
          if (startEl) startEl.style.display = "none";
          if (typeof gh.setAuto === "function") gh.setAuto(true);
          if (!_readySent) window.PlayerOne.ready();
        } else if (action === "play" || action === "restart") {
          if (startEl) startEl.style.display = "none";
          if (typeof gh.setAuto === "function") gh.setAuto(false);
          gh.begin();
        }
        return true;
      }

      // 2. Operation Ironhold (#startScreen + #startBtn)
      var ihScreen = document.getElementById("startScreen");
      var ihBtn = document.getElementById("startBtn");
      if (ihScreen && ihBtn) {
        if (action === "attract") {
          ihScreen.style.opacity = "0";
          ihScreen.style.pointerEvents = "none";
          if (!_readySent) window.PlayerOne.ready();
        } else if (action === "play" || action === "restart") {
          ihScreen.style.opacity = "";
          ihScreen.style.pointerEvents = "";
          ihBtn.click();
          if (ihScreen.style.display !== "none") {
            ihScreen.style.display = "none";
          }
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  window.addEventListener("DOMContentLoaded", function() {
    var attempts = 0;
    var timer = setInterval(function() {
      attempts++;
      if (_playCbs.length > 0) {
        clearInterval(timer);
        return;
      }
      var matched = syncStandaloneCompat(_playing ? "play" : "attract");
      if (matched || attempts > 24) {
        clearInterval(timer);
      }
    }, 120);
  });

  window.addEventListener("message", function(ev) {
    var msg = ev && ev.data;
    if (!msg || msg.source !== "player-one-host") return;
    if (msg.type === "PLAY") {
      _playing = true;
      _paused = false;
      _lastScore = 0;
      if (_playCbs.length) {
        _playCbs.forEach(function(fn) { try { fn(); } catch (e) { reportErr(e); } });
      } else {
        syncStandaloneCompat("play");
      }
    } else if (msg.type === "RESTART") {
      _playing = true;
      _paused = false;
      _lastScore = 0;
      if (_restartCbs.length) {
        _restartCbs.forEach(function(fn) { try { fn(); } catch (e) { reportErr(e); } });
      } else if (_playCbs.length) {
        _playCbs.forEach(function(fn) { try { fn(); } catch (e) { reportErr(e); } });
      } else {
        syncStandaloneCompat("restart");
      }
    } else if (msg.type === "PAUSE") {
      _paused = Boolean(msg.payload && msg.payload.paused);
      _pauseCbs.forEach(function(fn) { try { fn(_paused); } catch (e) {} });
    } else if (msg.type === "MUTE") {
      _muted = Boolean(msg.payload && msg.payload.muted);
      _muteCbs.forEach(function(fn) { try { fn(_muted); } catch (e) {} });
    } else if (msg.type === "KEY") {
      var k = msg.payload || {};
      var evType = k.down ? "keydown" : "keyup";
      try {
        window.dispatchEvent(new KeyboardEvent(evType, {
          code: k.code || "",
          key: k.key || "",
          bubbles: true,
          cancelable: true
        }));
        document.dispatchEvent(new KeyboardEvent(evType, {
          code: k.code || "",
          key: k.key || "",
          bubbles: true,
          cancelable: true
        }));
      } catch (e) {}
    } else if (msg.type === "LOOK") {
      var l = msg.payload || {};
      var dx = Number(l.dx) || 0;
      var dy = Number(l.dy) || 0;
      try {
        window.dispatchEvent(new CustomEvent("p1-look", { detail: { dx: dx, dy: dy } }));
      } catch (e) {}
    } else if (msg.type === "POINTER_BTN") {
      var pb = msg.payload || {};
      var btn = pb.button === 2 ? 2 : 0;
      var down = Boolean(pb.down);
      try {
        window.dispatchEvent(new CustomEvent("p1-pointer-btn", { detail: { button: btn, down: down } }));
        var mEv = new MouseEvent(down ? "mousedown" : "mouseup", {
          button: btn,
          buttons: down ? (btn === 2 ? 2 : 1) : 0,
          bubbles: true,
          cancelable: true
        });
        var cvs = document.querySelector("canvas");
        if (cvs) cvs.dispatchEvent(mEv);
        else window.dispatchEvent(mEv);
      } catch (e) {}
    } else if (msg.type === "ANALOG") {
      var an = msg.payload || {};
      try {
        window.dispatchEvent(new CustomEvent("p1-analog", {
          detail: { x: Number(an.x) || 0, y: Number(an.y) || 0 }
        }));
      } catch (e) {}
    } else if (msg.type === "PLAYER_SYNC") {
      var pl = msg.payload && msg.payload.player;
      if (pl && typeof pl === "object") {
        window.GOAR_PLAYER = pl;
        _playerCbs.forEach(function(fn) { try { fn(cloneObj(pl)); } catch (e) {} });
        try { window.dispatchEvent(new CustomEvent("goar-player-change", { detail: cloneObj(pl) })); } catch (e) {}
      }
    } else if (msg.type === "SAVE_SYNC") {
      var sv = msg.payload && msg.payload.save;
      if (sv && typeof sv === "object") {
        window.GOAR_SAVE = sv;
        _saveCbs.forEach(function(fn) { try { fn(cloneObj(sv)); } catch (e) {} });
        try { window.dispatchEvent(new CustomEvent("goar-save-loaded", { detail: cloneObj(sv) })); } catch (e) {}
      }
    } else if (msg.type === "PVP_SYNC") {
      var pvpData = msg.payload && msg.payload.pvp;
      if (pvpData && typeof pvpData === "object") {
        window.GOAR_PVP = pvpData;
        _pvpMatchCbs.forEach(function(fn) { try { fn(cloneObj(pvpData)); } catch (e) {} });
        try { window.dispatchEvent(new CustomEvent("goar-pvp-sync", { detail: cloneObj(pvpData) })); } catch (e) {}
      }
    } else if (msg.type === "PVP_ACTION") {
      var actData = msg.payload && msg.payload.action;
      if (actData && typeof actData === "object") {
        _pvpActionCbs.forEach(function(fn) { try { fn(cloneObj(actData)); } catch (e) {} });
        try { window.dispatchEvent(new CustomEvent("goar-pvp-action", { detail: cloneObj(actData) })); } catch (e) {}
      }
    }
  });

  function reportErr(err) {
    var text = err && err.message ? err.message : String(err || "Runtime error");
    send("ERROR", { message: text });
  }

  window.addEventListener("error", function(e) {
    if (e && e.message) send("ERROR", { message: e.message });
  });
  window.addEventListener("unhandledrejection", function(e) {
    var reason = e && e.reason;
    send("ERROR", { message: reason && reason.message ? reason.message : String(reason || "Unhandled promise rejection") });
  });
})();
</script>
`.trim();

  // Strip any previous injected bridge & polish stylesheet cleanly
  const cleaned = rawHtml
    .replace(/<style data-p1-polish="1">[\s\S]*?<\/style>/gi, "")
    .replace(/<script data-p1-bridge="1">[\s\S]*?<\/script>/gi, "");

  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head[^>]*>/i, (match) => `${match}\n${bridgeScript}\n`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html[^>]*>/i, (match) => `${match}\n<head>\n${bridgeScript}\n</head>\n`);
  }
  return `<!DOCTYPE html><html><head>${bridgeScript}</head><body>${cleaned}</body></html>`;
}
