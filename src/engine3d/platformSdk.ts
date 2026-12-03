import type {
  PlatformProvider,
  PlatformSdkBridge,
  PlatformSdkCompliance,
  PlatformSdkEvent,
} from "./types";

interface GameSnacksGlobal {
  game?: {
    firstFrameReady?: () => void;
    ready?: () => void;
    gameOver?: () => void;
    levelComplete?: (level: number) => void;
    onPause?: (cb: () => void) => void;
    onResume?: (cb: () => void) => void;
  };
  audio?: {
    isEnabled?: boolean;
    subscribe?: (cb: (isEnabled: boolean) => void) => void;
  };
  score?: {
    update?: (score: number) => void;
  };
  ad?: {
    break?: (opts: {
      type: "start" | "pause" | "next" | "browse" | "reward";
      name: string;
      beforeAd?: () => void;
      afterAd?: () => void;
      beforeReward?: (showAdFn: () => void) => void;
      adDismissed?: () => void;
      adViewed?: () => void;
      adBreakDone?: (info?: unknown) => void;
    }) => void;
  };
  storage?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
  };
}

interface PlaygamaBridgeGlobal {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  platform?: {
    id?: string;
    language?: string;
    sendMessage?: (message: string) => Promise<void> | void;
  };
  game?: {
    visibilityState?: string;
    on?: (event: string, cb: (state: string) => void) => void;
    off?: (event: string, cb: (state: string) => void) => void;
  };
  advertisement?: {
    showInterstitial?: (options?: Record<string, unknown>) => void;
    showRewarded?: (options?: Record<string, unknown>) => void;
    on?: (event: string, cb: (state: string) => void) => void;
    off?: (event: string, cb: (state: string) => void) => void;
  };
  storage?: {
    get?: (key: string) => Promise<unknown>;
    set?: (key: string, value: unknown) => Promise<void>;
  };
  leaderboard?: {
    isSupported?: boolean;
    setScore?: (options: Record<string, unknown>) => Promise<void>;
  };
}

export interface SimulatedAdState {
  active: boolean;
  kind: "interstitial" | "rewarded";
  placement: string;
  secondsLeft: number;
}

export interface PlatformSdkListeners {
  onPauseRequested?: () => void;
  onResumeRequested?: () => void;
  onAudioEnabledChanged?: (enabled: boolean) => void;
  onStateChanged?: (compliance: PlatformSdkCompliance, events: PlatformSdkEvent[]) => void;
  onSimulatedAdChanged?: (ad: SimulatedAdState | null) => void;
}

declare global {
  interface Window {
    GameSnacks?: GameSnacksGlobal;
    bridge?: PlaygamaBridgeGlobal;
  }
}

function nowStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

/**
 * Unified HTML5 Distribution SDK Adapter.
 * Connects automatically to Google GameSnacks (`window.GameSnacks`) or
 * Playgama Bridge (`window.bridge`) in production portals, and provides
 * an interactive compliance sandbox inside ThreeForge Studio.
 */
export class PlatformSdkManager {
  private provider: PlatformProvider = "sandbox";
  private platformId = "threeforge-sandbox";
  private listeners: PlatformSdkListeners = {};
  private events: PlatformSdkEvent[] = [];
  private nextEventId = 1;
  private lastScoreSentAt = 0;
  private lastScoreSentValue = -1;
  private initialized = false;
  private firstFrameSent = false;
  private gameplayActive = false;

  private compliance: PlatformSdkCompliance = {
    provider: "sandbox",
    platformId: "threeforge-sandbox",
    initialized: false,
    firstFrameReady: false,
    gameplayStarted: false,
    audioSubscribed: false,
    pauseResumeBound: false,
    scoreReported: false,
    storageAvailable: true,
    adBreakTested: false,
    rewardedTested: false,
    lastScoreSent: 0,
  };

  private simAdTimer: ReturnType<typeof setInterval> | null = null;
  private simAdResolver: ((ok: boolean) => void) | null = null;
  private simAdKind: "interstitial" | "rewarded" = "interstitial";

  public setListeners(listeners: PlatformSdkListeners): void {
    this.listeners = { ...this.listeners, ...listeners };
    this.emitState();
  }

  private log(method: string, detail: string): void {
    const entry: PlatformSdkEvent = {
      id: this.nextEventId++,
      time: nowStamp(),
      provider: this.provider,
      method,
      detail,
    };
    this.events = [entry, ...this.events].slice(0, 40);
    this.emitState();
  }

  private emitState(): void {
    this.listeners.onStateChanged?.({ ...this.compliance }, [...this.events]);
  }

  public getCompliance(): PlatformSdkCompliance {
    return { ...this.compliance };
  }

  public getEvents(): PlatformSdkEvent[] {
    return [...this.events];
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const gs = typeof window !== "undefined" ? window.GameSnacks : undefined;
    const pg = typeof window !== "undefined" ? window.bridge : undefined;

    if (gs && (gs.game || gs.score || gs.audio)) {
      this.provider = "gamesnacks";
      this.platformId = "gamesnacks";
      this.compliance.provider = "gamesnacks";
      this.compliance.platformId = "gamesnacks";

      // Subscribe to GameSnacks Audio toggle
      if (gs.audio?.subscribe) {
        gs.audio.subscribe((enabled) => {
          this.log("GameSnacks.audio.subscribe", `isEnabled=${enabled}`);
          this.listeners.onAudioEnabledChanged?.(Boolean(enabled));
        });
        this.compliance.audioSubscribed = true;
        if (typeof gs.audio.isEnabled === "boolean") {
          this.listeners.onAudioEnabledChanged?.(gs.audio.isEnabled);
        }
      }

      // Subscribe to GameSnacks lifecycle pause/resume
      if (gs.game?.onPause) {
        gs.game.onPause(() => {
          this.log("GameSnacks.game.onPause", "Host requested pause");
          this.listeners.onPauseRequested?.();
        });
      }
      if (gs.game?.onResume) {
        gs.game.onResume(() => {
          this.log("GameSnacks.game.onResume", "Host requested resume");
          this.listeners.onResumeRequested?.();
        });
      }
      this.compliance.pauseResumeBound = true;
      this.compliance.initialized = true;
      this.log("GameSnacks.init", "Connected to live Google GameSnacks host");
      return;
    }

    if (pg && typeof pg.initialize === "function") {
      this.provider = "playgama";
      this.compliance.provider = "playgama";
      try {
        await pg.initialize();
        this.platformId = pg.platform?.id || "playgama";
        this.compliance.platformId = this.platformId;

        if (pg.game?.on) {
          pg.game.on("visibility_state_changed", (state) => {
            this.log("bridge.game.visibility_state_changed", `state=${state}`);
            if (state === "hidden") {
              this.listeners.onPauseRequested?.();
              this.listeners.onAudioEnabledChanged?.(false);
            } else {
              this.listeners.onAudioEnabledChanged?.(true);
              this.listeners.onResumeRequested?.();
            }
          });
        }
        this.compliance.audioSubscribed = true;
        this.compliance.pauseResumeBound = true;
        this.compliance.initialized = true;
        this.log("bridge.initialize", `Connected to Playgama Bridge (${this.platformId})`);
        return;
      } catch (err) {
        this.log("bridge.initialize", `Fallback to sandbox (${String(err)})`);
      }
    }

    // Studio Sandbox mode (auto-binds browser visibilitychange just like a portal host)
    this.provider = "sandbox";
    this.platformId = "studio-sandbox";
    this.compliance.provider = "sandbox";
    this.compliance.platformId = "studio-sandbox";
    this.compliance.initialized = true;
    this.compliance.audioSubscribed = true;
    this.compliance.pauseResumeBound = true;

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.listeners.onPauseRequested?.();
        }
      });
    }
    this.log("sdk.init", "Dual-SDK ready (GameSnacks + Playgama Bridge sandbox)");
  }

  public notifyFirstFrameReady(): void {
    if (this.firstFrameSent) return;
    this.firstFrameSent = true;
    this.compliance.firstFrameReady = true;

    if (this.provider === "gamesnacks") {
      window.GameSnacks?.game?.firstFrameReady?.();
      window.GameSnacks?.game?.ready?.();
      this.log("GameSnacks.game.firstFrameReady", "First WebGL frame painted");
    } else if (this.provider === "playgama") {
      window.bridge?.platform?.sendMessage?.("game_ready");
      this.log("bridge.platform.sendMessage", "game_ready");
    } else {
      this.log("firstFrameReady", "GameSnacks.firstFrameReady + bridge game_ready");
    }
  }

  public notifyGameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    this.compliance.gameplayStarted = true;

    if (this.provider === "playgama") {
      window.bridge?.platform?.sendMessage?.("gameplay_started");
      this.log("bridge.platform.sendMessage", "gameplay_started");
    } else if (this.provider === "gamesnacks") {
      this.log("GameSnacks.gameplay", "Active play session started");
    } else {
      this.log("gameplay_started", "Active 3D session started");
    }
  }

  public notifyGameplayStop(reason = "paused"): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;

    if (this.provider === "playgama") {
      window.bridge?.platform?.sendMessage?.("gameplay_stopped");
      this.log("bridge.platform.sendMessage", `gameplay_stopped (${reason})`);
    } else {
      this.log("gameplay_stopped", reason);
    }
  }

  public sendScore(score: number, force = false): void {
    const clean = Math.max(0, Math.floor(Number(score) || 0));
    const now = performance.now();
    if (!force && (clean === this.lastScoreSentValue || now - this.lastScoreSentAt < 650)) {
      return;
    }
    this.lastScoreSentAt = now;
    this.lastScoreSentValue = clean;
    this.compliance.scoreReported = true;
    this.compliance.lastScoreSent = clean;

    if (this.provider === "gamesnacks") {
      window.GameSnacks?.score?.update?.(clean);
      this.log("GameSnacks.score.update", `score=${clean}`);
    } else if (this.provider === "playgama") {
      if (window.bridge?.leaderboard?.isSupported) {
        void window.bridge.leaderboard.setScore?.({ score: clean });
      }
      this.emitState();
    } else {
      this.emitState();
    }
  }

  public notifyGameOver(finalScore: number): void {
    this.sendScore(finalScore, true);
    this.gameplayActive = false;

    if (this.provider === "gamesnacks") {
      window.GameSnacks?.game?.gameOver?.();
      this.log("GameSnacks.game.gameOver", `finalScore=${finalScore}`);
    } else if (this.provider === "playgama") {
      window.bridge?.platform?.sendMessage?.("gameplay_stopped");
      this.log("bridge.platform.sendMessage", `gameplay_stopped (score=${finalScore})`);
    } else {
      this.log("gameOver", `GameSnacks.gameOver + score=${finalScore}`);
    }
  }

  public notifyLevelComplete(level: number): void {
    const lv = Math.max(1, Math.floor(level));
    if (this.provider === "gamesnacks") {
      window.GameSnacks?.game?.levelComplete?.(lv);
      this.log("GameSnacks.game.levelComplete", `level=${lv}`);
    } else {
      this.log("levelComplete", `Wave / Level ${lv} cleared`);
    }
  }

  public simulatePlatformPause(): void {
    this.log("sandbox.onPause", "Simulated host pause + gameplay_stopped");
    this.notifyGameplayStop("host_pause");
    this.listeners.onPauseRequested?.();
  }

  public simulatePlatformResume(): void {
    this.log("sandbox.onResume", "Simulated host resume");
    this.listeners.onResumeRequested?.();
  }

  public simulatePlatformAudioToggle(enabled: boolean): void {
    this.log("sandbox.audio.subscribe", `isEnabled=${enabled}`);
    this.listeners.onAudioEnabledChanged?.(enabled);
  }

  public showInterstitial(placementName = "between-runs"): Promise<boolean> {
    this.compliance.adBreakTested = true;

    if (this.provider === "gamesnacks" && window.GameSnacks?.ad?.break) {
      return new Promise((resolve) => {
        window.GameSnacks!.ad!.break!({
          type: "next",
          name: placementName,
          beforeAd: () => {
            this.listeners.onPauseRequested?.();
            this.listeners.onAudioEnabledChanged?.(false);
          },
          afterAd: () => {
            this.listeners.onAudioEnabledChanged?.(true);
            this.listeners.onResumeRequested?.();
          },
          adBreakDone: () => {
            this.log("GameSnacks.ad.break", `next:${placementName} done`);
            resolve(true);
          },
        });
      });
    }

    if (this.provider === "playgama" && window.bridge?.advertisement?.showInterstitial) {
      return new Promise((resolve) => {
        const adv = window.bridge!.advertisement!;
        const onState = (state: string) => {
          if (state === "opened") {
            this.listeners.onPauseRequested?.();
            this.listeners.onAudioEnabledChanged?.(false);
          } else if (state === "closed" || state === "failed") {
            adv.off?.("interstitial_state_changed", onState);
            this.listeners.onAudioEnabledChanged?.(true);
            this.listeners.onResumeRequested?.();
            this.log("bridge.advertisement.showInterstitial", `state=${state}`);
            resolve(state === "closed");
          }
        };
        adv.on?.("interstitial_state_changed", onState);
        adv.showInterstitial!();
      });
    }

    // Studio Sandbox interactive interstitial preview
    return this.runSandboxAd("interstitial", placementName, 2);
  }

  public showRewarded(placementName = "second-wind"): Promise<boolean> {
    this.compliance.rewardedTested = true;

    if (this.provider === "gamesnacks" && window.GameSnacks?.ad?.break) {
      return new Promise((resolve) => {
        let rewarded = false;
        window.GameSnacks!.ad!.break!({
          type: "reward",
          name: placementName,
          beforeAd: () => {
            this.listeners.onPauseRequested?.();
            this.listeners.onAudioEnabledChanged?.(false);
          },
          beforeReward: (showAdFn) => {
            showAdFn();
          },
          adViewed: () => {
            rewarded = true;
          },
          adDismissed: () => {
            rewarded = false;
          },
          afterAd: () => {
            this.listeners.onAudioEnabledChanged?.(true);
            this.listeners.onResumeRequested?.();
          },
          adBreakDone: () => {
            this.log("GameSnacks.ad.break", `reward:${placementName} granted=${rewarded}`);
            resolve(rewarded);
          },
        });
      });
    }

    if (this.provider === "playgama" && window.bridge?.advertisement?.showRewarded) {
      return new Promise((resolve) => {
        const adv = window.bridge!.advertisement!;
        let rewarded = false;
        const onState = (state: string) => {
          if (state === "opened") {
            this.listeners.onPauseRequested?.();
            this.listeners.onAudioEnabledChanged?.(false);
          } else if (state === "rewarded") {
            rewarded = true;
          } else if (state === "closed" || state === "failed") {
            adv.off?.("rewarded_state_changed", onState);
            this.listeners.onAudioEnabledChanged?.(true);
            this.listeners.onResumeRequested?.();
            this.log("bridge.advertisement.showRewarded", `granted=${rewarded}`);
            resolve(rewarded);
          }
        };
        adv.on?.("rewarded_state_changed", onState);
        adv.showRewarded!();
      });
    }

    // Studio Sandbox interactive rewarded preview
    return this.runSandboxAd("rewarded", placementName, 2);
  }

  private runSandboxAd(
    kind: "interstitial" | "rewarded",
    placement: string,
    durationSec: number
  ): Promise<boolean> {
    this.cancelSandboxAd(false);
    this.simAdKind = kind;
    this.listeners.onPauseRequested?.();
    this.log(
      kind === "rewarded" ? "ad.showRewarded" : "ad.showInterstitial",
      `Sandbox preview (${placement})`
    );

    return new Promise((resolve) => {
      let remaining = durationSec;
      this.simAdResolver = resolve;
      this.listeners.onSimulatedAdChanged?.({
        active: true,
        kind,
        placement,
        secondsLeft: remaining,
      });

      this.simAdTimer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          this.completeSandboxAd(true);
        } else {
          this.listeners.onSimulatedAdChanged?.({
            active: true,
            kind,
            placement,
            secondsLeft: remaining,
          });
        }
      }, 1000);
    });
  }

  public completeSandboxAd(granted: boolean): void {
    if (this.simAdTimer) {
      clearInterval(this.simAdTimer);
      this.simAdTimer = null;
    }
    const resolver = this.simAdResolver;
    this.simAdResolver = null;
    this.listeners.onSimulatedAdChanged?.(null);
    if (resolver) {
      this.log(
        this.simAdKind === "rewarded" ? "ad.rewardedComplete" : "ad.interstitialComplete",
        granted ? "Reward granted & audio/loop restored" : "Dismissed early"
      );
      resolver(granted);
    }
  }

  public cancelSandboxAd(granted = false): void {
    this.completeSandboxAd(granted);
  }

  public async saveData(key: string, value: string): Promise<void> {
    const namespaced = `threeforge_${key}`;
    try {
      if (this.provider === "gamesnacks" && window.GameSnacks?.storage?.setItem) {
        window.GameSnacks.storage.setItem(namespaced, value);
        this.log("GameSnacks.storage.setItem", namespaced);
        return;
      }
      if (this.provider === "playgama" && window.bridge?.storage?.set) {
        await window.bridge.storage.set(namespaced, value);
        this.log("bridge.storage.set", namespaced);
        return;
      }
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(namespaced, value);
      }
    } catch {
      // storage quota or private browsing
    }
  }

  public async loadData(key: string): Promise<string | null> {
    const namespaced = `threeforge_${key}`;
    try {
      if (this.provider === "gamesnacks" && window.GameSnacks?.storage?.getItem) {
        return window.GameSnacks.storage.getItem(namespaced);
      }
      if (this.provider === "playgama" && window.bridge?.storage?.get) {
        const res = await window.bridge.storage.get(namespaced);
        return typeof res === "string" ? res : null;
      }
      if (typeof localStorage !== "undefined") {
        return localStorage.getItem(namespaced);
      }
    } catch {
      // ignore storage errors
    }
    return null;
  }

  public createGameBridge(): PlatformSdkBridge {
    return {
      getProvider: () => this.provider,
      levelComplete: (level) => this.notifyLevelComplete(level),
      sendScore: (score) => this.sendScore(score),
      showInterstitial: (name) => this.showInterstitial(name),
      showRewarded: (name) => this.showRewarded(name),
      saveData: (key, val) => this.saveData(key, val),
      loadData: (key) => this.loadData(key),
    };
  }
}

export const platformSdk = new PlatformSdkManager();
