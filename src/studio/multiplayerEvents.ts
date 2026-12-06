import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import type { CreatorProfile } from "./socialFeed";

export type EventPrizeType = "badge" | "trophy" | "spotlight" | "custom_reward";
export type EventFormat = "high_score" | "time_attack" | "survival_wave";

export interface MultiplayerEvent {
  id: string;
  title: string;
  gameId: string;
  gameTitle: string;
  hostUid: string;
  hostName: string;
  hostHandle: string;
  prizeSummary: string;
  prizeType: EventPrizeType;
  format: EventFormat;
  rulesSummary: string;
  maxPlayers: number;
  entryFee: number; // Strictly 0 (free-to-enter skill competition)
  rulesAccepted: boolean;
  startsAtMs: number;
  endsAtMs: number;
  createdAtMs: number;
  isOfficial?: boolean;
}

export interface EventEntry {
  uid: string;
  eventId: string;
  displayName: string;
  handle: string;
  avatarColor: string;
  bestScore: number;
  runsCount: number;
  rulesAccepted: boolean;
  joinedAtMs: number;
  updatedAtMs: number;
}

export interface EventCriteriaCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export const OFFICIAL_EVENT_GUIDELINES: string[] = [
  "100% Free-to-Enter Skill Competition: Entry fees, cash buy-ins, or gambling/wagering are strictly prohibited.",
  "Verified Account & Live Game: Hosts must be signed in with a verified Google account and select a playable goar.app title.",
  "Clear Rules & Fair-Play Charter: Every event must publish transparent scoring rules, a clear start/end window (15m to 30d), and player cap (4–500).",
  "Transparent Prizes: Prizes must be clearly described upfront (Champion Badges, Featured Spotlights, Trophies, or host-fulfilled rewards).",
  "Anti-Cheat Integrity: No bots, macros, tampered clients, or score spoofing. Scores are validated monotonically per verified player.",
];

const NOW_BASE = Date.now();
const DAY_MS = 24 * 60 * 60 * 1000;

export const OFFICIAL_GOAR_EVENTS: MultiplayerEvent[] = [
  {
    id: "event-golden-hour-gp",
    title: "Golden Hour Sunset Grand Prix",
    gameId: "flagship-golden-hour",
    gameTitle: "Golden Hour",
    hostUid: "system_goar",
    hostName: "goar.app Official",
    hostHandle: "goar",
    prizeSummary: "Gold Sunset Crown Badge + Homepage Featured Winner Banner",
    prizeType: "trophy",
    format: "high_score",
    rulesSummary:
      "Free-to-enter 7-day highway championship. Unlimited runs allowed; highest verified single-run score wins 1st place. Clean driving & fair play required.",
    maxPlayers: 500,
    entryFee: 0,
    rulesAccepted: true,
    startsAtMs: NOW_BASE - DAY_MS,
    endsAtMs: NOW_BASE + 7 * DAY_MS,
    createdAtMs: NOW_BASE - DAY_MS,
    isOfficial: true,
  },
  {
    id: "event-ironhold-tactical-cup",
    title: "Operation Ironhold Tactical Cup",
    gameId: "flagship-ironhold-fps",
    gameTitle: "Operation Ironhold",
    hostUid: "system_goar",
    hostName: "goar.app Official",
    hostHandle: "goar",
    prizeSummary: "Ironhold Marksman Trophy + Top-3 Pro Leaderboard Crest",
    prizeType: "badge",
    format: "survival_wave",
    rulesSummary:
      "Free-to-enter tactical FPS wave showdown. Highest verified score before elimination takes the cup. No scripts, macros, or exploits.",
    maxPlayers: 250,
    entryFee: 0,
    rulesAccepted: true,
    startsAtMs: NOW_BASE - DAY_MS,
    endsAtMs: NOW_BASE + 5 * DAY_MS,
    createdAtMs: NOW_BASE - DAY_MS,
    isOfficial: true,
  },
  {
    id: "event-ronin-speed-open",
    title: "Ronin Protocol Cyber-Slash Open",
    gameId: "flagship-ronin-protocol",
    gameTitle: "Ronin Protocol",
    hostUid: "system_goar",
    hostName: "goar.app Official",
    hostHandle: "goar",
    prizeSummary: "Neon Katana Champion Badge + Creator Spotlight Feature",
    prizeType: "spotlight",
    format: "time_attack",
    rulesSummary:
      "Chain dash-cuts and boss parries in 2D neon combat. Free entry, verified single-run high score wins. Fair play mandatory.",
    maxPlayers: 300,
    entryFee: 0,
    rulesAccepted: true,
    startsAtMs: NOW_BASE - DAY_MS,
    endsAtMs: NOW_BASE + 10 * DAY_MS,
    createdAtMs: NOW_BASE - DAY_MS,
    isOfficial: true,
  },
];

function sanitizeId(raw: string, fallback = "event"): string {
  const cleaned = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function clampStr(val: string | undefined | null, min: number, max: number, fallback: string): string {
  const str = String(val ?? "").trim();
  if (str.length < min) return fallback.slice(0, max);
  return str.slice(0, max);
}

/**
 * Evaluates all 5 mandatory host & event qualification criteria before allowing
 * a user to launch a multiplayer event on goar.app.
 */
export function evaluateEventCriteria(input: {
  isSignedIn: boolean;
  title: string;
  gameId: string;
  prizeSummary: string;
  rulesSummary: string;
  durationHours: number;
  maxPlayers: number;
  rulesAccepted: boolean;
}): { allPassed: boolean; passedCount: number; checks: EventCriteriaCheck[] } {
  const checks: EventCriteriaCheck[] = [
    {
      id: "verified_host",
      label: "Verified goar.app Host Account",
      passed: input.isSignedIn,
      detail: input.isSignedIn
        ? "Signed in with Google"
        : "Sign in with Google to host multiplayer events",
    },
    {
      id: "title_and_game",
      label: "Valid Event Title & Playable Game",
      passed: input.title.trim().length >= 4 && input.title.trim().length <= 64 && Boolean(input.gameId),
      detail: "Title 4–64 chars + official or published game selected",
    },
    {
      id: "prize_defined",
      label: "Transparent Free-to-Enter Prize",
      passed: input.prizeSummary.trim().length >= 4 && input.prizeSummary.trim().length <= 120,
      detail: "Clear reward description (0 entry fee enforced)",
    },
    {
      id: "rules_and_window",
      label: "Published Rules & Schedule Window",
      passed:
        input.rulesSummary.trim().length >= 20 &&
        input.durationHours >= 0.25 &&
        input.durationHours <= 720 &&
        input.maxPlayers >= 4 &&
        input.maxPlayers <= 500,
      detail: "Min 20-char rules, 15m–30d window, 4–500 player cap",
    },
    {
      id: "charter_accepted",
      label: "Fair-Play & Official Rules Accepted",
      passed: input.rulesAccepted,
      detail: "Agree to goar.app anti-cheat & no-wagering guidelines",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  return {
    allPassed: passedCount === checks.length,
    passedCount,
    checks,
  };
}

export function subscribeMultiplayerEvents(
  onUpdate: (events: MultiplayerEvent[]) => void
): Unsubscribe {
  const path = "multiplayer_events";
  const q = query(
    collection(db, path),
    where("visibility", "==", "public"),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const live: MultiplayerEvent[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        live.push({
          id: docSnap.id,
          title: clampStr(d.title as string, 4, 64, "goar.app Tournament"),
          gameId: sanitizeId(String(d.gameId || "flagship-golden-hour")),
          gameTitle: clampStr(d.gameTitle as string, 1, 64, "Flagship Game"),
          hostUid: String(d.hostUid || ""),
          hostName: clampStr(d.hostName as string, 1, 48, "Host"),
          hostHandle: clampStr(d.hostHandle as string, 2, 32, "host"),
          prizeSummary: clampStr(d.prizeSummary as string, 4, 120, "Champion Trophy"),
          prizeType: (d.prizeType as EventPrizeType) || "trophy",
          format: (d.format as EventFormat) || "high_score",
          rulesSummary: clampStr(d.rulesSummary as string, 20, 400, "Standard goar.app fair-play rules."),
          maxPlayers: Math.max(4, Math.min(500, Number(d.maxPlayers) || 100)),
          entryFee: 0,
          rulesAccepted: Boolean(d.rulesAccepted),
          startsAtMs: Number(d.startsAtMs) || Date.now(),
          endsAtMs: Number(d.endsAtMs) || Date.now() + DAY_MS,
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });

      live.sort((a, b) => b.createdAtMs - a.createdAtMs);
      const merged: MultiplayerEvent[] = [
        ...OFFICIAL_GOAR_EVENTS.map((official) => {
          const override = live.find((e) => e.id === official.id);
          return override ? { ...override, isOfficial: true } : official;
        }),
        ...live.filter((e) => !OFFICIAL_GOAR_EVENTS.some((o) => o.id === e.id)),
      ];
      onUpdate(merged);
    },
    (error) => {
      // Gracefully keep official events visible if rules haven't deployed yet
      console.warn("Multiplayer events sync notice:", error);
      onUpdate(OFFICIAL_GOAR_EVENTS);
    }
  );
}

async function ensureEventExists(
  event: MultiplayerEvent,
  creator: CreatorProfile
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const cleanId = sanitizeId(event.id);
  const ref = doc(db, "multiplayer_events", cleanId);
  const snap = await getDoc(ref);
  if (snap.exists()) return true;

  const startsAtMs = Math.floor(event.startsAtMs);
  const endsAtMs = Math.max(startsAtMs + 900000, Math.min(startsAtMs + 2592000000, Math.floor(event.endsAtMs)));

  await setDoc(ref, {
    id: cleanId,
    visibility: "public",
    title: clampStr(event.title, 4, 64, "goar.app Event"),
    gameId: sanitizeId(event.gameId, "flagship-golden-hour"),
    gameTitle: clampStr(event.gameTitle, 1, 64, "Golden Hour"),
    hostUid: sanitizeId(creator.uid, "user"),
    hostName: clampStr(event.hostName || creator.displayName, 1, 48, "goar.app"),
    hostHandle: clampStr(event.hostHandle || creator.handle, 2, 32, "goar"),
    prizeSummary: clampStr(event.prizeSummary, 4, 120, "Champion Badge"),
    prizeType: event.prizeType || "trophy",
    format: event.format || "high_score",
    rulesSummary: clampStr(event.rulesSummary, 20, 400, "Standard goar.app fair-play tournament rules."),
    maxPlayers: Math.max(4, Math.min(500, Math.floor(event.maxPlayers || 100))),
    entryFee: 0,
    rulesAccepted: true,
    startsAtMs,
    endsAtMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return true;
}

export async function createMultiplayerEvent(params: {
  title: string;
  gameId: string;
  gameTitle: string;
  prizeSummary: string;
  prizeType: EventPrizeType;
  format: EventFormat;
  rulesSummary: string;
  durationHours: number;
  maxPlayers: number;
  rulesAccepted: boolean;
  host: CreatorProfile;
}): Promise<MultiplayerEvent> {
  if (!auth.currentUser) {
    throw new Error("Sign in with Google to host an event.");
  }
  const check = evaluateEventCriteria({
    isSignedIn: true,
    title: params.title,
    gameId: params.gameId,
    prizeSummary: params.prizeSummary,
    rulesSummary: params.rulesSummary,
    durationHours: params.durationHours,
    maxPlayers: params.maxPlayers,
    rulesAccepted: params.rulesAccepted,
  });
  if (!check.allPassed) {
    throw new Error("All 5 event rules & eligibility criteria must be met.");
  }

  const eventId = sanitizeId(`evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `multiplayer_events/${eventId}`;
  const startsAtMs = Date.now();
  const durationMs = Math.max(
    900000,
    Math.min(2592000000, Math.round(params.durationHours * 3600 * 1000))
  );
  const endsAtMs = startsAtMs + durationMs;

  const payload = {
    id: eventId,
    visibility: "public",
    title: clampStr(params.title, 4, 64, "goar.app Tournament"),
    gameId: sanitizeId(params.gameId, "flagship-golden-hour"),
    gameTitle: clampStr(params.gameTitle, 1, 64, "Golden Hour"),
    hostUid: sanitizeId(params.host.uid, "user"),
    hostName: clampStr(params.host.displayName, 1, 48, "Host"),
    hostHandle: clampStr(params.host.handle, 2, 32, "host"),
    prizeSummary: clampStr(params.prizeSummary, 4, 120, "Champion Trophy"),
    prizeType: params.prizeType,
    format: params.format,
    rulesSummary: clampStr(params.rulesSummary, 20, 400, "Official goar.app fair-play competition rules."),
    maxPlayers: Math.max(4, Math.min(500, Math.floor(params.maxPlayers))),
    entryFee: 0,
    rulesAccepted: true,
    startsAtMs,
    endsAtMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "multiplayer_events", eventId), payload);
    return {
      ...payload,
      createdAtMs: startsAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeEventEntries(
  eventId: string,
  onUpdate: (entries: EventEntry[]) => void
): Unsubscribe {
  const cleanId = sanitizeId(eventId);
  const q = query(
    collection(db, "multiplayer_events", cleanId, "entries"),
    where("eventId", "==", cleanId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: EventEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const jTs = d.joinedAt as { toMillis?: () => number } | undefined;
        const uTs = d.updatedAt as { toMillis?: () => number } | undefined;
        list.push({
          uid: String(d.uid || docSnap.id),
          eventId: cleanId,
          displayName: clampStr(d.displayName as string, 1, 48, "Player"),
          handle: clampStr(d.handle as string, 2, 32, "player"),
          avatarColor: clampStr(d.avatarColor as string, 4, 16, "#ef4444"),
          bestScore: Math.max(0, Math.floor(Number(d.bestScore) || 0)),
          runsCount: Math.max(0, Math.floor(Number(d.runsCount) || 0)),
          rulesAccepted: Boolean(d.rulesAccepted),
          joinedAtMs: typeof jTs?.toMillis === "function" ? jTs.toMillis() : Date.now(),
          updatedAtMs: typeof uTs?.toMillis === "function" ? uTs.toMillis() : Date.now(),
        });
      });
      list.sort((a, b) => b.bestScore - a.bestScore || a.joinedAtMs - b.joinedAtMs);
      onUpdate(list);
    },
    () => {
      onUpdate([]);
    }
  );
}

export async function joinOrSubmitEventScore(params: {
  event: MultiplayerEvent;
  player: CreatorProfile;
  score?: number;
}): Promise<void> {
  if (!auth.currentUser) return;
  const cleanEventId = sanitizeId(params.event.id);
  const cleanUid = sanitizeId(params.player.uid);
  const ref = doc(db, "multiplayer_events", cleanEventId, "entries", cleanUid);
  const path = `multiplayer_events/${cleanEventId}/entries/${cleanUid}`;

  const submitted = Math.max(0, Math.min(100000000, Math.floor(Number(params.score) || 0)));

  try {
    await ensureEventExists(params.event, params.player);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: cleanUid,
        eventId: cleanEventId,
        displayName: clampStr(params.player.displayName, 1, 48, "Player"),
        handle: clampStr(params.player.handle, 2, 32, "player"),
        avatarColor: clampStr(params.player.avatarColor, 4, 16, "#ef4444"),
        bestScore: submitted,
        runsCount: params.score !== undefined ? 1 : 0,
        rulesAccepted: true,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existing = snap.data();
    const prevBest = Math.max(0, Math.floor(Number(existing.bestScore) || 0));
    const prevRuns = Math.max(0, Math.floor(Number(existing.runsCount) || 0));
    const nextBest = Math.max(prevBest, submitted);
    const nextRuns = params.score !== undefined ? prevRuns + 1 : prevRuns;

    await updateDoc(ref, {
      displayName: clampStr(params.player.displayName, 1, 48, "Player"),
      handle: clampStr(params.player.handle, 2, 32, "player"),
      avatarColor: clampStr(params.player.avatarColor, 4, 16, "#ef4444"),
      bestScore: nextBest,
      runsCount: nextRuns,
      rulesAccepted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
