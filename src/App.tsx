import React, { useCallback, useEffect, useRef, useState } from "react";
import "./index.css";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { ThreeGameHost } from "./engine3d/ThreeGameHost";
import { proceduralAudio } from "./engine3d/proceduralAudio";
import { platformSdk, type SimulatedAdState } from "./engine3d/platformSdk";
import {
  DEFAULT_STUDIO_TUNING,
  type CameraMode,
  type GameDecalConfig,
  type GameRecord,
  type HudSnapshot,
  type PlatformSdkCompliance,
  type PlatformSdkEvent,
  type PlayMode,
  type StudioTuningState,
} from "./engine3d/types";
import {
  embedDecalInSource,
  synthesizeBrandFromPrompt,
} from "./engine3d/decalSystem";
import {
  SHOWCASE_GAMES,
  buildFallbackBlueprint,
  getShowcaseByGenre,
} from "./games3d";
import {
  deleteCustomGame,
  loadAllGames,
  saveBestScore,
  saveCustomGame,
} from "./studio/gameLibrary";
import {
  requestAdkArtStudio,
  requestBlueprint,
  requestGameBuild,
  requestGameRepair,
  requestGameTweak,
} from "./studio/forgeClient";
import {
  checkUserLikedGame,
  ensureUserProfile,
  fetchPublishedGameById,
  getShowcaseFeedGames,
  publishGameToFeed,
  recordPublishedGameScore,
  signInCreatorWithGoogle,
  signOutCreator,
  subscribePublishedGamesFeed,
  toggleLikeOnPublishedGame,
  type CreatorProfile,
  type PlayDropVisibility,
  type SocialFeedGame,
} from "./studio/socialFeed";
import { TopBar, type StudioDrawerTab } from "./components/TopBar";
import { GameHud, type PlayDropChallengeTarget } from "./components/GameHud";
import { BottomDock, type GameVersionSnapshot } from "./components/BottomDock";
import {
  ForgeDrawer,
  type BuildProgressState,
  type ForgeFormValues,
} from "./components/ForgeDrawer";
import { LibraryDrawer } from "./components/LibraryDrawer";
import { CodeDrawer } from "./components/CodeDrawer";
import { PublishDrawer } from "./components/PublishDrawer";
import { SocialDrawer } from "./components/SocialDrawer";
import { StudioInspector } from "./components/StudioInspector";
import { DecalStudioDrawer } from "./components/DecalStudioDrawer";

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
            <h1 className="font-display text-xl font-bold">Player One Notice</h1>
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
  const buildAbortRef = useRef<AbortController | null>(null);
  const activeGameIdRef = useRef<string>(SHOWCASE_GAMES[0].id);
  const currentUserRef = useRef<CreatorProfile | null>(null);
  const wheelCooldownRef = useRef<number>(0);
  const swipeFeedRef = useRef<(delta: number) => void>(() => {});

  const [games, setGames] = useState<GameRecord[]>(SHOWCASE_GAMES);
  const [feedGames, setFeedGames] = useState<SocialFeedGame[]>(() =>
    getShowcaseFeedGames()
  );
  const [activeGame, setActiveGame] = useState<GameRecord>(SHOWCASE_GAMES[0]);
  const [activeFeedGame, setActiveFeedGame] = useState<SocialFeedGame>(
    () => getShowcaseFeedGames()[0]
  );

  const [currentUser, setCurrentUser] = useState<CreatorProfile | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [isPublishingFeed, setIsPublishingFeed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<PlayMode>("attract");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bloomSupported, setBloomSupported] = useState(false);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [cameraMode, setCameraMode] = useState<CameraMode>("follow");

  // Always start directly on the TikTok 3D Game Feed ("none")
  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerTab>("none");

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

  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [studioTuning, setStudioTuning] = useState<StudioTuningState>(() => ({
    ...DEFAULT_STUDIO_TUNING,
    rules: { ...DEFAULT_STUDIO_TUNING.rules },
  }));
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const [sdkCompliance, setSdkCompliance] = useState<PlatformSdkCompliance>(() =>
    platformSdk.getCompliance()
  );
  const [sdkEvents, setSdkEvents] = useState<PlatformSdkEvent[]>(() =>
    platformSdk.getEvents()
  );
  const [simulatedAd, setSimulatedAd] = useState<SimulatedAdState | null>(null);

  const [isTweaking, setIsTweaking] = useState(false);
  const [tweakError, setTweakError] = useState<string | null>(null);

  const [forgeDefaults, setForgeDefaults] = useState<ForgeFormValues>({
    genre: "racer",
    concept: "",
    lighting: "golden-dusk",
    creator: "Player One",
    mechanic: "",
    enableNanoBanana: true,
    artQuality: "fast",
  });

  const [buildProgress, setBuildProgress] = useState<BuildProgressState>({
    active: false,
    stepIndex: 0,
    statusText: "",
    error: null,
  });

  // Track Firebase Auth state & auto-sync CreatorProfile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        currentUserRef.current = null;
        setCurrentUser(null);
        return;
      }
      try {
        const profile = await ensureUserProfile(user);
        currentUserRef.current = profile;
        setCurrentUser(profile);
        setForgeDefaults((prev) => ({
          ...prev,
          creator: profile.displayName,
        }));
      } catch (err) {
        console.warn("Profile sync notice:", err);
      }
    });
    return () => unsub();
  }, []);

  // Apply Live No-Code Tuning to the active ThreeGameHost
  useEffect(() => {
    hostRef.current?.applyTuning(studioTuning);
  }, [studioTuning]);

  const mountGameInHost = useCallback((record: GameRecord, startMode: PlayMode) => {
    const host = hostRef.current;
    if (!host) return;
    activeGameIdRef.current = record.id;
    setActiveGame(record);
    setRuntimeError(null);
    setPaused(false);
    const res = host.loadGame(record.source, record.blueprint, {
      bestScore: record.bestScore,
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

  // Subscribe to the live Firestore community game feed + support direct PlayDrop links (?drop=<id> / ?game=<id>)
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

  // Initialize unified GameSnacks + Playgama Bridge SDK and WebGL ThreeGameHost once
  useEffect(() => {
    platformSdk.setListeners({
      onPauseRequested: () => {
        hostRef.current?.setPaused(true);
        setPaused(true);
      },
      onResumeRequested: () => {
        hostRef.current?.setPaused(false);
        setPaused(false);
      },
      onAudioEnabledChanged: (enabled) => {
        proceduralAudio.setMuted(!enabled);
        setMuted(!enabled);
      },
      onStateChanged: (nextCompliance, nextEvents) => {
        setSdkCompliance(nextCompliance);
        setSdkEvents(nextEvents);
      },
      onSimulatedAdChanged: (ad) => {
        setSimulatedAd(ad);
        if (ad?.active) {
          proceduralAudio.setMuted(true);
        } else {
          proceduralAudio.setMuted(false);
          setMuted(false);
        }
      },
    });
    void platformSdk.init();

    const el = viewportRef.current;
    if (!el) return;

    const host = new ThreeGameHost(el, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        if (nextHud.score > 0 && nextHud.score >= nextHud.best) {
          const gid = activeGameIdRef.current;
          void saveBestScore(gid, nextHud.best);
        }
      },
      onModeChange: (nextMode) => {
        setMode(nextMode);
        if (nextMode === "gameover") {
          void loadAllGames().then(setGames);
          const gid = activeGameIdRef.current;
          const user = currentUserRef.current;
          if (user && !gid.startsWith("showcase-")) {
            void recordPublishedGameScore({
              gameId: gid,
              score: host.getActiveBlueprint() ? nextHudScoreSnapshot.current : 0,
              holderName: user.displayName,
              incrementPlay: true,
            }).catch(() => {});
          }
        }
      },
      onSwipeFeed: (delta) => {
        swipeFeedRef.current(delta);
      },
      onError: (msg) => {
        setRuntimeError(msg);
      },
    });
    hostRef.current = host;
    setBloomSupported(host.isBloomSupported());
    setBloomEnabled(host.isBloomEnabled());

    void loadAllGames().then((loaded) => {
      setGames(loaded);
      const initial = loaded[0] || SHOWCASE_GAMES[0];
      activeGameIdRef.current = initial.id;
      setActiveGame(initial);
      host.loadGame(initial.source, initial.blueprint, {
        bestScore: initial.bestScore,
        startMode: "attract",
      });
    });

    return () => {
      buildAbortRef.current?.abort();
      platformSdk.cancelSandboxAd(false);
      host.destroy();
      hostRef.current = null;
    };
  }, []);

  const nextHudScoreSnapshot = useRef(0);
  useEffect(() => {
    nextHudScoreSnapshot.current = hud.score;
  }, [hud.score]);

  // Feed index and swipe navigation (Prev / Next game in the TikTok feed)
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

      if (e.key === "Escape" && activeDrawer !== "none") {
        setActiveDrawer("none");
      } else if (
        (e.key === "PageDown" || (e.key === "ArrowDown" && mode !== "playing")) &&
        activeDrawer === "none"
      ) {
        e.preventDefault();
        handleSwipeFeed(1);
      } else if (
        (e.key === "PageUp" || (e.key === "ArrowUp" && mode !== "playing")) &&
        activeDrawer === "none"
      ) {
        e.preventDefault();
        handleSwipeFeed(-1);
      } else if (
        e.key.toLowerCase() === "p" &&
        mode === "playing" &&
        activeDrawer === "none"
      ) {
        const host = hostRef.current;
        if (!host) return;
        const next = !host.isPaused();
        host.setPaused(next);
        setPaused(next);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (activeDrawer !== "none" || inspectorOpen || mode === "playing") return;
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
  }, [activeDrawer, inspectorOpen, mode, handleSwipeFeed]);

  const handleSelectTab = (tab: StudioDrawerTab) => {
    setActiveDrawer(tab);
    if (tab !== "none") {
      setInspectorOpen(false);
    }
    if (
      tab !== "none" &&
      mode === "playing" &&
      hostRef.current &&
      !hostRef.current.isPaused()
    ) {
      hostRef.current.setPaused(true);
      setPaused(true);
    }
  };

  const handleStartPlay = () => {
    setActiveDrawer("none");
    setPaused(false);
    hostRef.current?.startPlaying();
  };

  const handleContinueRewarded = async () => {
    const granted = await platformSdk.showRewarded("second-wind");
    if (granted) {
      setActiveDrawer("none");
      setPaused(false);
      hostRef.current?.continueAfterReward();
      proceduralAudio.play("win");
    }
  };

  const handleStartOrTogglePause = () => {
    const host = hostRef.current;
    if (!host) return;
    if (mode !== "playing") {
      handleStartPlay();
      return;
    }
    const next = !host.isPaused();
    host.setPaused(next);
    setPaused(next);
  };

  const handleRestart = () => {
    setActiveDrawer("none");
    setPaused(false);
    hostRef.current?.startPlaying();
  };

  const handleCycleCamera = () => {
    const host = hostRef.current;
    if (!host) return;
    setCameraMode(host.cycleCameraMode());
  };

  const handleToggleMute = () => {
    const next = !muted;
    proceduralAudio.setMuted(next);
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
    visibility: PlayDropVisibility = "public"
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
      currentUser?.handle || activeFeedGame.authorHandle || "playerone";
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

  const handleRestoreVersion = (snapshot: GameVersionSnapshot) => {
    const host = hostRef.current;
    if (!host) return;
    const check = host.verifySource(snapshot.source, activeGame.blueprint);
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

  const handleImportAgentSource = async (agentSource: string) => {
    const host = hostRef.current;
    if (!host) return;
    const check = host.verifySource(agentSource, activeGame.blueprint);
    if (!check.ok) {
      setRuntimeError(`Agent script verification failed: ${check.error}`);
      return;
    }
    pushVersionSnapshot(
      activeGame.id,
      `Before MCP Agent import (${activeGame.blueprint.title})`,
      activeGame.source
    );
    const saved = await saveCustomGame({
      blueprint: activeGame.blueprint,
      source: agentSource,
    });
    const updatedLibrary = await loadAllGames();
    setGames(updatedLibrary);
    setActiveFeedGame((prev) => ({
      ...prev,
      id: saved.id,
      source: saved.source,
      isShowcase: false,
    }));
    mountGameInHost(saved, "playing");
    proceduralAudio.play("win");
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

  const handleSaveDecal = async (decal: GameDecalConfig) => {
    hostRef.current?.applyDecal(decal);
    const updatedSource = embedDecalInSource(activeGame.source, decal);
    const updatedBlueprint = {
      ...activeGame.blueprint,
      decal,
    };

    const saved = await saveCustomGame({
      id: activeGame.isShowcase ? undefined : activeGame.id,
      blueprint: updatedBlueprint,
      source: updatedSource,
    });
    const updatedLibrary = await loadAllGames();
    setGames(updatedLibrary);

    activeGameIdRef.current = saved.id;
    setActiveGame(saved);
    setActiveFeedGame((prev) => ({
      ...prev,
      id: saved.id,
      blueprint: saved.blueprint,
      source: saved.source,
      isShowcase: false,
    }));
    setFeedGames((prev) =>
      prev.map((item) =>
        item.id === activeGame.id || item.id === saved.id
          ? {
              ...item,
              blueprint: saved.blueprint,
              source: saved.source,
            }
          : item
      )
    );
    proceduralAudio.play("win");
  };

  const handleForgeSubmit = async (values: ForgeFormValues) => {
    setForgeDefaults(values);
    buildAbortRef.current?.abort();
    const ctl = new AbortController();
    buildAbortRef.current = ctl;

    const refGame = getShowcaseByGenre(values.genre);

    setBuildProgress({
      active: true,
      stepIndex: 0,
      statusText: "Designing 3D blueprint with Gemini…",
      error: null,
    });

    try {
      let blueprint;
      try {
        blueprint = await requestBlueprint(values, ctl.signal);
      } catch (bpErr: unknown) {
        if (ctl.signal.aborted) return;
        const msg = bpErr instanceof Error ? bpErr.message : String(bpErr);
        if (/GEMINI_API_KEY|403|401|API_KEY_INVALID/i.test(msg)) {
          throw bpErr;
        }
        blueprint = buildFallbackBlueprint(values);
      }

      if (ctl.signal.aborted) return;

      setBuildProgress({
        active: true,
        stepIndex: 1,
        statusText:
          values.enableNanoBanana !== false
            ? `ADK Art Director + Nano Banana painting ${blueprint.title} & building 3D world…`
            : `Synthesizing ${blueprint.title} 3D world & physics…`,
        error: null,
      });

      const artStudioPromise =
        values.enableNanoBanana !== false
          ? requestAdkArtStudio(
              {
                concept: values.concept,
                blueprint,
                stylePrompt: values.concept,
                quality: values.artQuality || "fast",
                generateBanner: true,
              },
              ctl.signal
            ).catch(() => null)
          : Promise.resolve(null);

      let source = await requestGameBuild(
        { blueprint, referenceSource: refGame.source },
        ctl.signal
      );

      if (ctl.signal.aborted) return;

      setBuildProgress({
        active: true,
        stepIndex: 2,
        statusText: "Verifying 3D meshes and 60fps simulation…",
        error: null,
      });

      const host = hostRef.current;
      if (host) {
        const check1 = host.verifySource(source, blueprint);
        if (!check1.ok) {
          setBuildProgress({
            active: true,
            stepIndex: 2,
            statusText: "Auto-repairing detected issue in 3D script…",
            error: null,
          });
          source = await requestGameRepair(
            { source, error: check1.error, blueprint },
            ctl.signal
          );
          if (ctl.signal.aborted) return;
          const check2 = host.verifySource(source, blueprint);
          if (!check2.ok) {
            throw new Error(`Verification failed after repair: ${check2.error}`);
          }
        }
      }

      setBuildProgress({
        active: true,
        stepIndex: 3,
        statusText: "Finalizing ADK livery, Nano Banana artwork & 3D decals…",
        error: null,
      });

      const adkArtResult = await artStudioPromise;
      if (ctl.signal.aborted) return;

      const autoDecal = adkArtResult
        ? adkArtResult.decal
        : synthesizeBrandFromPrompt(values.concept, blueprint);

      blueprint = {
        ...blueprint,
        accentColor: adkArtResult?.decal.primaryColor || blueprint.accentColor,
        secondaryColor: adkArtResult?.decal.accentColor || blueprint.secondaryColor,
        decal: autoDecal,
        artDirection: adkArtResult?.artDirection,
      };
      source = embedDecalInSource(source, autoDecal);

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
    const host = hostRef.current;
    if (!host || isTweaking) return;
    setIsTweaking(true);
    setTweakError(null);

    try {
      let updatedSource = await requestGameTweak({
        source: activeGame.source,
        instruction,
        blueprint: activeGame.blueprint,
      });

      const check1 = host.verifySource(updatedSource, activeGame.blueprint);
      if (!check1.ok) {
        updatedSource = await requestGameRepair({
          source: updatedSource,
          error: check1.error,
          blueprint: activeGame.blueprint,
        });
        const check2 = host.verifySource(updatedSource, activeGame.blueprint);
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
        {/* Isolated Full-Viewport WebGL2 Mount */}
        <div
          ref={viewportRef}
          className="fixed inset-0 z-0 w-full h-full"
          aria-label="Three.js 3D Game Viewport"
        />

        {/* Spacious Top Navigation & Feed Prev/Next Switcher */}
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
          onSelectTab={handleSelectTab}
          onPrevGame={() => handleSwipeFeed(-1)}
          onNextGame={() => handleSwipeFeed(1)}
          onStartOrTogglePause={handleStartOrTogglePause}
          onRestart={handleRestart}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
        />

        {/* TikTok Game Feed Card, On-Screen Arcade Controls & PlayDrop Challenge HUD */}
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
          drawerOpen={activeDrawer !== "none" || inspectorOpen}
          simulatedAd={simulatedAd}
          challengeTarget={challengeTarget}
          onStartPlay={handleStartPlay}
          onPrevFeedGame={() => handleSwipeFeed(-1)}
          onNextFeedGame={() => handleSwipeFeed(1)}
          onContinueRewarded={() => {
            void handleContinueRewarded();
          }}
          onResume={() => {
            hostRef.current?.setPaused(false);
            setPaused(false);
          }}
          onOpenForge={() => handleSelectTab("forge")}
          onOpenCommunity={() => handleSelectTab("social")}
          onOpenDecalStudio={() => handleSelectTab("decal")}
          onCopyChallengeLink={handleCopyChallengeLink}
          onFinishSimulatedAd={(granted) => {
            platformSdk.completeSandboxAd(granted);
          }}
        />

        {/* Live No-Code Studio Inspector (Sliders + GDevelop-Style Visual Rule Blocks) */}
        <StudioInspector
          open={activeDrawer === "none" && inspectorOpen}
          tuning={studioTuning}
          bloomSupported={bloomSupported}
          isTweaking={isTweaking}
          hasGeminiKey={true}
          onChange={setStudioTuning}
          onReset={() =>
            setStudioTuning({
              ...DEFAULT_STUDIO_TUNING,
              rules: { ...DEFAULT_STUDIO_TUNING.rules },
            })
          }
          onBakeWithAi={(instruction) => {
            setInspectorOpen(false);
            void handleSubmitTweak(instruction);
          }}
          onClose={() => setInspectorOpen(false)}
        />

        {/* Runtime error toast if any */}
        {runtimeError && (
          <div
            className="fixed top-[68px] right-4 z-50 max-w-sm px-4 py-3 rounded-2xl border border-red-500/40 text-xs text-red-200 shadow-lg"
            style={{ backgroundColor: "rgba(20, 10, 14, 0.95)" }}
            role="alert"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-red-100">Player One Notice</div>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-[11px] text-red-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
            <p className="mt-1">{runtimeError}</p>
          </div>
        )}

        {/* Spacious 4-Tab Bottom Navigation Bar + TikTok Right Action Rail */}
        <BottomDock
          activeDrawer={activeDrawer}
          mode={mode}
          inspectorOpen={inspectorOpen}
          isTweaking={isTweaking}
          tweakError={tweakError}
          feedIndex={currentFeedIndex}
          feedTotal={feedGames.length}
          likesCount={activeFeedGame.likesCount}
          commentsCount={activeFeedGame.commentsCount}
          liked={Boolean(likedIds[activeFeedGame.id])}
          versionHistory={versionHistoryByGame[activeGame.id] || []}
          onSelectTab={handleSelectTab}
          onToggleInspector={() => setInspectorOpen((v) => !v)}
          onPrevGame={() => handleSwipeFeed(-1)}
          onNextGame={() => handleSwipeFeed(1)}
          onToggleLike={() => {
            void handleToggleLike();
          }}
          onOpenComments={() => handleSelectTab("social")}
          onShareGame={handleShareActiveGame}
          onSubmitTweak={handleSubmitTweak}
          onRestoreVersion={handleRestoreVersion}
        />

        {/* Discover & Community Feed Drawer */}
        <SocialDrawer
          open={activeDrawer === "social"}
          activeFeedGame={activeFeedGame}
          allFeedGames={feedGames}
          currentUser={currentUser}
          liked={Boolean(likedIds[activeFeedGame.id])}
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
          onSelectFeedGame={(g) => mountFeedGame(g, "attract")}
          onForkRemix={(g) => {
            mountFeedGame(g, "attract");
            setForgeDefaults({
              genre: g.blueprint.genre,
              concept: `A bold 3D remix of ${g.blueprint.title}: ${g.blueprint.tagline}`,
              lighting: g.blueprint.lighting,
              creator: currentUser?.displayName || "Player One",
              mechanic: g.blueprint.signatureMechanic,
            });
            setActiveDrawer("forge");
          }}
          onPublishLocalGame={() => {
            void handlePublishActiveToFeed("public");
          }}
          canPublishActiveLocal={isLocalUnpublished}
          isPublishing={isPublishingFeed}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />

        {/* Mobile-First Generate & AI Creating Screen */}
        <ForgeDrawer
          open={activeDrawer === "forge"}
          initialValues={forgeDefaults}
          progress={buildProgress}
          onClose={() => setActiveDrawer("none")}
          onSubmit={handleForgeSubmit}
          onCancelBuild={handleCancelBuild}
        />

        {/* My Apps / 3D Games Library */}
        <LibraryDrawer
          open={activeDrawer === "library"}
          games={games}
          activeGameId={activeGame.id}
          onClose={() => setActiveDrawer("none")}
          onSelectGame={handleSelectGame}
          onDeleteGame={handleDeleteGame}
          onCustomizeDecal={(game) => {
            handleSelectGame(game);
            setActiveDrawer("decal");
          }}
          onCreateNew={() => setActiveDrawer("forge")}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />

        {/* Icon & 3D Game Decal Designer */}
        <DecalStudioDrawer
          open={activeDrawer === "decal"}
          blueprint={activeGame.blueprint}
          source={activeGame.source}
          onClose={() => setActiveDrawer("none")}
          onLivePreview={(decal) => {
            hostRef.current?.applyDecal(decal);
          }}
          onSaveDecal={(decal) => {
            void handleSaveDecal(decal);
          }}
        />

        {/* Three.js Source & Blueprint Inspector */}
        <CodeDrawer
          open={activeDrawer === "code"}
          game={activeGame}
          onClose={() => setActiveDrawer("none")}
          onOpenPublish={() => setActiveDrawer("publish")}
        />

        {/* PlayDrop Cloud, MCP Agent Plugin & Distribution SDKs */}
        <PublishDrawer
          open={activeDrawer === "publish"}
          game={activeGame}
          activeDropId={activeFeedGame.id}
          activeVisibility={activeFeedGame.visibility}
          isSignedIn={Boolean(currentUser)}
          isPublishingDrop={isPublishingFeed}
          compliance={sdkCompliance}
          events={sdkEvents}
          muted={muted}
          bloomEnabled={bloomEnabled}
          onClose={() => setActiveDrawer("none")}
          onPublishDrop={async (vis) => {
            await handlePublishActiveToFeed(vis);
          }}
          onCopyChallengeLink={handleCopyChallengeLink}
          onImportAgentSource={(src) => {
            void handleImportAgentSource(src);
          }}
          onSimulatePause={() => platformSdk.simulatePlatformPause()}
          onSimulateResume={() => platformSdk.simulatePlatformResume()}
          onSimulateAudioToggle={(enabled) =>
            platformSdk.simulatePlatformAudioToggle(enabled)
          }
          onTestInterstitial={() => {
            void platformSdk.showInterstitial("studio-sandbox-test").then(() => {
              if (mode === "playing") {
                hostRef.current?.setPaused(false);
                setPaused(false);
              }
            });
          }}
          onTestRewarded={() => {
            void platformSdk
              .showRewarded("studio-sandbox-reward")
              .then((granted) => {
                if (granted && mode === "gameover") {
                  setActiveDrawer("none");
                  hostRef.current?.continueAfterReward();
                }
              });
          }}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />
      </div>
    </SocialErrorBoundary>
  );
}
