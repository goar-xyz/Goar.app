import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./index.css";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { ThreeGameHost } from "./engine3d/ThreeGameHost";
import { proceduralAudio } from "./engine3d/proceduralAudio";
import { platformSdk } from "./engine3d/platformSdk";
import {
  isHtmlGameSource,
  resolveHtmlGameSource,
  verifyHtmlGameSource,
  type GoarPlayerContext,
  type GoarSavePayload,
} from "./engine3d/cdnLibraryRegistry";
import {
  type CameraMode,
  type GameDecalConfig,
  type GameRecord,
  type HudSnapshot,
  type PlayMode,
} from "./engine3d/types";
import {
  embedDecalInSource,
  synthesizeBrandFromPrompt,
} from "./engine3d/decalSystem";
import {
  SHOWCASE_GAMES,
  buildFallbackBlueprint,
} from "./games3d";
import {
  deleteCustomGame,
  loadAllGames,
  saveBestScore,
  saveCustomGame,
} from "./studio/gameLibrary";
import {
  requestBlueprint,
  requestGameBuild,
  requestGameRepair,
  requestGameTweak,
  requestNanoBananaArt,
} from "./studio/forgeClient";
import {
  checkUserLikedGame,
  ensureUserProfile,
  fetchPublishedGameById,
  getShowcaseFeedGames,
  isOfficialShowcaseId,
  publishGameToFeed,
  recordPublishedGameScore,
  signInCreatorWithGoogle,
  signOutCreator,
  subscribePublishedGamesFeed,
  toggleLikeOnPublishedGame,
  type CreatorProfile,
  type GameVisibility,
  type SocialFeedGame,
} from "./studio/socialFeed";
import { TopBar, type StudioDrawerTab } from "./components/TopBar";
import { GameHud, type PlayDropChallengeTarget } from "./components/GameHud";
import { BottomDock, type GameVersionSnapshot } from "./components/BottomDock";
import {
  CreateDrawer,
  type BuildProgressState,
  type CreateEngineMode,
} from "./components/CreateDrawer";
import { LibraryDrawer } from "./components/LibraryDrawer";
import { SocialDrawer, type SocialSection } from "./components/SocialDrawer";
import {
  SandboxGameViewport,
  type SandboxHudPatch,
  type SandboxViewportHandle,
} from "./components/SandboxGameViewport";
import { MobileGameControls } from "./components/MobileGameControls";
import { GoarTagModal } from "./components/GoarTagModal";
import {
  OFFICIAL_GOAR_EVENTS,
  joinOrSubmitEventScore,
  subscribeMultiplayerEvents,
  type MultiplayerEvent,
} from "./studio/multiplayerEvents";
import {
  loadGuestGameSave,
  saveGuestGameSave,
  subscribeUserGameSaves,
  syncGameProgressToCloud,
  type CloudGameSave,
} from "./studio/goarTagCloud";

const INITIAL_HUD: HudSnapshot = {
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

function feedItemToGameRecord(item: SocialFeedGame): GameRecord {
  return {
    id: item.id,
    blueprint: item.blueprint,
    source: item.source,
    bestScore: item.highScore,
    isShowcase: item.isShowcase,
    createdAt: item.createdAtMs,
  };
}

class SocialErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }

  static getDerivedStateFromError(error: Error): { hasError: boolean; errorMsg: string } {
    return { hasError: true, errorMsg: error.message || "Unexpected error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen flex items-center justify-center bg-[#070709] text-white p-6">
          <div className="max-w-md w-full rounded-3xl border border-white/12 p-6 bg-[#111116] text-center space-y-4">
            <h1 className="font-display text-xl font-bold">goar.app Notice</h1>
            <p className="text-xs text-zinc-400 break-words font-mono">
              {this.state.errorMsg}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMsg: "" })}
              className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
            >
              Return to Feed
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<ThreeGameHost | null>(null);
  const sandboxRef = useRef<SandboxViewportHandle | null>(null);
  const buildAbortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const activeGameIdRef = useRef<string>(SHOWCASE_GAMES[0].id);
  const activeGameTitleRef = useRef<string>(SHOWCASE_GAMES[0].blueprint.title);
  const currentUserRef = useRef<CreatorProfile | null>(null);
  const cloudSavesRef = useRef<Record<string, CloudGameSave>>({});
  const wheelCooldownRef = useRef<number>(0);
  const swipeFeedRef = useRef<(delta: number) => void>(() => {});
  const isSandboxGameRef = useRef<boolean>(false);
  const nextHudScoreSnapshot = useRef(0);
  const hudWaveSnapshotRef = useRef(1);
  const runStartedAtRef = useRef<number>(0);
  const activeEventRef = useRef<MultiplayerEvent | null>(null);

  const [games, setGames] = useState<GameRecord[]>(SHOWCASE_GAMES);
  const [feedGames, setFeedGames] = useState<SocialFeedGame[]>(() =>
    getShowcaseFeedGames()
  );
  const [activeGame, setActiveGame] = useState<GameRecord>(SHOWCASE_GAMES[0]);
  const [activeFeedGame, setActiveFeedGame] = useState<SocialFeedGame>(
    () => getShowcaseFeedGames()[0]
  );

  const [currentUser, setCurrentUser] = useState<CreatorProfile | null>(null);
  const [goarTagOpen, setGoarTagOpen] = useState(false);
  const [cloudSaves, setCloudSaves] = useState<Record<string, CloudGameSave>>({});
  const [guestSaveTick, setGuestSaveTick] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [isPublishingFeed, setIsPublishingFeed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<PlayMode>("attract");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [cameraMode, setCameraMode] = useState<CameraMode>("follow");

  // Always start directly on the Game Feed ("none")
  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerTab>("none");
  const [socialInitialSection, setSocialInitialSection] =
    useState<SocialSection>("events");
  const [multiplayerEvents, setMultiplayerEvents] = useState<MultiplayerEvent[]>(
    OFFICIAL_GOAR_EVENTS
  );
  const [activeEvent, setActiveEvent] = useState<MultiplayerEvent | null>(null);

  const [challengeTarget] = useState<PlayDropChallengeTarget | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const rawScore = Number(params.get("challenge") || params.get("challengeScore") || 0);
      const challenger = (params.get("by") || params.get("challenger") || "Player").slice(0, 32);
      if (Number.isFinite(rawScore) && rawScore > 0) {
        return { targetScore: Math.floor(rawScore), challenger };
      }
    }
    return null;
  });
  const [versionHistoryByGame, setVersionHistoryByGame] = useState<
    Record<string, GameVersionSnapshot[]>
  >({});

  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [isRepairingRuntime, setIsRepairingRuntime] = useState(false);

  const [isTweaking, setIsTweaking] = useState(false);
  const [tweakError, setTweakError] = useState<string | null>(null);

  // Create Studio state
  const [promptMode, setPromptMode] = useState<"create" | "remix">("create");
  const [promptDraft, setPromptDraft] = useState("");
  const [engineMode, setEngineMode] = useState<CreateEngineMode>("auto");

  const [buildProgress, setBuildProgress] = useState<BuildProgressState>({
    active: false,
    stepIndex: 0,
    statusText: "",
    error: null,
  });

  const isSandboxGame = isHtmlGameSource(activeGame.source);

  useEffect(() => {
    isSandboxGameRef.current = isSandboxGame;
  }, [isSandboxGame]);

  useEffect(() => {
    activeGameTitleRef.current = activeGame.blueprint.title;
  }, [activeGame.blueprint.title]);

  useEffect(() => {
    nextHudScoreSnapshot.current = hud.score;
    hudWaveSnapshotRef.current = hud.wave;
  }, [hud.score, hud.wave]);

  useEffect(() => {
    cloudSavesRef.current = cloudSaves;
  }, [cloudSaves]);

  // Track Firebase Auth state & auto-sync CreatorProfile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        currentUserRef.current = null;
        setCurrentUser(null);
        setCloudSaves({});
        return;
      }
      try {
        const profile = await ensureUserProfile(user);
        currentUserRef.current = profile;
        setCurrentUser(profile);
      } catch (err) {
        console.warn("Profile sync notice:", err);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe live to all per-game cloud saves under `/users/{uid}/game_saves`
  useEffect(() => {
    if (!currentUser?.uid) {
      setCloudSaves({});
      return;
    }
    return subscribeUserGameSaves(currentUser.uid, setCloudSaves);
  }, [currentUser?.uid]);

  // Hydrate HUD best score from cloud save whenever active game or cloudSaves updates
  useEffect(() => {
    const cloudBest = cloudSaves[activeGame.id]?.bestScore || 0;
    const guestBest = !currentUser ? loadGuestGameSave(activeGame.id)?.bestScore || 0 : 0;
    const topBest = Math.max(activeGame.bestScore || 0, cloudBest, guestBest);
    if (topBest > 0) {
      setHud((prev) => (topBest > prev.best ? { ...prev, best: topBest } : prev));
    }
  }, [activeGame.id, activeGame.bestScore, cloudSaves, currentUser, guestSaveTick]);

  // Memoized GoarSDK player identity & active game cloud save payload
  const activeGoarPlayer = useMemo<GoarPlayerContext>(() => {
    if (!currentUser) {
      return {
        signedIn: false,
        uid: null,
        goarTag: "guest",
        displayName: "Guest",
        avatarColor: "#ef4444",
      };
    }
    return {
      signedIn: true,
      uid: currentUser.uid,
      goarTag: currentUser.goarTag || currentUser.handle || "player",
      displayName: currentUser.displayName,
      avatarColor: currentUser.avatarColor,
    };
  }, [currentUser]);

  const activeCloudSave = useMemo<GoarSavePayload>(() => {
    const sourceSave = currentUser
      ? cloudSaves[activeGame.id] || null
      : loadGuestGameSave(activeGame.id);
    return {
      bestScore: Math.max(activeGame.bestScore || 0, sourceSave?.bestScore || 0),
      lastScore: sourceSave?.lastScore || 0,
      bestWave: sourceSave?.bestWave || 1,
      playsCount: sourceSave?.playsCount || 0,
      achievements: sourceSave?.achievements || [],
      data: sourceSave?.saveData || {},
    };
  }, [activeGame.id, activeGame.bestScore, cloudSaves, currentUser, guestSaveTick]);

  // Subscribe to live Multiplayer Events & Prizes from Firestore
  useEffect(() => {
    return subscribeMultiplayerEvents(setMultiplayerEvents);
  }, []);

  const mountGameInHost = useCallback((record: GameRecord, startMode: PlayMode) => {
    activeGameIdRef.current = record.id;
    activeGameTitleRef.current = record.blueprint.title;
    setActiveGame(record);
    setRuntimeError(null);
    setPaused(false);

    const cloudBest = cloudSavesRef.current[record.id]?.bestScore || 0;
    const guestBest = !currentUserRef.current
      ? loadGuestGameSave(record.id)?.bestScore || 0
      : 0;
    const effectiveBest = Math.max(record.bestScore || 0, cloudBest, guestBest);

    if (isHtmlGameSource(record.source)) {
      // Pause underlying ThreeGameHost while the custom CDN HTML5 game runs in SandboxGameViewport
      hostRef.current?.setPaused(true);
      setMode(startMode);
      setHud({
        ...INITIAL_HUD,
        best: effectiveBest,
      });
      return;
    }

    const host = hostRef.current;
    if (!host) return;
    const res = host.loadGame(record.source, record.blueprint, {
      bestScore: effectiveBest,
      startMode,
    });
    if (!res.ok) {
      setRuntimeError(res.error || "Unable to mount 3D game scene");
    }
  }, []);

  const mountFeedGame = useCallback(
    (feedItem: SocialFeedGame, startMode: PlayMode) => {
      setActiveFeedGame(feedItem);
      mountGameInHost(feedItemToGameRecord(feedItem), startMode);
    },
    [mountGameInHost]
  );

  // Subscribe to the live Firestore community game feed + support direct links (?drop=<id> / ?game=<id>)
  useEffect(() => {
    const unsub = subscribePublishedGamesFeed((liveFeed) => {
      setFeedGames(liveFeed);
      const match = liveFeed.find((g) => g.id === activeGameIdRef.current);
      if (match) {
        setActiveFeedGame(match);
      }
      const params = new URLSearchParams(window.location.search);
      const targetGameId = params.get("drop") || params.get("game");
      if (targetGameId) {
        const target = liveFeed.find((g) => g.id === targetGameId);
        if (target && target.id !== activeGameIdRef.current) {
          mountFeedGame(target, "attract");
        } else if (!target && targetGameId !== activeGameIdRef.current) {
          void fetchPublishedGameById(targetGameId).then((directDrop) => {
            if (directDrop && directDrop.id !== activeGameIdRef.current) {
              mountFeedGame(directDrop, "attract");
            }
          });
        }
      }
    });
    return () => unsub();
  }, [mountFeedGame]);

  // Check if current signed-in user liked the active feed game
  useEffect(() => {
    if (!currentUser || activeFeedGame.isShowcase) return;
    void checkUserLikedGame(activeFeedGame.id, currentUser.uid)
      .then((isLiked) => {
        setLikedIds((prev) => ({ ...prev, [activeFeedGame.id]: isLiked }));
      })
      .catch(() => {});
  }, [currentUser, activeFeedGame.id, activeFeedGame.isShowcase]);

  // Initialize platform SDK & WebGL ThreeGameHost once
  useEffect(() => {
    platformSdk.setListeners({
      onPauseRequested: () => {
        if (isSandboxGameRef.current) {
          sandboxRef.current?.setPaused(true);
        } else {
          hostRef.current?.setPaused(true);
        }
        setPaused(true);
      },
      onResumeRequested: () => {
        if (isSandboxGameRef.current) {
          sandboxRef.current?.setPaused(false);
        } else {
          hostRef.current?.setPaused(false);
        }
        setPaused(false);
      },
      onAudioEnabledChanged: (enabled) => {
        proceduralAudio.setMuted(!enabled);
        sandboxRef.current?.setMuted(!enabled);
        setMuted(!enabled);
      },
    });
    void platformSdk.init();

    const el = viewportRef.current;
    if (!el) return;

    const host = new ThreeGameHost(el, {
      onHudUpdate: (nextHud) => {
        if (isSandboxGameRef.current) return;
        setHud(nextHud);
        if (nextHud.score > 0 && nextHud.score >= nextHud.best) {
          const gid = activeGameIdRef.current;
          void saveBestScore(gid, nextHud.best);
        }
      },
      onModeChange: (nextMode) => {
        if (isSandboxGameRef.current) return;
        setMode(nextMode);
        if (nextMode === "gameover") {
          void loadAllGames().then(setGames);
          const gid = activeGameIdRef.current;
          const gTitle = activeGameTitleRef.current;
          const user = currentUserRef.current;
          const runScore = host.getActiveBlueprint() ? nextHudScoreSnapshot.current : 0;
          const runWave = hudWaveSnapshotRef.current;
          const elapsedSec = runStartedAtRef.current
            ? Math.max(1, Math.round((Date.now() - runStartedAtRef.current) / 1000))
            : 0;
          if (user) {
            void syncGameProgressToCloud({
              player: user,
              gameId: gid,
              gameTitle: gTitle,
              score: runScore,
              wave: runWave,
              incrementPlay: true,
              addedPlaySeconds: elapsedSec,
            }).catch(() => {});
          } else {
            saveGuestGameSave(gid, gTitle, {
              score: runScore,
              wave: runWave,
              incrementPlay: true,
            });
            setGuestSaveTick((t) => t + 1);
          }
          if (user && !isOfficialShowcaseId(gid)) {
            void recordPublishedGameScore({
              gameId: gid,
              score: runScore,
              holderName: user.goarTag ? `@${user.goarTag}` : user.displayName,
              incrementPlay: true,
            }).catch(() => {});
          }
          if (
            user &&
            activeEventRef.current &&
            activeEventRef.current.gameId === gid &&
            runScore > 0
          ) {
            void joinOrSubmitEventScore({
              event: activeEventRef.current,
              player: user,
              score: runScore,
            }).catch(() => {});
          }
        }
      },
      onSwipeFeed: (delta) => {
        swipeFeedRef.current(delta);
      },
      onError: (msg) => {
        if (!isSandboxGameRef.current) {
          setRuntimeError(msg);
        }
      },
    });
    hostRef.current = host;
    setBloomEnabled(host.isBloomEnabled());

    void loadAllGames().then((loaded) => {
      setGames(loaded);
      const initial = loaded[0] || SHOWCASE_GAMES[0];
      activeGameIdRef.current = initial.id;
      setActiveGame(initial);
      if (isHtmlGameSource(initial.source)) {
        host.setPaused(true);
        setMode("attract");
        setHud({ ...INITIAL_HUD, best: initial.bestScore || 0 });
      } else {
        host.loadGame(initial.source, initial.blueprint, {
          bestScore: initial.bestScore,
          startMode: "attract",
        });
      }
    });

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      buildAbortRef.current?.abort();
      platformSdk.cancelSandboxAd(false);
      host.destroy();
      hostRef.current = null;
    };
  }, []);

  // SandboxGameViewport callbacks
  const handleSandboxHudPatch = useCallback((patch: SandboxHudPatch) => {
    setHud((prev) => {
      const nextScore =
        typeof patch.score === "number" && Number.isFinite(patch.score)
          ? Math.max(0, Math.floor(patch.score))
          : prev.score;
      const nextBest = Math.max(prev.best, nextScore);
      if (nextScore > 0 && nextScore >= nextBest) {
        void saveBestScore(activeGameIdRef.current, nextBest);
      }
      return {
        ...prev,
        score: nextScore,
        best: nextBest,
        lives:
          typeof patch.lives === "number" && Number.isFinite(patch.lives)
            ? Math.max(0, Math.floor(patch.lives))
            : prev.lives,
        wave:
          typeof patch.wave === "number" && Number.isFinite(patch.wave)
            ? Math.max(1, Math.floor(patch.wave))
            : prev.wave,
        combo:
          typeof patch.combo === "number" && Number.isFinite(patch.combo)
            ? Math.max(1, Math.floor(patch.combo))
            : prev.combo,
        speed:
          patch.speed !== undefined
            ? patch.speed === null
              ? null
              : Math.round(patch.speed)
            : prev.speed,
        energy:
          typeof patch.energy === "number" && Number.isFinite(patch.energy)
            ? Math.max(0, Math.min(100, Math.round(patch.energy)))
            : prev.energy,
      };
    });
  }, []);

  const handleSandboxToast = useCallback((message: string) => {
    setHud((prev) => ({ ...prev, toast: message }));
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setHud((prev) => ({ ...prev, toast: null }));
    }, 2400);
  }, []);

  const handleSandboxGameOver = useCallback((reason: string, finalScore?: number) => {
    setMode("gameover");
    setPaused(false);
    setHud((prev) => {
      const score =
        typeof finalScore === "number" && Number.isFinite(finalScore)
          ? Math.max(prev.score, Math.floor(finalScore))
          : prev.score;
      const best = Math.max(prev.best, score);
      if (score > 0 && score >= best) {
        void saveBestScore(activeGameIdRef.current, best);
      }
      return {
        ...prev,
        score,
        best,
        gameOverReason: reason || "Run Complete",
      };
    });
    void loadAllGames().then(setGames);
    const gid = activeGameIdRef.current;
    const gTitle = activeGameTitleRef.current;
    const user = currentUserRef.current;
    const runScore =
      typeof finalScore === "number"
        ? Math.floor(finalScore)
        : nextHudScoreSnapshot.current;
    const runWave = hudWaveSnapshotRef.current;
    const elapsedSec = runStartedAtRef.current
      ? Math.max(1, Math.round((Date.now() - runStartedAtRef.current) / 1000))
      : 0;
    if (user) {
      void syncGameProgressToCloud({
        player: user,
        gameId: gid,
        gameTitle: gTitle,
        score: runScore,
        wave: runWave,
        incrementPlay: true,
        addedPlaySeconds: elapsedSec,
      }).catch(() => {});
    } else {
      saveGuestGameSave(gid, gTitle, {
        score: runScore,
        wave: runWave,
        incrementPlay: true,
      });
      setGuestSaveTick((t) => t + 1);
    }
    if (user && !isOfficialShowcaseId(gid)) {
      void recordPublishedGameScore({
        gameId: gid,
        score: runScore,
        holderName: user.goarTag ? `@${user.goarTag}` : user.displayName,
        incrementPlay: true,
      }).catch(() => {});
    }
    if (
      user &&
      activeEventRef.current &&
      activeEventRef.current.gameId === gid &&
      runScore > 0
    ) {
      void joinOrSubmitEventScore({
        event: activeEventRef.current,
        player: user,
        score: runScore,
      }).catch(() => {});
    }
  }, []);

  const handleSandboxSaveProgress = useCallback((data: Record<string, unknown>) => {
    const gid = activeGameIdRef.current;
    const gTitle = activeGameTitleRef.current;
    const user = currentUserRef.current;
    if (user) {
      void syncGameProgressToCloud({
        player: user,
        gameId: gid,
        gameTitle: gTitle,
        score: nextHudScoreSnapshot.current,
        wave: hudWaveSnapshotRef.current,
        mergeSaveData: data,
      }).catch(() => {});
    } else {
      saveGuestGameSave(gid, gTitle, {
        score: nextHudScoreSnapshot.current,
        wave: hudWaveSnapshotRef.current,
        mergeSaveData: data,
      });
      setGuestSaveTick((t) => t + 1);
    }
  }, []);

  const handleSandboxUnlockAchievement = useCallback(
    (id: string, title: string) => {
      const gid = activeGameIdRef.current;
      const gTitle = activeGameTitleRef.current;
      const user = currentUserRef.current;
      if (user) {
        void syncGameProgressToCloud({
          player: user,
          gameId: gid,
          gameTitle: gTitle,
          achievementId: id,
        }).catch(() => {});
      } else {
        saveGuestGameSave(gid, gTitle, { achievementId: id });
        setGuestSaveTick((t) => t + 1);
      }
      handleSandboxToast(`🏆 ${title}`);
    },
    [handleSandboxToast]
  );

  const handleSandboxError = useCallback((message: string) => {
    setRuntimeError(message);
  }, []);

  // Feed index and swipe navigation (Prev / Next game in the feed)
  const currentFeedIndex = Math.max(
    0,
    feedGames.findIndex((g) => g.id === activeGame.id)
  );

  const handleSwipeFeed = useCallback(
    (delta: number) => {
      if (feedGames.length === 0) return;
      const nextIdx =
        (currentFeedIndex + delta + feedGames.length) % feedGames.length;
      const nextItem = feedGames[nextIdx];
      setActiveDrawer("none");
      mountFeedGame(nextItem, "attract");
      proceduralAudio.play("click");
    },
    [currentFeedIndex, feedGames, mountFeedGame]
  );

  useEffect(() => {
    swipeFeedRef.current = handleSwipeFeed;
  }, [handleSwipeFeed]);

  // Mouse wheel & Keyboard feed navigation when in attract mode on the main feed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (typing) return;

      if (e.key === "Escape" && goarTagOpen) {
        setGoarTagOpen(false);
      } else if (e.key === "Escape" && activeDrawer !== "none") {
        setActiveDrawer("none");
      } else if (
        (e.key === "PageDown" || (e.key === "ArrowDown" && mode !== "playing")) &&
        activeDrawer === "none" &&
        !goarTagOpen
      ) {
        e.preventDefault();
        handleSwipeFeed(1);
      } else if (
        (e.key === "PageUp" || (e.key === "ArrowUp" && mode !== "playing")) &&
        activeDrawer === "none" &&
        !goarTagOpen
      ) {
        e.preventDefault();
        handleSwipeFeed(-1);
      } else if (
        e.key.toLowerCase() === "p" &&
        mode === "playing" &&
        activeDrawer === "none" &&
        !goarTagOpen
      ) {
        if (isSandboxGameRef.current) {
          setPaused((prev) => {
            const next = !prev;
            sandboxRef.current?.setPaused(next);
            return next;
          });
        } else {
          const host = hostRef.current;
          if (!host) return;
          const next = !host.isPaused();
          host.setPaused(next);
          setPaused(next);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (activeDrawer !== "none" || goarTagOpen || mode === "playing") return;
      if (Math.abs(e.deltaY) < 40) return;
      const now = Date.now();
      if (now - wheelCooldownRef.current < 550) return;
      wheelCooldownRef.current = now;
      handleSwipeFeed(e.deltaY > 0 ? 1 : -1);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, [activeDrawer, goarTagOpen, mode, handleSwipeFeed]);

  const handleOpenGoarTag = () => {
    setGoarTagOpen(true);
    if (mode === "playing") {
      if (isSandboxGame) {
        sandboxRef.current?.setPaused(true);
        setPaused(true);
      } else if (hostRef.current && !hostRef.current.isPaused()) {
        hostRef.current.setPaused(true);
        setPaused(true);
      }
    }
  };

  const handleSelectTab = (tab: StudioDrawerTab) => {
    setGoarTagOpen(false);
    setActiveDrawer(tab);
    if (tab !== "none" && mode === "playing") {
      if (isSandboxGame) {
        sandboxRef.current?.setPaused(true);
        setPaused(true);
      } else if (hostRef.current && !hostRef.current.isPaused()) {
        hostRef.current.setPaused(true);
        setPaused(true);
      }
    }
  };

  const handleStartPlay = () => {
    setActiveDrawer("none");
    setGoarTagOpen(false);
    setPaused(false);
    runStartedAtRef.current = Date.now();
    if (isSandboxGame) {
      setMode("playing");
      setHud((prev) => ({
        ...INITIAL_HUD,
        best: Math.max(prev.best, activeGame.bestScore || 0, activeCloudSave.bestScore),
      }));
      sandboxRef.current?.startPlaying();
      return;
    }
    hostRef.current?.startPlaying();
  };

  const handleStartOrTogglePause = () => {
    if (mode !== "playing") {
      handleStartPlay();
      return;
    }
    if (isSandboxGame) {
      const next = !paused;
      sandboxRef.current?.setPaused(next);
      setPaused(next);
      return;
    }
    const host = hostRef.current;
    if (!host) return;
    const next = !host.isPaused();
    host.setPaused(next);
    setPaused(next);
  };

  const handleRestart = () => {
    setActiveDrawer("none");
    setGoarTagOpen(false);
    setPaused(false);
    runStartedAtRef.current = Date.now();
    if (isSandboxGame) {
      setMode("playing");
      setHud((prev) => ({
        ...INITIAL_HUD,
        best: Math.max(prev.best, activeGame.bestScore || 0, activeCloudSave.bestScore),
      }));
      sandboxRef.current?.restart();
      return;
    }
    hostRef.current?.startPlaying();
  };

  const handleCycleCamera = () => {
    if (isSandboxGame) {
      sandboxRef.current?.sendKey("KeyC", "c", true);
      window.setTimeout(() => {
        sandboxRef.current?.sendKey("KeyC", "c", false);
      }, 60);
      return;
    }
    const host = hostRef.current;
    if (!host) return;
    setCameraMode(host.cycleCameraMode());
  };

  const handleJoinAndPlayEvent = (evt: MultiplayerEvent) => {
    activeEventRef.current = evt;
    setActiveEvent(evt);
    setActiveDrawer("none");
    const feedMatch = feedGames.find((g) => g.id === evt.gameId);
    if (feedMatch) {
      mountFeedGame(feedMatch, "attract");
    } else {
      const localMatch = games.find((g) => g.id === evt.gameId);
      if (localMatch) {
        mountGameInHost(localMatch, "attract");
      }
    }
    proceduralAudio.play("coin");
  };

  const handleToggleMute = () => {
    const next = !muted;
    proceduralAudio.setMuted(next);
    sandboxRef.current?.setMuted(next);
    setMuted(next);
  };

  const handleSignIn = async () => {
    try {
      const profile = await signInCreatorWithGoogle();
      if (profile) {
        currentUserRef.current = profile;
        setCurrentUser(profile);
      }
    } catch (err) {
      setRuntimeError(
        err instanceof Error ? err.message : "Google Sign-In was cancelled"
      );
    }
  };

  const handleSignOut = async () => {
    await signOutCreator();
    currentUserRef.current = null;
    setCurrentUser(null);
  };

  const handleToggleLike = async () => {
    const gid = activeFeedGame.id;
    const currentlyLiked = Boolean(likedIds[gid]);

    if (activeFeedGame.isShowcase) {
      const nextLiked = !currentlyLiked;
      setLikedIds((prev) => ({ ...prev, [gid]: nextLiked }));
      const nextCount = Math.max(
        0,
        activeFeedGame.likesCount + (nextLiked ? 1 : -1)
      );
      setActiveFeedGame((prev) => ({ ...prev, likesCount: nextCount }));
      setFeedGames((prev) =>
        prev.map((g) => (g.id === gid ? { ...g, likesCount: nextCount } : g))
      );
      proceduralAudio.play("coin");
      return;
    }

    let user = currentUser;
    if (!user) {
      user = await signInCreatorWithGoogle();
      if (!user) return;
      currentUserRef.current = user;
      setCurrentUser(user);
    }

    try {
      const res = await toggleLikeOnPublishedGame(gid, user.uid);
      setLikedIds((prev) => ({ ...prev, [gid]: res.liked }));
      proceduralAudio.play("coin");
    } catch (err) {
      setRuntimeError(
        err instanceof Error ? err.message : "Could not toggle like"
      );
    }
  };

  const handlePublishActiveToFeed = async (
    visibility: GameVisibility = "public"
  ) => {
    if (isPublishingFeed) return;
    let user = currentUser;
    if (!user) {
      user = await signInCreatorWithGoogle();
      if (!user) return;
      currentUserRef.current = user;
      setCurrentUser(user);
    }

    setIsPublishingFeed(true);
    try {
      const published = await publishGameToFeed({
        game: activeGame,
        creator: user,
        visibility,
        remixedFrom: activeFeedGame
          ? {
              id: activeFeedGame.id,
              title: activeFeedGame.blueprint.title,
              authorHandle: activeFeedGame.authorHandle,
            }
          : null,
      });
      setActiveFeedGame(published);
      mountFeedGame(published, "playing");
      proceduralAudio.play("win");
    } catch (err) {
      setRuntimeError(
        err instanceof Error ? err.message : "Failed to publish game"
      );
    } finally {
      setIsPublishingFeed(false);
    }
  };

  const handleShareActiveGame = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?drop=${encodeURIComponent(
      activeFeedGame.id
    )}`;
    void navigator.clipboard?.writeText(shareUrl).catch(() => {});
  };

  const handleCopyChallengeLink = () => {
    const targetScore = Math.max(
      100,
      hud.score || hud.best || activeGame.bestScore || 500
    );
    const challenger =
      currentUser?.handle || activeFeedGame.authorHandle || "goarplayer";
    const challengeUrl = `${window.location.origin}${window.location.pathname}?drop=${encodeURIComponent(
      activeFeedGame.id
    )}&challenge=${targetScore}&by=${encodeURIComponent(challenger)}`;
    void navigator.clipboard?.writeText(challengeUrl).catch(() => {});
  };

  const pushVersionSnapshot = useCallback(
    (gameId: string, label: string, source: string) => {
      setVersionHistoryByGame((prev) => {
        const current = prev[gameId] || [];
        const nextSnap: GameVersionSnapshot = {
          id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label,
          source,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          [gameId]: [nextSnap, ...current].slice(0, 12),
        };
      });
    },
    []
  );

  const verifyGameSourceUniversal = useCallback(
    (source: string, blueprint: GameRecord["blueprint"]) => {
      if (isHtmlGameSource(source)) {
        return verifyHtmlGameSource(source);
      }
      const host = hostRef.current;
      if (!host) return { ok: true as const };
      return host.verifySource(source, blueprint);
    },
    []
  );

  const handleRestoreVersion = (snapshot: GameVersionSnapshot) => {
    const check = verifyGameSourceUniversal(snapshot.source, activeGame.blueprint);
    if (!check.ok) {
      setRuntimeError(`Snapshot verification error: ${check.error}`);
      return;
    }
    const restored: GameRecord = {
      ...activeGame,
      source: snapshot.source,
    };
    setActiveFeedGame((prev) => ({ ...prev, source: snapshot.source }));
    mountGameInHost(restored, "playing");
    proceduralAudio.play("win");
  };

  const handleAutoRepairRuntimeError = async () => {
    if (!runtimeError || isRepairingRuntime) return;
    setIsRepairingRuntime(true);
    try {
      const resolvedSource = isHtmlGameSource(activeGame.source)
        ? await resolveHtmlGameSource(activeGame.source)
        : activeGame.source;
      const fixedSource = await requestGameRepair({
        source: resolvedSource,
        error: runtimeError,
        blueprint: activeGame.blueprint,
      });
      const check = verifyGameSourceUniversal(fixedSource, activeGame.blueprint);
      if (!check.ok) {
        throw new Error(check.error || "Auto-repair verification failed");
      }
      const saved = await saveCustomGame({
        id: activeGame.isShowcase ? undefined : activeGame.id,
        blueprint: activeGame.blueprint,
        source: fixedSource,
      });
      const updatedLibrary = await loadAllGames();
      setGames(updatedLibrary);
      setActiveFeedGame((prev) => ({ ...prev, id: saved.id, source: saved.source }));
      mountGameInHost(saved, "playing");
      proceduralAudio.play("win");
    } catch (err) {
      setRuntimeError(
        err instanceof Error ? err.message : "Auto-repair could not fix the error"
      );
    } finally {
      setIsRepairingRuntime(false);
    }
  };

  const handleSelectGame = (record: GameRecord) => {
    setActiveDrawer("none");
    const matchingFeed = feedGames.find((f) => f.id === record.id);
    if (matchingFeed) {
      setActiveFeedGame(matchingFeed);
    } else {
      setActiveFeedGame({
        id: record.id,
        visibility: "public",
        authorUid: currentUser?.uid || "local_creator",
        authorName: currentUser?.displayName || record.blueprint.creator || "You",
        authorHandle: currentUser?.handle || "you",
        authorAvatarColor: currentUser?.avatarColor || "#f59e0b",
        blueprint: record.blueprint,
        source: record.source,
        remixedFromId: "",
        remixedFromTitle: "",
        remixedFromAuthor: "",
        likesCount: 0,
        commentsCount: 0,
        remixesCount: 0,
        playsCount: 1,
        highScore: record.bestScore,
        highScoreHolder: currentUser?.displayName || record.blueprint.creator,
        createdAtMs: record.createdAt,
        isShowcase: record.isShowcase,
      });
    }
    mountGameInHost(record, "attract");
  };

  const handleDeleteGame = async (id: string) => {
    await deleteCustomGame(id);
    const updated = await loadAllGames();
    setGames(updated);
    if (activeGame.id === id) {
      const next = updated[0] || SHOWCASE_GAMES[0];
      handleSelectGame(next);
    }
  };

  const handleCreateGame = async (
    conceptPrompt: string,
    selectedEngine: CreateEngineMode
  ) => {
    buildAbortRef.current?.abort();
    const ctl = new AbortController();
    buildAbortRef.current = ctl;
    const creatorName = currentUserRef.current?.displayName || "goar.app Creator";

    setBuildProgress({
      active: true,
      stepIndex: 0,
      statusText: "Architecting game blueprint & choosing JS CDN stack…",
      error: null,
    });

    try {
      let blueprint;
      try {
        blueprint = await requestBlueprint(
          {
            concept: conceptPrompt,
            engineMode: selectedEngine,
            creator: creatorName,
          },
          ctl.signal
        );
      } catch (bpErr: unknown) {
        if (ctl.signal.aborted) return;
        const msg = bpErr instanceof Error ? bpErr.message : String(bpErr);
        if (/GEMINI_API_KEY|403|401|API_KEY_INVALID/i.test(msg)) {
          throw bpErr;
        }
        blueprint = {
          ...buildFallbackBlueprint({
            genre: "racer",
            concept: conceptPrompt,
            lighting: "golden-dusk",
            creator: creatorName,
            mechanic: "",
          }),
          engineMode: selectedEngine === "2d" ? ("2d" as const) : ("3d" as const),
          runtime: "cdn-html" as const,
          cdnStack:
            selectedEngine === "2d"
              ? ["phaser", "gsap"]
              : ["three", "simplex-noise"],
        };
      }

      if (ctl.signal.aborted) return;

      const stackLabel =
        blueprint.cdnStack?.slice(0, 3).join(" + ") ||
        (blueprint.engineMode === "2d" ? "Phaser 3" : "Three.js");

      setBuildProgress({
        active: true,
        stepIndex: 1,
        statusText: `Coding ${blueprint.title} (${(blueprint.engineMode || "3d").toUpperCase()} · ${stackLabel}) + Nano Banana cover…`,
        error: null,
      });

      // Fire Nano Banana 16:9 cover & 1:1 icon generation in parallel with flagship game coding
      const artPromise = requestNanoBananaArt(
        {
          blueprint,
          stylePrompt: conceptPrompt,
          mode: "both",
          quality: "fast",
        },
        ctl.signal
      ).catch(() => null);

      let source = await requestGameBuild(
        { blueprint, concept: conceptPrompt },
        ctl.signal
      );

      if (ctl.signal.aborted) return;

      setBuildProgress({
        active: true,
        stepIndex: 2,
        statusText: "Running pre-flight CDN & engine checks…",
        error: null,
      });

      const check1 = verifyGameSourceUniversal(source, blueprint);
      if (!check1.ok) {
        setBuildProgress({
          active: true,
          stepIndex: 2,
          statusText: "Auto-repairing detected issue in generated game…",
          error: null,
        });
        source = await requestGameRepair(
          { source, error: check1.error || "Pre-flight check failed", blueprint },
          ctl.signal
        );
        if (ctl.signal.aborted) return;
        const check2 = verifyGameSourceUniversal(source, blueprint);
        if (!check2.ok) {
          throw new Error(`Verification failed after repair: ${check2.error}`);
        }
      }

      setBuildProgress({
        active: true,
        stepIndex: 3,
        statusText: "Attaching Nano Banana cover & icon and launching…",
        error: null,
      });

      const artResult = await artPromise;
      const autoDecal: GameDecalConfig = {
        ...synthesizeBrandFromPrompt(conceptPrompt, blueprint),
        ...(artResult?.iconDataUrl ? { artworkIconUrl: artResult.iconDataUrl } : {}),
        ...(artResult?.bannerDataUrl ? { artworkBannerUrl: artResult.bannerDataUrl } : {}),
        ...(artResult?.modelUsed ? { artModel: artResult.modelUsed } : {}),
      };
      blueprint = {
        ...blueprint,
        runtime: (isHtmlGameSource(source) ? "cdn-html" : "three-module") as
          | "cdn-html"
          | "three-module",
        decal: autoDecal,
      };
      if (!isHtmlGameSource(source)) {
        source = embedDecalInSource(source, autoDecal);
      }

      const saved = await saveCustomGame({ blueprint, source });
      const updatedLibrary = await loadAllGames();
      setGames(updatedLibrary);

      if (currentUserRef.current) {
        try {
          const published = await publishGameToFeed({
            game: saved,
            creator: currentUserRef.current,
          });
          setActiveFeedGame(published);
        } catch {
          // keep local if offline
        }
      } else {
        setActiveFeedGame({
          id: saved.id,
          visibility: "public",
          authorUid: "local_creator",
          authorName: blueprint.creator || "You",
          authorHandle: "you",
          authorAvatarColor: "#f59e0b",
          blueprint: saved.blueprint,
          source: saved.source,
          remixedFromId: "",
          remixedFromTitle: "",
          remixedFromAuthor: "",
          likesCount: 0,
          commentsCount: 0,
          remixesCount: 0,
          playsCount: 1,
          highScore: 0,
          highScoreHolder: blueprint.creator || "You",
          createdAtMs: saved.createdAt,
          isShowcase: false,
        });
      }

      setBuildProgress({ active: false, stepIndex: 0, statusText: "", error: null });
      setActiveDrawer("none");
      mountGameInHost(saved, "playing");
      proceduralAudio.play("win");
    } catch (err: unknown) {
      if (ctl.signal.aborted) {
        setBuildProgress({ active: false, stepIndex: 0, statusText: "", error: null });
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      setBuildProgress({
        active: false,
        stepIndex: 0,
        statusText: "",
        error: message,
      });
    }
  };

  const handleCancelBuild = () => {
    buildAbortRef.current?.abort();
    setBuildProgress({ active: false, stepIndex: 0, statusText: "", error: null });
  };

  const handleSubmitTweak = async (instruction: string) => {
    if (isTweaking) return;
    setIsTweaking(true);
    setTweakError(null);

    try {
      const resolvedSource = isHtmlGameSource(activeGame.source)
        ? await resolveHtmlGameSource(activeGame.source)
        : activeGame.source;
      let updatedSource = await requestGameTweak({
        source: resolvedSource,
        instruction,
        blueprint: activeGame.blueprint,
      });

      const check1 = verifyGameSourceUniversal(updatedSource, activeGame.blueprint);
      if (!check1.ok) {
        updatedSource = await requestGameRepair({
          source: updatedSource,
          error: check1.error || "Pre-flight check failed",
          blueprint: activeGame.blueprint,
        });
        const check2 = verifyGameSourceUniversal(updatedSource, activeGame.blueprint);
        if (!check2.ok) {
          throw new Error(`Remix verification failed: ${check2.error}`);
        }
      }

      const parentTitle = activeGame.blueprint.title;
      const parentAuthor = activeFeedGame.authorHandle || "studio";
      const parentId = activeFeedGame.id;

      pushVersionSnapshot(
        activeGame.id,
        instruction.slice(0, 56),
        activeGame.source
      );

      const remixedBlueprint = {
        ...activeGame.blueprint,
        runtime: isHtmlGameSource(updatedSource)
          ? ("cdn-html" as const)
          : ("three-module" as const),
        title: activeGame.blueprint.title.endsWith("Remix")
          ? activeGame.blueprint.title
          : `${activeGame.blueprint.title} Remix`,
      };
      const saved = await saveCustomGame({
        blueprint: remixedBlueprint,
        source: updatedSource,
      });
      pushVersionSnapshot(
        saved.id,
        `Initial baseline (${parentTitle})`,
        activeGame.source
      );
      const updatedLibrary = await loadAllGames();
      setGames(updatedLibrary);

      if (currentUserRef.current) {
        try {
          const published = await publishGameToFeed({
            game: saved,
            creator: currentUserRef.current,
            remixedFrom: {
              id: parentId,
              title: parentTitle,
              authorHandle: parentAuthor,
            },
          });
          setActiveFeedGame(published);
        } catch {
          // fallback local
        }
      } else {
        setActiveFeedGame({
          id: saved.id,
          visibility: "public",
          authorUid: "local_creator",
          authorName: currentUser?.displayName || "You",
          authorHandle: currentUser?.handle || "you",
          authorAvatarColor: "#f59e0b",
          blueprint: saved.blueprint,
          source: saved.source,
          remixedFromId: parentId,
          remixedFromTitle: parentTitle,
          remixedFromAuthor: parentAuthor,
          likesCount: 0,
          commentsCount: 0,
          remixesCount: 0,
          playsCount: 1,
          highScore: 0,
          highScoreHolder: "You",
          createdAtMs: saved.createdAt,
          isShowcase: false,
        });
      }

      setActiveDrawer("none");
      mountGameInHost(saved, "playing");
      proceduralAudio.play("win");
    } catch (err: unknown) {
      setTweakError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsTweaking(false);
    }
  };

  const isLocalUnpublished =
    !activeGame.isShowcase &&
    !feedGames.some((f) => f.id === activeGame.id && !f.isShowcase);

  return (
    <SocialErrorBoundary>
      <div className="relative w-screen h-screen overflow-hidden bg-[#070709] text-white">
        {/* Built-in Showcase Three.js WebGL2 Mount (hidden while a custom CDN HTML5 game is active) */}
        <div
          ref={viewportRef}
          style={{ display: isSandboxGame ? "none" : "block" }}
          className="fixed inset-0 z-0 w-full h-full"
          aria-label="Three.js 3D Game Viewport"
        />

        {/* Isolated Sandboxed Custom CDN 3D & 2D HTML5 Game Viewport */}
        {isSandboxGame && (
          <SandboxGameViewport
            ref={sandboxRef}
            gameId={activeGame.id}
            source={activeGame.source}
            gameConfig={activeGame.blueprint.gameConfig}
            coverUrl={activeGame.blueprint.decal?.artworkBannerUrl}
            iconUrl={activeGame.blueprint.decal?.artworkIconUrl}
            player={activeGoarPlayer}
            cloudSave={activeCloudSave}
            muted={muted}
            playing={mode === "playing"}
            paused={paused}
            onHudPatch={handleSandboxHudPatch}
            onToast={handleSandboxToast}
            onGameOver={handleSandboxGameOver}
            onRuntimeError={handleSandboxError}
            onSaveProgress={handleSandboxSaveProgress}
            onUnlockAchievement={handleSandboxUnlockAchievement}
            onRequestSignIn={handleOpenGoarTag}
          />
        )}

        {/* Crisp Top Navigation & Feed Prev/Next Switcher */}
        <TopBar
          activeDrawer={activeDrawer}
          gameTitle={activeGame.blueprint.title}
          authorHandle={activeFeedGame.authorHandle}
          score={hud.score}
          best={hud.best}
          mode={mode}
          paused={paused}
          muted={muted}
          cameraMode={cameraMode}
          feedIndex={currentFeedIndex}
          feedTotal={feedGames.length}
          currentUser={currentUser}
          onSelectTab={handleSelectTab}
          onOpenGoarTag={handleOpenGoarTag}
          onPrevGame={() => handleSwipeFeed(-1)}
          onNextGame={() => handleSwipeFeed(1)}
          onStartOrTogglePause={handleStartOrTogglePause}
          onRestart={handleRestart}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
        />

        {/* Mobile-First Auto-Art Cover Screen, Pause & Game Over HUD */}
        <GameHud
          blueprint={activeGame.blueprint}
          source={activeGame.source}
          authorHandle={activeFeedGame.authorHandle}
          remixedFromTitle={activeFeedGame.remixedFromTitle || undefined}
          feedIndex={currentFeedIndex}
          feedTotal={feedGames.length}
          hud={hud}
          mode={mode}
          paused={paused}
          drawerOpen={activeDrawer !== "none" || goarTagOpen}
          challengeTarget={challengeTarget}
          activeEventTitle={
            activeEvent && activeEvent.gameId === activeGame.id
              ? activeEvent.title
              : null
          }
          playerGoarTag={currentUser?.goarTag || null}
          cloudBestScore={activeCloudSave.bestScore}
          onStartPlay={handleStartPlay}
          onPrevFeedGame={() => handleSwipeFeed(-1)}
          onNextFeedGame={() => handleSwipeFeed(1)}
          onResume={() => {
            if (isSandboxGame) {
              sandboxRef.current?.setPaused(false);
            } else {
              hostRef.current?.setPaused(false);
            }
            setPaused(false);
          }}
          onOpenForge={() => {
            setPromptMode("create");
            handleSelectTab("forge");
          }}
          onOpenCommunity={() => {
            setSocialInitialSection("chat");
            handleSelectTab("social");
          }}
          onOpenGoarTag={handleOpenGoarTag}
          onCopyChallengeLink={handleCopyChallengeLink}
        />

        {/* Unified Mobile-First Transparent Glass Controls Across All 100 Games */}
        <MobileGameControls
          blueprint={activeGame.blueprint}
          visible={mode === "playing" && !paused && activeDrawer === "none" && !goarTagOpen}
          onKey={(code, key, down) => {
            if (isSandboxGame) {
              sandboxRef.current?.sendKey(code, key, down);
            } else {
              window.dispatchEvent(
                new KeyboardEvent(down ? "keydown" : "keyup", {
                  code,
                  key,
                  bubbles: true,
                  cancelable: true,
                })
              );
            }
          }}
          onLook={(dx, dy) => {
            if (isSandboxGame) {
              sandboxRef.current?.sendLook(dx, dy);
            }
          }}
          onPointerButton={(button, down) => {
            if (isSandboxGame) {
              sandboxRef.current?.sendPointerButton(button, down);
            }
          }}
          onAnalog={(x, y) => {
            if (isSandboxGame) {
              sandboxRef.current?.sendAnalog(x, y);
            }
          }}
          onCycleCamera={handleCycleCamera}
        />

        {/* Runtime error toast with 1-tap AI Auto-Fix for custom CDN games */}
        {runtimeError && (
          <div
            className="fixed top-[68px] right-4 z-50 max-w-sm px-4 py-3 rounded-2xl border border-red-500/40 text-xs text-red-200 shadow-lg space-y-2"
            style={{ backgroundColor: "rgba(20, 10, 14, 0.96)" }}
            role="alert"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-red-100">goar.app Notice</div>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-[11px] text-red-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p className="break-words">{runtimeError}</p>
            {isSandboxGame && (
              <button
                type="button"
                disabled={isRepairingRuntime}
                onClick={() => {
                  void handleAutoRepairRuntimeError();
                }}
                className="w-full py-1.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer transition-colors"
              >
                {isRepairingRuntime ? "Auto-Repairing with AI…" : "Auto-Fix with AI"}
              </button>
            )}
          </div>
        )}

        {/* Mobile-First 4-Tab Bottom Navigation Bar + Right Action Rail */}
        <BottomDock
          activeDrawer={activeDrawer}
          mode={mode}
          isTweaking={isTweaking}
          tweakError={tweakError}
          feedIndex={currentFeedIndex}
          feedTotal={feedGames.length}
          likesCount={activeFeedGame.likesCount}
          commentsCount={activeFeedGame.commentsCount}
          liked={Boolean(likedIds[activeFeedGame.id])}
          versionHistory={versionHistoryByGame[activeGame.id] || []}
          onSelectTab={(tab) => {
            if (tab === "social") {
              setSocialInitialSection("events");
            }
            handleSelectTab(tab);
          }}
          onPrevGame={() => handleSwipeFeed(-1)}
          onNextGame={() => handleSwipeFeed(1)}
          onToggleLike={() => {
            void handleToggleLike();
          }}
          onOpenComments={() => {
            setSocialInitialSection("comments");
            handleSelectTab("social");
          }}
          onOpenEvents={() => {
            setSocialInitialSection("events");
            handleSelectTab("social");
          }}
          onShareGame={() => {
            handleShareActiveGame();
            setSocialInitialSection("share");
            handleSelectTab("social");
          }}
          onSubmitTweak={handleSubmitTweak}
          onRestoreVersion={handleRestoreVersion}
        />

        {/* Full-Screen Social Hub: Multiplayer Events, Live Chat, Comments, Invites & Share */}
        <SocialDrawer
          open={activeDrawer === "social" || activeDrawer === "publish"}
          initialSection={socialInitialSection}
          activeGame={activeGame}
          activeFeedGame={activeFeedGame}
          allFeedGames={feedGames}
          events={multiplayerEvents}
          activeEventId={activeEvent?.id || null}
          currentUser={currentUser}
          liked={Boolean(likedIds[activeFeedGame.id])}
          bloomEnabled={bloomEnabled}
          onClose={() => setActiveDrawer("none")}
          onSignIn={() => {
            void handleSignIn();
          }}
          onSignOut={() => {
            void handleSignOut();
          }}
          onToggleLike={() => {
            void handleToggleLike();
          }}
          onSelectFeedGame={(g) => {
            setActiveDrawer("none");
            mountFeedGame(g, "attract");
          }}
          onJoinAndPlayEvent={handleJoinAndPlayEvent}
          onForkRemix={(g) => {
            mountFeedGame(g, "attract");
            setPromptMode("create");
            setPromptDraft(
              `A flagship remix of ${g.blueprint.title}: ${g.blueprint.tagline}`
            );
            setEngineMode(g.blueprint.engineMode || "auto");
            setActiveDrawer("forge");
          }}
          onPublishDrop={async (vis) => {
            await handlePublishActiveToFeed(vis);
          }}
          onCopyChallengeLink={handleCopyChallengeLink}
          canPublishActiveLocal={isLocalUnpublished}
          isPublishing={isPublishingFeed}
        />

        {/* Full-Screen Flagship 3D & 2D Game Creation Studio */}
        <CreateDrawer
          open={activeDrawer === "forge"}
          activeGameTitle={activeGame.blueprint.title}
          activeBlueprint={activeGame.blueprint}
          activeSource={activeGame.source}
          promptMode={promptMode}
          promptDraft={promptDraft}
          engineMode={engineMode}
          buildProgress={buildProgress}
          isTweaking={isTweaking}
          tweakError={tweakError}
          versionHistory={versionHistoryByGame[activeGame.id] || []}
          onChangePromptMode={setPromptMode}
          onChangePromptDraft={setPromptDraft}
          onChangeEngineMode={setEngineMode}
          onSubmitCreate={(prompt, selectedMode) => {
            void handleCreateGame(prompt, selectedMode);
          }}
          onCancelBuild={handleCancelBuild}
          onSubmitRemix={(instruction) => {
            void handleSubmitTweak(instruction);
          }}
          onDismissError={() => {
            setBuildProgress((p) => ({ ...p, error: null }));
            setTweakError(null);
          }}
          onRestoreVersion={handleRestoreVersion}
        />

        {/* Unified Full-Screen Explore Hub (All Games + My Games + Community) */}
        <LibraryDrawer
          open={activeDrawer === "library"}
          games={games}
          feedGames={feedGames}
          activeGameId={activeGame.id}
          onClose={() => setActiveDrawer("none")}
          onSelectGame={handleSelectGame}
          onSelectFeedGame={(fg) => {
            setActiveDrawer("none");
            mountFeedGame(fg, "attract");
          }}
          onDeleteGame={handleDeleteGame}
          onForkRemix={(record) => {
            handleSelectGame(record);
            setPromptMode("create");
            setPromptDraft(
              `A flagship remix of ${record.blueprint.title}: ${record.blueprint.tagline}`
            );
            setEngineMode(record.blueprint.engineMode || "auto");
            setActiveDrawer("forge");
          }}
          onShareGame={() => {
            handleShareActiveGame();
          }}
          onCreateNew={() => {
            setPromptMode("create");
            setActiveDrawer("forge");
          }}
        />

        {/* Full-Screen GoarTag Identity & Cloud Gameplay Vault */}
        <GoarTagModal
          open={goarTagOpen}
          currentUser={currentUser}
          cloudSaves={cloudSaves}
          onClose={() => setGoarTagOpen(false)}
          onSignIn={() => {
            void handleSignIn();
          }}
          onSignOut={() => {
            void handleSignOut();
          }}
          onProfileUpdated={(updatedProfile) => {
            currentUserRef.current = updatedProfile;
            setCurrentUser(updatedProfile);
          }}
          onLaunchSavedGame={(gameId) => {
            setGoarTagOpen(false);
            setActiveDrawer("none");
            const feedMatch = feedGames.find((g) => g.id === gameId);
            if (feedMatch) {
              mountFeedGame(feedMatch, "attract");
              return;
            }
            const localMatch = games.find((g) => g.id === gameId);
            if (localMatch) {
              handleSelectGame(localMatch);
            }
          }}
        />
      </div>
    </SocialErrorBoundary>
  );
}
