import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { CreatorProfile } from "./socialFeed";

export type PvpMode = "duel_1v1" | "arena_4p" | "direct_arena";
export type PvpStatus = "waiting" | "countdown" | "playing" | "finished";
export type PvpActionType = "hit" | "ko" | "shoot" | "pickup" | "emote";

export interface PvpMatch {
  id: string;
  roomCode: string;
  visibility: "public";
  gameId: string;
  gameTitle: string;
  mode: PvpMode;
  hostUid: string;
  hostGoarTag: string;
  status: PvpStatus;
  maxPlayers: number;
  durationSec: number;
  startedAtMs: number;
  endsAtMs: number;
  winnerUid: string;
  winnerGoarTag: string;
  winnerScore: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PvpPlayerState {
  uid: string;
  matchId: string;
  goarTag: string;
  displayName: string;
  avatarColor: string;
  ready: boolean;
  alive: boolean;
  score: number;
  lives: number;
  wave: number;
  kills: number;
  deaths: number;
  hp: number;
  emote: string;
  emoteSeq: number;
  state: Record<string, unknown>;
  joinedAtMs: number;
  updatedAtMs: number;
}

export interface PvpActionEvent {
  id: string;
  matchId: string;
  fromUid: string;
  fromGoarTag: string;
  targetUid: string;
  type: PvpActionType;
  damage: number;
  payload: Record<string, unknown>;
  createdAtMs: number;
}

export const DIRECT_PVP_GAME_ID = "goar-pvp-arena";

function sanitizeId(raw: string, fallback = "pvp"): string {
  const cleaned = String(raw || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function generateRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function safeParseJson(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "string" || !raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function safeStringify(obj: Record<string, unknown>, maxLen: number): string {
  try {
    const json = JSON.stringify(obj);
    if (json.length <= maxLen) return json;
  } catch {
    // fallback
  }
  return "{}";
}

function mapMatchDoc(id: string, d: Record<string, unknown>): PvpMatch {
  const createdTs = d.createdAt as { toMillis?: () => number } | undefined;
  const updatedTs = d.updatedAt as { toMillis?: () => number } | undefined;
  return {
    id,
    roomCode: String(d.roomCode || "GOAR01"),
    visibility: "public",
    gameId: String(d.gameId || DIRECT_PVP_GAME_ID),
    gameTitle: String(d.gameTitle || "GOAR Arena PvP"),
    mode:
      d.mode === "arena_4p" || d.mode === "direct_arena"
        ? d.mode
        : "duel_1v1",
    hostUid: String(d.hostUid || ""),
    hostGoarTag: String(d.hostGoarTag || "host"),
    status:
      d.status === "countdown" || d.status === "playing" || d.status === "finished"
        ? d.status
        : "waiting",
    maxPlayers: Math.max(2, Math.min(4, Math.floor(Number(d.maxPlayers) || 2))),
    durationSec: Math.max(30, Math.min(600, Math.floor(Number(d.durationSec) || 90))),
    startedAtMs: Math.max(0, Math.floor(Number(d.startedAtMs) || 0)),
    endsAtMs: Math.max(0, Math.floor(Number(d.endsAtMs) || 0)),
    winnerUid: String(d.winnerUid || ""),
    winnerGoarTag: String(d.winnerGoarTag || ""),
    winnerScore: Math.max(0, Math.floor(Number(d.winnerScore) || 0)),
    createdAtMs:
      typeof createdTs?.toMillis === "function" ? createdTs.toMillis() : Date.now(),
    updatedAtMs:
      typeof updatedTs?.toMillis === "function" ? updatedTs.toMillis() : Date.now(),
  };
}

function mapPlayerDoc(d: Record<string, unknown>, matchId: string, uid: string): PvpPlayerState {
  const joinedTs = d.joinedAt as { toMillis?: () => number } | undefined;
  const updatedTs = d.updatedAt as { toMillis?: () => number } | undefined;
  return {
    uid: String(d.uid || uid),
    matchId: String(d.matchId || matchId),
    goarTag: String(d.goarTag || "player"),
    displayName: String(d.displayName || "Player"),
    avatarColor: String(d.avatarColor || "#ef4444"),
    ready: Boolean(d.ready),
    alive: d.alive !== false,
    score: Math.max(0, Math.floor(Number(d.score) || 0)),
    lives: Math.max(0, Math.floor(Number(d.lives) ?? 3)),
    wave: Math.max(1, Math.floor(Number(d.wave) || 1)),
    kills: Math.max(0, Math.floor(Number(d.kills) || 0)),
    deaths: Math.max(0, Math.floor(Number(d.deaths) || 0)),
    hp: Math.max(0, Math.min(1000, Math.floor(Number(d.hp) ?? 100))),
    emote: String(d.emote || ""),
    emoteSeq: Math.max(0, Math.floor(Number(d.emoteSeq) || 0)),
    state: safeParseJson(d.stateJson),
    joinedAtMs:
      typeof joinedTs?.toMillis === "function" ? joinedTs.toMillis() : Date.now(),
    updatedAtMs:
      typeof updatedTs?.toMillis === "function" ? updatedTs.toMillis() : Date.now(),
  };
}

/**
 * Creates a live real-time PvP match room in Firestore and auto-joins the host.
 */
export async function createPvpMatch(params: {
  host: CreatorProfile;
  gameId: string;
  gameTitle: string;
  mode: PvpMode;
  maxPlayers?: number;
  durationSec?: number;
}): Promise<PvpMatch> {
  const roomCode = generateRoomCode();
  const matchId = sanitizeId(`pvp_${roomCode.toLowerCase()}_${Date.now().toString(36)}`);
  const cleanGameId = sanitizeId(params.gameId, DIRECT_PVP_GAME_ID);
  const cleanTitle = (params.gameTitle || "GOAR Arena PvP").trim().slice(0, 64) || "GOAR Arena PvP";
  const hostTag = (params.host.goarTag || params.host.handle || "player").slice(0, 32);
  const maxPlayers = Math.max(
    2,
    Math.min(4, Math.floor(params.maxPlayers ?? (params.mode === "duel_1v1" ? 2 : 4)))
  );
  const durationSec = Math.max(30, Math.min(300, Math.floor(params.durationSec ?? 90)));

  const matchRef = doc(db, "pvp_matches", matchId);
  const playerRef = doc(db, "pvp_matches", matchId, "players", sanitizeId(params.host.uid));

  try {
    await setDoc(matchRef, {
      id: matchId,
      roomCode,
      visibility: "public",
      gameId: cleanGameId,
      gameTitle: cleanTitle,
      mode: params.mode,
      hostUid: params.host.uid,
      hostGoarTag: hostTag,
      status: "waiting",
      maxPlayers,
      durationSec,
      startedAtMs: 0,
      endsAtMs: 0,
      winnerUid: "",
      winnerGoarTag: "",
      winnerScore: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(playerRef, {
      uid: params.host.uid,
      matchId,
      goarTag: hostTag,
      displayName: params.host.displayName.slice(0, 48),
      avatarColor: params.host.avatarColor || "#ef4444",
      ready: true,
      alive: true,
      score: 0,
      lives: 3,
      wave: 1,
      kills: 0,
      deaths: 0,
      hp: 100,
      emote: "",
      emoteSeq: 0,
      stateJson: "{}",
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: matchId,
      roomCode,
      visibility: "public",
      gameId: cleanGameId,
      gameTitle: cleanTitle,
      mode: params.mode,
      hostUid: params.host.uid,
      hostGoarTag: hostTag,
      status: "waiting",
      maxPlayers,
      durationSec,
      startedAtMs: 0,
      endsAtMs: 0,
      winnerUid: "",
      winnerGoarTag: "",
      winnerScore: 0,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pvp_matches/${matchId}`);
  }
}

/**
 * Joins an existing live PvP match by matchId.
 */
export async function joinPvpMatch(
  matchId: string,
  player: CreatorProfile
): Promise<PvpMatch> {
  const cleanId = sanitizeId(matchId);
  const matchRef = doc(db, "pvp_matches", cleanId);
  try {
    const snap = await getDoc(matchRef);
    if (!snap.exists()) {
      throw new Error("PvP room no longer exists.");
    }
    const match = mapMatchDoc(snap.id, snap.data() as Record<string, unknown>);
    if (match.status === "finished") {
      throw new Error("This PvP match has already finished.");
    }

    const playersSnap = await getDocs(
      query(collection(db, "pvp_matches", cleanId, "players"), where("matchId", "==", cleanId))
    );
    const alreadyIn = playersSnap.docs.some((d) => d.id === player.uid);
    if (!alreadyIn && playersSnap.size >= match.maxPlayers) {
      throw new Error(`Room ${match.roomCode} is full (${match.maxPlayers}/${match.maxPlayers}).`);
    }

    const playerRef = doc(db, "pvp_matches", cleanId, "players", sanitizeId(player.uid));
    const tag = (player.goarTag || player.handle || "player").slice(0, 32);
    if (!alreadyIn) {
      await setDoc(playerRef, {
        uid: player.uid,
        matchId: cleanId,
        goarTag: tag,
        displayName: player.displayName.slice(0, 48),
        avatarColor: player.avatarColor || "#38bdf8",
        ready: true,
        alive: true,
        score: 0,
        lives: 3,
        wave: 1,
        kills: 0,
        deaths: 0,
        hp: 100,
        emote: "",
        emoteSeq: 0,
        stateJson: "{}",
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return match;
  } catch (error) {
    if (error instanceof Error && /Room |PvP /i.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `pvp_matches/${cleanId}`);
  }
}

/**
 * Finds and joins a live PvP room using its 6-character room code.
 */
export async function joinPvpMatchByCode(
  rawCode: string,
  player: CreatorProfile
): Promise<PvpMatch> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) {
    throw new Error("Enter a valid 6-character PvP room code.");
  }
  const q = query(
    collection(db, "pvp_matches"),
    where("visibility", "==", "public"),
    where("roomCode", "==", code),
    limit(5)
  );
  const snap = await getDocs(q);
  const candidate = snap.docs
    .map((d) => mapMatchDoc(d.id, d.data() as Record<string, unknown>))
    .find((m) => m.status !== "finished");
  if (!candidate) {
    throw new Error(`No active PvP room found for code ${code}.`);
  }
  return joinPvpMatch(candidate.id, player);
}

/**
 * Removes the current player from a PvP room.
 */
export async function leavePvpMatch(matchId: string, uid: string): Promise<void> {
  const cleanId = sanitizeId(matchId);
  const cleanUid = sanitizeId(uid);
  try {
    await deleteDoc(doc(db, "pvp_matches", cleanId, "players", cleanUid));
  } catch {
    // non-fatal on cleanup
  }
}

/**
 * Toggles ready state in the PvP staging room.
 */
export async function setPvpPlayerReady(
  matchId: string,
  uid: string,
  ready: boolean
): Promise<void> {
  const ref = doc(db, "pvp_matches", sanitizeId(matchId), "players", sanitizeId(uid));
  try {
    await updateDoc(ref, {
      ready: Boolean(ready),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pvp_matches/${matchId}/players/${uid}`);
  }
}

/**
 * Host launches a synchronized live PvP countdown & match timer.
 */
export async function startPvpMatch(
  matchId: string,
  durationSec: number
): Promise<void> {
  const cleanId = sanitizeId(matchId);
  const ref = doc(db, "pvp_matches", cleanId);
  const startedAtMs = Date.now() + 3400;
  const endsAtMs = startedAtMs + Math.max(30, durationSec) * 1000;
  try {
    await updateDoc(ref, {
      status: "playing",
      startedAtMs,
      endsAtMs,
      winnerUid: "",
      winnerGoarTag: "",
      winnerScore: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pvp_matches/${cleanId}`);
  }
}

/**
 * Finalizes a finished PvP match and records the winner.
 */
export async function finishPvpMatch(
  matchId: string,
  winner: { uid: string; goarTag: string; score: number }
): Promise<void> {
  const cleanId = sanitizeId(matchId);
  const ref = doc(db, "pvp_matches", cleanId);
  try {
    await updateDoc(ref, {
      status: "finished",
      winnerUid: winner.uid.slice(0, 128),
      winnerGoarTag: winner.goarTag.slice(0, 32),
      winnerScore: Math.max(0, Math.floor(winner.score)),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Another player may have finalized simultaneously — safe to ignore
  }
}

/**
 * Host resets the match for an instant PvP Rematch.
 */
export async function rematchPvpMatch(matchId: string): Promise<void> {
  const cleanId = sanitizeId(matchId);
  const ref = doc(db, "pvp_matches", cleanId);
  try {
    await updateDoc(ref, {
      status: "waiting",
      startedAtMs: 0,
      endsAtMs: 0,
      winnerUid: "",
      winnerGoarTag: "",
      winnerScore: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pvp_matches/${cleanId}`);
  }
}

/**
 * Pushes real-time player score, lives, HP, kills, deaths, emote, or 3D/2D transform state.
 */
export async function syncMyPvpTelemetry(
  matchId: string,
  uid: string,
  patch: {
    score?: number;
    lives?: number;
    wave?: number;
    hp?: number;
    kills?: number;
    deaths?: number;
    alive?: boolean;
    emote?: string;
    emoteSeq?: number;
    state?: Record<string, unknown>;
  }
): Promise<void> {
  const ref = doc(db, "pvp_matches", sanitizeId(matchId), "players", sanitizeId(uid));
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.score === "number" && Number.isFinite(patch.score)) {
    payload.score = Math.max(0, Math.min(100000000, Math.floor(patch.score)));
  }
  if (typeof patch.lives === "number" && Number.isFinite(patch.lives)) {
    payload.lives = Math.max(0, Math.min(99, Math.floor(patch.lives)));
  }
  if (typeof patch.wave === "number" && Number.isFinite(patch.wave)) {
    payload.wave = Math.max(1, Math.min(10000, Math.floor(patch.wave)));
  }
  if (typeof patch.hp === "number" && Number.isFinite(patch.hp)) {
    payload.hp = Math.max(0, Math.min(1000, Math.floor(patch.hp)));
  }
  if (typeof patch.kills === "number" && Number.isFinite(patch.kills)) {
    payload.kills = Math.max(0, Math.min(10000, Math.floor(patch.kills)));
  }
  if (typeof patch.deaths === "number" && Number.isFinite(patch.deaths)) {
    payload.deaths = Math.max(0, Math.min(10000, Math.floor(patch.deaths)));
  }
  if (typeof patch.alive === "boolean") {
    payload.alive = patch.alive;
  }
  if (typeof patch.emote === "string") {
    payload.emote = patch.emote.slice(0, 16);
  }
  if (typeof patch.emoteSeq === "number") {
    payload.emoteSeq = Math.max(0, Math.floor(patch.emoteSeq));
  }
  if (patch.state && typeof patch.state === "object") {
    payload.stateJson = safeStringify(patch.state, 4000);
  }
  try {
    await updateDoc(ref, payload);
  } catch {
    // ignore transient offline ticks
  }
}

/**
 * Broadcasts a real-time PvP combat action (plasma hit, KO, shot, pickup, emote).
 */
export async function sendPvpAction(params: {
  matchId: string;
  player: CreatorProfile;
  type: PvpActionType;
  targetUid?: string;
  damage?: number;
  payload?: Record<string, unknown>;
}): Promise<void> {
  const cleanMatchId = sanitizeId(params.matchId);
  const actionId = sanitizeId(`act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`);
  const ref = doc(db, "pvp_matches", cleanMatchId, "actions", actionId);
  try {
    await setDoc(ref, {
      id: actionId,
      matchId: cleanMatchId,
      fromUid: params.player.uid,
      fromGoarTag: (params.player.goarTag || params.player.handle || "player").slice(0, 32),
      targetUid: String(params.targetUid || "").slice(0, 128),
      type: params.type,
      damage: Math.max(0, Math.min(500, Math.floor(params.damage || 0))),
      payloadJson: safeStringify(params.payload || {}, 960),
      createdAt: serverTimestamp(),
    });
  } catch {
    // ignore dropped transient packets
  }
}

/**
 * Live lobby browser of open/active public PvP rooms.
 */
export function subscribeOpenPvpMatches(
  onUpdate: (matches: PvpMatch[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "pvp_matches"),
    where("visibility", "==", "public"),
    limit(24)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const list = snap.docs
        .map((d) => mapMatchDoc(d.id, d.data() as Record<string, unknown>))
        // Keep recent lobbies (last 45 minutes) that haven't finished
        .filter((m) => m.status !== "finished" && now - m.updatedAtMs < 45 * 60 * 1000)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onUpdate(list);
    },
    (err) => {
      console.warn("[pvpEngine] lobby subscription notice:", err.message);
      onUpdate([]);
    }
  );
}

/**
 * Subscribes live to a specific PvP match, all players in the room, and incoming combat actions.
 */
export function subscribePvpMatch(
  matchId: string,
  callbacks: {
    onMatch: (match: PvpMatch | null) => void;
    onPlayers: (players: PvpPlayerState[]) => void;
    onAction?: (action: PvpActionEvent) => void;
  }
): Unsubscribe {
  const cleanId = sanitizeId(matchId);
  const unsubMatch = onSnapshot(
    doc(db, "pvp_matches", cleanId),
    (snap) => {
      if (!snap.exists()) {
        callbacks.onMatch(null);
        return;
      }
      callbacks.onMatch(mapMatchDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    () => callbacks.onMatch(null)
  );

  const playersQ = query(
    collection(db, "pvp_matches", cleanId, "players"),
    where("matchId", "==", cleanId)
  );
  const unsubPlayers = onSnapshot(
    playersQ,
    (snap) => {
      const list = snap.docs
        .map((d) => mapPlayerDoc(d.data() as Record<string, unknown>, cleanId, d.id))
        .sort((a, b) => b.score - a.score || b.kills - a.kills || a.joinedAtMs - b.joinedAtMs);
      callbacks.onPlayers(list);
    },
    () => callbacks.onPlayers([])
  );

  const seenActions = new Set<string>();
  let initializedActions = false;
  const actionsQ = query(
    collection(db, "pvp_matches", cleanId, "actions"),
    where("matchId", "==", cleanId),
    limit(50)
  );
  const unsubActions = onSnapshot(
    actionsQ,
    (snap) => {
      if (!initializedActions) {
        snap.docs.forEach((d) => seenActions.add(d.id));
        initializedActions = true;
        return;
      }
      snap.docChanges().forEach((chg) => {
        if (chg.type !== "added" || seenActions.has(chg.doc.id)) return;
        seenActions.add(chg.doc.id);
        const d = chg.doc.data() as Record<string, unknown>;
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        callbacks.onAction?.({
          id: chg.doc.id,
          matchId: cleanId,
          fromUid: String(d.fromUid || ""),
          fromGoarTag: String(d.fromGoarTag || "player"),
          targetUid: String(d.targetUid || ""),
          type:
            d.type === "hit" ||
            d.type === "ko" ||
            d.type === "shoot" ||
            d.type === "pickup" ||
            d.type === "emote"
              ? d.type
              : "emote",
          damage: Math.max(0, Math.floor(Number(d.damage) || 0)),
          payload: safeParseJson(d.payloadJson),
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });
    },
    () => {
      // ignore index/transient action errors
    }
  );

  return () => {
    unsubMatch();
    unsubPlayers();
    unsubActions();
  };
}
