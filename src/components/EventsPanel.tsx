import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Crown,
  Gift,
  LogIn,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { CreatorProfile, SocialFeedGame } from "../studio/socialFeed";
import {
  OFFICIAL_EVENT_GUIDELINES,
  createMultiplayerEvent,
  evaluateEventCriteria,
  joinOrSubmitEventScore,
  subscribeEventEntries,
  type EventEntry,
  type EventFormat,
  type EventPrizeType,
  type MultiplayerEvent,
} from "../studio/multiplayerEvents";

interface EventsPanelProps {
  events: MultiplayerEvent[];
  activeEventId: string | null;
  allFeedGames: SocialFeedGame[];
  currentUser: CreatorProfile | null;
  onSignIn: () => void;
  onJoinAndPlayEvent: (event: MultiplayerEvent) => void;
  onNotice: (msg: string) => void;
}

const PRIZE_TYPE_LABELS: Record<EventPrizeType, string> = {
  trophy: "Trophy & Title",
  badge: "Champion Badge",
  spotlight: "Featured Spotlight",
  custom_reward: "Host Reward",
};

const FORMAT_LABELS: Record<EventFormat, string> = {
  high_score: "High Score",
  time_attack: "Time Attack",
  survival_wave: "Survival Wave",
};

function formatTimeRemaining(endsAtMs: number): string {
  const diff = endsAtMs - Date.now();
  if (diff <= 0) return "Ended";
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) {
    const mins = Math.max(1, Math.floor((diff % 3600000) / 60000));
    return `${hours}h ${mins}m left`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h left`;
}

export const EventsPanel: React.FC<EventsPanelProps> = ({
  events,
  activeEventId,
  allFeedGames,
  currentUser,
  onSignIn,
  onJoinAndPlayEvent,
  onNotice,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    activeEventId || events[0]?.id || ""
  );
  const [entries, setEntries] = useState<EventEntry[]>([]);
  const [showHostForm, setShowHostForm] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Host Event form state
  const [title, setTitle] = useState("");
  const [gameId, setGameId] = useState(allFeedGames[0]?.id || "flagship-golden-hour");
  const [prizeType, setPrizeType] = useState<EventPrizeType>("trophy");
  const [prizeSummary, setPrizeSummary] = useState("");
  const [format, setFormat] = useState<EventFormat>("high_score");
  const [durationHours, setDurationHours] = useState(48);
  const [maxPlayers, setMaxPlayers] = useState(100);
  const [rulesSummary, setRulesSummary] = useState(
    "Free-to-enter skill event. Highest verified single-run score wins 1st place. No exploits, bots, or macros allowed."
  );
  const [rulesAccepted, setRulesAccepted] = useState(false);

  const selectedEvent =
    events.find((e) => e.id === selectedEventId) || events[0] || null;

  useEffect(() => {
    if (!selectedEvent) {
      setEntries([]);
      return;
    }
    const unsub = subscribeEventEntries(selectedEvent.id, setEntries);
    return () => unsub();
  }, [selectedEvent]);

  const criteria = useMemo(
    () =>
      evaluateEventCriteria({
        isSignedIn: Boolean(currentUser),
        title,
        gameId,
        prizeSummary,
        rulesSummary,
        durationHours,
        maxPlayers,
        rulesAccepted,
      }),
    [
      currentUser,
      title,
      gameId,
      prizeSummary,
      rulesSummary,
      durationHours,
      maxPlayers,
      rulesAccepted,
    ]
  );

  const handleHostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignIn();
      return;
    }
    if (!criteria.allPassed || submitting) return;

    const chosenGame = allFeedGames.find((g) => g.id === gameId) || allFeedGames[0];
    setSubmitting(true);
    try {
      const created = await createMultiplayerEvent({
        title: title.trim(),
        gameId: chosenGame?.id || gameId,
        gameTitle: chosenGame?.blueprint.title || "goar.app Game",
        prizeSummary: prizeSummary.trim(),
        prizeType,
        format,
        rulesSummary: rulesSummary.trim(),
        durationHours,
        maxPlayers,
        rulesAccepted: true,
        host: currentUser,
      });
      setSelectedEventId(created.id);
      setShowHostForm(false);
      setTitle("");
      setPrizeSummary("");
      setRulesAccepted(false);
      onNotice(`Live Event "${created.title}" launched!`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not create event.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinAndPlay = async (evt: MultiplayerEvent) => {
    if (currentUser) {
      try {
        await joinOrSubmitEventScore({ event: evt, player: currentUser });
      } catch {
        // Still let them enter the event match cleanly
      }
    }
    onJoinAndPlayEvent(evt);
  };

  return (
    <div className="flex-1 overflow-y-auto studio-scroll">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
        {/* Top Action Strip: Live Tournaments + Guidelines + Host Event */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Multiplayer Events &amp; Prizes</span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              Compete in live skill tournaments or host your own event once all 5 fair-play criteria pass.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuidelines((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Rules &amp; Criteria</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHostForm((v) => !v)}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 shadow-[0_6px_20px_rgba(239,68,68,0.3)] cursor-pointer"
            >
              {showHostForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showHostForm ? "Close Host Form" : "Host Event"}</span>
            </button>
          </div>
        </div>

        {/* Official Fair-Play Rules & Guidelines Panel */}
        {showGuidelines && (
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                goar.app Official Event Rules &amp; Eligibility Criteria
              </h3>
              <button
                type="button"
                onClick={() => setShowGuidelines(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {OFFICIAL_EVENT_GUIDELINES.map((rule, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-2xl bg-black/35 border border-white/[0.08] flex items-start gap-2.5 text-xs text-zinc-200 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Host Your Own Multiplayer Event Form (Gated by 5/5 Criteria!) */}
        {showHostForm && (
          <form
            onSubmit={handleHostSubmit}
            className="rounded-3xl border border-red-500/35 bg-[#121118] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-red-400" />
                  Host a Multiplayer Event
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300">
                  Free-to-Enter Only ($0)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={64}
                    placeholder="e.g. Friday Midnight Drift Cup"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Select Verified Game *
                  </label>
                  <select
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#181820] border border-white/12 focus:border-red-500 text-sm text-white outline-none"
                  >
                    {allFeedGames.slice(0, 100).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.blueprint.title} ({(g.blueprint.engineMode || "3d").toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Prize Type
                  </label>
                  <select
                    value={prizeType}
                    onChange={(e) => setPrizeType(e.target.value as EventPrizeType)}
                    className="w-full h-10 px-3 rounded-xl bg-[#181820] border border-white/12 focus:border-red-500 text-sm text-white outline-none"
                  >
                    {(Object.keys(PRIZE_TYPE_LABELS) as EventPrizeType[]).map((k) => (
                      <option key={k} value={k}>
                        {PRIZE_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Scoring Format
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as EventFormat)}
                    className="w-full h-10 px-3 rounded-xl bg-[#181820] border border-white/12 focus:border-red-500 text-sm text-white outline-none"
                  >
                    {(Object.keys(FORMAT_LABELS) as EventFormat[]).map((k) => (
                      <option key={k} value={k}>
                        {FORMAT_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Prize Description *
                </label>
                <input
                  type="text"
                  value={prizeSummary}
                  onChange={(e) => setPrizeSummary(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Champion Crown Badge + Top-3 Spotlight on goar.app"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Duration (Hours: 0.25–720)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value) || 24)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Max Players (4–500)
                  </label>
                  <input
                    type="number"
                    min={4}
                    max={500}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value) || 100)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Event Rules &amp; Scoring Terms (Min 20 chars) *
                </label>
                <textarea
                  rows={3}
                  value={rulesSummary}
                  onChange={(e) => setRulesSummary(e.target.value)}
                  maxLength={400}
                  className="w-full p-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/[0.04] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rulesAccepted}
                  onChange={(e) => setRulesAccepted(e.target.checked)}
                  className="mt-0.5 accent-red-600 w-4 h-4 shrink-0"
                />
                <span className="text-xs text-zinc-200 leading-relaxed">
                  I agree to the <strong>goar.app Official Event Rules &amp; Anti-Cheat Charter</strong>. This event is free to enter (no paid buy-ins or wagering), uses a verified playable game, and I will honor the stated prize fairly.
                </span>
              </label>
            </div>

            {/* Live 5-Point Criteria Readiness Gate */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Eligibility Gate
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                      criteria.allPassed
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {criteria.passedCount}/5 Met
                  </span>
                </div>

                <div className="space-y-2">
                  {criteria.checks.map((c) => (
                    <div
                      key={c.id}
                      className={`p-2.5 rounded-xl border flex items-start gap-2 text-xs ${
                        c.passed
                          ? "bg-emerald-500/[0.07] border-emerald-500/25 text-zinc-100"
                          : "bg-white/[0.02] border-white/[0.08] text-zinc-400"
                      }`}
                    >
                      {c.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold leading-tight">{c.label}</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">{c.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {!currentUser ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In to Host Event
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!criteria.allPassed || submitting}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 disabled:opacity-40 text-xs sm:text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>
                    {submitting
                      ? "Launching Event…"
                      : criteria.allPassed
                      ? "Launch Multiplayer Event"
                      : "Meet All 5 Criteria to Launch"}
                  </span>
                </button>
              )}
            </div>
          </form>
        )}

        {/* Main 2-Column Live Events Grid & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6">
          {/* Left: Live Event Cards */}
          <div className="space-y-3.5">
            {events.map((evt) => {
              const isSelected = selectedEvent?.id === evt.id;
              const isActiveMatch = activeEventId === evt.id;
              const gameMatch = allFeedGames.find((g) => g.id === evt.gameId);
              const cover = gameMatch?.blueprint.decal?.artworkBannerUrl;

              return (
                <div
                  key={evt.id}
                  onClick={() => setSelectedEventId(evt.id)}
                  className={`rounded-3xl border overflow-hidden transition-all cursor-pointer ${
                    isSelected
                      ? "border-red-500/70 bg-[#151016] shadow-[0_0_28px_rgba(239,68,68,0.16)]"
                      : "border-white/10 bg-[#111117] hover:border-white/25"
                  }`}
                >
                  <div className="relative h-28 sm:h-32 overflow-hidden bg-zinc-950">
                    {cover && (
                      <img
                        src={cover}
                        alt={evt.gameTitle}
                        className="w-full h-full object-cover opacity-70"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111117] via-black/45 to-black/25" />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-[10px] font-extrabold uppercase tracking-wider text-white">
                        {evt.isOfficial ? "Official Event" : "Community Host"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-black/65 border border-white/15 backdrop-blur-md text-[10px] font-bold text-emerald-300">
                        Free · Verified
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-black/65 border border-white/15 backdrop-blur-md text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      {formatTimeRemaining(evt.endsAtMs)}
                    </div>
                    <div className="absolute bottom-3 left-4 right-4">
                      <h3 className="font-display text-lg font-extrabold text-white truncate">
                        {evt.title}
                      </h3>
                      <p className="text-xs text-zinc-300 truncate">
                        {evt.gameTitle} · Hosted by @{evt.hostHandle} · {FORMAT_LABELS[evt.format]}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-center gap-2.5 text-xs text-amber-200">
                      <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-semibold truncate">{evt.prizeSummary}</span>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">
                      {evt.rulesSummary}
                    </p>

                    <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-zinc-400 inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-red-400" />
                        Cap {evt.maxPlayers} · {PRIZE_TYPE_LABELS[evt.prizeType]}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleJoinAndPlay(evt);
                        }}
                        className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-[0_4px_16px_rgba(239,68,68,0.3)] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{isActiveMatch ? "Resume Match" : "Join & Play"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Live Multiplayer Leaderboard & Rules Details */}
          {selectedEvent && (
            <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 flex flex-col justify-between gap-5 h-fit">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400 inline-flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5" />
                      Live Event Standings
                    </span>
                    <h3 className="font-display text-lg font-extrabold text-white mt-0.5 truncate">
                      {selectedEvent.title}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-mono font-bold text-zinc-200 shrink-0">
                    {entries.length} Joined
                  </span>
                </div>

                {/* Rules Charter Box */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Rules &amp; Prize
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {selectedEvent.rulesSummary}
                  </p>
                  <p className="text-xs text-amber-300 font-semibold pt-1">
                    Prize: {selectedEvent.prizeSummary}
                  </p>
                </div>

                {/* Live Leaderboard List */}
                <div className="space-y-2">
                  {entries.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center space-y-2">
                      <Award className="w-6 h-6 text-amber-400 mx-auto" />
                      <p className="text-xs font-bold text-white">
                        Be #1 on the Live Event Leaderboard!
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Join this event and complete a run—your verified score posts here automatically.
                      </p>
                    </div>
                  ) : (
                    entries.slice(0, 12).map((entry, idx) => {
                      const isMe = currentUser?.uid === entry.uid;
                      return (
                        <div
                          key={entry.uid}
                          className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 ${
                            isMe
                              ? "bg-red-600/15 border-red-500/45"
                              : "bg-white/[0.03] border-white/[0.07]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-6 text-center font-mono text-xs font-black shrink-0 ${
                                idx === 0
                                  ? "text-amber-400"
                                  : idx === 1
                                  ? "text-zinc-200"
                                  : idx === 2
                                  ? "text-orange-400"
                                  : "text-zinc-500"
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                              style={{ backgroundColor: entry.avatarColor || "#ef4444" }}
                            >
                              {entry.displayName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {entry.displayName} {isMe ? "(You)" : ""}
                              </div>
                              <div className="text-[10px] text-zinc-400 truncate">
                                @{entry.handle} · {entry.runsCount}{" "}
                                {entry.runsCount === 1 ? "run" : "runs"}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums shrink-0">
                            {entry.bestScore.toLocaleString()}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  void handleJoinAndPlay(selectedEvent);
                }}
                className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(239,68,68,0.34)] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play {selectedEvent.gameTitle} Event Match</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
