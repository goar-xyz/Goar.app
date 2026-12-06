import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { CreatorProfile } from "./socialFeed";

export interface CloudGameSave {
  gameId: string;
  gameTitle: string;
  goarTag: string;
  bestScore: number;
  lastScore: number;
  bestWave: number;
  playsCount: number;
  totalPlaySeconds: number;
  achievements: string[];
  saveData: Record<string, unknown>;
  updatedAtMs: number;
}

export interface GoarTagValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
}

const RESERVED_TAGS = new Set([
  "admin",
  "goar",
  "goarapp",
  "official",
  "support",
  "moderator",
  "system",
  "root",
  "staff",
]);

function sanitizeDocId(raw: string, fallback = "game"): string {
  const cleaned = String(raw || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

export function normalizeGoarTag(raw: string): string {
  return String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 20);
}

export function validateGoarTagFormat(raw: string): GoarTagValidationResult {
  const normalized = normalizeGoarTag(raw);
  if (normalized.length < 3) {
    return {
      valid: false,
      normalized,
      error: "GoarTag must be at least 3 characters (letters, numbers, or _).",
    };
  }
  if (normalized.length > 20) {
    return {
      valid: false,
      normalized,
      error: "GoarTag must be 20 characters or fewer.",
    };
  }
  if (!/^[a-z0-9_]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Only lowercase letters, numbers, and underscores are allowed.",
    };
  }
  if (RESERVED_TAGS.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: `@${normalized} is reserved by goar.app.`,
    };
  }
  return { valid: true, normalized, error: null };
}

/**
 * Checks whether a GoarTag is unclaimed (or already owned by the same user).
 */
export async function checkGoarTagAvailability(
  rawTag: string,
  currentUid?: string
): Promise<{ available: boolean; normalized: string; reason?: string }> {
  const check = validateGoarTagFormat(rawTag);
  if (!check.valid) {
    return {
      available: false,
      normalized: check.normalized,
      reason: check.error || "Invalid GoarTag format.",
    };
  }

  const ref = doc(db, "goartags", check.normalized);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { available: true, normalized: check.normalized };
    }
    const ownerUid = String(snap.data()?.uid || "");
    if (currentUid && ownerUid === currentUid) {
      return { available: true, normalized: check.normalized };
    }
    return {
      available: false,
      normalized: check.normalized,
      reason: `@${check.normalized} is already claimed by another player.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `goartags/${check.normalized}`);
  }
}

/**
 * Atomically reserves a unique GoarTag in `/goartags/{tagKey}`, releases any previous tag
 * owned by the same user, and syncs `/users/{uid}` in a single Firestore transaction.
 */
export async function claimGoarTag(params: {
  profile: CreatorProfile;
  desiredTag: string;
  displayName?: string;
  avatarColor?: string;
}): Promise<CreatorProfile> {
  const { profile } = params;
  const check = validateGoarTagFormat(params.desiredTag);
  if (!check.valid) {
    throw new Error(check.error || "Invalid GoarTag.");
  }

  const newTag = check.normalized;
  const oldTag = normalizeGoarTag(profile.goarTag || profile.handle);
  const uid = sanitizeDocId(profile.uid, "user");
  const nextDisplayName = (params.displayName || profile.displayName || "Player")
    .trim()
    .slice(0, 48) || "Player";
  const nextColor = (params.avatarColor || profile.avatarColor || "#ef4444").slice(0, 16);

  const userRef = doc(db, "users", uid);
  const newTagRef = doc(db, "goartags", newTag);
  const oldTagRef =
    oldTag && oldTag !== newTag && validateGoarTagFormat(oldTag).valid
      ? doc(db, "goartags", oldTag)
      : null;

  try {
    await runTransaction(db, async (tx) => {
      const newTagSnap = await tx.get(newTagRef);
      if (newTagSnap.exists() && String(newTagSnap.data()?.uid || "") !== uid) {
        throw new Error(`@${newTag} was just claimed by another player. Try another GoarTag!`);
      }

      let canReleaseOld = false;
      if (oldTagRef) {
        const oldSnap = await tx.get(oldTagRef);
        if (oldSnap.exists() && String(oldSnap.data()?.uid || "") === uid) {
          canReleaseOld = true;
        }
      }

      if (newTagSnap.exists()) {
        tx.update(newTagRef, {
          displayName: nextDisplayName,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(newTagRef, {
          tagKey: newTag,
          goarTag: newTag,
          uid,
          displayName: nextDisplayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (canReleaseOld && oldTagRef) {
        tx.delete(oldTagRef);
      }

      tx.update(userRef, {
        displayName: nextDisplayName,
        handle: newTag,
        goarTag: newTag,
        goarTagClaimed: true,
        avatarColor: nextColor,
        avatarAccent: nextColor,
        updatedAt: serverTimestamp(),
      });
    });

    return {
      ...profile,
      displayName: nextDisplayName,
      handle: newTag,
      goarTag: newTag,
      goarTagClaimed: true,
      avatarColor: nextColor,
      avatar: {
        ...profile.avatar,
        accent: nextColor,
      },
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("already claimed")) {
      throw error;
    }
    if (error instanceof Error && error.message.includes("was just claimed")) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `goartags/${newTag}`);
  }
}

function parseSaveJson(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function serializeSaveJson(obj: Record<string, unknown>): string {
  try {
    const json = JSON.stringify(obj);
    if (json.length <= 32000) return json;
  } catch {
    // fallback below
  }
  return "{}";
}

/**
 * Subscribes live to all cloud game saves for the signed-in player (`/users/{uid}/game_saves`).
 */
export function subscribeUserGameSaves(
  uid: string,
  onUpdate: (saves: Record<string, CloudGameSave>) => void
): Unsubscribe {
  const cleanUid = sanitizeDocId(uid);
  const colPath = `users/${cleanUid}/game_saves`;
  const q = query(
    collection(db, "users", cleanUid, "game_saves"),
    orderBy("updatedAt", "desc"),
    limit(150)
  );

  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, CloudGameSave> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.updatedAt as { toMillis?: () => number } | undefined;
        const gameId = String(d.gameId || docSnap.id);
        map[gameId] = {
          gameId,
          gameTitle: String(d.gameTitle || "goar.app Game"),
          goarTag: String(d.goarTag || "player"),
          bestScore: Math.max(0, Math.floor(Number(d.bestScore) || 0)),
          lastScore: Math.max(0, Math.floor(Number(d.lastScore) || 0)),
          bestWave: Math.max(1, Math.floor(Number(d.bestWave) || 1)),
          playsCount: Math.max(0, Math.floor(Number(d.playsCount) || 0)),
          totalPlaySeconds: Math.max(0, Math.floor(Number(d.totalPlaySeconds) || 0)),
          achievements: Array.isArray(d.achievements)
            ? d.achievements.map((a) => String(a)).slice(0, 64)
            : [],
          saveData: parseSaveJson(d.saveDataJson),
          updatedAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        };
      });
      onUpdate(map);
    },
    (error) => {
      console.warn("[goarTagCloud] game_saves subscription notice:", error.message);
      onUpdate({});
    }
  );
}

/**
 * Syncs score, wave, play count, achievements, and custom JSON game progress
 * to `/users/{uid}/game_saves/{gameId}` under the player's GoarTag.
 */
export async function syncGameProgressToCloud(params: {
  player: CreatorProfile;
  gameId: string;
  gameTitle: string;
  score?: number;
  wave?: number;
  incrementPlay?: boolean;
  addedPlaySeconds?: number;
  achievementId?: string;
  mergeSaveData?: Record<string, unknown>;
}): Promise<CloudGameSave | null> {
  const uid = sanitizeDocId(params.player.uid);
  const gameId = sanitizeDocId(params.gameId);
  if (!uid || !gameId) return null;

  const ref = doc(db, "users", uid, "game_saves", gameId);
  const path = `users/${uid}/game_saves/${gameId}`;

  const cleanTitle = (params.gameTitle || "goar.app Game").trim().slice(0, 64) || "goar.app Game";
  const goarTag = (params.player.goarTag || params.player.handle || "player")
    .slice(0, 32);
  const incomingScore =
    typeof params.score === "number" && Number.isFinite(params.score)
      ? Math.max(0, Math.min(100000000, Math.floor(params.score)))
      : undefined;
  const incomingWave =
    typeof params.wave === "number" && Number.isFinite(params.wave)
      ? Math.max(1, Math.min(100000, Math.floor(params.wave)))
      : undefined;
  const addSecs =
    typeof params.addedPlaySeconds === "number" && Number.isFinite(params.addedPlaySeconds)
      ? Math.max(0, Math.min(86400, Math.floor(params.addedPlaySeconds)))
      : 0;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data();
      const prevBestScore = Math.max(0, Math.floor(Number(existing.bestScore) || 0));
      const prevLastScore = Math.max(0, Math.floor(Number(existing.lastScore) || 0));
      const prevBestWave = Math.max(1, Math.floor(Number(existing.bestWave) || 1));
      const prevPlays = Math.max(0, Math.floor(Number(existing.playsCount) || 0));
      const prevSeconds = Math.max(0, Math.floor(Number(existing.totalPlaySeconds) || 0));
      const prevAch: string[] = Array.isArray(existing.achievements)
        ? existing.achievements.map((a) => String(a))
        : [];
      const prevData = parseSaveJson(existing.saveDataJson);

      const nextBestScore =
        incomingScore !== undefined ? Math.max(prevBestScore, incomingScore) : prevBestScore;
      const nextLastScore = incomingScore !== undefined ? incomingScore : prevLastScore;
      const nextBestWave =
        incomingWave !== undefined ? Math.max(prevBestWave, incomingWave) : prevBestWave;
      const nextPlays = params.incrementPlay ? prevPlays + 1 : prevPlays;
      const nextSeconds = Math.min(100000000, prevSeconds + addSecs);

      const achSet = new Set(prevAch);
      if (params.achievementId) {
        achSet.add(String(params.achievementId).slice(0, 48));
      }
      const nextAch = Array.from(achSet).slice(0, 64);

      const mergedData =
        params.mergeSaveData && typeof params.mergeSaveData === "object"
          ? { ...prevData, ...params.mergeSaveData }
          : prevData;

      const updatePayload = {
        gameTitle: cleanTitle,
        goarTag,
        bestScore: nextBestScore,
        lastScore: nextLastScore,
        bestWave: nextBestWave,
        playsCount: nextPlays,
        totalPlaySeconds: nextSeconds,
        achievements: nextAch,
        saveDataJson: serializeSaveJson(mergedData),
        updatedAt: serverTimestamp(),
      };

      await updateDoc(ref, updatePayload);
      return {
        gameId,
        gameTitle: cleanTitle,
        goarTag,
        bestScore: nextBestScore,
        lastScore: nextLastScore,
        bestWave: nextBestWave,
        playsCount: nextPlays,
        totalPlaySeconds: nextSeconds,
        achievements: nextAch,
        saveData: mergedData,
        updatedAtMs: Date.now(),
      };
    }

    const initAch = params.achievementId
      ? [String(params.achievementId).slice(0, 48)]
      : [];
    const initData =
      params.mergeSaveData && typeof params.mergeSaveData === "object"
        ? { ...params.mergeSaveData }
        : {};
    const initBestScore = incomingScore ?? 0;
    const initBestWave = incomingWave ?? 1;
    const initPlays = params.incrementPlay ? 1 : 0;

    await setDoc(ref, {
      uid,
      gameId,
      gameTitle: cleanTitle,
      goarTag,
      bestScore: initBestScore,
      lastScore: initBestScore,
      bestWave: initBestWave,
      playsCount: initPlays,
      totalPlaySeconds: addSecs,
      achievements: initAch,
      saveDataJson: serializeSaveJson(initData),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      gameId,
      gameTitle: cleanTitle,
      goarTag,
      bestScore: initBestScore,
      lastScore: initBestScore,
      bestWave: initBestWave,
      playsCount: initPlays,
      totalPlaySeconds: addSecs,
      achievements: initAch,
      saveData: initData,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Local guest fallback cache so unauthenticated players still retain progress on-device until they sign in */
const GUEST_SAVE_PREFIX = "goar_guest_save_v1_";

export function loadGuestGameSave(gameId: string): CloudGameSave | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${GUEST_SAVE_PREFIX}${sanitizeDocId(gameId)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as CloudGameSave;
  } catch {
    return null;
  }
}

export function saveGuestGameSave(
  gameId: string,
  gameTitle: string,
  patch: {
    score?: number;
    wave?: number;
    incrementPlay?: boolean;
    achievementId?: string;
    mergeSaveData?: Record<string, unknown>;
  }
): CloudGameSave {
  const existing = loadGuestGameSave(gameId);
  const achSet = new Set(existing?.achievements || []);
  if (patch.achievementId) achSet.add(patch.achievementId.slice(0, 48));

  const next: CloudGameSave = {
    gameId,
    gameTitle,
    goarTag: "guest",
    bestScore: Math.max(
      existing?.bestScore || 0,
      Math.max(0, Math.floor(patch.score || 0))
    ),
    lastScore:
      typeof patch.score === "number"
        ? Math.max(0, Math.floor(patch.score))
        : existing?.lastScore || 0,
    bestWave: Math.max(
      existing?.bestWave || 1,
      Math.max(1, Math.floor(patch.wave || 1))
    ),
    playsCount: (existing?.playsCount || 0) + (patch.incrementPlay ? 1 : 0),
    totalPlaySeconds: existing?.totalPlaySeconds || 0,
    achievements: Array.from(achSet).slice(0, 64),
    saveData: {
      ...(existing?.saveData || {}),
      ...(patch.mergeSaveData || {}),
    },
    updatedAtMs: Date.now(),
  };

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(
        `${GUEST_SAVE_PREFIX}${sanitizeDocId(gameId)}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore quota
    }
  }
  return next;
}
