import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Gamepad2,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Plus,
  Radio,
  Shield,
  Swords,
  Users,
  Zap,
} from "lucide-react";
import type { CreatorProfile, SocialFeedGame } from "../studio/socialFeed";
import {
  DIRECT_PVP_GAME_ID,
  type PvpMatch,
  type PvpMode,
  type PvpPlayerState,
} from "../studio/pvpEngine";

interface PvpLobbyPanelProps {
  currentUser: CreatorProfile | null;
  activeGameId: string;
  activeGameTitle: string;
  allGames: SocialFeedGame[];
  openMatches: PvpMatch[];
  activeMatch: PvpMatch | null;
  matchPlayers: PvpPlayerState[];
  pvpBusy: boolean;
  pvpError: string | null;
  onSignIn: () => void;
  onCreateMatch: (opts: {
    gameId: string;
    gameTitle: string;
    mode: PvpMode;
    maxPlayers: number;
    durationSec: number;
  }) => Promise<void>;
  onJoinMatch: (matchId: string) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onLeaveMatch: () => Promise<void>;
  onToggleReady: () => Promise<void>;
  onStartMatch: () => Promise<void>;
  onReturnToArena: () => void;
  onClearError: () => void;
}

const MODE_OPTIONS: Array<{
  id: PvpMode;
  label: string;
  desc: string;
  maxPlayers: number;
}> = [
  {
    id: "direct_arena",
    label: "3D Direct PvP",
    desc: "Fight live 3D rivals in GOAR Arena PvP",
    maxPlayers: 4,
  },
  {
    id: "duel_1v1",
    label: "1v1 Live Duel",
    desc: "Head-to-head real-time battle on any game",
    maxPlayers: 2,
  },
  {
    id: "arena_4p",
    label: "4P Battle",
    desc: "Up to 4 live rivals competing simultaneously",
    maxPlayers: 4,
  },
];

const DURATION_OPTIONS = [60, 90, 150];

export const PvpLobbyPanel: React.FC<PvpLobbyPanelProps> = ({
  currentUser,
  activeGameId,
  activeGameTitle,
  allGames,
  openMatches,
  activeMatch,
  matchPlayers,
  pvpBusy,
  pvpError,
  onSignIn,
  onCreateMatch,
  onJoinMatch,
  onJoinByCode,
  onLeaveMatch,
  onToggleReady,
  onStartMatch,
  onReturnToArena,
  onClearError,
}) => {
  const [mode, setMode] = useState<PvpMode>("direct_arena");
  const [selectedGameId, setSelectedGameId] = useState<string>(DIRECT_PVP_GAME_ID);
  const [durationSec, setDurationSec] = useState<number>(90);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const myPlayer = currentUser
    ? matchPlayers.find((p) => p.uid === currentUser.uid) || null
    : null;
  const isHost = Boolean(activeMatch && currentUser && activeMatch.hostUid === currentUser.uid);

  const handleModeSelect = (nextMode: PvpMode) => {
    setMode(nextMode);
    if (nextMode === "direct_arena") {
      setSelectedGameId(DIRECT_PVP_GAME_ID);
    } else if (selectedGameId === DIRECT_PVP_GAME_ID && activeGameId) {
      setSelectedGameId(activeGameId);
    }
  };

  const handleCreate = async () => {
    onClearError();
    const targetId = mode === "direct_arena" ? DIRECT_PVP_GAME_ID : selectedGameId || activeGameId;
    const found = allGames.find((g) => g.id === targetId);
    const title =
      found?.blueprint.title ||
      (targetId === DIRECT_PVP_GAME_ID ? "GOAR Arena PvP" : activeGameTitle);
    const maxP = mode === "duel_1v1" ? 2 : 4;
    await onCreateMatch({
      gameId: targetId,
      gameTitle: title,
      mode,
      maxPlayers: maxP,
      durationSec,
    });
  };

  const handleJoinCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    onClearError();
    await onJoinByCode(roomCodeInput.trim());
    setRoomCodeInput("");
  };

  const copyInviteLink = async (code: string) => {
    const url = `${window.location.origin}${window.location.pathname}?pvp=${encodeURIComponent(
      code
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Error Banner */}
      {pvpError && (
        <div className="px-4 py-3 rounded-2xl bg-red-500/15 border border-red-500/35 flex items-center justify-between gap-3 text-xs text-red-200">
          <span>{pvpError}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-red-300 hover:text-white font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ACTIVE PvP STAGING / LIVE ROOM */}
      {activeMatch && (
        <div className="rounded-3xl border border-red-500/40 bg-gradient-to-br from-[#191018] via-[#12121b] to-[#0d1220] p-5 sm:p-6 space-y-4 shadow-[0_18px_50px_rgba(239,68,68,0.16)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-red-600 text-white inline-flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.45)]">
                <Swords className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <Radio className="w-3 h-3 animate-pulse" />
                    {activeMatch.status === "playing" ? "Live Match" : "PvP Lobby"}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-zinc-300">
                    {activeMatch.mode === "direct_arena"
                      ? "3D Direct PvP"
                      : activeMatch.mode === "duel_1v1"
                      ? "1v1 Duel"
                      : "4P Battle"}
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5">
                  {activeMatch.gameTitle}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyInviteLink(activeMatch.roomCode)}
                className="h-10 px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 inline-flex items-center gap-2 text-xs font-mono font-extrabold text-white cursor-pointer transition-colors"
              >
                <span className="tracking-widest text-amber-300">{activeMatch.roomCode}</span>
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300 font-sans">Copied Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-300" />
                    <span className="font-sans">Invite</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={pvpBusy}
                onClick={() => void onLeaveMatch()}
                className="h-10 px-3 rounded-xl bg-white/[0.05] hover:bg-red-500/20 border border-white/10 text-xs font-bold text-zinc-300 hover:text-red-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Leave
              </button>
            </div>
          </div>

          {/* Connected Players Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Array.from({ length: activeMatch.maxPlayers }).map((_, idx) => {
              const p = matchPlayers[idx];
              if (!p) {
                return (
                  <div
                    key={`slot_${idx}`}
                    className="p-3.5 rounded-2xl border border-dashed border-white/12 bg-black/25 flex items-center justify-between text-xs text-zinc-500"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-zinc-600" />
                      Open Slot #{idx + 1} · Waiting for rival…
                    </span>
                    <span className="text-[10px] font-mono text-zinc-600">Share code</span>
                  </div>
                );
              }
              const isRoomHost = p.uid === activeMatch.hostUid;
              return (
                <div
                  key={p.uid}
                  className="p-3.5 rounded-2xl border border-white/12 bg-white/[0.04] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center text-xs font-black text-white shrink-0 shadow-md"
                      style={{ backgroundColor: p.avatarColor || "#ef4444" }}
                    >
                      {p.displayName.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          @{p.goarTag}
                        </span>
                        {isRoomHost && (
                          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {p.displayName} · {p.score.toLocaleString()} pts
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      p.ready
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                        : "bg-zinc-800 text-zinc-400 border border-white/10"
                    }`}
                  >
                    {p.ready ? "Ready" : "Not Ready"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Launch / Ready Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-red-400" />
                {activeMatch.durationSec}s match
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                {matchPlayers.length}/{activeMatch.maxPlayers} joined
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeMatch.status === "playing" ? (
                <button
                  type="button"
                  onClick={onReturnToArena}
                  className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-extrabold text-white inline-flex items-center gap-2 cursor-pointer shadow-[0_6px_24px_rgba(239,68,68,0.4)]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Jump Into Live Match
                </button>
              ) : (
                <>
                  {!isHost && myPlayer && (
                    <button
                      type="button"
                      disabled={pvpBusy}
                      onClick={() => void onToggleReady()}
                      className={`h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                        myPlayer.ready
                          ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-200"
                          : "bg-white/10 border-white/15 text-white hover:bg-white/15"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {myPlayer.ready ? "Ready!" : "Mark Ready"}
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      disabled={pvpBusy}
                      onClick={() => void onStartMatch()}
                      className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-extrabold text-white inline-flex items-center gap-2 cursor-pointer shadow-[0_6px_24px_rgba(239,68,68,0.42)]"
                    >
                      {pvpBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Swords className="w-4 h-4" />
                      )}
                      {matchPlayers.length >= 2
                        ? "Start Live PvP Match"
                        : "Launch Arena (Rivals Can Join)"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MAIN TWO-COLUMN LIVE PvP HUB */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Create Live PvP Match + Join by Code */}
        <div className="lg:col-span-5 space-y-4">
          {/* Quick Join by Room Code */}
          <form
            onSubmit={handleJoinCodeSubmit}
            className="rounded-3xl border border-white/[0.08] bg-[#111118] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Join PvP Room Code
              </h3>
              <span className="text-[11px] text-zinc-500">Real-time Firestore sync</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter 6-char code (e.g. K9X4M2)"
                maxLength={8}
                className="flex-1 h-10 px-3.5 rounded-xl bg-black/50 border border-white/12 text-xs font-mono font-bold tracking-widest text-white placeholder:text-zinc-500 placeholder:tracking-normal focus:outline-none focus:border-red-500/60"
              />
              {currentUser ? (
                <button
                  type="submit"
                  disabled={pvpBusy || roomCodeInput.trim().length < 4}
                  className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-xs font-bold text-white cursor-pointer transition-colors"
                >
                  Join
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="h-10 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )}
            </div>
          </form>

          {/* Create New Real-Time PvP Room */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#111118] p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/35 text-red-400 inline-flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-white">
                  Host Live PvP Match
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Real players battle head-to-head with live scores, HP & 3D rivals.
                </p>
              </div>
            </div>

            {/* Mode Picker */}
            <div className="grid grid-cols-3 gap-2">
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleModeSelect(opt.id)}
                    className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? "bg-red-600/20 border-red-500/60 text-white"
                        : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    <div className="text-[10px] text-zinc-400 mt-1 leading-snug">
                      Up to {opt.maxPlayers}P
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Game Selector (shown for 1v1 / 4P on ANY game; Direct Arena uses GOAR Arena PvP) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-red-400" />
                Arena / Game
              </label>
              {mode === "direct_arena" ? (
                <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-white flex items-center justify-between">
                  <span>GOAR Arena PvP (Live 3D Mech Combat)</span>
                  <span className="text-[10px] font-mono text-red-300">REAL-TIME 3D</span>
                </div>
              ) : (
                <select
                  value={selectedGameId}
                  onChange={(e) => setSelectedGameId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-black/50 border border-white/12 text-xs text-white focus:outline-none focus:border-red-500/60"
                >
                  {allGames.slice(0, 120).map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#111118]">
                      {g.blueprint.title} ({g.blueprint.category || g.blueprint.genre})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Match Duration */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-400">Match Clock</span>
              <div className="flex items-center gap-1.5">
                {DURATION_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSec(sec)}
                    className={`h-8 px-3 rounded-lg text-xs font-mono font-bold cursor-pointer border transition-colors ${
                      durationSec === sec
                        ? "bg-red-600 border-red-500 text-white"
                        : "bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {currentUser ? (
              <button
                type="button"
                disabled={pvpBusy}
                onClick={() => void handleCreate()}
                className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_28px_rgba(239,68,68,0.35)] transition-colors"
              >
                {pvpBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Swords className="w-4 h-4" />
                )}
                Create Live PvP Room as @{currentUser.goarTag}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign In with GoarTag to Play Live PvP
              </button>
            )}
          </div>
        </div>

        {/* Right: Open Live PvP Lobbies Browser */}
        <div className="lg:col-span-7 rounded-3xl border border-white/[0.08] bg-[#111118] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-white inline-flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                Open Live PvP Rooms
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Jump straight into a live match against real players right now.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-mono text-zinc-300">
              {openMatches.length} active
            </span>
          </div>

          {openMatches.length === 0 ? (
            <div className="flex-1 min-h-[220px] rounded-2xl border border-dashed border-white/10 bg-black/25 flex flex-col items-center justify-center text-center p-6 gap-2.5">
              <Shield className="w-9 h-9 text-zinc-600" />
              <div className="text-sm font-bold text-zinc-200">
                No open PvP rooms right now
              </div>
              <p className="text-xs text-zinc-400 max-w-sm">
                Host a live 3D Direct PvP Arena or 1v1 Duel on the left, then share your 6-char room code or invite link so friends drop straight into your match!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {openMatches.map((m) => {
                const isCurrent = activeMatch?.id === m.id;
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                      isCurrent
                        ? "bg-red-600/15 border-red-500/45"
                        : "bg-white/[0.03] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.08] font-mono text-[11px] font-bold text-amber-300">
                          {m.roomCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            m.status === "playing"
                              ? "bg-red-500/20 text-red-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {m.status === "playing" ? "In Progress" : "Open Lobby"}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {m.mode === "direct_arena"
                            ? "3D Direct PvP"
                            : m.mode === "duel_1v1"
                            ? "1v1 Duel"
                            : "4P Battle"}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white truncate">
                        {m.gameTitle}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Host <span className="text-zinc-200 font-mono">@{m.hostGoarTag}</span> ·{" "}
                        {m.durationSec}s · Max {m.maxPlayers}P
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isCurrent ? (
                        <button
                          type="button"
                          onClick={onReturnToArena}
                          className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                        >
                          In Room
                        </button>
                      ) : currentUser ? (
                        <button
                          type="button"
                          disabled={pvpBusy}
                          onClick={() => void onJoinMatch(m.id)}
                          className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          Join PvP
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onSignIn}
                          className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                        >
                          Sign In
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
