import type {
  PlatformProvider,
  PlatformSdkBridge,
  PlatformSdkCompliance,
  PlatformSdkEvent,
} from "./types";

/**
 * First-party Player One Runtime SDK interface (`window.PlayerOneSDK`).
 * Host portals, embedded frames, or standalone exports can attach this object
 * to receive lifecycle hooks, scores, cloud saves, and continue-break events.
 */
export interface PlayerOneHostSdkGlobal {
  hostId?: string;
  ready?: () => void;
  sessionStart?: () => void;
  sessionEnd?: (finalScore?: number) => void;
  levelComplete?: (level: number) => void;
  submitScore?: (score: number) => void;
  onPause?: (cb: () => void) => void;
  onResume?: (cb: () => void) => void;
  onAudioChange?: (cb: (enabled: boolean) => void) => void;
  audioEnabled?: boolean;
  requestBreak?: (opts: {
    kind: "interstitial" | "rewarded";
    placement: string;
  }) => Promise<boolean>;
  storage?: {
    get?: (key: string) => Promise<string | null> | string | null;
    set?: (key: string, value: string) => Promise<void> | void;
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
    PlayerOneSDK?: PlayerOneHostSdkGlobal;
  }
}

function nowStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

/**
 * First-Party Player One SDK Manager.
 * Connects to `window.PlayerOneSDK` when embedded in a Player One portal or
 * native wrapper, and runs an interactive Studio Sandbox locally with automatic
 * tab-visibility pause and persistent local storage.
 */
export class PlatformSdkManager {
  private provider: PlatformProvider = "sandbox";
  private platformId = "player-one-studio";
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
    platformId: "player-one-studio",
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

    const hostSdk = typeof window !== "undefined" ? window.PlayerOneSDK : undefined;

    if (hostSdk) {
      this.provider = "player-one";
      this.platformId = hostSdk.hostId || "player-one-host";
      this.compliance.provider = "player-one";
      this.compliance.platformId = this.platformId;

      if (hostSdk.onAudioChange) {
        hostSdk.onAudioChange((enabled) => {
          this.log("PlayerOneSDK.onAudioChange", `enabled=${enabled}`);
          this.listeners.onAudioEnabledChanged?.(Boolean(enabled));
        });
        if (typeof hostSdk.audioEnabled === "boolean") {
          this.listeners.onAudioEnabledChanged?.(hostSdk.audioEnabled);
        }
      }
      if (hostSdk.onPause) {
        hostSdk.onPause(() => {
          this.log("PlayerOneSDK.onPause", "Host paused session");
          this.listeners.onPauseRequested?.();
        });
      }
      if (hostSdk.onResume) {
        hostSdk.onResume(() => {
          this.log("PlayerOneSDK.onResume", "Host resumed session");
          this.listeners.onResumeRequested?.();
        });
      }

      this.compliance.audioSubscribed = true;
      this.compliance.pauseResumeBound = true;
      this.compliance.initialized = true;
      this.log("PlayerOneSDK.init", `Connected (${this.platformId})`);
      return;
    }

    this.provider = "sandbox";
    this.platformId = "player-one-studio";
    this.compliance.provider = "sandbox";
    this.compliance.platformId = "player-one-studio";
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
    this.log("PlayerOneSDK.init", "Ready (Studio Sandbox)");
  }

  public notifyFirstFrameReady(): void {
    if (this.firstFrameSent) return;
    this.firstFrameSent = true;
    this.compliance.firstFrameReady = true;

    window.PlayerOneSDK?.ready?.();
    this.log("PlayerOneSDK.ready", "First WebGL2 frame rendered");
  }

  public notifyGameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    this.compliance.gameplayStarted = true;

    window.PlayerOneSDK?.sessionStart?.();
    this.log("PlayerOneSDK.sessionStart", "Active play session started");
  }

  public notifyGameplayStop(reason = "paused"): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;

    window.PlayerOneSDK?.sessionEnd?.();
    this.log("PlayerOneSDK.sessionEnd", reason);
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

    window.PlayerOneSDK?.submitScore?.(clean);
    this.emitState();
  }

  public notifyGameOver(finalScore: number): void {
    this.sendScore(finalScore, true);
    this.gameplayActive = false;

    window.PlayerOneSDK?.sessionEnd?.(finalScore);
    this.log("PlayerOneSDK.sessionEnd", `finalScore=${finalScore}`);
  }

  public notifyLevelComplete(level: number): void {
    const lv = Math.max(1, Math.floor(level));
    window.PlayerOneSDK?.levelComplete?.(lv);
    this.log("PlayerOneSDK.levelComplete", `wave=${lv}`);
  }

  public simulatePlatformPause(): void {
    this.log("PlayerOneSDK.onPause", "Sandbox pause triggered");
    this.notifyGameplayStop("sandbox_pause");
    this.listeners.onPauseRequested?.();
  }

  public simulatePlatformResume(): void {
    this.log("PlayerOneSDK.onResume", "Sandbox resume triggered");
    this.listeners.onResumeRequested?.();
  }

  public simulatePlatformAudioToggle(enabled: boolean): void {
    this.log("PlayerOneSDK.onAudioChange", `enabled=${enabled}`);
    this.listeners.onAudioEnabledChanged?.(enabled);
  }

  public async showInterstitial(placementName = "between-runs"): Promise<boolean> {
    this.compliance.adBreakTested = true;

    if (this.provider === "player-one" && window.PlayerOneSDK?.requestBreak) {
      this.listeners.onPauseRequested?.();
      this.listeners.onAudioEnabledChanged?.(false);
      try {
        const ok = await window.PlayerOneSDK.requestBreak({
          kind: "interstitial",
          placement: placementName,
        });
        this.log("PlayerOneSDK.requestBreak", `interstitial:${placementName}`);
        return Boolean(ok);
      } finally {
        this.listeners.onAudioEnabledChanged?.(true);
        this.listeners.onResumeRequested?.();
      }
    }

    return this.runSandboxAd("interstitial", placementName, 2);
  }

  public async showRewarded(placementName = "second-wind"): Promise<boolean> {
    this.compliance.rewardedTested = true;

    if (this.provider === "player-one" && window.PlayerOneSDK?.requestBreak) {
      this.listeners.onPauseRequested?.();
      this.listeners.onAudioEnabledChanged?.(false);
      try {
        const granted = await window.PlayerOneSDK.requestBreak({
          kind: "rewarded",
          placement: placementName,
        });
        this.log("PlayerOneSDK.requestBreak", `rewarded:${placementName} granted=${granted}`);
        return Boolean(granted);
      } finally {
        this.listeners.onAudioEnabledChanged?.(true);
        this.listeners.onResumeRequested?.();
      }
    }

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
      "PlayerOneSDK.requestBreak",
      `${kind} (${placement})`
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
        "PlayerOneSDK.breakComplete",
        granted ? `${this.simAdKind} granted` : "Dismissed early"
      );
      resolver(granted);
    }
  }

  public cancelSandboxAd(granted = false): void {
    this.completeSandboxAd(granted);
  }

  public async saveData(key: string, value: string): Promise<void> {
    const namespaced = `p1_${key}`;
    try {
      if (this.provider === "player-one" && window.PlayerOneSDK?.storage?.set) {
        await window.PlayerOneSDK.storage.set(namespaced, value);
        this.log("PlayerOneSDK.storage.set", namespaced);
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
    const namespaced = `p1_${key}`;
    try {
      if (this.provider === "player-one" && window.PlayerOneSDK?.storage?.get) {
        const res = await window.PlayerOneSDK.storage.get(namespaced);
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
