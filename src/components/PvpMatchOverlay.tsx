import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Crown,
  LogOut,
  RotateCcw,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import type { PvpMatch, PvpPlayerState } from "../studio/pvpEngine";

interface PvpMatchOverlayProps {
  match: PvpMatch | null;
  players: PvpPlayerState[];
  myUid: string | null;
  drawerOpen: boolean;
  onOpenLobby: () => void;
  onSendEmote: (emote: string) => void;
  onRematch: () => void;
  onLeaveMatch: () => void;
}

const QUICK_EMOTES = ["🔥", "⚡", "💀", "GG"];

function formatClock(msLeft: number): string {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export const PvpMatchOverlay: React.FC<PvpMatchOverlayProps> = ({
  match,
  players,
  myUid,
  drawerOpen,
  onOpenLobby,
  onSendEmote,
  onRematch,
  onLeaveMatch,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!match || (match.status !== "playing" && match.status !== "countdown")) {
      return;
    }
    const id = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [match]);

  const sorted = useMemo(
    () =>
      [...players].sort(
        (a, b) => b.score - a.score || b.kills - a.kills || a.joinedAtMs - b.joinedAtMs
      ),
    [players]
  );

  if (!match) return null;

  const me = myUid ? players.find((p) => p.uid === myUid) || null : null;
  const topRival = sorted.find((p) => p.uid !== myUid) || null;
  const isHost = Boolean(myUid && match.hostUid === myUid);

  // 1. Waiting pill when user browses game canvas while lobby waits for rivals
  if (match.status === "waiting" && !drawerOpen) {
    return (
      <div className="fixed top-[62px] left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={onOpenLobby}
          className="px-4 py-1.5 rounded-full bg-[#12121c]/90 hover:bg-[#1a1a28] border border-red-500/45 shadow-lg backdrop-blur-xl inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5 text-red-400" />
          <span className="font-mono text-amber-300">{match.roomCode}</span>
          <span className="text-zinc-300">
            Waiting ({players.length}/{match.maxPlayers})
          </span>
          <span className="text-red-300 underline">Open Lobby</span>
        </button>
      </div>
    );
  }

  // 2. Synchronized 3-2-1-FIGHT Countdown
  const msUntilStart = match.startedAtMs - nowMs;
  if (match.status === "playing" && msUntilStart > 0 && !drawerOpen) {
    const countNum = Math.ceil(msUntilStart / 1000);
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-center bg-black/45 backdrop-blur-[2px]">
        <div className="px-4 py-1 rounded-full bg-red-600/30 border border-red-500/50 text-xs font-mono font-bold text-red-200 uppercase tracking-widest mb-3">
          LIVE PvP · ROOM {match.roomCode}
        </div>
        <div className="font-display text-7xl sm:text-8xl font-black text-white drop-shadow-[0_0_32px_rgba(239,68,68,0.85)] animate-pulse">
          {countNum > 0 ? countNum : "GO!"}
        </div>
        <div className="mt-3 text-sm font-bold text-zinc-200">
          {me ? `@${me.goarTag}` : "You"}{" "}
          <span className="text-red-400 mx-1.5">VS</span>{" "}
          {topRival ? `@${topRival.goarTag}` : "Arena Rivals"}
        </div>
      </div>
    );
  }

  // 3. Live Head-to-Head VS Battle Bar during active gameplay
  if (match.status === "playing" && !drawerOpen) {
    const msLeft = Math.max(0, match.endsAtMs - nowMs);
    const delta = me && topRival ? me.score - topRival.score : 0;

    return (
      <div className="fixed top-[60px] left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1.5">
        <div className="pointer-events-auto w-full sm:w-[520px] max-w-full rounded-2xl border border-white/15 bg-[#0a0b12]/85 backdrop-blur-xl px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex items-center justify-between gap-2">
          {/* Local Player */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[10px] font-black text-white shrink-0"
              style={{ backgroundColor: me?.avatarColor || "#ef4444" }}
            >
              {(me?.displayName || "Y").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-white truncate">
                @{me?.goarTag || "you"}
              </div>
              <div className="text-xs font-mono font-extrabold text-emerald-300 tabular-nums">
                {(me?.score || 0).toLocaleString()}
                {match.mode === "direct_arena" && (
                  <span className="text-[10px] text-zinc-400 ml-1">
                    · {me?.kills || 0} KO
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Synced Clock + Lead/Trail Pill */}
          <div className="flex flex-col items-center shrink-0 px-2">
            <div className="inline-flex items-center gap-1 text-xs font-mono font-black text-white tabular-nums">
              <Clock className="w-3 h-3 text-red-400" />
              {formatClock(msLeft)}
            </div>
            {topRival ? (
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                  delta >= 0
                    ? "text-emerald-300 bg-emerald-500/15"
                    : "text-red-300 bg-red-500/15"
                }`}
              >
                {delta >= 0 ? `+${delta}` : delta}
              </span>
            ) : (
              <span className="text-[10px] font-mono text-amber-300">
                {match.roomCode}
              </span>
            )}
          </div>

          {/* Top Live Rival */}
          <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
            {topRival ? (
              <>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-bold text-zinc-200 truncate">
                    @{topRival.goarTag}
                    {topRival.emote && (
                      <span className="ml-1">{topRival.emote}</span>
                    )}
                  </div>
                  <div className="text-xs font-mono font-extrabold text-red-300 tabular-nums">
                    {topRival.score.toLocaleString()}
                    {match.mode === "direct_arena" && (
                      <span className="text-[10px] text-zinc-400 ml-1">
                        · {topRival.kills} KO
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[10px] font-black text-white shrink-0"
                  style={{ backgroundColor: topRival.avatarColor || "#38bdf8" }}
                >
                  {topRival.displayName.slice(0, 1).toUpperCase()}
                </span>
              </>
            ) : (
              <span className="text-[11px] text-zinc-400 inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                Open ({players.length}/{match.maxPlayers})
              </span>
            )}
          </div>
        </div>

        {/* Compact Quick Taunt Strip */}
        <div className="pointer-events-auto flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 border border-white/10 backdrop-blur-md">
          {QUICK_EMOTES.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => onSendEmote(em)}
              className="px-2 py-0.5 rounded-full text-[11px] font-bold text-zinc-200 hover:bg-white/15 cursor-pointer transition-colors"
            >
              {em}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 4. Live PvP Match Complete / Victory Modal
  if (match.status === "finished" && !drawerOpen) {
    const winner = sorted[0] || null;
    const iWon = Boolean(
      myUid && (match.winnerUid === myUid || (!match.winnerUid && winner?.uid === myUid))
    );

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101119] p-6 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <div
              className={`w-14 h-14 mx-auto rounded-2xl inline-flex items-center justify-center ${
                iWon
                  ? "bg-amber-500/20 border border-amber-400/50 text-amber-300"
                  : "bg-red-500/20 border border-red-500/40 text-red-300"
              }`}
            >
              {iWon ? <Crown className="w-7 h-7" /> : <Trophy className="w-7 h-7" />}
            </div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
              LIVE PvP COMPLETE · {match.gameTitle}
            </div>
            <h2 className="font-display text-3xl font-black text-white">
              {iWon ? "VICTORY!" : "MATCH COMPLETE"}
            </h2>
            {winner && (
              <p className="text-xs text-zinc-300">
                Winner:{" "}
                <strong className="font-mono text-amber-300">
                  @{match.winnerGoarTag || winner.goarTag}
                </strong>{" "}
                with {(match.winnerScore || winner.score).toLocaleString()} pts
              </p>
            )}
          </div>

          {/* Final Standings */}
          <div className="space-y-2">
            {sorted.map((p, idx) => (
              <div
                key={p.uid}
                className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between ${
                  idx === 0
                    ? "bg-amber-500/12 border-amber-400/40"
                    : "bg-white/[0.03] border-white/[0.08]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-xs font-mono font-black text-zinc-400">
                    #{idx + 1}
                  </span>
                  <span
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[10px] font-black text-white shrink-0"
                    style={{ backgroundColor: p.avatarColor || "#ef4444" }}
                  >
                    {p.displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-white truncate">
                      @{p.goarTag}
                      {p.uid === myUid && (
                        <span className="ml-1.5 text-[10px] text-emerald-300">(You)</span>
                      )}
                    </div>
                    {match.mode === "direct_arena" && (
                      <div className="text-[10px] text-zinc-400">
                        {p.kills} KOs · {p.deaths} Deaths
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-sm font-mono font-extrabold text-white tabular-nums">
                  {p.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {isHost && (
              <button
                type="button"
                onClick={onRematch}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Rematch
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveMatch}
              className={`${
                isHost ? "px-4" : "flex-1"
              } h-11 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer`}
            >
              <LogOut className="w-4 h-4" />
              Exit PvP
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
