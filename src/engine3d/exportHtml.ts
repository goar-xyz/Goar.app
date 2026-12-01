import { LIGHTING_PRESETS } from "./lightingPresets";
import type { ExportTarget, Game3DBlueprint } from "./types";

export interface ExportBundleOptions {
  target: ExportTarget;
  enableBloom?: boolean;
  interstitialOnReplay?: boolean;
  rewardedContinue?: boolean;
}

/**
 * Generates a ready-to-upload Playgama Bridge configuration file
 * (playgama-bridge-config.json) matching https://github.com/Playgama/bridge.
 */
export function buildPlaygamaBridgeConfig(blueprint: Game3DBlueprint): string {
  const slug = blueprint.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return JSON.stringify(
    {
      gameId: slug || "threeforge-3d-game",
      title: blueprint.title,
      orientation: "any",
      advertisement: {
        minimumDelayBetweenInterstitial: 60,
      },
      platforms: {
        playgama: { gameId: slug || "threeforge-3d-game" },
        crazy_games: {},
        poki: {},
        yandex: {},
        telegram: {},
        vk: {},
        msn: {},
        game_distribution: {},
      },
    },
    null,
    2
  );
}

/**
 * Generates a ready-to-submit Google GameSnacks manifest helper JSON
 * documenting required HTML5 SDK hooks for QA review.
 */
export function buildGameSnacksManifest(blueprint: Game3DBlueprint): string {
  return JSON.stringify(
    {
      name: blueprint.title,
      short_name: blueprint.title.slice(0, 16),
      description: blueprint.tagline,
      sdk: "https://sdks.gamesnacks.com/developer/v2/index.js",
      orientation: "any",
      hooks: {
        firstFrameReady: true,
        ready: true,
        onPause: true,
        onResume: true,
        audioSubscribe: true,
        scoreUpdate: true,
        gameOver: true,
        levelComplete: true,
        adBreakInterstitial: true,
        adBreakRewarded: true,
        storage: true,
      },
    },
    null,
    2
  );
}

/**
 * Generates a PlayDrop Cloud & MCP manifest JSON (playdrop-manifest.json)
 * compatible with playdrop.ai and the playdrop-ai MCP plugin.
 */
export function buildPlaydropManifest(
  blueprint: Game3DBlueprint,
  visibility: "public" | "unlisted" | "private" = "public"
): string {
  const slug = blueprint.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return JSON.stringify(
    {
      dropId: slug || "player-one-drop",
      title: blueprint.title,
      tagline: blueprint.tagline,
      genre: blueprint.genre,
      lighting: blueprint.lighting,
      visibility,
      runtime: "threejs-r170-webgl2",
      mcpServer: "https://mcp.playdrop.ai/mcp",
      pluginSkill: "playdrop-ai/playdrop-plugin",
      entryPoint: "index.html",
      controls: blueprint.controlsSummary,
      features: {
        instantBrowserPlay: true,
        challengeLinks: true,
        conversationalIteration: true,
        gdevelopBehaviors3D: true,
      },
    },
    null,
    2
  );
}

/**
 * Builds a complete, production-ready HTML5 Three.js distribution package
 * incorporating PlayDrop, Google GameSnacks Developer SDK, and/or Playgama Bridge SDK,
 * composite PBR prefabs, GPU HDR selective bloom, Web Audio SFX, pooled particles,
 * and mobile touch + desktop keyboard controls.
 */
export function buildStandaloneHtml(
  blueprint: Game3DBlueprint,
  source: string,
  options: ExportBundleOptions = {
    target: "dual",
    enableBloom: true,
    interstitialOnReplay: true,
    rewardedContinue: true,
  }
): string {
  const target = options.target || "dual";
  const enableBloom = options.enableBloom !== false;
  const interstitialOnReplay = options.interstitialOnReplay !== false;
  const rewardedContinue = options.rewardedContinue !== false;

  const safeTitle = blueprint.title.replace(/[<>&"]/g, "");
  const safeTagline = blueprint.tagline.replace(/[<>&"]/g, "");
  const safeControls = blueprint.controlsSummary.replace(/[<>&"]/g, "");
  const safeBlueprintJson = JSON.stringify(blueprint).replace(/</g, "\\u003c");
  const safePresetsJson = JSON.stringify(LIGHTING_PRESETS).replace(/</g, "\\u003c");
  const safeSource = source.replace(/<\/script>/gi, "<\\/script>");

  const sdkHeadTags: string[] = [];
  if (target === "gamesnacks" || target === "dual") {
    sdkHeadTags.push(
      `  <!-- Google GameSnacks Developer SDK v2 (https://developers.google.com/gamesnacks) -->`,
      `  <script src="https://sdks.gamesnacks.com/developer/v2/index.js" data-target-origin="https://gamesnacks.com" data-user-activity-metrics data-run-slotchange-callbacks data-game-center-monetized></script>`
    );
  }
  if (target === "playgama" || target === "dual") {
    sdkHeadTags.push(
      `  <!-- Playgama Bridge Unified HTML5 SDK (https://github.com/Playgama/bridge) -->`,
      `  <script src="https://bridge.playgama.com/v1/stable/playgama-bridge.js"></script>`
    );
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>${safeTitle}</title>
${sdkHeadTags.join("\n")}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #090b10; color: #f3f5f8; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; user-select: none; touch-action: none; }
    canvas { display: block; width: 100%; height: 100%; }
    #hud { position: fixed; top: max(14px, env(safe-area-inset-top)); left: 16px; z-index: 10; pointer-events: none; background: rgba(9, 11, 16, 0.82); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 10px 14px; }
    #hud h1 { font-size: 15px; font-weight: 700; letter-spacing: -0.01em; }
    #hud p { font-size: 12px; color: rgba(243,245,248,0.78); margin-top: 4px; font-variant-numeric: tabular-nums; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    #toast { margin-top: 8px; display: none; background: rgba(15, 19, 28, 0.92); border: 1px solid rgba(245,158,11,0.45); color: #fde68a; border-radius: 8px; padding: 5px 10px; font-size: 12px; font-weight: 600; }
    #overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(9,11,16,0.68); z-index: 20; padding: 16px; }
    #overlay.hidden { display: none; }
    .panel { background: #10141e; border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 26px 28px; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.55); }
    .panel h2 { font-size: 24px; font-weight: 700; margin-bottom: 8px; }
    .panel p { font-size: 13px; color: rgba(243,245,248,0.74); margin-bottom: 18px; line-height: 1.5; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
    .btn { background: #f59e0b; color: #090b10; border: 0; border-radius: 8px; padding: 11px 22px; font-weight: 700; cursor: pointer; font-size: 14px; }
    .btn.secondary { background: rgba(255,255,255,0.1); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16); }
    .btn.hidden { display: none; }
    #touch-pad { position: fixed; bottom: max(18px, env(safe-area-inset-bottom)); right: 16px; z-index: 15; display: none; gap: 10px; }
    .tbtn { width: 58px; height: 58px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.24); background: rgba(15,20,30,0.75); color: #f8fafc; font-size: 11px; font-weight: 700; }
    @media (pointer: coarse) { #touch-pad.active { display: flex; } }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="hud">
    <h1>${safeTitle}</h1>
    <p id="stats">Score 0 · Best 0 · Lives 3 · Wave 1</p>
    <div id="toast"></div>
  </div>
  <div id="overlay">
    <div class="panel">
      <h2 id="ov-title">${safeTitle}</h2>
      <p id="ov-desc">${safeTagline}<br/><br/>${safeControls}</p>
      <div class="actions">
        <button class="btn" id="play-btn">Play Now</button>
        <button class="btn secondary hidden" id="continue-btn">Continue (Rewarded)</button>
      </div>
    </div>
  </div>
  <div id="touch-pad">
    <button class="tbtn" id="t-special">BOOST</button>
    <button class="tbtn" id="t-action">ACT</button>
  </div>
  <script type="module">
    import * as THREE from "three";
    import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
    import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
    import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
    import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
    import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

    const blueprint = ${safeBlueprintJson};
    const PRESETS = ${safePresetsJson};
    const ENABLE_BLOOM = ${enableBloom ? "true" : "false"};
    const INTERSTITIAL_ON_REPLAY = ${interstitialOnReplay ? "true" : "false"};
    const REWARDED_CONTINUE = ${rewardedContinue ? "true" : "false"};

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch { return false; }
    })();

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 700);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    let composer = null;
    if (ENABLE_BLOOM && !isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth >> 1, window.innerHeight >> 1), 0.34, 0.42, 0.92));
      composer.addPass(new OutputPass());
    }

    // Web Audio procedural synth
    let audioCtx = null, muted = false;
    const ensureAudio = () => {
      if (muted) return null;
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    };
    const playSfx = (name) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      const map = {
        coin: [660, 1180, 0.14, "triangle"],
        jump: [220, 560, 0.15, "sine"],
        shoot: [740, 220, 0.09, "sawtooth"],
        boost: [180, 620, 0.24, "sawtooth"],
        dash: [420, 140, 0.13, "triangle"],
        shield: [330, 880, 0.22, "sine"],
        hit: [160, 65, 0.18, "square"],
        explosion: [130, 40, 0.32, "sawtooth"],
        win: [523, 1046, 0.3, "triangle"],
        gameover: [290, 95, 0.42, "sawtooth"],
        click: [540, 640, 0.05, "sine"],
      };
      const [f0, f1, dur, type] = map[name] || map.click;
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.start(now); osc.stop(now + dur + 0.02);
    };

    // Unified Google GameSnacks + Playgama Bridge Distribution SDK
    let paused = false;
    let mode = "attract";
    let score = 0, best = 0, lives = 3, wave = 1, runsPlayed = 0, usedContinue = false, hitStopSec = 0;

    const platform = {
      provider: "standalone",
      async init() {
        if (window.GameSnacks && (window.GameSnacks.game || window.GameSnacks.score)) {
          this.provider = "gamesnacks";
          if (window.GameSnacks.audio?.subscribe) {
            window.GameSnacks.audio.subscribe((en) => { muted = !en; });
            if (typeof window.GameSnacks.audio.isEnabled === "boolean") muted = !window.GameSnacks.audio.isEnabled;
          }
          window.GameSnacks.game?.onPause?.(() => { paused = true; });
          window.GameSnacks.game?.onResume?.(() => { paused = false; clock.getDelta(); });
        } else if (window.bridge && typeof window.bridge.initialize === "function") {
          this.provider = "playgama";
          try {
            await window.bridge.initialize();
            window.bridge.game?.on?.("visibility_state_changed", (st) => {
              paused = st === "hidden";
              muted = st === "hidden";
              if (!paused) clock.getDelta();
            });
          } catch {}
        }
        const saved = await this.loadData("best");
        if (saved) { best = Math.max(best, parseInt(saved, 10) || 0); updateStats(); }
      },
      firstFrameReady() {
        window.GameSnacks?.game?.firstFrameReady?.();
        window.GameSnacks?.game?.ready?.();
        window.bridge?.platform?.sendMessage?.("game_ready");
      },
      gameplayStart() { window.bridge?.platform?.sendMessage?.("gameplay_started"); },
      gameplayStop() { window.bridge?.platform?.sendMessage?.("gameplay_stopped"); },
      sendScore(s) {
        const clean = Math.floor(s);
        window.GameSnacks?.score?.update?.(clean);
        if (window.bridge?.leaderboard?.isSupported) {
          window.bridge.leaderboard.setScore?.({ score: clean }).catch?.(() => {});
        }
      },
      levelComplete(lv) { window.GameSnacks?.game?.levelComplete?.(lv); },
      gameOver(s) {
        this.sendScore(s);
        this.saveData("best", String(Math.max(best, s)));
        window.GameSnacks?.game?.gameOver?.();
        this.gameplayStop();
      },
      showInterstitial(name = "between-runs") {
        if (this.provider === "gamesnacks" && window.GameSnacks?.ad?.break) {
          return new Promise((res) => window.GameSnacks.ad.break({
            type: "next", name,
            beforeAd: () => { paused = true; muted = true; },
            afterAd: () => { muted = !(window.GameSnacks.audio?.isEnabled ?? true); paused = false; clock.getDelta(); },
            adBreakDone: () => res(true),
          }));
        }
        if (this.provider === "playgama" && window.bridge?.advertisement?.showInterstitial) {
          return new Promise((res) => {
            const onSt = (st) => {
              if (st === "opened") { paused = true; muted = true; }
              else if (st === "closed" || st === "failed") {
                window.bridge.advertisement.off?.("interstitial_state_changed", onSt);
                muted = false; paused = false; clock.getDelta(); res(st === "closed");
              }
            };
            window.bridge.advertisement.on?.("interstitial_state_changed", onSt);
            window.bridge.advertisement.showInterstitial();
          });
        }
        return Promise.resolve(false);
      },
      showRewarded(name = "second-wind") {
        if (this.provider === "gamesnacks" && window.GameSnacks?.ad?.break) {
          return new Promise((res) => {
            let granted = false;
            window.GameSnacks.ad.break({
              type: "reward", name,
              beforeAd: () => { paused = true; muted = true; },
              beforeReward: (fn) => fn(),
              adViewed: () => { granted = true; },
              adDismissed: () => { granted = false; },
              afterAd: () => { muted = !(window.GameSnacks.audio?.isEnabled ?? true); paused = false; clock.getDelta(); },
              adBreakDone: () => res(granted),
            });
          });
        }
        if (this.provider === "playgama" && window.bridge?.advertisement?.showRewarded) {
          return new Promise((res) => {
            let granted = false;
            const onSt = (st) => {
              if (st === "opened") { paused = true; muted = true; }
              else if (st === "rewarded") granted = true;
              else if (st === "closed" || st === "failed") {
                window.bridge.advertisement.off?.("rewarded_state_changed", onSt);
                muted = false; paused = false; clock.getDelta(); res(granted);
              }
            };
            window.bridge.advertisement.on?.("rewarded_state_changed", onSt);
            window.bridge.advertisement.showRewarded();
          });
        }
        return Promise.resolve(true);
      },
      async saveData(k, v) {
        const key = "tf_" + blueprint.title.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + k;
        try {
          if (window.GameSnacks?.storage?.setItem) return window.GameSnacks.storage.setItem(key, v);
          if (window.bridge?.storage?.set) return await window.bridge.storage.set(key, v);
          localStorage.setItem(key, v);
        } catch {}
      },
      async loadData(k) {
        const key = "tf_" + blueprint.title.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + k;
        try {
          if (window.GameSnacks?.storage?.getItem) return window.GameSnacks.storage.getItem(key);
          if (window.bridge?.storage?.get) return await window.bridge.storage.get(key);
          return localStorage.getItem(key);
        } catch { return null; }
      },
      getProvider() { return this.provider; },
    };

    const statsEl = document.getElementById("stats");
    const toastEl = document.getElementById("toast");
    const overlayEl = document.getElementById("overlay");
    const ovTitle = document.getElementById("ov-title");
    const ovDesc = document.getElementById("ov-desc");
    const continueBtn = document.getElementById("continue-btn");
    const touchPad = document.getElementById("touch-pad");
    const updateStats = () => { statsEl.textContent = \`Score \${score} · Best \${best} · Lives \${lives} · Wave \${wave}\`; };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const makeTex = (drawFn, rx = 2, ry = 2) => {
      const c = document.createElement("canvas"); c.width = 256; c.height = 256;
      drawFn(c.getContext("2d"));
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    };

    // Pooled GPU particles
    const MAX_P = 140;
    const pMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_P);
    pMesh.frustumCulled = false;
    const pPool = Array.from({ length: MAX_P }, () => ({ alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0, life: 0.5, scale: 1, col: new THREE.Color(0xffffff) }));
    const _dum = new THREE.Object3D();
    const _zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_P; i++) { pMesh.setMatrixAt(i, _zeroM); pMesh.setColorAt(i, new THREE.Color(0xffffff)); }
    scene.add(pMesh);
    const rings = [];
    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24); ringGeo.rotateX(-Math.PI / 2);

    const materials = {
      metal: (h, r = 0.22, m = 0.88) => isSoftwareGl ? new THREE.MeshStandardMaterial({ color: h, roughness: r, metalness: m }) : new THREE.MeshPhysicalMaterial({ color: h, roughness: r, metalness: m, anisotropy: 0.65, clearcoat: 0.25 }),
      painted: (h, cc = 0.85, r = 0.26) => new THREE.MeshPhysicalMaterial({ color: h, roughness: r, metalness: 0.35, clearcoat: cc, clearcoatRoughness: 0.14 }),
      emissive: (h, i = 1.6) => new THREE.MeshStandardMaterial({ color: h, emissive: h, emissiveIntensity: i, roughness: 0.2, metalness: 0.1 }),
      glass: (h, o = 0.45) => new THREE.MeshPhysicalMaterial({ color: h, roughness: 0.08, clearcoat: 1, transparent: true, opacity: o, depthWrite: false }),
      matte: (h, r = 0.84) => new THREE.MeshStandardMaterial({ color: h, roughness: r, metalness: 0.06 }),
    };

    const addShadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = !isSoftwareGl; o.receiveShadow = !isSoftwareGl; } }); return g; };
    const prefabs = {
      createHoverRacer(p = "#f59e0b", a = "#38bdf8") {
        const g = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 2.6), materials.painted(p, 0.9, 0.22)); hull.position.y = 0.56; g.add(hull);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.1, 4), materials.painted(p, 0.9, 0.22)); nose.rotation.x = -Math.PI/2; nose.rotation.y = Math.PI/4; nose.position.set(0, 0.54, -1.75); g.add(nose);
        const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), materials.glass("#7dd3fc", 0.55)); canopy.scale.set(1.05, 0.52, 1.8); canopy.position.set(0, 0.82, -0.15); g.add(canopy);
        for (const s of [-1, 1]) {
          const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.5, 10), materials.metal("#262d3a", 0.3, 0.85)); pod.rotation.x = Math.PI/2; pod.position.set(s * 0.84, 0.48, 0.35); g.add(pod);
          const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10), materials.emissive(a, 2.2)); glow.rotation.x = Math.PI/2; glow.position.set(s * 0.84, 0.48, 1.12); g.add(glow);
        }
        return addShadow(g);
      },
      createStarfighter(p = "#38bdf8", a = "#f59e0b") {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.7, 6), materials.painted(p, 0.85, 0.24)); body.rotation.x = -Math.PI/2; body.position.set(0, 0.65, -0.15); g.add(body);
        const wings = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.85), materials.metal("#cbd5e1", 0.26, 0.86)); wings.position.set(0, 0.58, 0.28); g.add(wings);
        const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), materials.glass("#93c5fd", 0.55)); cockpit.scale.set(0.95, 0.55, 1.5); cockpit.position.set(0, 0.88, -0.2); g.add(cockpit);
        for (const s of [-1, 1]) {
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.6), materials.emissive(a, 1.9)); tip.position.set(s * 1.55, 0.62, 0.2); g.add(tip);
        }
        return addShadow(g);
      },
      createExplorerBot(p = "#34d399", a = "#f59e0b") {
        const g = new THREE.Group();
        const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.55, 10), materials.metal("#334155", 0.35, 0.8)); legs.position.y = 0.28; g.add(legs);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.68), materials.painted(p, 0.8, 0.28)); torso.position.y = 0.96; g.add(torso);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.6), materials.metal("#e2e8f0", 0.25, 0.8)); head.position.y = 1.66; g.add(head);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.1), materials.emissive(a, 2.1)); visor.position.set(0, 1.68, -0.29); g.add(visor);
        return addShadow(g);
      },
      createGuardianDrone(p = "#ef4444", a = "#fbbf24") {
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 1), materials.metal("#1f2937", 0.26, 0.88)); core.position.y = 1.05; g.add(core);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 10, 22), materials.painted(p, 0.85, 0.24)); ring.rotation.x = Math.PI/2; ring.position.y = 1.05; g.add(ring);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), materials.emissive(a, 2.2)); eye.position.set(0, 1.05, 0.48); g.add(eye);
        return addShadow(g);
      },
      createMeteorRock(c = "#f97316") {
        const g = new THREE.Group();
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), materials.matte("#4b4642", 0.9)); rock.position.y = 0.85; g.add(rock);
        const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), materials.emissive(c, 1.9)); vein.position.y = 0.9; g.add(vein);
        return addShadow(g);
      },
      createPineTree(f = "#2f5d42", t = "#5c3d28") {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.5, 8), materials.matte(t, 0.92)); trunk.position.y = 0.75; g.add(trunk);
        for (let i = 0; i < 3; i++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35 - i * 0.28, 1.6, 7), materials.matte(f, 0.86));
          cone.position.y = 1.7 + i * 0.95; g.add(cone);
        }
        return addShadow(g);
      },
      createCrystalCluster(h = "#38bdf8") {
        const g = new THREE.Group();
        const mat = materials.emissive(h, 1.7);
        for (let i = 0; i < 4; i++) {
          const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9 + i * 0.24, 5), mat);
          m.position.set((i - 1.5) * 0.2, 0.45 + i * 0.1, (i % 2 - 0.5) * 0.2);
          m.rotation.z = (i - 1.5) * 0.16; g.add(m);
        }
        return addShadow(g);
      },
      createTemplePillar(s = "#8d7c68", a = "#f59e0b") {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), materials.matte(s, 0.88)); base.position.y = 0.25; g.add(base);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 4.4, 8), materials.matte(s, 0.85)); col.position.y = 2.7; g.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 1.7), materials.matte(s, 0.85)); cap.position.y = 5.1; g.add(cap);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 18), materials.emissive(a, 1.8)); band.rotation.x = Math.PI/2; band.position.y = 4.35; g.add(band);
        return addShadow(g);
      },
      createEnergyGate(a = "#38bdf8") {
        const g = new THREE.Group();
        for (const s of [-1, 1]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.55), materials.metal("#263042", 0.3, 0.85));
          p.position.set(s * 2.5, 2.1, 0); g.add(p);
        }
        const arch = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.11, 10, 26, Math.PI), materials.emissive(a, 2.0));
        arch.position.y = 2.6; g.add(arch);
        return addShadow(g);
      },
      createCollectibleShard(h = "#fbbf24") {
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), materials.emissive(h, 2.0)); core.position.y = 0.85; g.add(core);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.04, 8, 20), materials.metal("#f8fafc", 0.2, 0.9)); halo.position.y = 0.85; g.add(halo);
        return addShadow(g);
      },
    };

    const _curLook = new THREE.Vector3();
    let lookInit = false, shakeMag = 0;

    const studio = {
      setupLighting(id) {
        const p = PRESETS[id] || PRESETS["golden-dusk"];
        scene.background = new THREE.Color(p.fogColor);
        scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
        const skyGeo = new THREE.SphereGeometry(280, 24, 16);
        const skyMat = new THREE.ShaderMaterial({
          side: THREE.BackSide, depthWrite: false,
          uniforms: { topC: { value: new THREE.Color(p.skyTop) }, midC: { value: new THREE.Color(p.skyHorizon) }, botC: { value: new THREE.Color(p.skyBottom) } },
          vertexShader: "varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
          fragmentShader: "uniform vec3 topC,midC,botC; varying vec3 vP; void main(){ float h=vP.y; vec3 c=h>=0.0?mix(midC,topC,pow(h,0.55)):mix(midC,botC,pow(-h,0.7)); gl_FragColor=vec4(c,1.0); }"
        });
        scene.add(new THREE.Mesh(skyGeo, skyMat));
        const hemi = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity); scene.add(hemi);
        const key = new THREE.DirectionalLight(p.keyColor, p.keyIntensity); key.position.set(...p.keyPosition); key.castShadow = !isSoftwareGl; key.shadow.mapSize.set(1024, 1024); scene.add(key);
        const rim = new THREE.DirectionalLight(p.rimColor, p.rimIntensity); rim.position.set(...p.rimPosition); scene.add(rim);
        return { keyLight: key, hemiLight: hemi, rimLight: rim, palette: p };
      },
      textures: {
        asphalt: (rx=1,ry=8) => makeTex(c => { c.fillStyle="#22252c"; c.fillRect(0,0,256,256); c.fillStyle="#f59e0b"; c.fillRect(8,0,6,256); c.fillRect(242,0,6,256); c.fillStyle="rgba(255,255,255,0.45)"; for(let y=12;y<256;y+=64) c.fillRect(125,y,6,34); }, rx, ry),
        gridFloor: (a="#38bdf8",b="#111827",rx=10,ry=10) => makeTex(c => { c.fillStyle=b; c.fillRect(0,0,256,256); c.strokeStyle=a; c.lineWidth=4; c.strokeRect(2,2,252,252); }, rx, ry),
        stoneTile: (rx=4,ry=4) => makeTex(c => { c.fillStyle="#454c49"; c.fillRect(0,0,256,256); c.strokeStyle="#262b29"; c.lineWidth=4; c.strokeRect(4,4,248,248); }, rx, ry),
        sandstone: (rx=6,ry=6) => makeTex(c => { c.fillStyle="#8a5338"; c.fillRect(0,0,256,256); c.fillStyle="rgba(255,210,165,0.12)"; for(let y=0;y<256;y+=24) c.fillRect(0,y,256,10); }, rx, ry),
        brushedMetal: (rx=2,ry=2) => makeTex(c => { c.fillStyle="#8d96a5"; c.fillRect(0,0,256,256); }, rx, ry),
        carbonFiber: (rx=6,ry=6) => makeTex(c => { c.fillStyle="#181b22"; c.fillRect(0,0,256,256); }, rx, ry),
        woodPlank: (rx=3,ry=3) => makeTex(c => { c.fillStyle="#6e472b"; c.fillRect(0,0,256,256); }, rx, ry),
        contactShadow: () => makeTex(c => { const g=c.createRadialGradient(128,128,12,128,128,120); g.addColorStop(0,"rgba(0,0,0,0.6)"); g.addColorStop(1,"rgba(0,0,0,0)"); c.fillStyle=g; c.fillRect(0,0,256,256); }, 1, 1),
      },
      materials,
      prefabs,
      createContactShadow: (r=1.2) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false })); m.rotation.x = -Math.PI/2; m.position.y = 0.03; return m; },
      hitStop: (s=0.055) => { hitStopSec = Math.max(hitStopSec, Math.min(0.18, s)); },
      particles: {
        burst(pos, hex="#f59e0b", count=14, speed=8) {
          let n = 0;
          for (let i = 0; i < MAX_P && n < count; i++) {
            const p = pPool[i]; if (p.alive) continue;
            p.alive = true; p.pos.copy(pos);
            const th = Math.random()*Math.PI*2, ph = Math.random()*Math.PI*0.75, sp = speed*(0.45+Math.random()*0.75);
            p.vel.set(Math.cos(th)*Math.sin(ph)*sp, Math.cos(ph)*sp*0.85+2, Math.sin(th)*Math.sin(ph)*sp);
            p.age = 0; p.life = 0.35 + Math.random()*0.3; p.scale = 0.65 + Math.random()*0.7; p.col.set(hex); n++;
          }
        },
        ring(pos, hex="#38bdf8", maxScale=4) {
          const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
          m.position.copy(pos); m.position.y = Math.max(0.06, pos.y); scene.add(m);
          rings.push({ m, age: 0, life: 0.42, maxScale });
        },
        update(dt) {
          for (let i = 0; i < MAX_P; i++) {
            const p = pPool[i]; if (!p.alive) continue;
            p.age += dt;
            if (p.age >= p.life) { p.alive = false; pMesh.setMatrixAt(i, _zeroM); continue; }
            p.vel.y -= 14 * dt; p.pos.addScaledVector(p.vel, dt);
            const s = p.scale * (1 - p.age / p.life);
            _dum.position.copy(p.pos); _dum.scale.setScalar(Math.max(0.01, s)); _dum.updateMatrix();
            pMesh.setMatrixAt(i, _dum.matrix); pMesh.setColorAt(i, p.col);
          }
          pMesh.instanceMatrix.needsUpdate = true;
          if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
          for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i]; r.age += dt;
            if (r.age >= r.life) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
            const t = r.age / r.life; r.m.scale.setScalar(0.5 + t * r.maxScale); r.m.material.opacity = 0.85 * (1 - t);
          }
        },
        clear() { for (let i = 0; i < MAX_P; i++) { pPool[i].alive = false; pMesh.setMatrixAt(i, _zeroM); } pMesh.instanceMatrix.needsUpdate = true; },
      },
      audio: { play: playSfx, setMuted: (m) => { muted = m; }, isMuted: () => muted },
      cameraRig: {
        follow(t, off, look, dt, sm=6) {
          const d = t.clone().add(off);
          camera.position.lerp(d, 1 - Math.exp(-sm * dt));
          if (shakeMag > 0.005) { camera.position.x += (Math.random()-0.5)*shakeMag; camera.position.y += (Math.random()-0.5)*shakeMag; shakeMag *= Math.exp(-10*dt); }
          const lt = t.clone().add(look);
          if (!lookInit) { _curLook.copy(lt); lookInit = true; } else _curLook.lerp(lt, 1 - Math.exp(-sm * dt));
          camera.lookAt(_curLook);
        },
        orbitAttract(c, r, h, s, el) { camera.position.set(c.x+Math.cos(el*s)*r, c.y+h, c.z+Math.sin(el*s)*r); camera.lookAt(c); },
        shake(v) { shakeMag = Math.max(shakeMag, v); },
        setFov(f, dt) { camera.fov += (f - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); },
        getCameraMode: () => "follow",
      }
    };

    let toastTimer = null;
    const hud = {
      setScore: n => { score = Math.max(0, Math.floor(n)); if (score > best) best = score; updateStats(); if (mode === "playing") platform.sendScore(score); },
      addScore: d => { score = Math.max(0, score + Math.floor(d)); if (score > best) best = score; updateStats(); if (mode === "playing") platform.sendScore(score); },
      setLives: n => { lives = Math.max(0, Math.floor(n)); updateStats(); },
      setWave: n => { const w = Math.max(1, Math.floor(n)); if (w > wave && mode === "playing") platform.levelComplete(wave); wave = w; updateStats(); },
      setCombo() {}, setSpeed() {}, setEnergy() {},
      toast(msg) { toastEl.textContent = msg; toastEl.style.display = "inline-block"; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.style.display = "none"; }, 2000); },
      gameOver(reason) {
        if (mode !== "playing") return;
        mode = "gameover";
        touchPad.classList.remove("active");
        platform.gameOver(score);
        ovTitle.textContent = "Run Complete";
        ovDesc.textContent = (reason || "Great run!") + " — Score " + score + " · Best " + best;
        document.getElementById("play-btn").textContent = "Play Again";
        if (REWARDED_CONTINUE && !usedContinue) continueBtn.classList.remove("hidden");
        else continueBtn.classList.add("hidden");
        overlayEl.classList.remove("hidden");
      }
    };

    const input = { left:false, right:false, up:false, down:false, action:false, actionPressed:false, special:false, specialPressed:false, pointerX:0, pointerY:0, pointerDown:false };
    window.addEventListener("keydown", e => { const k=e.key.toLowerCase(); if(k==="a"||k==="arrowleft")input.left=true; if(k==="d"||k==="arrowright")input.right=true; if(k==="w"||k==="arrowup")input.up=true; if(k==="s"||k==="arrowdown")input.down=true; if(k===" "||k==="z"){if(!input.action)input.actionPressed=true;input.action=true;} if(k==="shift"||k==="x"||k==="e"){if(!input.special)input.specialPressed=true;input.special=true;} });
    window.addEventListener("keyup", e => { const k=e.key.toLowerCase(); if(k==="a"||k==="arrowleft")input.left=false; if(k==="d"||k==="arrowright")input.right=false; if(k==="w"||k==="arrowup")input.up=false; if(k==="s"||k==="arrowdown")input.down=false; if(k===" "||k==="z")input.action=false; if(k==="shift"||k==="x"||k==="e")input.special=false; });

    // Mobile touch drag steering & action buttons
    let touchOrigin = null;
    renderer.domElement.addEventListener("pointerdown", e => {
      input.pointerDown = true;
      if (e.pointerType === "touch") touchOrigin = { x: e.clientX, y: e.clientY };
      if (mode === "playing") { input.action = true; input.actionPressed = true; }
    });
    renderer.domElement.addEventListener("pointermove", e => {
      input.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      input.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
      if (e.pointerType === "touch" && touchOrigin && mode === "playing") {
        const dx = e.clientX - touchOrigin.x, dy = e.clientY - touchOrigin.y;
        input.left = dx < -16; input.right = dx > 16; input.up = dy < -16; input.down = dy > 16;
      }
    });
    window.addEventListener("pointerup", () => { input.pointerDown = false; input.action = false; if (touchOrigin) { touchOrigin = null; input.left = input.right = input.up = input.down = false; } });
    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      el.addEventListener("pointerdown", e => { e.stopPropagation(); input[key] = true; input[key + "Pressed"] = true; });
      el.addEventListener("pointerup", e => { e.stopPropagation(); input[key] = false; });
    };
    bindTouch("t-action", "action");
    bindTouch("t-special", "special");

    ${safeSource}

    await platform.init();
    const game = createGame({ THREE, scene, camera, renderer, isSoftwareGl, blueprint, studio, hud, sdk: platform });

    document.getElementById("play-btn").addEventListener("click", async () => {
      if (INTERSTITIAL_ON_REPLAY && runsPlayed > 0 && mode === "gameover") {
        await platform.showInterstitial("between-runs");
      }
      runsPlayed++; usedContinue = false;
      score = 0; lives = 3; wave = 1; updateStats();
      mode = "playing"; paused = false;
      overlayEl.classList.add("hidden");
      touchPad.classList.add("active");
      game.reset?.();
      platform.gameplayStart();
    });

    continueBtn.addEventListener("click", async () => {
      const ok = await platform.showRewarded("second-wind");
      if (!ok) return;
      usedContinue = true;
      const keepScore = score, keepWave = wave;
      if (typeof game.continueRun === "function") game.continueRun();
      else game.reset?.();
      score = keepScore; wave = keepWave; lives = Math.max(2, lives); updateStats();
      mode = "playing"; paused = false;
      overlayEl.classList.add("hidden");
      touchPad.classList.add("active");
      hud.toast("Second Wind Granted!");
      platform.gameplayStart();
    });

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    let firstFrame = false;
    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!paused) {
        if (hitStopSec > 0) hitStopSec = Math.max(0, hitStopSec - dt);
        else game.update(dt, input, mode);
      }
      input.actionPressed = false; input.specialPressed = false;
      if (composer) composer.render(); else renderer.render(scene, camera);
      if (!firstFrame) { firstFrame = true; platform.firstFrameReady(); }
    }
    loop();
  </script>
</body>
</html>`;
}
