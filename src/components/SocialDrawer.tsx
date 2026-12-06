import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  Gamepad2,
  Globe,
  Hash,
  Heart,
  Link2,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquareText,
  Play,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wand2,
  X,
} from "lucide-react";
import {
  addCommentToPublishedGame,
  deleteCommentFromPublishedGame,
  listDirectoryPlayers,
  subscribeGameComments,
  type CreatorProfile,
  type GameVisibility,
  type SocialComment,
  type SocialFeedGame,
} from "../studio/socialFeed";
import {
  CURATED_SOCIAL_ROOMS,
  createSocialRoom,
  respondToInvite,
  sendRoomChatMessage,
  sendRoomInvite,
  subscribeIncomingInvites,
  subscribeRoomMessages,
  subscribeSocialRooms,
  type RoomMessage,
  type SocialInvite,
  type SocialRoom,
} from "../studio/socialLounge";
import { GENRE_META } from "../games3d";
import type { GameRecord } from "../engine3d/types";
import { buildStandaloneHtml } from "../engine3d/exportHtml";
import {
  bakeConfigIntoHtml,
  isHtmlGameSource,
  resolveHtmlGameSource,
} from "../engine3d/cdnLibraryRegistry";
import { GameIconBadge } from "./GameIconBadge";
import { EventsPanel } from "./EventsPanel";
import type { MultiplayerEvent } from "../studio/multiplayerEvents";

export type SocialSection = "events" | "chat" | "comments" | "share";

interface SocialDrawerProps {
  open: boolean;
  initialSection?: SocialSection;
  activeGame: GameRecord;
  activeFeedGame: SocialFeedGame;
  allFeedGames: SocialFeedGame[];
  events: MultiplayerEvent[];
  activeEventId: string | null;
  currentUser: CreatorProfile | null;
  liked: boolean;
  bloomEnabled: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleLike: () => void;
  onSelectFeedGame: (game: SocialFeedGame) => void;
  onJoinAndPlayEvent: (event: MultiplayerEvent) => void;
  onForkRemix: (game: SocialFeedGame) => void;
  onPublishDrop: (visibility: GameVisibility) => Promise<void>;
  onCopyChallengeLink: () => void;
  canPublishActiveLocal: boolean;
  isPublishing: boolean;
}

const VISIBILITY_OPTIONS: Array<{
  id: GameVisibility;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "public",
    label: "Public",
    desc: "Live in goar.app Explore for everyone.",
    icon: Globe,
  },
  {
    id: "unlisted",
    label: "Unlisted",
    desc: "Playable only via direct share link.",
    icon: Eye,
  },
  {
    id: "private",
    label: "Private",
    desc: "Saved to your account only.",
    icon: EyeOff,
  },
];

function formatTimeAgo(ms: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function triggerFileDownload(filename: string, content: string, mime = "text/html") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SocialDrawer: React.FC<SocialDrawerProps> = ({
  open,
  initialSection = "events",
  activeGame,
  activeFeedGame,
  allFeedGames,
  events,
  activeEventId,
  currentUser,
  liked,
  bloomEnabled,
  onClose,
  onSignIn,
  onSignOut,
  onToggleLike,
  onSelectFeedGame,
  onJoinAndPlayEvent,
  onForkRemix,
  onPublishDrop,
  onCopyChallengeLink,
  isPublishing,
}) => {
  const [section, setSection] = useState<SocialSection>(initialSection);

  useEffect(() => {
    if (open) {
      setSection(initialSection);
    }
  }, [open, initialSection]);

  // Live Rooms & Messaging State
  const [rooms, setRooms] = useState<SocialRoom[]>(CURATED_SOCIAL_ROOMS);
  const [activeRoomId, setActiveRoomId] = useState<string>(CURATED_SOCIAL_ROOMS[0].id);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [chatText, setChatText] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Game Comments State
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Direct Invites & Player Directory State
  const [players, setPlayers] = useState<CreatorProfile[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<SocialInvite[]>([]);
  const [invitedUids, setInvitedUids] = useState<Record<string, boolean>>({});

  // Share & Publish State
  const [visibility, setVisibility] = useState<GameVisibility>(
    activeFeedGame.visibility || "public"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [publishedToast, setPublishedToast] = useState(false);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  const activeRoom =
    rooms.find((r) => r.id === activeRoomId) || rooms[0] || CURATED_SOCIAL_ROOMS[0];

  // Subscribe to public rooms when Social is open
  useEffect(() => {
    if (!open) return;
    const unsub = subscribeSocialRooms((liveRooms) => {
      if (liveRooms.length > 0) setRooms(liveRooms);
    });
    return () => unsub();
  }, [open]);

  // Subscribe to live chat messages for the selected room
  useEffect(() => {
    if (!open || !activeRoom.id) return;
    const unsub = subscribeRoomMessages(activeRoom.id, (list) => {
      setMessages(list);
    });
    return () => unsub();
  }, [open, activeRoom.id]);

  useEffect(() => {
    if (section === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, section]);

  // Subscribe to comments for the active game
  useEffect(() => {
    if (!open) return;
    const unsub = subscribeGameComments(activeFeedGame.id, setComments);
    return () => unsub();
  }, [open, activeFeedGame.id]);

  // Subscribe to incoming invites + load player directory when signed in
  useEffect(() => {
    if (!open || !currentUser) {
      setIncomingInvites([]);
      setPlayers([]);
      return;
    }
    const unsubInvites = subscribeIncomingInvites(currentUser.uid, setIncomingInvites);
    void listDirectoryPlayers(currentUser.uid)
      .then(setPlayers)
      .catch(() => setPlayers([]));
    return () => unsubInvites();
  }, [open, currentUser]);

  if (!open) return null;

  const flashNotice = (msg: string) => {
    setSocialNotice(msg);
    window.setTimeout(() => {
      setSocialNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || sendingChat) return;
    if (!currentUser) {
      onSignIn();
      return;
    }
    setSendingChat(true);
    try {
      await sendRoomChatMessage({
        room: activeRoom,
        creator: currentUser,
        text: chatText.trim(),
      });
      setChatText("");
    } catch {
      flashNotice("Could not send message right now.");
    } finally {
      setSendingChat(false);
    }
  };

  const handleDropActiveGameToChat = async () => {
    if (sendingChat) return;
    if (!currentUser) {
      onSignIn();
      return;
    }
    setSendingChat(true);
    try {
      await sendRoomChatMessage({
        room: activeRoom,
        creator: currentUser,
        text: `🎮 Playing "${activeGame.blueprint.title}" on goar.app — come beat my best score (${activeGame.bestScore.toLocaleString()})!`,
      });
      flashNotice(`Dropped ${activeGame.blueprint.title} into #${activeRoom.name}`);
    } catch {
      flashNotice("Sign in with a verified Google account to chat.");
    } finally {
      setSendingChat(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    if (!currentUser) {
      onSignIn();
      return;
    }
    try {
      const created = await createSocialRoom({
        name: newRoomName.trim(),
        theme: "plaza",
        creator: currentUser,
        featuredGameId: activeGame.id,
        featuredGameTitle: activeGame.blueprint.title,
      });
      setActiveRoomId(created.id);
      setNewRoomName("");
      setCreatingRoom(false);
      flashNotice(`Created #${created.name}`);
    } catch {
      flashNotice("Could not create room.");
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    if (!currentUser) {
      onSignIn();
      return;
    }
    if (activeFeedGame.isShowcase) {
      // Drop the comment straight into the live goar.app Plaza chat tagged with the game title!
      setSubmittingComment(true);
      try {
        await sendRoomChatMessage({
          room: CURATED_SOCIAL_ROOMS[0],
          creator: currentUser,
          text: `[${activeFeedGame.blueprint.title}] ${commentText.trim()}`.slice(0, 198),
        });
        setCommentText("");
        flashNotice("Posted to goar.app Plaza live discussion!");
      } catch {
        flashNotice("Could not post right now.");
      } finally {
        setSubmittingComment(false);
      }
      return;
    }
    setSubmittingComment(true);
    try {
      await addCommentToPublishedGame({
        gameId: activeFeedGame.id,
        creator: currentUser,
        text: commentText.trim(),
      });
      setCommentText("");
    } catch {
      flashNotice("Could not post comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSendInvite = async (target: CreatorProfile) => {
    if (!currentUser) {
      onSignIn();
      return;
    }
    try {
      await sendRoomInvite({
        from: currentUser,
        toUid: target.uid,
        room: activeRoom,
        gameId: activeGame.id,
        gameTitle: activeGame.blueprint.title,
      });
      setInvitedUids((prev) => ({ ...prev, [target.uid]: true }));
      flashNotice(`Invited @${target.handle} to ${activeGame.blueprint.title}!`);
    } catch {
      flashNotice("Could not send invite.");
    }
  };

  const handleAcceptInvite = async (invite: SocialInvite) => {
    try {
      await respondToInvite(invite.id, "accepted");
      const matched = allFeedGames.find((g) => g.id === invite.gameId);
      if (matched) {
        onSelectFeedGame(matched);
        onClose();
      } else {
        setActiveRoomId(invite.roomId);
        setSection("chat");
      }
    } catch {
      flashNotice("Could not accept invite.");
    }
  };

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}?drop=${encodeURIComponent(
          activeFeedGame.id
        )}`
      : "";

  const slug =
    activeGame.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "goar-game";

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${activeGame.blueprint.title} on goar.app`,
          text: activeGame.blueprint.tagline,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable, fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyChallenge = () => {
    onCopyChallengeLink();
    setCopiedChallenge(true);
    window.setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const handlePublish = async () => {
    await onPublishDrop(visibility);
    setPublishedToast(true);
    window.setTimeout(() => setPublishedToast(false), 2400);
  };

  const handleDownloadStandalone = async () => {
    let html: string;
    if (isHtmlGameSource(activeGame.source)) {
      const resolved = await resolveHtmlGameSource(activeGame.source);
      html = bakeConfigIntoHtml(resolved, activeGame.blueprint.gameConfig);
    } else {
      html = buildStandaloneHtml(activeGame.blueprint, activeGame.source, {
        target: "standalone",
        enableBloom: bloomEnabled,
        interstitialOnReplay: false,
        rewardedContinue: false,
      });
    }
    triggerFileDownload(`${slug}.html`, html, "text/html;charset=utf-8");
  };

  const genreLabel =
    activeFeedGame.blueprint.category ||
    GENRE_META[activeFeedGame.blueprint.genre]?.label ||
    activeFeedGame.blueprint.genre;
  const coverUrl = activeGame.blueprint.decal?.artworkBannerUrl;

  const gameMentionedMessages = activeFeedGame.isShowcase
    ? messages.filter((m) => m.text.includes(`[${activeFeedGame.blueprint.title}]`))
    : [];

  return (
    <section
      aria-label="goar.app Social, Chat, Comments & Share"
      className="fixed inset-0 top-14 bottom-[74px] z-40 bg-[#08080c] flex flex-col overflow-hidden"
    >
      {/* Full-Width Proportional Social Header */}
      <div className="shrink-0 border-b border-white/[0.08] bg-[#0b0b10]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* 4 Clean Social Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08] overflow-x-auto no-scrollbar">
            {(
              [
                {
                  id: "events",
                  label: "Events",
                  icon: Trophy,
                  badge: events.length > 0 ? events.length : null,
                },
                {
                  id: "chat",
                  label: "Live Chat",
                  icon: MessageCircle,
                  badge: messages.length > 0 ? messages.length : null,
                },
                {
                  id: "comments",
                  label: "Comments",
                  icon: MessageSquareText,
                  badge: activeFeedGame.isShowcase
                    ? gameMentionedMessages.length || null
                    : comments.length || null,
                },
                {
                  id: "share",
                  label: "Share & Invite",
                  icon: Share2,
                  badge: incomingInvites.length > 0 ? incomingInvites.length : null,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = section === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={`h-9 px-3 sm:px-4 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-red-600 text-white shadow-[0_4px_16px_rgba(239,68,68,0.32)]"
                      : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.badge !== null && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                        active ? "bg-black/25 text-white" : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Signed-In Account Pill */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <>
                <div className="h-9 px-3 rounded-xl bg-white/[0.05] border border-white/10 inline-flex items-center gap-2 text-xs font-semibold text-zinc-200">
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: currentUser.avatarColor || "#ef4444" }}
                  >
                    {currentUser.displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">@{currentUser.handle}</span>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-[0_4px_16px_rgba(239,68,68,0.3)] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In with Google</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transient Notice Toast */}
      {socialNotice && (
        <div className="fixed top-[120px] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#181822]/95 border border-red-500/45 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
          {socialNotice}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 0: MULTIPLAYER EVENTS, PRIZES & RULES/CRITERIA GATE            */}
      {/* ================================================================= */}
      {section === "events" && (
        <EventsPanel
          events={events}
          activeEventId={activeEventId}
          allFeedGames={allFeedGames}
          currentUser={currentUser}
          onSignIn={onSignIn}
          onJoinAndPlayEvent={onJoinAndPlayEvent}
          onNotice={flashNotice}
        />
      )}

      {/* ================================================================= */}
      {/* TAB 1: LIVE CHAT & ROOMS (Full-Screen Edge-to-Edge Messenger)      */}
      {/* ================================================================= */}
      {section === "chat" && (
        <div className="flex-1 min-h-0 max-w-7xl mx-auto w-full flex flex-col lg:grid lg:grid-cols-[290px_1fr] overflow-hidden">
          {/* Rooms Rail (Horizontal Strip on Mobile, Spacious Sidebar on Desktop) */}
          <aside className="shrink-0 lg:border-r border-b lg:border-b-0 border-white/[0.08] bg-[#0a0a0f] flex flex-col overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-red-400" />
                goar.app Channels
              </span>
              <button
                type="button"
                onClick={() => setCreatingRoom((v) => !v)}
                className="h-7 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-red-400" />
                <span>Room</span>
              </button>
            </div>

            {creatingRoom && (
              <form
                onSubmit={handleCreateRoom}
                className="px-4 pb-3 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  maxLength={40}
                  placeholder="New room name…"
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer shrink-0"
                >
                  Add
                </button>
              </form>
            )}

            <div className="flex lg:flex-col gap-1.5 px-3 pb-3 overflow-x-auto lg:overflow-y-auto no-scrollbar">
              {rooms.map((room) => {
                const isSelected = room.id === activeRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setActiveRoomId(room.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer shrink-0 lg:shrink flex items-center gap-2.5 ${
                      isSelected
                        ? "bg-red-600/15 border-red-500/50 text-white"
                        : "bg-white/[0.03] border-white/[0.06] text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    <Hash
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? "text-red-400" : "text-zinc-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{room.name}</div>
                      {room.featuredGameTitle && (
                        <div className="text-[10px] text-zinc-400 truncate hidden lg:block">
                          {room.featuredGameTitle}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Live Chat Area */}
          <div className="flex-1 min-h-0 flex flex-col bg-[#08080c]">
            {/* Channel Header */}
            <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/35 flex items-center justify-center text-red-400 shrink-0">
                  <Hash className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                    {activeRoom.name}
                  </h2>
                  <p className="text-[11px] text-zinc-400 truncate">
                    Live goar.app player chat · Drop games &amp; challenge friends
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={sendingChat}
                onClick={() => {
                  void handleDropActiveGameToChat();
                }}
                className="h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-red-600 border border-white/12 text-xs font-bold text-zinc-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-red-400" />
                <span className="hidden sm:inline">Drop Active Game</span>
                <span className="sm:hidden">Drop Game</span>
              </button>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-6 py-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto py-10 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-red-400">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-base font-bold text-white">
                    Welcome to #{activeRoom.name}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Say hello, share your favorite game from the 100-title catalog, or drop a score challenge!
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = currentUser?.uid === m.authorUid;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-3 ${
                        isMine ? "flex-row-reverse" : ""
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                        style={{ backgroundColor: m.authorAccent || "#ef4444" }}
                      >
                        {m.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div
                        className={`max-w-[78%] sm:max-w-[68%] rounded-2xl px-3.5 py-2.5 border ${
                          isMine
                            ? "bg-red-600/20 border-red-500/40 text-white"
                            : "bg-white/[0.05] border-white/[0.09] text-zinc-100"
                        }`}
                      >
                        <div className="flex items-baseline gap-2 mb-0.5">
                          <span className="text-xs font-bold text-white">
                            {m.authorName}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            @{m.authorHandle} · {formatTimeAgo(m.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed break-words">
                          {m.text}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Bar */}
            <div className="shrink-0 p-3 sm:px-6 sm:py-3.5 border-t border-white/[0.08] bg-[#0b0b10]">
              {currentUser ? (
                <form onSubmit={handleSendChat} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    maxLength={200}
                    placeholder={`Message #${activeRoom.name}…`}
                    className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-white/[0.06] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!chatText.trim() || sendingChat}
                    className="h-11 px-4 sm:px-5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-45 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs sm:text-sm text-zinc-300">
                    Sign in with Google to chat with players in #{activeRoom.name}.
                  </span>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: GAME COMMENTS & COMMUNITY THREAD (Full-Screen Balanced)     */}
      {/* ================================================================= */}
      {section === "comments" && (
        <div className="flex-1 overflow-y-auto studio-scroll">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
            {/* Active Game Showcase Banner */}
            <div className="rounded-3xl border border-white/10 bg-[#111117] overflow-hidden">
              {coverUrl && (
                <div className="relative w-full aspect-[16/6] overflow-hidden bg-zinc-950">
                  <img
                    src={coverUrl}
                    alt={`${activeFeedGame.blueprint.title} cover`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111117] via-black/30 to-transparent" />
                </div>
              )}
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 -mt-8 relative z-10">
                <div className="flex items-center gap-3.5 min-w-0">
                  <GameIconBadge
                    blueprint={activeFeedGame.blueprint}
                    source={activeFeedGame.source}
                    size="lg"
                  />
                  <div className="min-w-0 pt-3 sm:pt-4">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white truncate">
                      {activeFeedGame.blueprint.title}
                    </h2>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {genreLabel} · @{activeFeedGame.authorHandle} · Record{" "}
                      <span className="font-mono text-amber-300">
                        {activeFeedGame.highScore.toLocaleString()}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleLike}
                    className={`h-10 px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      liked
                        ? "bg-red-600/20 border-red-500 text-red-200"
                        : "bg-white/[0.06] border-white/10 text-zinc-200 hover:bg-white/[0.12]"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? "fill-red-500 text-red-500" : ""}`} />
                    <span>{activeFeedGame.likesCount.toLocaleString()}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onForkRemix(activeFeedGame)}
                    className="h-10 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4 text-red-400" />
                    <span>Remix</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Comment Composer */}
            <div className="rounded-2xl border border-white/10 bg-[#111117] p-4 space-y-3">
              {currentUser ? (
                <form onSubmit={handlePostComment} className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    maxLength={240}
                    placeholder={`Leave a comment, tip, or high-score brag on ${activeFeedGame.blueprint.title}…`}
                    className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim() || submittingComment}
                    className="h-11 px-5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-45 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span>Post</span>
                  </button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm text-zinc-300">
                    Sign in with Google to comment, like, and join discussions on goar.app.
                  </span>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>

            {/* Comments Stream */}
            <div className="space-y-3">
              {activeFeedGame.isShowcase ? (
                gameMentionedMessages.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center space-y-2">
                    <MessageSquareText className="w-6 h-6 text-zinc-500 mx-auto" />
                    <p className="text-sm font-semibold text-zinc-200">
                      Start the conversation for {activeFeedGame.blueprint.title}
                    </p>
                    <p className="text-xs text-zinc-400">
                      Comments posted here also sync live into the goar.app Plaza chat!
                    </p>
                  </div>
                ) : (
                  gameMentionedMessages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#111117] p-4 flex items-start gap-3"
                    >
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: m.authorAccent || "#ef4444" }}
                      >
                        {m.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-white">{m.authorName}</span>
                          <span className="text-xs text-zinc-400">
                            @{m.authorHandle} · {formatTimeAgo(m.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-200 mt-1 leading-relaxed break-words">
                          {m.text.replace(`[${activeFeedGame.blueprint.title}] `, "")}
                        </p>
                      </div>
                    </div>
                  ))
                )
              ) : comments.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center space-y-2">
                  <MessageSquareText className="w-6 h-6 text-zinc-500 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-200">
                    No comments yet on {activeFeedGame.blueprint.title}
                  </p>
                  <p className="text-xs text-zinc-400">
                    Be the first player to drop feedback or a high-score tip!
                  </p>
                </div>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#111117] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: c.authorAvatarColor || "#ef4444" }}
                      >
                        {c.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-white">{c.authorName}</span>
                          <span className="text-xs text-zinc-400">
                            @{c.authorHandle} · {formatTimeAgo(c.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-200 mt-1 leading-relaxed break-words">
                          {c.text}
                        </p>
                      </div>
                    </div>
                    {currentUser && currentUser.uid === c.authorUid && (
                      <button
                        type="button"
                        onClick={() => {
                          void deleteCommentFromPublishedGame(activeFeedGame.id, c.id);
                        }}
                        aria-label="Delete comment"
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: SHARE, DIRECT INVITES & PUBLISH (Full-Screen Balanced)      */}
      {/* ================================================================= */}
      {section === "share" && (
        <div className="flex-1 overflow-y-auto studio-scroll">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column: Share Active Game, Publish Cloud & Standalone Export */}
            <div className="space-y-5">
              {/* Active Game Preview */}
              <div className="rounded-3xl border border-white/10 bg-[#111117] overflow-hidden">
                {coverUrl && (
                  <div className="relative w-full aspect-[16/8] overflow-hidden bg-zinc-950">
                    <img
                      src={coverUrl}
                      alt={`${activeGame.blueprint.title} cover`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111117] via-transparent to-transparent" />
                  </div>
                )}
                <div className="p-4 flex items-center gap-3.5">
                  <GameIconBadge
                    blueprint={activeGame.blueprint}
                    source={activeGame.source}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                      {activeGame.blueprint.title}
                    </h3>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {activeGame.blueprint.tagline}
                    </p>
                  </div>
                </div>
              </div>

              {/* Instant Share Links */}
              <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400 inline-flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-red-400" />
                  Instant goar.app Share Links
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyLink();
                    }}
                    className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4 text-red-400" />
                        <span>Share Play Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyChallenge}
                    className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {copiedChallenge ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Challenge Copied</span>
                      </>
                    ) : (
                      <>
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <span>Score Challenge</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleDownloadStandalone();
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-200 hover:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-red-400" />
                  <span>Download Standalone {slug}.html</span>
                </button>
              </div>

              {/* Publish to goar.app Cloud Feed */}
              <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400 inline-flex items-center gap-1.5">
                  <CloudUpload className="w-3.5 h-3.5 text-red-400" />
                  Publish to goar.app Feed
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {VISIBILITY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = visibility === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVisibility(opt.id)}
                        className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-red-600/15 border-red-500 text-white"
                            : "bg-white/[0.03] border-white/10 text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1.5 ${
                            active ? "text-red-400" : "text-zinc-400"
                          }`}
                        />
                        <div className="text-xs font-bold">{opt.label}</div>
                        <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => {
                    void handlePublish();
                  }}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 disabled:opacity-50 text-xs sm:text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(239,68,68,0.32)] cursor-pointer"
                >
                  {publishedToast ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Published Live on goar.app!</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {isPublishing
                          ? "Publishing…"
                          : currentUser
                          ? "Publish to Cloud Feed"
                          : "Sign In & Publish"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Column: Incoming Game Invites & Direct Player Directory */}
            <div className="space-y-5">
              {/* Incoming Invites */}
              <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400 inline-flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-red-400" />
                    Incoming Invites ({incomingInvites.length})
                  </h3>
                </div>

                {incomingInvites.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-3">
                    No pending invites right now. When friends invite you to a game or room, they appear here live.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {incomingInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="p-3.5 rounded-2xl border border-red-500/35 bg-red-500/10 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {inv.fromName} (@{inv.fromHandle})
                          </div>
                          <div className="text-[11px] text-zinc-300 truncate mt-0.5">
                            Invited you to play{" "}
                            <strong className="text-red-300">
                              {inv.gameTitle || inv.roomName}
                            </strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              void handleAcceptInvite(inv);
                            }}
                            className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                          >
                            Join
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void respondToInvite(inv.id, "declined");
                            }}
                            aria-label="Decline invite"
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Invite goar.app Players */}
              <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-red-400" />
                  Invite Players to {activeGame.blueprint.title}
                </h3>

                {!currentUser ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center space-y-3">
                    <p className="text-xs text-zinc-300">
                      Sign in with Google to see goar.app players and send direct game invites.
                    </p>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In with Google
                    </button>
                  </div>
                ) : players.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-3">
                    Share your goar.app link with friends—once they sign in, they appear right here for 1-tap invites!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto studio-scroll">
                    {players.map((p) => {
                      const sent = Boolean(invitedUids[p.uid]);
                      return (
                        <div
                          key={p.uid}
                          className="p-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                              style={{ backgroundColor: p.avatarColor || "#ef4444" }}
                            >
                              {p.displayName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {p.displayName}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                @{p.handle}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={sent}
                            onClick={() => {
                              void handleSendInvite(p);
                            }}
                            className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                              sent
                                ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                                : "bg-red-600 hover:bg-red-500 text-white"
                            }`}
                          >
                            {sent ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Sent</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3 h-3" />
                                <span>Invite</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
