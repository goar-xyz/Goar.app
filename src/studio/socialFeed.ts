import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { signInWithPopup, signOut, type User } from "firebase/auth";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "../firebase";
import type {
  AvatarBackId,
  AvatarBodyId,
  AvatarConfig,
  AvatarHatId,
  Game3DBlueprint,
  GameGenre3D,
  GameRecord,
  LightingPresetId,
} from "../engine3d/types";
import { DEFAULT_AVATAR_CONFIG } from "../engine3d/avatarBuilder";
import { isHtmlGameSource } from "../engine3d/cdnLibraryRegistry";
import { SHOWCASE_GAMES } from "../games3d";

export function isOfficialShowcaseId(id: string | undefined | null): boolean {
  if (!id) return false;
  return id.startsWith("showcase-") || id.startsWith("flagship-");
}

export interface CreatorProfile {
  uid: string;
  displayName: string;
  handle: string;
  goarTag: string;
  goarTagClaimed: boolean;
  avatarColor: string;
  bio: string;
  avatar: AvatarConfig;
}

export type GameVisibility = "public" | "unlisted" | "private";

export interface SocialFeedGame {
  id: string;
  visibility: GameVisibility;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorAvatarColor: string;
  blueprint: Game3DBlueprint;
  source: string;
  remixedFromId: string;
  remixedFromTitle: string;
  remixedFromAuthor: string;
  likesCount: number;
  commentsCount: number;
  remixesCount: number;
  playsCount: number;
  highScore: number;
  highScoreHolder: string;
  createdAtMs: number;
  isShowcase: boolean;
}

export interface SocialComment {
  id: string;
  gameId: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorAvatarColor: string;
  text: string;
  createdAtMs: number;
}

const AVATAR_COLORS = [
  "#f59e0b",
  "#38bdf8",
  "#34d399",
  "#a78bfa",
  "#f43f5e",
  "#fb923c",
];

function sanitizeId(raw: string, fallback = "item"): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 28);
  return cleaned.length >= 2 ? cleaned : `creator_${Math.floor(100 + Math.random() * 899)}`;
}

function clampStr(val: string | undefined | null, min: number, max: number, fallback: string): string {
  const str = String(val ?? "").trim();
  if (str.length < min) return fallback.slice(0, max);
  return str.slice(0, max);
}

const VALID_BODIES: readonly AvatarBodyId[] = ["runner", "knight", "street", "mecha", "void"];
const VALID_HATS: readonly AvatarHatId[] = ["none", "visor", "crown", "headphones", "crest", "halo"];
const VALID_BACKS: readonly AvatarBackId[] = ["none", "jetpack", "cape", "wings", "pack"];

function parseAvatarFromDoc(data: Record<string, unknown>, fallbackAccent: string): AvatarConfig {
  const body = VALID_BODIES.includes(data.avatarBody as AvatarBodyId)
    ? (data.avatarBody as AvatarBodyId)
    : DEFAULT_AVATAR_CONFIG.body;
  const hat = VALID_HATS.includes(data.avatarHat as AvatarHatId)
    ? (data.avatarHat as AvatarHatId)
    : DEFAULT_AVATAR_CONFIG.hat;
  const back = VALID_BACKS.includes(data.avatarBack as AvatarBackId)
    ? (data.avatarBack as AvatarBackId)
    : DEFAULT_AVATAR_CONFIG.back;
  return {
    body,
    hat,
    back,
    primary: clampStr(data.avatarPrimary as string, 4, 16, DEFAULT_AVATAR_CONFIG.primary),
    accent: clampStr(data.avatarAccent as string, 4, 16, fallbackAccent || DEFAULT_AVATAR_CONFIG.accent),
    skin: clampStr(data.avatarSkin as string, 4, 16, DEFAULT_AVATAR_CONFIG.skin),
  };
}

function deriveDefaultGoarTag(rawName: string, uid: string): string {
  const base = rawName
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 14);
  const suffix = uid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 4) || "101";
  const candidate = base.length >= 3 ? `${base}_${suffix}` : `goar_${suffix}`;
  return candidate.slice(0, 20);
}

export function deriveCreatorProfileFromUser(user: User): CreatorProfile {
  const rawName = user.displayName || user.email?.split("@")[0] || "goar Player";
  const displayName = clampStr(rawName, 1, 48, "goar Player");
  const defaultGoarTag = deriveDefaultGoarTag(rawName, user.uid);
  const colorIdx =
    user.uid.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
    AVATAR_COLORS.length;
  const accent = AVATAR_COLORS[colorIdx];
  return {
    uid: sanitizeId(user.uid, "user"),
    displayName,
    handle: defaultGoarTag,
    goarTag: defaultGoarTag,
    goarTagClaimed: false,
    avatarColor: accent,
    bio: "Playing & building flagship worlds on goar.app.",
    avatar: {
      ...DEFAULT_AVATAR_CONFIG,
      accent,
    },
  };
}

/**
 * Ensures the signed-in user's public creator & GoarTag profile exists in `/users/{uid}`
 * with zero PII stored.
 */
export async function ensureUserProfile(user: User): Promise<CreatorProfile> {
  const profile = deriveCreatorProfileFromUser(user);
  const path = `users/${profile.uid}`;
  const ref = doc(db, "users", profile.uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const avatarColor = clampStr(data.avatarColor, 4, 16, profile.avatarColor);
      const savedHandle = sanitizeHandle(data.goarTag || data.handle || profile.goarTag);
      const normalizedTag = savedHandle
        .replace(/-/g, "_")
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 20);
      const resolvedTag =
        normalizedTag.length >= 3 ? normalizedTag : profile.goarTag;
      return {
        uid: profile.uid,
        displayName: clampStr(data.displayName, 1, 48, profile.displayName),
        handle: resolvedTag,
        goarTag: resolvedTag,
        goarTagClaimed: Boolean(data.goarTagClaimed),
        avatarColor,
        bio: clampStr(data.bio, 0, 180, profile.bio),
        avatar: parseAvatarFromDoc(data, avatarColor),
      };
    }

    await setDoc(ref, {
      uid: profile.uid,
      displayName: profile.displayName,
      handle: profile.goarTag,
      goarTag: profile.goarTag,
      goarTagClaimed: false,
      avatarColor: profile.avatarColor,
      bio: profile.bio,
      avatarBody: profile.avatar.body,
      avatarHat: profile.avatar.hat,
      avatarBack: profile.avatar.back,
      avatarPrimary: profile.avatar.primary,
      avatarAccent: profile.avatar.accent,
      avatarSkin: profile.avatar.skin,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Saves the signed-in user's customized 3D avatar, display name, handle, and motto to `/users/{uid}`.
 */
export async function saveUserAvatarProfile(
  uid: string,
  updates: {
    displayName: string;
    handle: string;
    bio: string;
    avatar: AvatarConfig;
  }
): Promise<CreatorProfile> {
  const cleanUid = sanitizeId(uid, "user");
  const path = `users/${cleanUid}`;
  const ref = doc(db, "users", cleanUid);

  const displayName = clampStr(updates.displayName, 1, 48, "Player One");
  const handle = sanitizeHandle(updates.handle || displayName);
  const bio = clampStr(updates.bio, 0, 180, "Exploring Player One");
  const avatarColor = clampStr(updates.avatar.accent, 4, 16, "#ef4444");
  const avatar: AvatarConfig = {
    body: VALID_BODIES.includes(updates.avatar.body) ? updates.avatar.body : "runner",
    hat: VALID_HATS.includes(updates.avatar.hat) ? updates.avatar.hat : "visor",
    back: VALID_BACKS.includes(updates.avatar.back) ? updates.avatar.back : "jetpack",
    primary: clampStr(updates.avatar.primary, 4, 16, "#18181b"),
    accent: avatarColor,
    skin: clampStr(updates.avatar.skin, 4, 16, "#f1c29b"),
  };

  try {
    await updateDoc(ref, {
      displayName,
      handle,
      avatarColor,
      bio,
      avatarBody: avatar.body,
      avatarHat: avatar.hat,
      avatarBack: avatar.back,
      avatarPrimary: avatar.primary,
      avatarAccent: avatar.accent,
      avatarSkin: avatar.skin,
      updatedAt: serverTimestamp(),
    });
    return {
      uid: cleanUid,
      displayName,
      handle,
      goarTag: handle.replace(/-/g, "_").slice(0, 20),
      goarTagClaimed: true,
      avatarColor,
      bio,
      avatar,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Lists registered goar.app users for direct room/game invitations.
 * Strictly requires authentication (`allow list: if isSignedIn() && resource.data.uid is string`).
 */
export async function listDirectoryPlayers(currentUid?: string): Promise<CreatorProfile[]> {
  if (!auth.currentUser) return [];
  const path = "users";
  try {
    const q = query(collection(db, path), where("uid", ">=", ""), limit(30));
    const snap = await getDocs(q);
    const results: CreatorProfile[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const uid = String(d.uid || docSnap.id);
      if (currentUid && uid === currentUid) return;
      const avatarColor = clampStr(d.avatarColor as string, 4, 16, "#ef4444");
      const tag = sanitizeHandle(String(d.goarTag || d.handle || "player"));
      results.push({
        uid,
        displayName: clampStr(d.displayName as string, 1, 48, "Player"),
        handle: tag,
        goarTag: tag,
        goarTagClaimed: Boolean(d.goarTagClaimed),
        avatarColor,
        bio: clampStr(d.bio as string, 0, 180, ""),
        avatar: parseAvatarFromDoc(d, avatarColor),
      });
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function signInCreatorWithGoogle(): Promise<CreatorProfile | null> {
  const cred = await signInWithPopup(auth, googleProvider);
  if (!cred.user) return null;
  return ensureUserProfile(cred.user);
}

export async function signOutCreator(): Promise<void> {
  await signOut(auth);
}

/**
 * Converts all 100 built-in flagship games into baseline SocialFeedGame items
 * so the feed is immediately populated and swipeable, and merges smoothly with live Firestore published_games.
 */
export function getShowcaseFeedGames(): SocialFeedGame[] {
  return SHOWCASE_GAMES.map((g, idx) => {
    const authorName = g.blueprint.creator || "Player One Studios";
    const handle = sanitizeHandle(authorName);
    const seed = g.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const likes = 120 + ((seed * 37 + idx * 19) % 420);
    const plays = likes * 6 + ((seed * 13) % 340);
    return {
      id: g.id,
      visibility: "public",
      authorUid: `studio_${handle}`,
      authorName,
      authorHandle: handle,
      authorAvatarColor: g.blueprint.accentColor || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      blueprint: g.blueprint,
      source: g.source,
      remixedFromId: "",
      remixedFromTitle: "",
      remixedFromAuthor: "",
      likesCount: likes,
      commentsCount: 0,
      remixesCount: Math.max(4, Math.floor(likes / 8)),
      playsCount: plays,
      highScore: g.bestScore || 2400 + ((seed * 41) % 7500),
      highScoreHolder: authorName,
      createdAtMs: g.createdAt,
      isShowcase: true,
    };
  });
}

function docToSocialFeedGame(id: string, data: Record<string, unknown>): SocialFeedGame {
  const genre = (data.genre as GameGenre3D) || "racer";
  const lighting = (data.lighting as LightingPresetId) || "golden-dusk";
  const title = clampStr(data.title as string, 1, 64, "Untitled 3D World");
  const tagline = clampStr(data.tagline as string, 1, 160, "Interactive 3D experience");
  const authorName = clampStr(data.authorName as string, 1, 48, "Creator");
  const authorHandle = clampStr(data.authorHandle as string, 2, 32, "creator");
  const authorAvatarColor = clampStr(data.authorAvatarColor as string, 4, 16, "#f59e0b");

  const blueprint: Game3DBlueprint = {
    title,
    tagline,
    genre,
    lighting,
    creator: authorName,
    heroName: clampStr(data.heroName as string, 1, 64, "3D Hero"),
    heroSpec: clampStr(data.heroSpec as string, 1, 400, "Composite multi-part 3D hero"),
    worldSpec: clampStr(data.worldSpec as string, 1, 400, "Atmospheric 3D arena"),
    enemies: [],
    collectible: clampStr(data.collectible as string, 1, 120, "Energy Shard"),
    signatureMechanic: clampStr(data.signatureMechanic as string, 1, 240, "Precision 3D movement"),
    controlsSummary: clampStr(
      data.controlsSummary as string,
      1,
      180,
      "WASD / Arrows / Touch-Drag · Space Action · Shift Special"
    ),
    objective: clampStr(data.objective as string, 1, 200, "Survive and set a high score"),
    accentColor: clampStr(data.accentColor as string, 4, 16, "#f59e0b"),
    secondaryColor: clampStr(data.secondaryColor as string, 4, 16, "#38bdf8"),
  };

  const ts = data.createdAt as { toMillis?: () => number } | undefined;
  const createdAtMs = typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now();

  const rawVis = String(data.visibility || "public");
  const visibility: GameVisibility =
    rawVis === "unlisted" || rawVis === "private" ? rawVis : "public";

  return {
    id,
    visibility,
    authorUid: clampStr(data.authorUid as string, 1, 128, "creator"),
    authorName,
    authorHandle,
    authorAvatarColor,
    blueprint,
    source: String(data.source || ""),
    remixedFromId: clampStr(data.remixedFromId as string, 0, 128, ""),
    remixedFromTitle: clampStr(data.remixedFromTitle as string, 0, 64, ""),
    remixedFromAuthor: clampStr(data.remixedFromAuthor as string, 0, 48, ""),
    likesCount: Math.max(0, Number(data.likesCount) || 0),
    commentsCount: Math.max(0, Number(data.commentsCount) || 0),
    remixesCount: Math.max(0, Number(data.remixesCount) || 0),
    playsCount: Math.max(0, Number(data.playsCount) || 0),
    highScore: Math.max(0, Number(data.highScore) || 0),
    highScoreHolder: clampStr(data.highScoreHolder as string, 0, 48, ""),
    createdAtMs,
    isShowcase: false,
  };
}

/**
 * Fetches a single published Player One game by ID (`?game=<id>`).
 * Supports `public`, `unlisted` (anyone with link), and `private` (creator only).
 */
export async function fetchPublishedGameById(gameId: string): Promise<SocialFeedGame | null> {
  if (!gameId) return null;
  const showcases = getShowcaseFeedGames();
  const showcaseMatch = showcases.find((s) => s.id === gameId);
  if (showcaseMatch) return showcaseMatch;

  const cleanId = sanitizeId(gameId);
  const path = `published_games/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, "published_games", cleanId));
    if (!snap.exists()) return null;
    const parsed = docToSocialFeedGame(snap.id, snap.data());
    return parsed.source.includes("function createGame") || isHtmlGameSource(parsed.source)
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/**
 * Subscribes to live community-published 3D games in `/published_games`
 * using the mandatory security-rule filter `where('visibility', '==', 'public')`.
 */
export function subscribePublishedGamesFeed(
  onUpdate: (games: SocialFeedGame[]) => void
): Unsubscribe {
  const path = "published_games";
  const q = query(
    collection(db, path),
    where("visibility", "==", "public"),
    orderBy("createdAt", "desc"),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const communityGames: SocialFeedGame[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = docToSocialFeedGame(docSnap.id, docSnap.data());
        if (parsed.source.includes("function createGame") || isHtmlGameSource(parsed.source)) {
          communityGames.push(parsed);
        }
      });
      const showcases = getShowcaseFeedGames();
      const communityIds = new Set(communityGames.map((g) => g.id));
      const merged = [
        ...communityGames,
        ...showcases.filter((s) => !communityIds.has(s.id)),
      ];
      onUpdate(merged);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Publishes or updates a 3D game to Player One Cloud (`/published_games/{gameId}`)
 * with `public`, `unlisted`, or `private` visibility.
 * Enforces all volumetric and regex constraints from `firebase-blueprint.json`.
 */
export async function publishGameToFeed(params: {
  game: GameRecord;
  creator: CreatorProfile;
  visibility?: GameVisibility;
  remixedFrom?: { id: string; title: string; authorHandle: string } | null;
}): Promise<SocialFeedGame> {
  const { game, creator, remixedFrom } = params;
  const visibility: GameVisibility =
    params.visibility === "unlisted" || params.visibility === "private"
      ? params.visibility
      : "public";
  const rawId = isOfficialShowcaseId(game.id)
    ? `drop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    : game.id;
  const gameId = sanitizeId(rawId, `drop_${Date.now()}`);
  const path = `published_games/${gameId}`;
  const ref = doc(db, "published_games", gameId);

  const bp = game.blueprint;

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists() && existingSnap.data()?.authorUid === sanitizeId(creator.uid, "creator")) {
      const existingData = existingSnap.data();
      const updatePayload = {
        visibility,
        title: clampStr(bp.title, 1, 64, "Untitled 3D Game"),
        tagline: clampStr(bp.tagline, 1, 160, "Interactive 3D arcade game"),
        lighting: bp.lighting,
        heroName: clampStr(bp.heroName, 1, 64, "3D Hero"),
        heroSpec: clampStr(bp.heroSpec, 1, 400, "Composite 3D hero"),
        worldSpec: clampStr(bp.worldSpec, 1, 400, "3D environment"),
        collectible: clampStr(bp.collectible, 1, 120, "Energy Shard"),
        signatureMechanic: clampStr(bp.signatureMechanic, 1, 240, "3D Arcade Action"),
        controlsSummary: clampStr(
          bp.controlsSummary,
          1,
          180,
          "WASD / Arrows · Space Action · Shift Special"
        ),
        objective: clampStr(bp.objective, 1, 200, "Survive and score high"),
        accentColor: clampStr(bp.accentColor, 4, 16, "#f59e0b"),
        secondaryColor: clampStr(bp.secondaryColor, 4, 16, "#38bdf8"),
        source: clampStr(game.source, 40, 45000, game.source),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updatePayload);
      return docToSocialFeedGame(gameId, {
        ...existingData,
        ...updatePayload,
      });
    }

    const payload = {
      id: gameId,
      visibility,
      authorUid: sanitizeId(creator.uid, "creator"),
      authorName: clampStr(creator.displayName, 1, 48, "3D Creator"),
      authorHandle: sanitizeHandle(creator.handle),
      authorAvatarColor: clampStr(creator.avatarColor, 4, 16, "#f59e0b"),
      title: clampStr(bp.title, 1, 64, "Untitled 3D Game"),
      tagline: clampStr(bp.tagline, 1, 160, "Interactive 3D arcade game"),
      genre: bp.genre,
      lighting: bp.lighting,
      heroName: clampStr(bp.heroName, 1, 64, "3D Hero"),
      heroSpec: clampStr(bp.heroSpec, 1, 400, "Composite 3D hero"),
      worldSpec: clampStr(bp.worldSpec, 1, 400, "3D environment"),
      collectible: clampStr(bp.collectible, 1, 120, "Energy Shard"),
      signatureMechanic: clampStr(bp.signatureMechanic, 1, 240, "3D Arcade Action"),
      controlsSummary: clampStr(
        bp.controlsSummary,
        1,
        180,
        "WASD / Arrows · Space Action · Shift Special"
      ),
      objective: clampStr(bp.objective, 1, 200, "Survive and score high"),
      accentColor: clampStr(bp.accentColor, 4, 16, "#f59e0b"),
      secondaryColor: clampStr(bp.secondaryColor, 4, 16, "#38bdf8"),
      source: clampStr(game.source, 40, 45000, game.source),
      remixedFromId: clampStr(remixedFrom?.id || "", 0, 128, ""),
      remixedFromTitle: clampStr(remixedFrom?.title || "", 0, 64, ""),
      remixedFromAuthor: clampStr(remixedFrom?.authorHandle || "", 0, 48, ""),
      likesCount: 0,
      commentsCount: 0,
      remixesCount: 0,
      playsCount: 1,
      highScore: Math.max(0, Math.floor(game.bestScore || 0)),
      highScoreHolder: game.bestScore > 0 ? clampStr(creator.displayName, 0, 48, "") : "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);

    // If remixed from an existing community game in Firestore, bump its remixesCount
    if (remixedFrom?.id && !isOfficialShowcaseId(remixedFrom.id)) {
      const parentRef = doc(db, "published_games", sanitizeId(remixedFrom.id));
      const parentSnap = await getDoc(parentRef);
      if (parentSnap.exists()) {
        const pData = parentSnap.data();
        await updateDoc(parentRef, {
          playsCount: Number(pData.playsCount) || 0,
          remixesCount: (Number(pData.remixesCount) || 0) + 1,
          highScore: Number(pData.highScore) || 0,
          highScoreHolder: String(pData.highScoreHolder || ""),
        });
      }
    }

    return docToSocialFeedGame(gameId, {
      ...payload,
      createdAt: { toMillis: () => Date.now() },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Checks whether the current user has liked a community game.
 */
export async function checkUserLikedGame(
  gameId: string,
  userUid: string
): Promise<boolean> {
  if (!gameId || isOfficialShowcaseId(gameId) || !userUid) return false;
  const cleanGameId = sanitizeId(gameId);
  const cleanUid = sanitizeId(userUid);
  const path = `published_games/${cleanGameId}/likes/${cleanUid}`;
  try {
    const snap = await getDoc(doc(db, "published_games", cleanGameId, "likes", cleanUid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Atomically toggles a like on a published game using writeBatch
 * to satisfy the Eight-Pillars `existsAfter` / `getAfter` Atomicity Guarantee.
 */
export async function toggleLikeOnPublishedGame(
  gameId: string,
  userUid: string
): Promise<{ liked: boolean }> {
  const cleanGameId = sanitizeId(gameId);
  const cleanUid = sanitizeId(userUid);
  const gameRef = doc(db, "published_games", cleanGameId);
  const likeRef = doc(db, "published_games", cleanGameId, "likes", cleanUid);
  const path = `published_games/${cleanGameId}/likes/${cleanUid}`;

  try {
    const likeSnap = await getDoc(likeRef);
    const batch = writeBatch(db);

    if (likeSnap.exists()) {
      batch.delete(likeRef);
      batch.update(gameRef, {
        likesCount: increment(-1),
      });
      await batch.commit();
      return { liked: false };
    } else {
      batch.set(likeRef, {
        gameId: cleanGameId,
        userId: cleanUid,
        createdAt: serverTimestamp(),
      });
      batch.update(gameRef, {
        likesCount: increment(1),
      });
      await batch.commit();
      return { liked: true };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Subscribes to comments on a published community game.
 */
export function subscribeGameComments(
  gameId: string,
  onUpdate: (comments: SocialComment[]) => void
): Unsubscribe {
  if (!gameId || isOfficialShowcaseId(gameId)) {
    onUpdate([]);
    return () => {};
  }
  const cleanGameId = sanitizeId(gameId);
  const path = `published_games/${cleanGameId}/comments`;
  const q = query(
    collection(db, "published_games", cleanGameId, "comments"),
    where("gameId", "==", cleanGameId),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: SocialComment[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        list.push({
          id: docSnap.id,
          gameId: cleanGameId,
          authorUid: String(d.authorUid || ""),
          authorName: String(d.authorName || "Creator"),
          authorHandle: String(d.authorHandle || "creator"),
          authorAvatarColor: String(d.authorAvatarColor || "#f59e0b"),
          text: String(d.text || ""),
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Posts a comment on a published game atomically incrementing `commentsCount`.
 */
export async function addCommentToPublishedGame(params: {
  gameId: string;
  creator: CreatorProfile;
  text: string;
}): Promise<void> {
  const cleanGameId = sanitizeId(params.gameId);
  const commentId = sanitizeId(`cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const gameRef = doc(db, "published_games", cleanGameId);
  const commentRef = doc(db, "published_games", cleanGameId, "comments", commentId);
  const path = `published_games/${cleanGameId}/comments/${commentId}`;

  const cleanText = clampStr(params.text, 1, 280, "");
  if (!cleanText) return;

  try {
    const batch = writeBatch(db);
    batch.set(commentRef, {
      id: commentId,
      gameId: cleanGameId,
      authorUid: sanitizeId(params.creator.uid),
      authorName: clampStr(params.creator.displayName, 1, 48, "Creator"),
      authorHandle: sanitizeHandle(params.creator.handle),
      authorAvatarColor: clampStr(params.creator.avatarColor, 4, 16, "#f59e0b"),
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    batch.update(gameRef, {
      commentsCount: increment(1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Deletes a user's own comment atomically decrementing `commentsCount`.
 */
export async function deleteCommentFromPublishedGame(
  gameId: string,
  commentId: string
): Promise<void> {
  const cleanGameId = sanitizeId(gameId);
  const cleanCommentId = sanitizeId(commentId);
  const gameRef = doc(db, "published_games", cleanGameId);
  const commentRef = doc(db, "published_games", cleanGameId, "comments", cleanCommentId);
  const path = `published_games/${cleanGameId}/comments/${cleanCommentId}`;

  try {
    const batch = writeBatch(db);
    batch.delete(commentRef);
    batch.update(gameRef, {
      commentsCount: increment(-1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Records a play session or updates the global high score on a published game.
 */
export async function recordPublishedGameScore(params: {
  gameId: string;
  score: number;
  holderName: string;
  incrementPlay?: boolean;
}): Promise<void> {
  if (!params.gameId || isOfficialShowcaseId(params.gameId) || !auth.currentUser) {
    return;
  }
  const cleanGameId = sanitizeId(params.gameId);
  const gameRef = doc(db, "published_games", cleanGameId);
  const path = `published_games/${cleanGameId}`;

  try {
    const snap = await getDoc(gameRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const curPlays = Number(data.playsCount) || 0;
    const curRemixes = Number(data.remixesCount) || 0;
    const curHigh = Number(data.highScore) || 0;
    const curHolder = String(data.highScoreHolder || "");

    const isNewHigh = params.score > curHigh;
    const nextPlays = params.incrementPlay ? curPlays + 1 : curPlays;

    if (!isNewHigh && !params.incrementPlay) return;

    await updateDoc(gameRef, {
      playsCount: nextPlays,
      remixesCount: curRemixes,
      highScore: isNewHigh ? Math.floor(params.score) : curHigh,
      highScoreHolder: isNewHigh
        ? clampStr(params.holderName, 1, 48, "Player")
        : curHolder,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublishedGame(gameId: string): Promise<void> {
  if (!gameId || isOfficialShowcaseId(gameId)) return;
  const cleanGameId = sanitizeId(gameId);
  const path = `published_games/${cleanGameId}`;
  try {
    await deleteDoc(doc(db, "published_games", cleanGameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
