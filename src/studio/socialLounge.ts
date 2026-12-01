import {
  collection,
  deleteDoc,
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
import type { AvatarConfig, EmoteId } from "../engine3d/types";
import { DEFAULT_AVATAR_CONFIG } from "../engine3d/avatarBuilder";
import type { CreatorProfile } from "./socialFeed";

export type SocialRoomTheme = "plaza" | "arcade" | "rooftop" | "arena";

export interface SocialRoom {
  id: string;
  name: string;
  theme: SocialRoomTheme;
  ownerUid: string;
  ownerHandle: string;
  featuredGameId: string;
  featuredGameTitle: string;
  createdAtMs: number;
  isDefault?: boolean;
}

export interface RoomOccupant {
  uid: string;
  roomId: string;
  displayName: string;
  handle: string;
  motto: string;
  avatar: AvatarConfig;
  x: number;
  z: number;
  rotationY: number;
  emote: EmoteId;
  lastBubble: string;
  updatedAtMs: number;
}

export interface RoomMessage {
  id: string;
  roomId: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorAccent: string;
  text: string;
  createdAtMs: number;
}

export interface SocialInvite {
  id: string;
  fromUid: string;
  fromName: string;
  fromHandle: string;
  toUid: string;
  roomId: string;
  roomName: string;
  gameId: string;
  gameTitle: string;
  status: "pending" | "accepted" | "declined";
  createdAtMs: number;
}

export const CURATED_SOCIAL_ROOMS: SocialRoom[] = [
  {
    id: "room-plaza",
    name: "Player One Plaza",
    theme: "plaza",
    ownerUid: "system_playerone",
    ownerHandle: "playerone",
    featuredGameId: "showcase-solaris-drift",
    featuredGameTitle: "Solaris Drift",
    createdAtMs: 1700000001000,
    isDefault: true,
  },
  {
    id: "room-arcade",
    name: "Crimson Arcade Lounge",
    theme: "arcade",
    ownerUid: "system_playerone",
    ownerHandle: "playerone",
    featuredGameId: "showcase-prism-break",
    featuredGameTitle: "Prism Break",
    createdAtMs: 1700000002000,
    isDefault: true,
  },
  {
    id: "room-rooftop",
    name: "Creator Rooftop",
    theme: "rooftop",
    ownerUid: "system_playerone",
    ownerHandle: "playerone",
    featuredGameId: "showcase-emerald-citadel",
    featuredGameTitle: "Emerald Citadel",
    createdAtMs: 1700000003000,
    isDefault: true,
  },
  {
    id: "room-arena",
    name: "Neon Arena Lobby",
    theme: "arena",
    ownerUid: "system_playerone",
    ownerHandle: "playerone",
    featuredGameId: "showcase-obsidian-sky",
    featuredGameTitle: "Obsidian Sky",
    createdAtMs: 1700000004000,
    isDefault: true,
  },
];

function sanitizeId(raw: string, fallback = "item"): string {
  const cleaned = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function clampStr(val: string | undefined | null, min: number, max: number, fallback: string): string {
  const str = String(val ?? "").trim();
  if (str.length < min) return fallback.slice(0, max);
  return str.slice(0, max);
}

function clampNum(val: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function parseRoomTheme(val: unknown): SocialRoomTheme {
  if (val === "plaza" || val === "arcade" || val === "rooftop" || val === "arena") {
    return val;
  }
  return "plaza";
}

function parseEmote(val: unknown): EmoteId {
  if (val === "idle" || val === "wave" || val === "dance" || val === "sit" || val === "cheer") {
    return val;
  }
  return "idle";
}

/**
 * Subscribes to public social lounge rooms and merges them with the curated Player One rooms.
 */
export function subscribeSocialRooms(onUpdate: (rooms: SocialRoom[]) => void): Unsubscribe {
  const path = "social_rooms";
  const q = query(
    collection(db, path),
    where("visibility", "==", "public"),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const liveRooms: SocialRoom[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        liveRooms.push({
          id: docSnap.id,
          name: clampStr(d.name as string, 1, 48, "Player One Room"),
          theme: parseRoomTheme(d.theme),
          ownerUid: String(d.ownerUid || ""),
          ownerHandle: clampStr(d.ownerHandle as string, 2, 32, "creator"),
          featuredGameId: clampStr(d.featuredGameId as string, 0, 128, ""),
          featuredGameTitle: clampStr(d.featuredGameTitle as string, 0, 64, ""),
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });

      liveRooms.sort((a, b) => b.createdAtMs - a.createdAtMs);
      const liveIds = new Set(liveRooms.map((r) => r.id));
      const merged: SocialRoom[] = [
        ...CURATED_SOCIAL_ROOMS.map((curated) => {
          const override = liveRooms.find((r) => r.id === curated.id);
          return override ? { ...override, isDefault: true } : curated;
        }),
        ...liveRooms.filter((r) => !CURATED_SOCIAL_ROOMS.some((c) => c.id === r.id) && liveIds.has(r.id)),
      ];
      onUpdate(merged);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Ensures a room document exists in Firestore before creating occupant/message subdocuments
 * (satisfies the Master Gate `exists(/databases/$(database)/documents/social_rooms/$(roomId))`).
 */
export async function ensureRoomExists(
  room: SocialRoom,
  creator: CreatorProfile
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const cleanRoomId = sanitizeId(room.id, "room-plaza");
  const path = `social_rooms/${cleanRoomId}`;
  const ref = doc(db, "social_rooms", cleanRoomId);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) return true;

    await setDoc(ref, {
      id: cleanRoomId,
      visibility: "public",
      name: clampStr(room.name, 1, 48, "Player One Plaza"),
      theme: parseRoomTheme(room.theme),
      ownerUid: sanitizeId(creator.uid, "user"),
      ownerHandle: clampStr(creator.handle, 2, 32, "player"),
      featuredGameId: clampStr(room.featuredGameId, 0, 128, ""),
      featuredGameTitle: clampStr(room.featuredGameTitle, 0, 64, ""),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createSocialRoom(params: {
  name: string;
  theme: SocialRoomTheme;
  creator: CreatorProfile;
  featuredGameId?: string;
  featuredGameTitle?: string;
}): Promise<SocialRoom> {
  const roomId = sanitizeId(`room_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `social_rooms/${roomId}`;
  const ref = doc(db, "social_rooms", roomId);

  const roomName = clampStr(params.name, 1, 48, "Creator Lounge");
  const theme = parseRoomTheme(params.theme);
  const featuredGameId = clampStr(params.featuredGameId || "", 0, 128, "");
  const featuredGameTitle = clampStr(params.featuredGameTitle || "", 0, 64, "");

  try {
    await setDoc(ref, {
      id: roomId,
      visibility: "public",
      name: roomName,
      theme,
      ownerUid: sanitizeId(params.creator.uid, "user"),
      ownerHandle: clampStr(params.creator.handle, 2, 32, "player"),
      featuredGameId,
      featuredGameTitle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: roomId,
      name: roomName,
      theme,
      ownerUid: params.creator.uid,
      ownerHandle: params.creator.handle,
      featuredGameId,
      featuredGameTitle,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeRoomOccupants(
  roomId: string,
  onUpdate: (occupants: RoomOccupant[]) => void
): Unsubscribe {
  const cleanRoomId = sanitizeId(roomId, "room-plaza");
  const path = `social_rooms/${cleanRoomId}/occupants`;
  const q = query(
    collection(db, "social_rooms", cleanRoomId, "occupants"),
    where("roomId", "==", cleanRoomId),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const list: RoomOccupant[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.updatedAt as { toMillis?: () => number } | undefined;
        const updatedAtMs = typeof ts?.toMillis === "function" ? ts.toMillis() : now;
        // Hide stale occupants older than 20 minutes
        if (now - updatedAtMs > 20 * 60 * 1000) return;

        list.push({
          uid: String(d.uid || docSnap.id),
          roomId: cleanRoomId,
          displayName: clampStr(d.displayName as string, 1, 48, "Player"),
          handle: clampStr(d.handle as string, 2, 32, "player"),
          motto: clampStr(d.motto as string, 0, 120, ""),
          avatar: {
            body: (d.avatarBody || DEFAULT_AVATAR_CONFIG.body) as AvatarConfig["body"],
            hat: (d.avatarHat || DEFAULT_AVATAR_CONFIG.hat) as AvatarConfig["hat"],
            back: (d.avatarBack || DEFAULT_AVATAR_CONFIG.back) as AvatarConfig["back"],
            primary: clampStr(d.avatarPrimary as string, 4, 16, DEFAULT_AVATAR_CONFIG.primary),
            accent: clampStr(d.avatarAccent as string, 4, 16, DEFAULT_AVATAR_CONFIG.accent),
            skin: clampStr(d.avatarSkin as string, 4, 16, DEFAULT_AVATAR_CONFIG.skin),
          },
          x: clampNum(Number(d.x), -24, 24),
          z: clampNum(Number(d.z), -24, 24),
          rotationY: clampNum(Number(d.rotationY), -12.5, 12.5),
          emote: parseEmote(d.emote),
          lastBubble: clampStr(d.lastBubble as string, 0, 160, ""),
          updatedAtMs,
        });
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertRoomOccupant(params: {
  room: SocialRoom;
  creator: CreatorProfile;
  x: number;
  z: number;
  rotationY: number;
  emote: EmoteId;
  lastBubble: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const cleanRoomId = sanitizeId(params.room.id, "room-plaza");
  const cleanUid = sanitizeId(params.creator.uid, "user");
  const path = `social_rooms/${cleanRoomId}/occupants/${cleanUid}`;
  const ref = doc(db, "social_rooms", cleanRoomId, "occupants", cleanUid);

  try {
    await ensureRoomExists(params.room, params.creator);
    await setDoc(ref, {
      uid: cleanUid,
      roomId: cleanRoomId,
      displayName: clampStr(params.creator.displayName, 1, 48, "Player One"),
      handle: clampStr(params.creator.handle, 2, 32, "player"),
      motto: clampStr(params.creator.bio, 0, 120, ""),
      avatarBody: params.creator.avatar.body,
      avatarHat: params.creator.avatar.hat,
      avatarBack: params.creator.avatar.back,
      avatarPrimary: clampStr(params.creator.avatar.primary, 4, 16, "#18181b"),
      avatarAccent: clampStr(params.creator.avatar.accent, 4, 16, "#ef4444"),
      avatarSkin: clampStr(params.creator.avatar.skin, 4, 16, "#f1c29b"),
      x: clampNum(params.x, -22, 22),
      z: clampNum(params.z, -22, 22),
      rotationY: clampNum(params.rotationY, -12.5, 12.5),
      emote: parseEmote(params.emote),
      lastBubble: clampStr(params.lastBubble, 0, 160, ""),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function leaveRoomOccupant(roomId: string, uid: string): Promise<void> {
  if (!auth.currentUser || !uid) return;
  const cleanRoomId = sanitizeId(roomId, "room-plaza");
  const cleanUid = sanitizeId(uid, "user");
  const path = `social_rooms/${cleanRoomId}/occupants/${cleanUid}`;
  try {
    await deleteDoc(doc(db, "social_rooms", cleanRoomId, "occupants", cleanUid));
  } catch {
    // Silent cleanup on unmount / room switch
  }
}

export function subscribeRoomMessages(
  roomId: string,
  onUpdate: (messages: RoomMessage[]) => void
): Unsubscribe {
  const cleanRoomId = sanitizeId(roomId, "room-plaza");
  const path = `social_rooms/${cleanRoomId}/messages`;
  const q = query(
    collection(db, "social_rooms", cleanRoomId, "messages"),
    where("roomId", "==", cleanRoomId),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: RoomMessage[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        list.push({
          id: docSnap.id,
          roomId: cleanRoomId,
          authorUid: String(d.authorUid || ""),
          authorName: clampStr(d.authorName as string, 1, 48, "Player"),
          authorHandle: clampStr(d.authorHandle as string, 2, 32, "player"),
          authorAccent: clampStr(d.authorAccent as string, 4, 16, "#ef4444"),
          text: clampStr(d.text as string, 1, 200, ""),
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });
      list.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(list.slice(-40));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendRoomChatMessage(params: {
  room: SocialRoom;
  creator: CreatorProfile;
  text: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const cleanText = clampStr(params.text, 1, 200, "");
  if (!cleanText) return;

  const cleanRoomId = sanitizeId(params.room.id, "room-plaza");
  const msgId = sanitizeId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `social_rooms/${cleanRoomId}/messages/${msgId}`;
  const ref = doc(db, "social_rooms", cleanRoomId, "messages", msgId);

  try {
    await ensureRoomExists(params.room, params.creator);
    await setDoc(ref, {
      id: msgId,
      roomId: cleanRoomId,
      authorUid: sanitizeId(params.creator.uid, "user"),
      authorName: clampStr(params.creator.displayName, 1, 48, "Player One"),
      authorHandle: clampStr(params.creator.handle, 2, 32, "player"),
      authorAccent: clampStr(params.creator.avatar.accent, 4, 16, "#ef4444"),
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function sendRoomInvite(params: {
  from: CreatorProfile;
  toUid: string;
  room: SocialRoom;
  gameId?: string;
  gameTitle?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const toUid = sanitizeId(params.toUid);
  if (!toUid || toUid === params.from.uid) return;

  const inviteId = sanitizeId(`inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `invites/${inviteId}`;
  const ref = doc(db, "invites", inviteId);

  try {
    await setDoc(ref, {
      id: inviteId,
      fromUid: sanitizeId(params.from.uid, "user"),
      fromName: clampStr(params.from.displayName, 1, 48, "Player One"),
      fromHandle: clampStr(params.from.handle, 2, 32, "player"),
      toUid,
      roomId: sanitizeId(params.room.id, "room-plaza"),
      roomName: clampStr(params.room.name, 1, 48, "Player One Plaza"),
      gameId: clampStr(params.gameId || params.room.featuredGameId || "", 0, 128, ""),
      gameTitle: clampStr(params.gameTitle || params.room.featuredGameTitle || "", 0, 64, ""),
      status: "pending",
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeIncomingInvites(
  currentUid: string,
  onUpdate: (invites: SocialInvite[]) => void
): Unsubscribe {
  if (!auth.currentUser || !currentUid) {
    onUpdate([]);
    return () => {};
  }
  const cleanUid = sanitizeId(currentUid);
  const path = "invites";
  const q = query(
    collection(db, path),
    where("toUid", "==", cleanUid),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: SocialInvite[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.status !== "pending") return;
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        list.push({
          id: docSnap.id,
          fromUid: String(d.fromUid || ""),
          fromName: clampStr(d.fromName as string, 1, 48, "Player"),
          fromHandle: clampStr(d.fromHandle as string, 2, 32, "player"),
          toUid: cleanUid,
          roomId: sanitizeId(String(d.roomId || "room-plaza")),
          roomName: clampStr(d.roomName as string, 1, 48, "Player One Plaza"),
          gameId: clampStr(d.gameId as string, 0, 128, ""),
          gameTitle: clampStr(d.gameTitle as string, 0, 64, ""),
          status: "pending",
          createdAtMs: typeof ts?.toMillis === "function" ? ts.toMillis() : Date.now(),
        });
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function respondToInvite(
  inviteId: string,
  status: "accepted" | "declined"
): Promise<void> {
  if (!auth.currentUser) return;
  const cleanId = sanitizeId(inviteId);
  const path = `invites/${cleanId}`;
  try {
    await updateDoc(doc(db, "invites", cleanId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
