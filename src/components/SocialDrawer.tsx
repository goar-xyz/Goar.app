import React, { useEffect, useState } from "react";
import {
  Check,
  Heart,
  LogIn,
  LogOut,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import {
  addCommentToPublishedGame,
  deleteCommentFromPublishedGame,
  subscribeGameComments,
  type CreatorProfile,
  type SocialComment,
  type SocialFeedGame,
} from "../studio/socialFeed";
import { GENRE_META } from "../games3d";
import { resolveGameArtwork } from "../studio/showcaseArt";
import { GameIconBadge } from "./GameIconBadge";

interface SocialDrawerProps {
  open: boolean;
  activeFeedGame: SocialFeedGame;
  allFeedGames: SocialFeedGame[];
  currentUser: CreatorProfile | null;
  liked: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleLike: () => void;
  onSelectFeedGame: (game: SocialFeedGame) => void;
  onForkRemix: (game: SocialFeedGame) => void;
  onPublishLocalGame: () => void;
  canPublishActiveLocal: boolean;
  isPublishing: boolean;
  onSwitchHub?: (tab: "library" | "social" | "publish") => void;
}

export const SocialDrawer: React.FC<SocialDrawerProps> = ({
  open,
  activeFeedGame,
  allFeedGames,
  currentUser,
  liked,
  onClose,
  onSignIn,
  onSignOut,
  onToggleLike,
  onSelectFeedGame,
  onForkRemix,
  onPublishLocalGame,
  canPublishActiveLocal,
  isPublishing,
  onSwitchHub,
}) => {
  const [tab, setTab] = useState<"comments" | "discover" | "creator">("comments");
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!open) return;
    const unsub = subscribeGameComments(activeFeedGame.id, setComments);
    return () => unsub();
  }, [open, activeFeedGame.id]);

  if (!open) return null;

  const creatorGames = allFeedGames.filter(
    (g) => g.authorHandle === activeFeedGame.authorHandle
  );

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !commentText.trim() || submittingComment) return;
    if (activeFeedGame.isShowcase) return;
    setSubmittingComment(true);
    try {
      await addCommentToPublishedGame({
        gameId: activeFeedGame.id,
        creator: currentUser,
        text: commentText.trim(),
      });
      setCommentText("");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?game=${encodeURIComponent(
      activeFeedGame.id
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const genreLabel =
    GENRE_META[activeFeedGame.blueprint.genre]?.label ||
    activeFeedGame.blueprint.genre;

  return (
    <div
      className="fixed inset-0 top-[52px] bottom-[74px] z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: "rgba(7, 7, 10, 0.86)" }}
    >
      <div
        className="w-full max-w-4xl max-h-full flex flex-col rounded-3xl border border-white/12 shadow-2xl overflow-hidden"
        style={{ backgroundColor: "#111116" }}
      >
        {/* Hub Sub-Switcher */}
        {onSwitchHub && (
          <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 bg-[#0b0b0f]">
            {(
              [
                { id: "library", label: "My Games" },
                { id: "social", label: "Community" },
                { id: "publish", label: "SDK, MCP & Library" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSwitchHub(t.id)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  t.id === "social"
                    ? "bg-red-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-white border border-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Header: Active Game + Creator Account Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <GameIconBadge
              blueprint={activeFeedGame.blueprint}
              gameId={activeFeedGame.id}
              source={activeFeedGame.source}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-bold text-white truncate">
                  {activeFeedGame.blueprint.title}
                </h2>
                <span className="text-xs text-zinc-400 whitespace-nowrap">
                  by @{activeFeedGame.authorHandle} · {genreLabel}
                </span>
              </div>
              {activeFeedGame.remixedFromTitle && (
                <p className="text-xs text-red-400 mt-0.5 truncate">
                  Remixed from {activeFeedGame.remixedFromTitle} by @
                  {activeFeedGame.remixedFromAuthor || "creator"}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-300 hidden sm:inline">
                  <UserCheck className="w-3.5 h-3.5 inline mr-1 text-red-400" />
                  @{currentUser.handle}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close community drawer"
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-Toolbar: Social Actions & Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-white/10 bg-[#0c0c10]">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-white/10">
            <button
              type="button"
              onClick={() => setTab("comments")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === "comments"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Comments ({activeFeedGame.isShowcase ? 0 : comments.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("discover")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === "discover"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Feed ({allFeedGames.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("creator")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === "creator"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              @{activeFeedGame.authorHandle} ({creatorGames.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canPublishActiveLocal && (
              <button
                type="button"
                disabled={isPublishing}
                onClick={onPublishLocalGame}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isPublishing ? "Publishing…" : "Publish to Feed"}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLike}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                liked
                  ? "text-red-200 bg-red-600/25 border-red-500"
                  : "text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border-white/10"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? "fill-red-500 text-red-500" : ""}`} />
              {activeFeedGame.likesCount.toLocaleString()}
            </button>

            <button
              type="button"
              onClick={() => onForkRemix(activeFeedGame)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 rounded-xl transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Remix
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-xl transition-colors cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-red-400" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </>
              )}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6">
          {tab === "comments" && (
            <div className="space-y-5">
              {/* Game Stats & Champion Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10 text-xs text-zinc-300 font-mono tabular-nums">
                <div className="flex items-center gap-3">
                  <span>{activeFeedGame.playsCount.toLocaleString()} Plays</span>
                  <span className="text-zinc-600">·</span>
                  <span>{activeFeedGame.likesCount.toLocaleString()} Likes</span>
                  <span className="text-zinc-600">·</span>
                  <span>{activeFeedGame.remixesCount.toLocaleString()} Remixes</span>
                </div>
                <div className="flex items-center gap-1.5 text-red-400">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    Record: {activeFeedGame.highScore.toLocaleString()}
                    {activeFeedGame.highScoreHolder
                      ? ` by ${activeFeedGame.highScoreHolder}`
                      : ""}
                  </span>
                </div>
              </div>

              {activeFeedGame.isShowcase ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-sm text-zinc-300">
                    This is an official Player One showcase game. Fork or remix it and publish your creation to the global feed to start a community thread!
                  </p>
                  <button
                    type="button"
                    onClick={() => onForkRemix(activeFeedGame)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Fork & Publish Your Remix
                  </button>
                </div>
              ) : (
                <>
                  {/* Comment Composer */}
                  {currentUser ? (
                    <form onSubmit={handlePostComment} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        maxLength={280}
                        placeholder="Drop feedback, high-score tips, or remix ideas…"
                        className="flex-1 bg-zinc-900 border border-white/12 focus:border-red-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!commentText.trim() || submittingComment}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Post
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl border border-white/10 bg-zinc-900/60">
                      <span className="text-xs text-zinc-300">
                        Sign in with Google to comment, like, and publish 3D games to the community feed.
                      </span>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Sign In
                      </button>
                    </div>
                  )}

                  {/* Comment List */}
                  <div className="divide-y divide-white/8">
                    {comments.length === 0 ? (
                      <div className="py-8 text-center text-xs text-zinc-400">
                        <MessageSquare className="w-5 h-5 mx-auto mb-2 text-zinc-500" />
                        No comments yet. Be the first to review {activeFeedGame.blueprint.title}!
                      </div>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="py-3.5 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5 bg-red-600"
                            >
                              {c.authorName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span className="text-xs font-semibold text-white">
                                  {c.authorName}
                                </span>
                                <span className="text-[11px] text-zinc-400">
                                  @{c.authorHandle}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-200 mt-1 break-words leading-relaxed">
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
                              className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "discover" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {allFeedGames.map((g, index) => {
                const isCurrent = g.id === activeFeedGame.id;
                const gLabel = GENRE_META[g.blueprint.genre]?.label || g.blueprint.genre;
                const art = resolveGameArtwork(g.blueprint, g.id);
                return (
                  <div
                    key={g.id}
                    className={`overflow-hidden rounded-2xl border transition-colors flex flex-col justify-between ${
                      isCurrent
                        ? "border-red-500/70 bg-red-500/10"
                        : "border-white/10 bg-zinc-900/60 hover:border-white/25"
                    }`}
                  >
                    <div className="relative h-28 w-full overflow-hidden bg-zinc-950">
                      <img
                        src={art.bannerUrl}
                        alt={`${g.blueprint.title} cover artwork`}
                        className="w-full h-full object-cover object-center"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/35 to-transparent"
                      />
                    </div>
                    <div className="p-4 pt-2 flex flex-col justify-between flex-1">
                    <div className="flex items-start gap-3.5">
                      <GameIconBadge
                        blueprint={g.blueprint}
                        gameId={g.id}
                        source={g.source}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                          <span className="truncate">
                            #{index + 1} · {gLabel} · @{g.authorHandle}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {g.likesCount}♥ · {g.playsCount}▶
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-white mt-0.5 truncate">
                          {g.blueprint.title}
                        </h3>
                        <p className="text-xs text-zinc-300 mt-1 line-clamp-2">
                          {g.blueprint.tagline}
                        </p>
                        {g.remixedFromTitle && (
                          <p className="text-[11px] text-red-400 mt-1">
                            Remixed from {g.remixedFromTitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/8 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                        Record {g.highScore.toLocaleString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onForkRemix(g)}
                          className="px-2.5 py-1 text-xs font-medium text-zinc-200 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl transition-colors cursor-pointer"
                        >
                          Remix
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectFeedGame(g);
                            onClose();
                          }}
                          className="px-3 py-1 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
                        >
                          {isCurrent ? "Playing" : "Jump In"}
                        </button>
                      </div>
                    </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "creator" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 bg-red-600"
                >
                  {activeFeedGame.authorName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    {activeFeedGame.authorName}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    @{activeFeedGame.authorHandle} · {creatorGames.length} Published 3D{" "}
                    {creatorGames.length === 1 ? "Game" : "Games"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {creatorGames.map((g) => (
                  <div
                    key={g.id}
                    className="p-4 rounded-2xl border border-white/10 bg-zinc-900/60 flex flex-col justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <GameIconBadge
                        blueprint={g.blueprint}
                        gameId={g.id}
                        source={g.source}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-display text-sm font-bold text-white truncate">
                          {g.blueprint.title}
                        </h4>
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                          {g.blueprint.tagline}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-zinc-400">
                        {g.likesCount} Likes · Best {g.highScore.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectFeedGame(g);
                          onClose();
                        }}
                        className="px-3 py-1 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
                      >
                        Play
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
