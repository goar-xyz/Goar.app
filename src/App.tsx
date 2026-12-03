import React, { useCallback, useEffect, useRef, useState } from "react";
import "./index.css";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { ThreeGameHost } from "./engine3d/ThreeGameHost";
import { proceduralAudio } from "./engine3d/proceduralAudio";
import { platformSdk, type SimulatedAdState } from "./engine3d/platformSdk";
import {
  DEFAULT_STUDIO_TUNING,
  type AvatarConfig,
  type CameraMode,
  type GameDecalConfig,
  type GameGenre3D,
  type GameRecord,
  type HudSnapshot,
  type LightingPresetId,
  type PlayMode,
  type StudioTuningState,
} from "./engine3d/types";
import { DEFAULT_AVATAR_CONFIG } from "./engine3d/avatarBuilder";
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
import { enrichBlueprintWithArtwork } from "./studio/showcaseArt";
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
  saveUserAvatarProfile,
  signInCreatorWithGoogle,
  signOutCreator,
  subscribePublishedGamesFeed,
  toggleLikeOnPublishedGame,
  type CreatorProfile,
  type GameVisibility,
  type SocialFeedGame,
} from "./studio/socialFeed";
import { TopBar, type AppViewMode } from "./components/TopBar";
import { GameHud, type ChallengeTarget } from "./components/GameHud";
import {
  BottomDock,
  type BuildProgressState,
  type GameVersionSnapshot,
  type StudioDrawerTab,
} from "./components/BottomDock";
import { CreateDrawer } from "./components/CreateDrawer";
import { LibraryDrawer } from "./components/LibraryDrawer";
import { PublishDrawer } from "./components/PublishDrawer";
import { SocialDrawer } from "./components/SocialDrawer";
import { StudioInspector } from "./components/StudioInspector";
import { DecalStudioDrawer } from "./components/DecalStudioDrawer";
import { SocialLoungeView } from "./components/SocialLoungeView";
import { AvatarStudioDrawer } from "./components/AvatarStudioDrawer";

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

function inferGenreAndLightingFromPrompt(prompt: string): {
  genre: GameGenre3D;
  lighting: LightingPresetId;
} {
  const s = prompt.toLowerCase();
  let genre: GameGenre3D = "racer";
  if (/\b(fps|shoot|fighter|airship|sky|cloud|dogfight|starfighter|turret|gun|rifle|zombie|mech)\b/.test(s)) {
    genre = "shooter";
  } else if (/\b(jump|platform|glider|parkour|skate|island|jungle|waterfall|town|station|climb|explore|meadow|flower|bubble)\b/.test(s)) {
    genre = "platformer";
  } else if (/\b(maze|labyrinth|temple|astrolabe|spell|magic|paint|turf|ink|dungeon|rune)\b/.test(s)) {
    genre = "maze";
  } else if (/\b(sword|blade|parry|melee|colosseum|arena|boss|duel|brawl|crystal)\b/.test(s)) {
    genre = "arena";
  } else if (/\b(boat|ocean|sea|bay|river|harbor|lighthouse|meteor|survive|dodge|storm|rain|lantern|festival|firefly)\b/.test(s)) {
    genre = "dodger";
  } else if (/\b(race|drift|car|kart|pod|highway|train|railway|boulevard|speed|rally)\b/.test(s)) {
    genre = "racer";
  }

  let lighting: LightingPresetId = "golden-dusk";
  if (/\b(jungle|emerald|forest|meadow|island|waterfall|nature|tropical|garden)\b/.test(s)) {
    lighting = "emerald-ruins";
  } else if (/\b(space|orbital|cyber|neon|midnight|rain|industrial|shipyard|punk)\b/.test(s)) {
    lighting = "deep-orbital";
  } else if (/\b(twilight|aurora|crystal|snow|alpine|lantern|festival|starry|temple|night)\b/.test(s)) {
    lighting = "alpine-twilight";
  }
  return { genre, lighting };
}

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
              Return to Studio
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

  const [viewMode, setViewMode] = useState<AppViewMode>("games");
  const [activeRoomId, setActiveRoomId] = useState<string>("room-plaza");
  const [localAvatar, setLocalAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [localDisplayName, setLocalDisplayName] = useState<string>("Player One");
  const [localHandle, setLocalHandle] = useState<string>("playerone");
  const [localBio, setLocalBio] = useState<string>("Exploring Player One 3D worlds");
  const [savingAvatar, setSavingAvatar] = useState(false);

  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerTab>("none");
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [promptMode, setPromptMode] = useState<"create" | "remix">("create");
  const [promptDraft, setPromptDraft] = useState("");

  const [challengeTarget] = useState<ChallengeTarget | null>(() => {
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
  const [simulatedAd, setSimulatedAd] = useState<SimulatedAdState | null>(null);

  const [isTweaking, setIsTweaking] = useState(false);
  const [tweakError, setTweakError] = useState<string | null>(null);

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
        setLocalAvatar(profile.avatar);
        setLocalDisplayName(profile.displayName);
        setLocalHandle(profile.handle);
        setLocalBio(profile.bio);
      } catch (err) {
        console.warn("Profile sync notice:", err);
      }
    });
    return () => unsub();
  }, []);

  // Apply Live Tuning to the active ThreeGameHost
  useEffect(() => {
    hostRef.current?.applyTuning(studioTuning);
  }, [studioTuning]);

  // Auto-collapse bottom bar during gameplay so 100% of the stage is unobstructed
  useEffect(() => {
    if (mode === "playing") {
      setDockCollapsed(true);
    } else if (mode === "attract") {
      setDockCollapsed(false);
    }
  }, [mode]);

  const mountGameInHost = useCallback((record: GameRecord, startMode: PlayMode) => {
    const host = hostRef.current;
    if (!host) return;
    activeGameIdRef.current = record.id;
    setActiveGame(record);
    setRuntimeError(null);
    setPaused(false);
    const enrichedBlueprint = enrichBlueprintWithArtwork(record.blueprint, record.id);
    const res = host.loadGame(record.source, enrichedBlueprint, {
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

  // Subscribe to the live Firestore community game feed + support direct share links (?game=<id>)
  useEffect(() => {
    const unsub = subscribePublishedGamesFeed((liveFeed) => {
      setFeedGames(liveFeed);
      const match = liveFeed.find((g) => g.id === activeGameIdRef.current);
      if (match) {
        setActiveFeedGame(match);
      }
      const params = new URLSearchParams(window.location.search);
      const targetGameId = params.get("game") || params.get("drop");
      if (targetGameId) {
        const target = liveFeed.find((g) => g.id === targetGameId);
        if (target && target.id !== activeGameIdRef.current) {
          mountFeedGame(target, "attract");
        } else if (!target && targetGameId !== activeGameIdRef.current) {
          void fetchPublishedGameById(targetGameId).then((directGame) => {
            if (directGame && directGame.id !== activeGameIdRef.current) {
              mountFeedGame(directGame, "attract");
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

  // Initialize first-party Player One SDK and WebGL2 ThreeGameHost once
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
      const enrichedBlueprint = enrichBlueprintWithArtwork(initial.blueprint, initial.id);
      const res = host.loadGame(initial.source, enrichedBlueprint, {
        bestScore: initial.bestScore,
        startMode: "attract",
      });
      if (!res.ok && initial.id !== SHOWCASE_GAMES[0].id) {
        const fallback = SHOWCASE_GAMES[0];
        activeGameIdRef.current = fallback.id;
        setActiveGame(fallback);
        setRuntimeError(null);
        host.loadGame(
          fallback.source,
          enrichBlueprintWithArtwork(fallback.blueprint, fallback.id),
          { bestScore: fallback.bestScore, startMode: "attract" }
        );
      }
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

  // Keyboard shortcuts: H toggles bottom bar, P pauses, Escape closes drawers, Arrows switch worlds in attract mode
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
      } else if (e.key.toLowerCase() === "h" && activeDrawer === "none") {
        e.preventDefault();
        setDockCollapsed((c) => !c);
      } else if (
        (e.key === "PageDown" || (e.key === "ArrowRight" && mode !== "playing")) &&
        activeDrawer === "none"
      ) {
        e.preventDefault();
        handleSwipeFeed(1);
      } else if (
        (e.key === "PageUp" || (e.key === "ArrowLeft" && mode !== "playing")) &&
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
    setViewMode("games");
    setActiveDrawer("none");
    setPaused(false);
    setDockCollapsed(true);
    hostRef.current?.startPlaying();
  };

  const handleExitToFeed = () => {
    setPaused(false);
    setDockCollapsed(false);
    hostRef.current?.setPaused(false);
    hostRef.current?.setMode("attract");
  };

  const handleSaveAvatar = async (updates: {
    displayName: string;
    handle: string;
    bio: string;
    avatar: AvatarConfig;
  }) => {
    setSavingAvatar(true);
    try {
      setLocalDisplayName(updates.displayName);
      setLocalHandle(updates.handle);
      setLocalBio(updates.bio);
      setLocalAvatar(updates.avatar);
      if (currentUser) {
        const updated = await saveUserAvatarProfile(currentUser.uid, updates);
        currentUserRef.current = updated;
        setCurrentUser(updated);
      }
      proceduralAudio.play("win");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleAnalogMove = useCallback(
    (x: number, y: number, opts?: { active?: boolean; gyroActive?: boolean }) => {
      hostRef.current?.setAnalogMove(x, y, opts);
    },
    []
  );

  const handleAnalogLook = useCallback((dx: number, dy: number) => {
    hostRef.current?.setAnalogLook(dx, dy);
  }, []);

  const handleVirtualAction = useCallback((key: "action" | "special", pressed: boolean) => {
    hostRef.current?.setVirtualInput(key, pressed);
  }, []);

  const handleContinueRewarded = async () => {
    const granted = await platformSdk.showRewarded("second-wind");
    if (granted) {
      setActiveDrawer("none");
      setPaused(false);
      hostRef.current?.continueAfterReward();
      proceduralAudio.play("win");
    }
  };

  const handleTogglePause = () => {
    const host = hostRef.current;
    if (!host) return;
    const next = !host.isPaused();
    host.setPaused(next);
    setPaused(next);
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

  const handleCopyChallengeLink = () => {
    const targetScore = Math.max(
      100,
      hud.score || hud.best || activeGame.bestScore || 500
    );
    const challenger =
      currentUser?.handle || activeFeedGame.authorHandle || "playerone";
    const challengeUrl = `${window.location.origin}${window.location.pathname}?game=${encodeURIComponent(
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

  // Direct One-Prompt Creation Pipeline (4-Stage AI Game Architect)
  const handleOnePromptCreate = async (conceptPrompt: string) => {
    buildAbortRef.current?.abort();
    const ctl = new AbortController();
    buildAbortRef.current = ctl;

    const inferred = inferGenreAndLightingFromPrompt(conceptPrompt);
    const refGame = getShowcaseByGenre(inferred.genre);
    const creatorName = currentUserRef.current?.displayName || "Player One";

    setDockCollapsed(false);
    setBuildProgress({
      active: true,
      stepIndex: 0,
      statusText: "Directing 3D world architecture, shaders & gameplay…",
      error: null,
    });

    try {
      let blueprint;
      try {
        blueprint = await requestBlueprint(
          {
            genre: inferred.genre,
            concept: conceptPrompt,
            lighting: inferred.lighting,
            creator: creatorName,
            mechanic: "",
          },
          ctl.signal
        );
      } catch (bpErr: unknown) {
        if (ctl.signal.aborted) return;
        const msg = bpErr instanceof Error ? bpErr.message : String(bpErr);
        if (/GEMINI_API_KEY|403|401|API_KEY_INVALID/i.test(msg)) {
          throw bpErr;
        }
        blueprint = buildFallbackBlueprint({
          genre: inferred.genre,
          concept: conceptPrompt,
          lighting: inferred.lighting,
          creator: creatorName,
          mechanic: "",
        });
      }

      if (ctl.signal.aborted) return;

      setBuildProgress({
        active: true,
        stepIndex: 1,
        statusText: `Sculpting ${blueprint.title} 3D world, physics & cover artwork…`,
        error: null,
      });

      const artStudioPromise = requestAdkArtStudio(
        {
          concept: conceptPrompt,
          blueprint,
          stylePrompt: conceptPrompt,
          quality: "fast",
          generateBanner: true,
        },
        ctl.signal
      ).catch(() => null);

      let source = await requestGameBuild(
        { blueprint, referenceSource: refGame.source },
        ctl.signal
      );

      if (ctl.signal.aborted) return;

      setBuildProgress({
        active: true,
        stepIndex: 2,
        statusText: "Playtesting 60fps physics, camera & soundscape…",
        error: null,
      });

      const host = hostRef.current;
      if (host) {
        const check1 = host.verifySource(source, blueprint);
        if (!check1.ok) {
          setBuildProgress({
            active: true,
            stepIndex: 2,
            statusText: "Auto-polishing 3D stability and physics…",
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
        statusText: "Mounting bespoke cover art & launching Start Screen…",
        error: null,
      });

      const adkArtResult = await artStudioPromise;
      if (ctl.signal.aborted) return;

      const autoDecal = adkArtResult
        ? adkArtResult.decal
        : synthesizeBrandFromPrompt(conceptPrompt, blueprint);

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
      // Land on its newly painted Commercial Artwork Start Screen ready to play!
      mountGameInHost(saved, "attract");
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
        `Baseline (${parentTitle})`,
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
        {/* Slim 52px Player One Top Bar */}
        <TopBar
          viewMode={viewMode}
          playMode={mode}
          activeTitle={activeGame.blueprint.title}
          cameraMode={cameraMode}
          muted={muted}
          inspectorOpen={inspectorOpen}
          currentUser={currentUser}
          onOpenAvatarStudio={() => handleSelectTab("avatar")}
          onOpenDecalStudio={() => handleSelectTab("decal")}
          onToggleInspector={() => setInspectorOpen((v) => !v)}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onSignIn={() => {
            void handleSignIn();
          }}
          onOpenSocial={() => handleSelectTab("social")}
        />

        {/* Isolated Full-Viewport WebGL2 Mount */}
        <div
          ref={viewportRef}
          className={`fixed inset-0 z-0 w-full h-full ${viewMode === "lounge" ? "invisible pointer-events-none" : ""}`}
          aria-label="Three.js 3D Game Viewport"
        />

        {/* Interactive 3D Social Lounge Plaza (mounted when 3D Lounge view is active) */}
        {viewMode === "lounge" && (
          <SocialLoungeView
            active={viewMode === "lounge"}
            roomId={activeRoomId}
            creator={currentUser}
            localAvatar={localAvatar}
            localName={currentUser?.displayName || localDisplayName}
            localHandle={currentUser?.handle || localHandle}
            localMotto={currentUser?.bio || localBio}
            onSelectRoom={setActiveRoomId}
            onOpenAvatarStudio={() => handleSelectTab("avatar")}
            onLaunchGame={(gameId) => {
              setViewMode("games");
              hostRef.current?.setPaused(false);
              setPaused(false);
              if (gameId) {
                const found = feedGames.find((g) => g.id === gameId);
                if (found) {
                  mountFeedGame(found, "attract");
                  return;
                }
              }
            }}
            onSignIn={() => {
              void handleSignIn();
            }}
          />
        )}

        {/* Live 3D Showcase Start Screen, Top-Left Gameplay HUD & Play Store Console Controls */}
        {viewMode === "games" && (
          <GameHud
            gameId={activeGame.id}
            blueprint={activeGame.blueprint}
            source={activeGame.source}
            authorHandle={activeFeedGame.authorHandle}
            remixedFromTitle={activeFeedGame.remixedFromTitle || undefined}
            feedIndex={currentFeedIndex}
            feedTotal={feedGames.length}
            likesCount={activeFeedGame.likesCount}
            commentsCount={activeFeedGame.commentsCount}
            liked={Boolean(likedIds[activeFeedGame.id])}
            hud={hud}
            mode={mode}
            paused={paused}
            drawerOpen={activeDrawer !== "none" || inspectorOpen}
            dockCollapsed={dockCollapsed}
            simulatedAd={simulatedAd}
            challengeTarget={challengeTarget}
            onStartPlay={handleStartPlay}
            onExitToFeed={handleExitToFeed}
            onTogglePause={handleTogglePause}
            onPrevFeedGame={() => handleSwipeFeed(-1)}
            onNextFeedGame={() => handleSwipeFeed(1)}
            onToggleLike={() => {
              void handleToggleLike();
            }}
            onContinueRewarded={() => {
              void handleContinueRewarded();
            }}
            onResume={() => {
              hostRef.current?.setPaused(false);
              setPaused(false);
            }}
            onFocusCreatePrompt={() => {
              setPromptMode("create");
              setActiveDrawer("create");
            }}
            onOpenCommunity={() => handleSelectTab("social")}
            onOpenDecalStudio={() => handleSelectTab("decal")}
            onOpenShare={() => handleSelectTab("publish")}
            onCopyChallengeLink={handleCopyChallengeLink}
            onFinishSimulatedAd={(granted) => {
              platformSdk.completeSandboxAd(granted);
            }}
            onAnalogMove={handleAnalogMove}
            onAnalogLook={handleAnalogLook}
            onVirtualAction={handleVirtualAction}
          />
        )}

        {/* Live Zero-Code Studio Tuning Inspector */}
        <StudioInspector
          open={viewMode === "games" && activeDrawer === "none" && inspectorOpen}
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

        {/* Runtime notice toast if any */}
        {runtimeError && (
          <div
            className="fixed top-16 right-4 z-50 max-w-sm px-4 py-3 rounded-2xl border border-red-500/40 bg-[#140a0e]/95 text-xs text-red-200 shadow-lg"
            role="alert"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-red-100">Player One Notice</div>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-[11px] text-red-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p className="mt-1">{runtimeError}</p>
          </div>
        )}

        {/* Dedicated Create & Live Remix 3D Studio Drawer */}
        <CreateDrawer
          open={activeDrawer === "create"}
          activeGameTitle={activeGame.blueprint.title}
          promptMode={promptMode}
          promptDraft={promptDraft}
          buildProgress={buildProgress}
          isTweaking={isTweaking}
          tweakError={tweakError}
          versionHistory={versionHistoryByGame[activeGame.id] || []}
          onClose={() => setActiveDrawer("none")}
          onChangePromptMode={setPromptMode}
          onChangePromptDraft={setPromptDraft}
          onSubmitCreate={(p) => {
            setViewMode("games");
            void handleOnePromptCreate(p);
          }}
          onCancelBuild={handleCancelBuild}
          onSubmitRemix={(instr) => {
            setViewMode("games");
            void handleSubmitTweak(instr);
          }}
          onDismissError={() => {
            setBuildProgress((p) => ({ ...p, error: null }));
            setTweakError(null);
          }}
          onRestoreVersion={(snap) => {
            setActiveDrawer("none");
            handleRestoreVersion(snap);
          }}
        />

        {/* Classic 4-Tab Bottom Navigation Bar (Play · Lounge · Create · Hub) */}
        <BottomDock
          viewMode={viewMode}
          activeDrawer={activeDrawer}
          mode={viewMode === "lounge" ? "attract" : mode}
          isBusy={buildProgress.active || isTweaking}
          onSelectPlay={() => {
            setViewMode("games");
            setActiveDrawer("none");
            setInspectorOpen(false);
            hostRef.current?.setPaused(false);
            setPaused(false);
          }}
          onSelectLounge={() => {
            setViewMode("lounge");
            setActiveDrawer("none");
            setInspectorOpen(false);
            hostRef.current?.setPaused(true);
            setPaused(true);
          }}
          onSelectCreate={() => {
            setInspectorOpen(false);
            setActiveDrawer((cur) => (cur === "create" ? "none" : "create"));
          }}
          onSelectHub={() => {
            setInspectorOpen(false);
            setActiveDrawer((cur) =>
              cur === "library" || cur === "social" || cur === "publish"
                ? "none"
                : "library"
            );
          }}
        />

        {/* 3D Avatar Studio Drawer */}
        <AvatarStudioDrawer
          open={activeDrawer === "avatar"}
          displayName={currentUser?.displayName || localDisplayName}
          handle={currentUser?.handle || localHandle}
          bio={currentUser?.bio || localBio}
          avatar={localAvatar}
          isSignedIn={Boolean(currentUser)}
          saving={savingAvatar}
          onSave={handleSaveAvatar}
          onSignIn={() => {
            void handleSignIn();
          }}
          onEnterLounge={() => {
            setActiveDrawer("none");
            setViewMode("lounge");
            hostRef.current?.setPaused(true);
            setPaused(true);
          }}
          onClose={() => setActiveDrawer("none")}
        />

        {/* Community Hub Drawer */}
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
          onSelectFeedGame={(g) => {
            setViewMode("games");
            mountFeedGame(g, "attract");
          }}
          onForkRemix={(g) => {
            setViewMode("games");
            mountFeedGame(g, "attract");
            setPromptMode("remix");
            setPromptDraft(`Reimagine ${g.blueprint.title} with `);
            setActiveDrawer("create");
          }}
          onPublishLocalGame={() => {
            void handlePublishActiveToFeed("public");
          }}
          canPublishActiveLocal={isLocalUnpublished}
          isPublishing={isPublishingFeed}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />

        {/* Worlds Library Drawer */}
        <LibraryDrawer
          open={activeDrawer === "library"}
          games={games}
          activeGameId={activeGame.id}
          onClose={() => setActiveDrawer("none")}
          onSelectGame={(g) => {
            setViewMode("games");
            handleSelectGame(g);
          }}
          onDeleteGame={handleDeleteGame}
          onCustomizeDecal={(game) => {
            setViewMode("games");
            handleSelectGame(game);
            setActiveDrawer("decal");
          }}
          onCreateNew={() => {
            setViewMode("games");
            setPromptMode("create");
            setActiveDrawer("create");
          }}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />

        {/* Commercial Cover Artwork & 3D Livery Studio */}
        <DecalStudioDrawer
          open={activeDrawer === "decal"}
          gameId={activeGame.id}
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

        {/* Zero-Code Share, Cloud Publish & Standalone Download */}
        <PublishDrawer
          open={activeDrawer === "publish"}
          game={activeGame}
          activeGameId={activeFeedGame.id}
          activeVisibility={activeFeedGame.visibility}
          isSignedIn={Boolean(currentUser)}
          isPublishing={isPublishingFeed}
          bloomEnabled={bloomEnabled}
          onClose={() => setActiveDrawer("none")}
          onPublishGame={async (vis) => {
            await handlePublishActiveToFeed(vis);
          }}
          onCopyChallengeLink={handleCopyChallengeLink}
          onSwitchHub={(tab) => setActiveDrawer(tab)}
        />
      </div>
    </SocialErrorBoundary>
  );
}
