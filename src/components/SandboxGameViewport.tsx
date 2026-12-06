import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  prepareSandboxedGameHtml,
  resolveHtmlGameSource,
  type GoarPlayerContext,
  type GoarPvpActionSnapshot,
  type GoarPvpContext,
  type GoarSavePayload,
} from "../engine3d/cdnLibraryRegistry";

export interface SandboxHudPatch {
  score?: number;
  lives?: number;
  wave?: number;
  combo?: number;
  speed?: number | null;
  energy?: number;
}

export interface SandboxViewportHandle {
  startPlaying: () => void;
  restart: () => void;
  setPaused: (paused: boolean) => void;
  setMuted: (muted: boolean) => void;
  focusCanvas: () => void;
  sendKey: (code: string, key: string, down: boolean) => void;
  sendLook: (dx: number, dy: number) => void;
  sendPointerButton: (button: 0 | 2, down: boolean) => void;
  sendAnalog: (x: number, y: number) => void;
}

interface SandboxGameViewportProps {
  gameId: string;
  source: string;
  gameConfig?: Record<string, unknown>;
  coverUrl?: string;
  iconUrl?: string;
  player?: GoarPlayerContext | null;
  cloudSave?: GoarSavePayload | null;
  pvpContext?: GoarPvpContext | null;
  latestPvpAction?: GoarPvpActionSnapshot | null;
  muted: boolean;
  playing: boolean;
  paused: boolean;
  onReady?: () => void;
  onHudPatch: (patch: SandboxHudPatch) => void;
  onToast: (message: string) => void;
  onGameOver: (reason: string, score?: number) => void;
  onRuntimeError: (message: string) => void;
  onSaveProgress?: (data: Record<string, unknown>) => void;
  onUnlockAchievement?: (id: string, title: string) => void;
  onRequestSignIn?: () => void;
  onPvpState?: (state: Record<string, unknown>) => void;
  onPvpAction?: (action: {
    type: string;
    targetUid: string;
    damage: number;
    payload: Record<string, unknown>;
  }) => void;
  onPvpStats?: (stats: {
    score?: number;
    hp?: number;
    lives?: number;
    kills?: number;
    deaths?: number;
    alive?: boolean;
  }) => void;
}

export const SandboxGameViewport = forwardRef<
  SandboxViewportHandle,
  SandboxGameViewportProps
>(
  (
    {
      gameId,
      source,
      gameConfig,
      coverUrl,
      iconUrl,
      player,
      cloudSave,
      pvpContext,
      latestPvpAction,
      muted,
      playing,
      paused,
      onReady,
      onHudPatch,
      onToast,
      onGameOver,
      onRuntimeError,
      onSaveProgress,
      onUnlockAchievement,
      onRequestSignIn,
      onPvpState,
      onPvpAction,
      onPvpStats,
    },
    ref
  ) => {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const initialPlayingRef = useRef(playing);
    const initialMutedRef = useRef(muted);
    const initialPlayerRef = useRef(player);
    const initialSaveRef = useRef(cloudSave);
    const initialPvpRef = useRef(pvpContext);
    const [srcDoc, setSrcDoc] = useState<string | null>(null);

    // Keep latest boot flags synced for the current game load
    initialPlayingRef.current = playing;
    initialMutedRef.current = muted;
    initialPlayerRef.current = player;
    initialSaveRef.current = cloudSave;
    initialPvpRef.current = pvpContext;

    useEffect(() => {
      let cancelled = false;
      const startPlayingNow = initialPlayingRef.current;
      const startMutedNow = initialMutedRef.current;

      const load = async () => {
        try {
          const rawHtml = await resolveHtmlGameSource(source);
          if (cancelled) return;
          const prepared = prepareSandboxedGameHtml(rawHtml, {
            coverUrl,
            iconUrl,
            gameConfig,
            player: initialPlayerRef.current,
            cloudSave: initialSaveRef.current,
            pvp: initialPvpRef.current,
            initialMuted: startMutedNow,
            startPlaying: startPlayingNow,
          });
          setSrcDoc(prepared);
        } catch (err) {
          if (cancelled) return;
          onRuntimeError(
            err instanceof Error ? err.message : "Failed to load flagship game"
          );
        }
      };

      void load();
      return () => {
        cancelled = true;
      };
      // Rebuild srcDoc only when switching gameId or source/config
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameId, source, gameConfig]);

    const postToSandbox = (type: string, payload?: Record<string, unknown>) => {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { source: "player-one-host", type, payload: payload || {} },
          "*"
        );
      } catch {
        // ignore cross-frame race during mount
      }
    };

    useImperativeHandle(ref, () => ({
      startPlaying() {
        postToSandbox("PLAY");
        iframeRef.current?.focus();
      },
      restart() {
        postToSandbox("RESTART");
        iframeRef.current?.focus();
      },
      setPaused(nextPaused: boolean) {
        postToSandbox("PAUSE", { paused: nextPaused });
      },
      setMuted(nextMuted: boolean) {
        postToSandbox("MUTE", { muted: nextMuted });
      },
      focusCanvas() {
        iframeRef.current?.focus();
      },
      sendKey(code: string, key: string, down: boolean) {
        postToSandbox("KEY", { code, key, down });
      },
      sendLook(dx: number, dy: number) {
        postToSandbox("LOOK", { dx, dy });
      },
      sendPointerButton(button: 0 | 2, down: boolean) {
        postToSandbox("POINTER_BTN", { button, down });
      },
      sendAnalog(x: number, y: number) {
        postToSandbox("ANALOG", { x, y });
      },
    }));

    // Sync pause & mute state reactively
    useEffect(() => {
      postToSandbox("PAUSE", { paused });
    }, [paused]);

    useEffect(() => {
      postToSandbox("MUTE", { muted });
    }, [muted]);

    // Sync GoarTag player identity & cloud saves reactively without reloading the game
    useEffect(() => {
      if (player) {
        postToSandbox("PLAYER_SYNC", { player });
      }
    }, [player]);

    useEffect(() => {
      if (cloudSave) {
        postToSandbox("SAVE_SYNC", { save: cloudSave });
      }
    }, [cloudSave]);

    // Sync live PvP room state & incoming combat action packets without reloading the game
    useEffect(() => {
      if (pvpContext) {
        postToSandbox("PVP_SYNC", { pvp: pvpContext });
      }
    }, [pvpContext]);

    useEffect(() => {
      if (latestPvpAction) {
        postToSandbox("PVP_ACTION", { action: latestPvpAction });
      }
    }, [latestPvpAction]);

    // Receive HUD, lifecycle, cloud-save, real-time PvP & runtime error events from the sandboxed CDN game
    useEffect(() => {
      const onMessage = (ev: MessageEvent) => {
        if (!iframeRef.current || ev.source !== iframeRef.current.contentWindow) {
          return;
        }
        const msg = ev.data;
        if (!msg || msg.source !== "player-one-sandbox") return;
        const payload = msg.payload || {};

        if (msg.type === "READY") {
          if (initialPlayerRef.current) {
            postToSandbox("PLAYER_SYNC", { player: initialPlayerRef.current });
          }
          if (initialSaveRef.current) {
            postToSandbox("SAVE_SYNC", { save: initialSaveRef.current });
          }
          if (initialPvpRef.current) {
            postToSandbox("PVP_SYNC", { pvp: initialPvpRef.current });
          }
          onReady?.();
        } else if (msg.type === "HUD") {
          onHudPatch(payload as SandboxHudPatch);
        } else if (msg.type === "TOAST" && typeof payload.message === "string") {
          onToast(payload.message);
        } else if (msg.type === "GAMEOVER") {
          onGameOver(
            typeof payload.reason === "string" ? payload.reason : "Run Complete",
            typeof payload.score === "number" ? payload.score : undefined
          );
        } else if (msg.type === "SAVE_PROGRESS" && payload.data && typeof payload.data === "object") {
          onSaveProgress?.(payload.data as Record<string, unknown>);
        } else if (msg.type === "UNLOCK_ACHIEVEMENT" && typeof payload.id === "string") {
          onUnlockAchievement?.(
            payload.id,
            typeof payload.title === "string" ? payload.title : payload.id
          );
        } else if (msg.type === "REQUEST_SIGN_IN") {
          onRequestSignIn?.();
        } else if (msg.type === "PVP_STATE" && payload.state && typeof payload.state === "object") {
          onPvpState?.(payload.state as Record<string, unknown>);
        } else if (msg.type === "PVP_ACTION" && typeof payload.type === "string") {
          onPvpAction?.({
            type: payload.type,
            targetUid: typeof payload.targetUid === "string" ? payload.targetUid : "",
            damage: typeof payload.damage === "number" ? payload.damage : 0,
            payload:
              payload.payload && typeof payload.payload === "object"
                ? (payload.payload as Record<string, unknown>)
                : {},
          });
        } else if (msg.type === "PVP_STATS" && payload && typeof payload === "object") {
          onPvpStats?.(
            payload as {
              score?: number;
              hp?: number;
              lives?: number;
              kills?: number;
              deaths?: number;
              alive?: boolean;
            }
          );
        } else if (msg.type === "ERROR" && typeof payload.message === "string") {
          onRuntimeError(payload.message);
        }
      };

      window.addEventListener("message", onMessage);
      return () => window.removeEventListener("message", onMessage);
    }, [
      onReady,
      onHudPatch,
      onToast,
      onGameOver,
      onRuntimeError,
      onSaveProgress,
      onUnlockAchievement,
      onRequestSignIn,
      onPvpState,
      onPvpAction,
      onPvpStats,
    ]);

    // Forward parent window KeyboardEvents (including mobile virtual D-Pad/Action buttons) into sandbox during active play
    useEffect(() => {
      if (!playing || paused) return;

      const forwardKey = (down: boolean) => (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          return;
        }
        postToSandbox("KEY", { code: e.code, key: e.key, down });
      };

      const onDown = forwardKey(true);
      const onUp = forwardKey(false);
      window.addEventListener("keydown", onDown);
      window.addEventListener("keyup", onUp);
      return () => {
        window.removeEventListener("keydown", onDown);
        window.removeEventListener("keyup", onUp);
      };
    }, [playing, paused]);

    if (!srcDoc) {
      return (
        <div className="fixed inset-0 z-[2] bg-[#07070b] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-red-500/30 border-t-red-500 animate-spin" />
        </div>
      );
    }

    return (
      <iframe
        key={gameId}
        ref={iframeRef}
        srcDoc={srcDoc}
        title="Player One Flagship Game Viewport"
        sandbox="allow-scripts allow-pointer-lock allow-same-origin"
        allow="autoplay; fullscreen; gamepad"
        className="fixed inset-0 z-[2] w-full h-full border-0 bg-[#07070b]"
      />
    );
  }
);

SandboxGameViewport.displayName = "SandboxGameViewport";
