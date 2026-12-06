import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import type { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { createStudioKit, type StudioLightingRefs } from "./studioKit";
import { createWorldCraftKit } from "./worldCraft";
import { getLightingPreset } from "./lightingPresets";
import { createSkyDomeMesh } from "./proceduralTextures";
import { platformSdk } from "./platformSdk";
import { proceduralAudio } from "./proceduralAudio";
import {
  applyPostFxGradeToPass,
  createStylizedGradePass,
} from "./vfxPostFx";
import { ensureMotionEngineSynced, tickMotionEngine } from "./motionStudio";
import {
  applyHeroLiveryAndDecalToScene,
  create3DWorldDecalRig,
  extractDecalFromSource,
  update3DWorldDecalRig,
} from "./decalSystem";
import {
  DEFAULT_STUDIO_TUNING,
  type AtmosphereControllerHandle,
  type CameraMode,
  type Game3DBlueprint,
  type GameContext3D,
  type GameDecalConfig,
  type GameInstance3D,
  type HudBridge,
  type HudSnapshot,
  type InputState3D,
  type PlayMode,
  type PostFxConfig,
  type PostFxGradeId,
  type PostFxKit,
  type StudioKit,
  type StudioTuningState,
} from "./types";

const FORBIDDEN_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bwindow\b/, label: "window" },
  { re: /\bdocument\b/, label: "document" },
  { re: /\bfetch\s*\(/, label: "fetch()" },
  { re: /\bXMLHttpRequest\b/, label: "XMLHttpRequest" },
  { re: /\bWebSocket\b/, label: "WebSocket" },
  { re: /\blocalStorage\b/, label: "localStorage" },
  { re: /\beval\s*\(/, label: "eval()" },
];

export function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function compileGameFactory(source: string): (ctx: GameContext3D) => GameInstance3D {
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.re.test(stripped)) {
      throw new Error(`Disallowed browser global detected: ${rule.label}`);
    }
  }

  const wrapped = `"use strict";\n${source}\nif (typeof createGame !== "function") { throw new Error("Game module must define function createGame(ctx)"); }\nreturn createGame;`;
  const factoryBuilder = new Function(wrapped) as () => (ctx: GameContext3D) => GameInstance3D;
  return factoryBuilder();
}

export interface HostCallbacks {
  onHudUpdate?: (hud: HudSnapshot) => void;
  onModeChange?: (mode: PlayMode) => void;
  onSwipeFeed?: (delta: number) => void;
  onError?: (message: string) => void;
}

export class ThreeGameHost {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private activePostFxGrade: PostFxGradeId = "crisp";
  private baseChromatic = 0.0006;
  private chromaticPulse = 0;
  private bloomEnabled = true;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture;
  private isSoftwareGl: boolean;
  private callbacks: HostCallbacks;

  private trackedTextures: THREE.Texture[] = [];
  private activeGame: GameInstance3D | null = null;
  private activeStudio: StudioKit | null = null;
  private activeBlueprint: Game3DBlueprint | null = null;
  private decalRig: THREE.Group | null = null;
  private mode: PlayMode = "attract";
  private cameraMode: CameraMode = "follow";
  private paused = false;
  private destroyed = false;
  private firstFrameRendered = false;
  private hitStopRemaining = 0;
  private usedContinueThisRun = false;
  private lightingRefs: StudioLightingRefs | null = null;
  private hostAtmosphere: AtmosphereControllerHandle | null = null;
  private tuning: StudioTuningState = {
    ...DEFAULT_STUDIO_TUNING,
    rules: { ...DEFAULT_STUDIO_TUNING.rules },
  };
  private comboShieldReady = false;
  private lastRawScore = 0;
  private frameId = 0;
  private lastTime = 0;
  // Adaptive Frame-Time Governor (hardware GPU interleaved quality ladder)
  private frameTimeEmaMs = 16.6;
  private perfSampleCount = 0;
  private qualityTier = 0; // 0 = full DPR, 1 = 0.85x DPR, 2 = 0.7x DPR
  private resizeObserver: ResizeObserver | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  private hudState: HudSnapshot = {
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    combo: 1,
    speed: null,
    energy: 100,
    toast: null,
    gameOverReason: null,
    canContinue: true,
  };

  private input: InputState3D = {
    left: false,
    right: false,
    up: false,
    down: false,
    moveX: 0,
    moveY: 0,
    lookX: 0,
    lookY: 0,
    gyroActive: false,
    action: false,
    actionPressed: false,
    special: false,
    specialPressed: false,
    pointerX: 0,
    pointerY: 0,
    pointerDown: false,
  };

  private kbInput = { left: false, right: false, up: false, down: false };
  private analogInput = { x: 0, y: 0, active: false, gyroActive: false };
  private gpPrevAction = false;
  private gpPrevSpecial = false;

  private touchSteerOrigin: { x: number; y: number } | null = null;
  private attractSwipeOrigin: { x: number; y: number; triggered: boolean } | null = null;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: HostCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.06, 700);
    this.camera.position.set(0, 8, 16);
    this.scene.add(this.camera);

    // Mandatory studio environment reflection via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTexture;

    ensureMotionEngineSynced();

    // Hardware GPU HDR Selective Bloom + Unified Stylized Grade Post-Processing (strictly bypassed on software WebGL)
    if (!this.isSoftwareGl) {
      try {
        const composer = new EffectComposer(this.renderer);
        composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        composer.setSize(width, height);
        const renderPass = new RenderPass(this.scene, this.camera);
        composer.addPass(renderPass);

        const bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, width >> 1), Math.max(1, height >> 1)),
          0.34, // crisp restrained HDR strength
          0.42, // tight optical radius
          0.92  // only true HDR emissives & specular highlights bloom
        );
        composer.addPass(bloomPass);

        const gradePass = createStylizedGradePass();
        composer.addPass(gradePass);
        composer.addPass(new OutputPass());

        this.composer = composer;
        this.bloomPass = bloomPass;
        this.gradePass = gradePass;
      } catch {
        this.composer = null;
        this.bloomPass = null;
        this.gradePass = null;
      }
    }

    this.onKeyDownBound = (e) => this.handleKey(e, true);
    this.onKeyUpBound = (e) => this.handleKey(e, false);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerUpBound = () => {
      this.input.pointerDown = false;
      this.input.action = false;
      this.attractSwipeOrigin = null;
      if (this.touchSteerOrigin) {
        this.touchSteerOrigin = null;
        this.input.left = false;
        this.input.right = false;
        this.input.up = false;
        this.input.down = false;
      }
    };
    this.onContextLostBound = (e) => {
      e.preventDefault();
      this.paused = true;
    };
    this.onContextRestoredBound = () => {
      this.paused = false;
      this.lastTime = performance.now();
    };

    window.addEventListener("keydown", this.onKeyDownBound);
    window.addEventListener("keyup", this.onKeyUpBound);
    this.renderer.domElement.addEventListener("pointermove", this.onPointerMoveBound);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDownBound);
    window.addEventListener("pointerup", this.onPointerUpBound);
    window.addEventListener("pointercancel", this.onPointerUpBound);
    this.renderer.domElement.addEventListener("webglcontextlost", this.onContextLostBound);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.onContextRestoredBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private handleResize(): void {
    if (this.destroyed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, width >> 1), Math.max(1, height >> 1));
    }
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  private handleKey(e: KeyboardEvent, pressed: boolean): void {
    if (this.isTypingTarget(e.target)) return;
    const key = e.key.toLowerCase();

    if (
      ["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key) &&
      this.mode === "playing"
    ) {
      e.preventDefault();
    }

    if (key === "arrowleft" || key === "a") this.kbInput.left = pressed;
    else if (key === "arrowright" || key === "d") this.kbInput.right = pressed;
    else if (key === "arrowup" || key === "w") this.kbInput.up = pressed;
    else if (key === "arrowdown" || key === "s") this.kbInput.down = pressed;
    else if (key === " " || key === "z") {
      if (pressed && !this.input.action) this.input.actionPressed = true;
      this.input.action = pressed;
    } else if (key === "shift" || key === "x" || key === "e") {
      if (pressed && !this.input.special) this.input.specialPressed = true;
      this.input.special = pressed;
    }
    this.syncCompositeInput();
  }

  private handlePointerMove(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.input.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.input.pointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

    // Responsive touch drag steering only when console joystick/gyro is not driving input
    if (
      e.pointerType === "touch" &&
      this.touchSteerOrigin &&
      this.mode === "playing" &&
      !this.analogInput.active &&
      !this.analogInput.gyroActive
    ) {
      const dx = e.clientX - this.touchSteerOrigin.x;
      const dy = e.clientY - this.touchSteerOrigin.y;
      const nx = THREE.MathUtils.clamp(dx / 64, -1, 1);
      const ny = THREE.MathUtils.clamp(-dy / 64, -1, 1);
      this.input.moveX = Math.abs(nx) > 0.14 ? nx : 0;
      this.input.moveY = Math.abs(ny) > 0.14 ? ny : 0;
      this.input.left = this.input.moveX < -0.22;
      this.input.right = this.input.moveX > 0.22;
      this.input.up = this.input.moveY > 0.22;
      this.input.down = this.input.moveY < -0.22;
    } else if (this.attractSwipeOrigin && !this.attractSwipeOrigin.triggered && this.mode === "attract") {
      const dx = e.clientX - this.attractSwipeOrigin.x;
      const dy = e.clientY - this.attractSwipeOrigin.y;
      if (Math.abs(dy) > 54 && Math.abs(dy) > Math.abs(dx) * 1.35) {
        this.attractSwipeOrigin.triggered = true;
        this.callbacks.onSwipeFeed?.(dy < 0 ? 1 : -1);
      }
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button === 2) {
      this.input.special = true;
      this.input.specialPressed = true;
      return;
    }
    this.input.pointerDown = true;
    if (this.mode === "attract") {
      this.attractSwipeOrigin = { x: e.clientX, y: e.clientY, triggered: false };
    }
    if (e.pointerType === "touch" && this.mode === "playing") {
      this.touchSteerOrigin = { x: e.clientX, y: e.clientY };
    }
    if (this.mode === "playing" && e.pointerType !== "touch") {
      this.input.action = true;
      this.input.actionPressed = true;
    }
  }

  /** Console-grade proportional analog stick or device gyroscope tilt input (-1..1) */
  public setAnalogMove(
    x: number,
    y: number,
    opts?: { active?: boolean; gyroActive?: boolean }
  ): void {
    const cx = THREE.MathUtils.clamp(Number.isFinite(x) ? x : 0, -1, 1);
    const cy = THREE.MathUtils.clamp(Number.isFinite(y) ? y : 0, -1, 1);
    this.analogInput.x = Math.abs(cx) < 0.04 ? 0 : cx;
    this.analogInput.y = Math.abs(cy) < 0.04 ? 0 : cy;
    this.analogInput.active =
      opts?.active !== undefined
        ? opts.active
        : Math.hypot(this.analogInput.x, this.analogInput.y) > 0.04;
    if (opts?.gyroActive !== undefined) {
      this.analogInput.gyroActive = opts.gyroActive;
    }
    this.syncCompositeInput();
  }

  /** Console-grade right-thumb drag or twin-stick camera look impulse */
  public setAnalogLook(dx: number, dy: number): void {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    this.input.lookX = THREE.MathUtils.clamp(this.input.lookX + dx, -2.5, 2.5);
    this.input.lookY = THREE.MathUtils.clamp(this.input.lookY + dy, -2.5, 2.5);
  }

  /** Allows on-screen console touch triggers to drive input */
  public setVirtualInput(
    key: "left" | "right" | "up" | "down" | "action" | "special",
    pressed: boolean
  ): void {
    if (key === "action") {
      if (pressed && !this.input.action) this.input.actionPressed = true;
      this.input.action = pressed;
    } else if (key === "special") {
      if (pressed && !this.input.special) this.input.specialPressed = true;
      this.input.special = pressed;
    } else {
      this.kbInput[key] = pressed;
      this.syncCompositeInput();
    }
  }

  private syncCompositeInput(): void {
    const kbX = (this.kbInput.right ? 1 : 0) - (this.kbInput.left ? 1 : 0);
    const kbY = (this.kbInput.up ? 1 : 0) - (this.kbInput.down ? 1 : 0);

    let gpX = 0;
    let gpY = 0;
    let gpLookX = 0;
    let gpLookY = 0;
    let gpActive = false;

    if (typeof navigator !== "undefined" && typeof navigator.getGamepads === "function") {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (!pad || !pad.connected) continue;
        const ax0 = pad.axes[0] ?? 0;
        const ax1 = -(pad.axes[1] ?? 0);
        if (Math.hypot(ax0, ax1) > 0.16) {
          gpX = THREE.MathUtils.clamp(ax0, -1, 1);
          gpY = THREE.MathUtils.clamp(ax1, -1, 1);
          gpActive = true;
        }
        const rx = pad.axes[2] ?? 0;
        const ry = -(pad.axes[3] ?? 0);
        if (Math.hypot(rx, ry) > 0.18) {
          gpLookX = rx * 0.08;
          gpLookY = ry * 0.08;
        }
        const aPressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
        const bPressed = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed || pad.buttons[6]?.pressed);
        if (aPressed && !this.gpPrevAction) this.input.actionPressed = true;
        if (aPressed || this.gpPrevAction) this.input.action = aPressed;
        if (bPressed && !this.gpPrevSpecial) this.input.specialPressed = true;
        if (bPressed || this.gpPrevSpecial) this.input.special = bPressed;
        this.gpPrevAction = aPressed;
        this.gpPrevSpecial = bPressed;
        break;
      }
    }

    let finalX = kbX;
    let finalY = kbY;
    if (gpActive) {
      finalX = gpX;
      finalY = gpY;
    } else if (this.analogInput.active || this.analogInput.gyroActive) {
      finalX = Math.abs(this.analogInput.x) > 0.02 ? this.analogInput.x : kbX;
      finalY = Math.abs(this.analogInput.y) > 0.02 ? this.analogInput.y : kbY;
    }

    this.input.moveX = THREE.MathUtils.clamp(finalX, -1, 1);
    this.input.moveY = THREE.MathUtils.clamp(finalY, -1, 1);
    this.input.gyroActive = this.analogInput.gyroActive;
    if (gpLookX !== 0 || gpLookY !== 0) {
      this.input.lookX = THREE.MathUtils.clamp(this.input.lookX + gpLookX, -2.5, 2.5);
      this.input.lookY = THREE.MathUtils.clamp(this.input.lookY + gpLookY, -2.5, 2.5);
    }

    const digitalThreshold = 0.22;
    this.input.left = this.kbInput.left || this.input.moveX < -digitalThreshold;
    this.input.right = this.kbInput.right || this.input.moveX > digitalThreshold;
    this.input.up = this.kbInput.up || this.input.moveY > digitalThreshold;
    this.input.down = this.kbInput.down || this.input.moveY < -digitalThreshold;
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate?.({ ...this.hudState });
  }

  private createHudBridge(): HudBridge {
    return {
      setScore: (n) => {
        const raw = Math.max(0, Math.floor(Number(n) || 0));
        const delta = raw - this.lastRawScore;
        this.lastRawScore = raw;
        const next =
          this.tuning.rules.doubleScore && delta > 0
            ? Math.max(0, Math.floor(this.hudState.score + delta * 2))
            : raw;
        if (next !== this.hudState.score) {
          this.hudState.score = next;
          if (next > this.hudState.best) this.hudState.best = next;
          if (this.mode === "playing") {
            platformSdk.sendScore(next);
          }
          this.emitHud();
        }
      },
      addScore: (delta) => {
        const rawDelta = Number(delta) || 0;
        const mult = this.tuning.rules.doubleScore && rawDelta > 0 ? 2 : 1;
        const next = Math.max(0, Math.floor(this.hudState.score + rawDelta * mult));
        this.lastRawScore = Math.max(0, Math.floor(this.lastRawScore + rawDelta));
        if (next !== this.hudState.score) {
          this.hudState.score = next;
          if (next > this.hudState.best) this.hudState.best = next;
          if (this.mode === "playing") {
            platformSdk.sendScore(next);
          }
          this.emitHud();
        }
      },
      setLives: (n) => {
        const rawLives = Math.max(0, Math.floor(Number(n) || 0));
        const bonus = this.tuning.rules.extraLives ? 2 : 0;
        const next = rawLives + bonus;
        if (
          this.tuning.rules.comboShield &&
          this.comboShieldReady &&
          next < this.hudState.lives &&
          this.mode === "playing"
        ) {
          this.comboShieldReady = false;
          this.hudState.toast = "COMBO SHIELD BLOCKED HIT!";
          this.emitHud();
          if (this.toastTimer) clearTimeout(this.toastTimer);
          this.toastTimer = setTimeout(() => {
            this.hudState.toast = null;
            this.emitHud();
          }, 1800);
          return;
        }
        if (next !== this.hudState.lives) {
          this.hudState.lives = next;
          this.emitHud();
        }
      },
      setWave: (n) => {
        const next = Math.max(1, Math.floor(Number(n) || 1));
        if (next !== this.hudState.wave) {
          if (next > this.hudState.wave && this.mode === "playing") {
            platformSdk.notifyLevelComplete(this.hudState.wave);
          }
          this.hudState.wave = next;
          this.emitHud();
        }
      },
      setCombo: (n) => {
        const next = Math.max(1, Math.floor(Number(n) || 1));
        if (this.tuning.rules.comboShield && next >= 5 && !this.comboShieldReady) {
          this.comboShieldReady = true;
          this.hudState.toast = "COMBO SHIELD CHARGED";
          if (this.toastTimer) clearTimeout(this.toastTimer);
          this.toastTimer = setTimeout(() => {
            this.hudState.toast = null;
            this.emitHud();
          }, 1600);
        }
        if (next !== this.hudState.combo) {
          this.hudState.combo = next;
          this.emitHud();
        }
      },
      setSpeed: (n) => {
        const next = n === null ? null : Math.max(0, Math.round(n));
        if (next !== this.hudState.speed) {
          this.hudState.speed = next;
          this.emitHud();
        }
      },
      setEnergy: (pct) => {
        const next = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
        if (Math.abs(next - this.hudState.energy) >= 2 || next === 0 || next === 100) {
          this.hudState.energy = next;
          this.emitHud();
        }
      },
      toast: (msg) => {
        this.hudState.toast = String(msg).slice(0, 48);
        this.emitHud();
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => {
          this.hudState.toast = null;
          this.emitHud();
        }, 2100);
      },
      gameOver: (reason) => {
        if (this.mode !== "playing") return;
        this.mode = "gameover";
        this.hudState.gameOverReason = reason ? String(reason).slice(0, 64) : "Run complete";
        this.hudState.canContinue = !this.usedContinueThisRun;
        platformSdk.notifyGameOver(this.hudState.score);
        this.callbacks.onModeChange?.("gameover");
        this.emitHud();
      },
    };
  }

  private clearActiveScene(): void {
    try {
      this.activeGame?.dispose?.();
    } catch {
      // ignore dispose errors
    }
    this.activeGame = null;

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });

    while (this.camera.children.length > 0) {
      const child = this.camera.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      this.camera.remove(child);
    }
    this.camera.position.set(0, 8, 16);
    this.camera.rotation.set(0, 0, 0);
    this.camera.quaternion.identity();

    if (this.activeStudio) {
      this.activeStudio.motion.disposeAll();
      this.activeStudio.shaders.disposeAll();
      this.activeStudio.vfx.disposeAll();
      this.activeStudio.systems.disposeAll();
      this.activeStudio.animator.clear();
      this.activeStudio.particles.clear();
      this.activeStudio = null;
    }
    proceduralAudio.stopAmbience();
    this.activePostFxGrade = "crisp";
    this.baseChromatic = 0.0006;
    this.chromaticPulse = 0;
    applyPostFxGradeToPass(this.gradePass, { grade: "crisp" });

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    this.scene.add(this.camera);
    for (const tex of this.trackedTextures) {
      tex.dispose();
    }
    this.trackedTextures = [];
    if (this.hostAtmosphere) {
      this.hostAtmosphere.dispose();
      this.hostAtmosphere = null;
    }
    this.decalRig = null;
    this.lightingRefs = null;
    this.scene.fog = null;
    this.scene.background = new THREE.Color("#090b10");
    this.scene.environment = this.envTexture;
  }

  public applyDecal(decal: GameDecalConfig): void {
    if (!this.activeBlueprint) return;
    if (this.decalRig) {
      this.scene.remove(this.decalRig);
      this.decalRig.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      this.decalRig = null;
    }

    this.activeBlueprint = {
      ...this.activeBlueprint,
      decal,
    };
    const rig = create3DWorldDecalRig(
      THREE,
      decal,
      this.activeBlueprint.title,
      (tex) => this.trackedTextures.push(tex)
    );
    this.scene.add(rig);
    this.decalRig = rig;

    applyHeroLiveryAndDecalToScene(
      THREE,
      this.scene,
      decal,
      (tex) => this.trackedTextures.push(tex)
    );
  }

  /**
   * Verifies a candidate AI-generated Three.js game script in an isolated offscreen Scene
   * by compiling it, calling createGame(ctx), and executing 30 simulated ticks.
   */
  public verifySource(
    source: string,
    blueprint: Game3DBlueprint
  ): { ok: true; meshCount: number } | { ok: false; error: string } {
    const testScene = new THREE.Scene();
    testScene.environment = this.envTexture;
    const testCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 700);
    testScene.add(testCam);
    const tempTextures: THREE.Texture[] = [];
    let verifyStudio: ReturnType<typeof createStudioKit> | null = null;

    try {
      const factory = compileGameFactory(source);
      const noopHud: HudBridge = {
        setScore: () => {},
        addScore: () => {},
        setLives: () => {},
        setWave: () => {},
        setCombo: () => {},
        setSpeed: () => {},
        setEnergy: () => {},
        toast: () => {},
        gameOver: () => {},
      };
      const noopSdk = {
        getProvider: () => "sandbox" as const,
        levelComplete: () => {},
        sendScore: () => {},
        showInterstitial: async () => false,
        showRewarded: async () => false,
        saveData: async () => {},
        loadData: async () => null,
      };
      const studio = createStudioKit({
        scene: testScene,
        camera: testCam,
        renderer: this.renderer,
        isSoftwareGl: this.isSoftwareGl,
        getCameraMode: () => "follow",
        trackTexture: (t) => tempTextures.push(t),
      });
      verifyStudio = studio;

      const instance = factory({
        THREE,
        scene: testScene,
        camera: testCam,
        renderer: this.renderer,
        isSoftwareGl: this.isSoftwareGl,
        blueprint,
        studio,
        hud: noopHud,
        sdk: noopSdk,
      });

      if (!instance || typeof instance.update !== "function") {
        return {
          ok: false,
          error: "createGame(ctx) must return an object with an update(dt, input, mode) method",
        };
      }

      const simInput: InputState3D = {
        left: false,
        right: false,
        up: false,
        down: false,
        moveX: 0,
        moveY: 0,
        lookX: 0,
        lookY: 0,
        gyroActive: false,
        action: false,
        actionPressed: false,
        special: false,
        specialPressed: false,
        pointerX: 0,
        pointerY: 0,
        pointerDown: false,
      };

      for (let i = 0; i < 30; i++) {
        simInput.left = i >= 8 && i < 14;
        simInput.right = i >= 16 && i < 22;
        simInput.action = i === 10 || i === 20;
        simInput.actionPressed = i === 10 || i === 20;
        simInput.special = i === 24;
        simInput.specialPressed = i === 24;
        instance.update(1 / 60, simInput, i < 5 ? "attract" : "playing");
      }

      let meshCount = 0;
      let lightCount = 0;
      let invalidTransform = false;
      testScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
          meshCount++;
          if (
            !Number.isFinite(obj.position.x) ||
            !Number.isFinite(obj.position.y) ||
            !Number.isFinite(obj.position.z)
          ) {
            invalidTransform = true;
          }
        }
        if ((obj as THREE.Light).isLight) {
          lightCount++;
        }
      });

      const badCamera =
        !Number.isFinite(testCam.position.x) ||
        !Number.isFinite(testCam.position.y) ||
        !Number.isFinite(testCam.position.z);

      instance.dispose?.();
      if (badCamera || invalidTransform) {
        return {
          ok: false,
          error: "World-Taste audit failed: NaN or non-finite 3D camera/mesh position detected during simulation",
        };
      }
      if (meshCount < 5) {
        return {
          ok: false,
          error: `World-Taste audit failed: scene built only ${meshCount} 3D meshes; expected rich multi-part 3D geometry & environment`,
        };
      }
      if (lightCount < 1) {
        return {
          ok: false,
          error: "World-Taste audit failed: no lights found in scene (call ctx.studio.setupLighting)",
        };
      }

      return { ok: true, meshCount };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      verifyStudio?.motion.disposeAll();
      verifyStudio?.shaders.disposeAll();
      verifyStudio?.vfx.disposeAll();
      verifyStudio?.systems.disposeAll();
      verifyStudio?.animator.clear();
      proceduralAudio.stopAmbience();
      testScene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      tempTextures.forEach((t) => t.dispose());
    }
  }

  public loadGame(
    source: string,
    blueprint: Game3DBlueprint,
    opts: { bestScore?: number; startMode?: PlayMode } = {}
  ): { ok: boolean; error?: string } {
    this.clearActiveScene();
    this.activeBlueprint = blueprint;
    this.paused = false;
    this.hitStopRemaining = 0;
    this.usedContinueThisRun = false;
    this.comboShieldReady = false;
    this.lastRawScore = 0;
    this.mode = opts.startMode ?? "attract";
    this.hudState = {
      score: 0,
      best: opts.bestScore ?? 0,
      lives: this.tuning.rules.extraLives ? 5 : 3,
      wave: 1,
      combo: 1,
      speed: null,
      energy: 100,
      toast: null,
      gameOverReason: null,
      canContinue: true,
    };

    try {
      const factory = compileGameFactory(source);
      const postFxBridge: PostFxKit = {
        configure: (config: PostFxConfig) => {
          const applied = applyPostFxGradeToPass(this.gradePass, config);
          this.activePostFxGrade = applied.grade;
          if (this.gradePass) {
            this.baseChromatic = Number(this.gradePass.uniforms.uChromatic.value) || 0.0006;
          }
          if (this.bloomPass && applied.bloomStrength !== undefined) {
            this.bloomPass.strength = THREE.MathUtils.clamp(applied.bloomStrength, 0, 1.15);
          }
        },
        pulseChromatic: (amount = 0.0085) => {
          this.chromaticPulse = Math.max(this.chromaticPulse, Math.min(0.02, amount));
        },
        getGrade: () => this.activePostFxGrade,
        reset: () => {
          this.activePostFxGrade = "crisp";
          this.baseChromatic = 0.0006;
          this.chromaticPulse = 0;
          applyPostFxGradeToPass(this.gradePass, { grade: "crisp" });
        },
      };

      const studio = createStudioKit({
        scene: this.scene,
        camera: this.camera,
        renderer: this.renderer,
        isSoftwareGl: this.isSoftwareGl,
        getCameraMode: () => this.cameraMode,
        getFovOffset: () => this.tuning.fov - 60,
        trackTexture: (t) => this.trackedTextures.push(t),
        onHitStop: (sec) => {
          if (!this.tuning.rules.slowMoImpact) return;
          this.hitStopRemaining = Math.max(this.hitStopRemaining, sec * 1.15);
        },
        onLightingSetup: (refs) => {
          this.lightingRefs = refs;
        },
        postFx: postFxBridge,
      });

      this.camera.fov = this.tuning.fov;
      this.camera.updateProjectionMatrix();

      const instance = factory({
        THREE,
        scene: this.scene,
        camera: this.camera,
        renderer: this.renderer,
        isSoftwareGl: this.isSoftwareGl,
        blueprint,
        studio,
        hud: this.createHudBridge(),
        sdk: platformSdk.createGameBridge(),
      });

      if (!instance || typeof instance.update !== "function") {
        throw new Error("Game module must return { update(dt, input, mode) }");
      }

      this.activeStudio = studio;
      this.activeGame = instance;
      const initialDecal = extractDecalFromSource(source, blueprint);
      this.applyDecal(initialDecal);
      this.applyTuning(this.tuning);
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      if (this.mode === "playing") {
        platformSdk.notifyGameplayStart();
      } else {
        platformSdk.notifyGameplayStop("attract");
      }

      this.callbacks.onModeChange?.(this.mode);
      this.emitHud();
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onError?.(msg);
      return { ok: false, error: msg };
    }
  }

  public startPlaying(): void {
    this.paused = false;
    this.hitStopRemaining = 0;
    this.usedContinueThisRun = false;
    this.comboShieldReady = false;
    this.lastRawScore = 0;
    this.mode = "playing";
    this.hudState = {
      ...this.hudState,
      score: 0,
      lives: this.tuning.rules.extraLives ? 5 : 3,
      wave: 1,
      combo: 1,
      energy: 100,
      gameOverReason: null,
      canContinue: true,
    };
    this.activeGame?.reset?.();
    platformSdk.notifyGameplayStart();
    this.callbacks.onModeChange?.("playing");
    this.emitHud();
  }

  /**
   * Live No-Code Studio Tuning: updates exposure, bloom, camera FOV, atmosphere lighting,
   * fog density, simulation timeScale, and GDevelop-style visual rule blocks in real time.
   */
  public applyTuning(next: StudioTuningState): void {
    const prevLighting = this.tuning.lightingOverride;
    this.tuning = {
      ...next,
      rules: { ...next.rules },
    };

    this.renderer.toneMappingExposure = THREE.MathUtils.clamp(next.exposure, 0.65, 1.8);
    if (this.bloomPass) {
      this.bloomPass.strength = THREE.MathUtils.clamp(next.bloomStrength, 0, 1.4);
    }

    const clampedFov = THREE.MathUtils.clamp(next.fov, 44, 88);
    if (Math.abs(this.camera.fov - clampedFov) > 0.25) {
      this.camera.fov = clampedFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.lightingRefs) {
      const targetPresetId = next.lightingOverride ?? this.activeBlueprint?.lighting;
      if (targetPresetId && prevLighting !== next.lightingOverride) {
        const palette = getLightingPreset(targetPresetId);
        this.lightingRefs.baseFogDensity = palette.fogDensity;
        this.scene.background = new THREE.Color(palette.fogColor);
        this.lightingRefs.keyLight.color.set(palette.keyColor);
        this.lightingRefs.keyLight.intensity = palette.keyIntensity;
        this.lightingRefs.keyLight.position.set(...palette.keyPosition);
        this.lightingRefs.hemiLight.color.set(palette.hemiSky);
        this.lightingRefs.hemiLight.groundColor.set(palette.hemiGround);
        this.lightingRefs.hemiLight.intensity = palette.hemiIntensity;
        this.lightingRefs.rimLight.color.set(palette.rimColor);
        this.lightingRefs.rimLight.intensity = palette.rimIntensity;
        this.lightingRefs.rimLight.position.set(...palette.rimPosition);

        // Swap sky dome cleanly
        const oldSky = this.lightingRefs.skyDome;
        if (oldSky.parent) oldSky.parent.remove(oldSky);
        oldSky.geometry.dispose();
        if (Array.isArray(oldSky.material)) oldSky.material.forEach((m) => m.dispose());
        else oldSky.material.dispose();

        const newSky = createSkyDomeMesh(palette.skyTop, palette.skyHorizon, palette.skyBottom);
        this.scene.add(newSky);
        this.lightingRefs.skyDome = newSky;

        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.set(palette.fogColor);
        } else {
          this.scene.fog = new THREE.FogExp2(palette.fogColor, palette.fogDensity);
        }
      }

      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density =
          this.lightingRefs.baseFogDensity * THREE.MathUtils.clamp(next.fogMultiplier, 0.15, 2.5);
      }
    }

    // Live StarKnightt World-Craft Weather & Autonomous Day/Night Cycle Overlay
    const needsHostAtmo = next.weatherOverride !== null || next.dayCycleSpeed > 0;
    if (needsHostAtmo) {
      if (!this.hostAtmosphere) {
        const wc = createWorldCraftKit({
          scene: this.scene,
          camera: this.camera,
          isSoftwareGl: this.isSoftwareGl,
          getLightingRefs: () => this.lightingRefs,
        });
        this.hostAtmosphere = wc.createAtmosphereController({
          initialTimeOfDay: 16.2,
          cycleSpeed: next.dayCycleSpeed,
          weather: next.weatherOverride ?? "clear",
        });
      } else {
        this.hostAtmosphere.setWeather(next.weatherOverride ?? "clear");
        this.hostAtmosphere.setCycleSpeed(next.dayCycleSpeed);
      }
    } else if (this.hostAtmosphere) {
      this.hostAtmosphere.dispose();
      this.hostAtmosphere = null;
    }
  }

  /**
   * Rewarded Ad Second Wind: keeps the player's score & wave and restores vitality.
   * Uses the game's optional continueRun() hook, or resets state while restoring score/wave.
   */
  public continueAfterReward(): void {
    if (this.mode !== "gameover") return;
    const preservedScore = this.hudState.score;
    const preservedBest = this.hudState.best;
    const preservedWave = this.hudState.wave;

    this.usedContinueThisRun = true;
    this.paused = false;
    this.hitStopRemaining = 0;
    this.mode = "playing";

    if (typeof this.activeGame?.continueRun === "function") {
      this.activeGame.continueRun();
    } else {
      this.activeGame?.reset?.();
    }

    this.hudState = {
      ...this.hudState,
      score: preservedScore,
      best: preservedBest,
      lives: Math.max(2, this.hudState.lives),
      wave: preservedWave,
      energy: 100,
      gameOverReason: null,
      canContinue: false,
      toast: "Second Wind Granted!",
    };
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.hudState.toast = null;
      this.emitHud();
    }, 2200);

    platformSdk.notifyGameplayStart();
    this.callbacks.onModeChange?.("playing");
    this.emitHud();
  }

  public setMode(mode: PlayMode): void {
    this.mode = mode;
    if (mode === "playing") {
      this.paused = false;
      this.hudState.gameOverReason = null;
      this.activeGame?.reset?.();
      platformSdk.notifyGameplayStart();
    } else {
      platformSdk.notifyGameplayStop(mode);
    }
    this.callbacks.onModeChange?.(mode);
    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) {
      platformSdk.notifyGameplayStop("paused");
    } else {
      this.lastTime = performance.now();
      if (this.mode === "playing") {
        platformSdk.notifyGameplayStart();
      }
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public isBloomSupported(): boolean {
    return Boolean(this.composer && !this.isSoftwareGl);
  }

  public setBloomEnabled(enabled: boolean): void {
    this.bloomEnabled = enabled;
  }

  public isBloomEnabled(): boolean {
    return this.bloomEnabled && this.isBloomSupported();
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ["follow", "wide", "cinematic"];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.cameraMode = next;
    return next;
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public getActiveBlueprint(): Game3DBlueprint | null {
    return this.activeBlueprint;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== "function") {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.destroyed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.paused && this.activeGame) {
      this.syncCompositeInput();
      if (this.hitStopRemaining > 0) {
        this.hitStopRemaining = Math.max(0, this.hitStopRemaining - dt);
      } else {
        try {
          // Single-loop synchronized Anime.js motion tick
          tickMotionEngine();
          const speedMult =
            THREE.MathUtils.clamp(this.tuning.timeScale, 0.45, 2.1) *
            (this.tuning.rules.turboSpeed ? 1.25 : 1.0);
          const simDt = Math.min(dt * speedMult, 0.05);
          this.activeStudio?.particles.beginFrame?.();
          this.activeGame.update(simDt, this.input, this.mode);
          this.activeStudio?.particles.stepIfIdle?.(simDt);
          this.activeStudio?.shaders.updateAll(simDt, this.camera.position);
          this.activeStudio?.vfx.updateAll(simDt, this.camera.position);
          this.activeStudio?.systems.updateAll(simDt, this.camera.position);
          this.activeStudio?.animator.update(simDt);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          this.callbacks.onError?.(`Runtime error: ${msg}`);
          this.paused = true;
        }
      }
    }

    // Decay impact chromatic aberration pulse smoothly
    if (this.gradePass && this.chromaticPulse > 0.0001) {
      this.chromaticPulse = THREE.MathUtils.damp(this.chromaticPulse, 0, 10, dt);
      this.gradePass.uniforms.uChromatic.value = this.baseChromatic + this.chromaticPulse;
    }

    // Animate 3D arena decals & holographic stadium banners at 60fps
    update3DWorldDecalRig(this.decalRig, now * 0.001);

    // Update live Weather & Day/Night Cycle overlay if active
    if (this.hostAtmosphere && !this.paused) {
      this.hostAtmosphere.update(dt);
    }

    // Keep sky dome centered on camera so endless highway/train/exploration worlds never outrun the sky
    if (this.lightingRefs?.skyDome) {
      this.lightingRefs.skyDome.position.copy(this.camera.position);
    }

    // Clear edge-triggered input flags & per-frame look deltas after each simulation step
    this.input.actionPressed = false;
    this.input.specialPressed = false;
    this.input.lookX = 0;
    this.input.lookY = 0;

    if (this.composer && this.bloomEnabled && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Adaptive Frame-Time Governor: lock silky 60fps across mobile & desktop
    if (!this.isSoftwareGl && !this.paused && rawDt > 0 && rawDt < 0.25) {
      this.frameTimeEmaMs = this.frameTimeEmaMs * 0.92 + rawDt * 1000 * 0.08;
      this.perfSampleCount++;
      if (this.perfSampleCount >= 45) {
        this.perfSampleCount = 0;
        const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
        const tiers = [baseDpr, Math.max(1, baseDpr * 0.8), Math.max(0.85, baseDpr * 0.65)];
        let nextTier = this.qualityTier;
        if (this.frameTimeEmaMs > 23.5 && this.qualityTier < 2) {
          nextTier = this.qualityTier + 1;
        } else if (this.frameTimeEmaMs < 15.2 && this.qualityTier > 0) {
          nextTier = this.qualityTier - 1;
        }
        if (nextTier !== this.qualityTier) {
          this.qualityTier = nextTier;
          this.renderer.setPixelRatio(tiers[nextTier]);
          if (this.composer) {
            this.composer.setPixelRatio(tiers[nextTier]);
          }
        }
      }
    }

    if (!this.firstFrameRendered && this.activeGame) {
      this.firstFrameRendered = true;
      platformSdk.notifyFirstFrameReady();
    }

    this.scheduleNextTick();
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.resizeObserver?.disconnect();
    window.removeEventListener("keydown", this.onKeyDownBound);
    window.removeEventListener("keyup", this.onKeyUpBound);
    this.renderer.domElement.removeEventListener("pointermove", this.onPointerMoveBound);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDownBound);
    window.removeEventListener("pointerup", this.onPointerUpBound);
    window.removeEventListener("pointercancel", this.onPointerUpBound);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.onContextLostBound);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.onContextRestoredBound);

    this.clearActiveScene();
    this.composer?.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
