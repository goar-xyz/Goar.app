import React, { useEffect, useMemo, useState } from "react";
import {
  AtSign,
  Award,
  Check,
  CheckCircle2,
  Cloud,
  Gamepad2,
  Loader2,
  LogIn,
  LogOut,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import type { CreatorProfile } from "../studio/socialFeed";
import {
  checkGoarTagAvailability,
  claimGoarTag,
  normalizeGoarTag,
  validateGoarTagFormat,
  type CloudGameSave,
} from "../studio/goarTagCloud";

interface GoarTagModalProps {
  open: boolean;
  currentUser: CreatorProfile | null;
  cloudSaves: Record<string, CloudGameSave>;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onProfileUpdated: (profile: CreatorProfile) => void;
  onLaunchSavedGame: (gameId: string) => void;
}

const ACCENT_SWATCHES = [
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#38bdf8",
  "#8b5cf6",
  "#ec4899",
];

function formatRelative(ms: number): string {
  const sec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export const GoarTagModal: React.FC<GoarTagModalProps> = ({
  open,
  currentUser,
  cloudSaves,
  onClose,
  onSignIn,
  onSignOut,
  onProfileUpdated,
  onLaunchSavedGame,
}) => {
  const [tagInput, setTagInput] = useState(currentUser?.goarTag || "");
  const [displayNameInput, setDisplayNameInput] = useState(
    currentUser?.displayName || ""
  );
  const [accentInput, setAccentInput] = useState(
    currentUser?.avatarColor || "#ef4444"
  );
  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    checkedTag: string;
    available: boolean;
    reason?: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (open && currentUser) {
      setTagInput(currentUser.goarTag || currentUser.handle || "");
      setDisplayNameInput(currentUser.displayName || "");
      setAccentInput(currentUser.avatarColor || "#ef4444");
      setSaveError(null);
      setSaveSuccess(null);
    }
  }, [open, currentUser]);

  const formatCheck = useMemo(() => validateGoarTagFormat(tagInput), [tagInput]);

  // Debounced live Firestore uniqueness check against /goartags/{tagKey}
  useEffect(() => {
    if (!open || !currentUser) return;
    if (!formatCheck.valid) {
      setAvailability(null);
      setChecking(false);
      return;
    }
    const targetTag = formatCheck.normalized;
    let cancelled = false;
    setChecking(true);
    const timer = window.setTimeout(() => {
      void checkGoarTagAvailability(targetTag, currentUser.uid)
        .then((res) => {
          if (cancelled) return;
          setAvailability({
            checkedTag: res.normalized,
            available: res.available,
            reason: res.reason,
          });
        })
        .catch(() => {
          if (!cancelled) setAvailability(null);
        })
        .finally(() => {
          if (!cancelled) setChecking(false);
        });
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, currentUser, formatCheck]);

  const savedList = useMemo(
    () =>
      Object.values(cloudSaves).sort((a, b) => b.updatedAtMs - a.updatedAtMs),
    [cloudSaves]
  );

  const stats = useMemo(() => {
    let totalPlays = 0;
    let totalBestScore = 0;
    let totalAchievements = 0;
    for (const s of savedList) {
      totalPlays += s.playsCount;
      totalBestScore += s.bestScore;
      totalAchievements += s.achievements.length;
    }
    return {
      gamesCount: savedList.length,
      totalPlays,
      totalBestScore,
      totalAchievements,
    };
  }, [savedList]);

  if (!open) return null;

  const canClaim =
    Boolean(currentUser) &&
    formatCheck.valid &&
    !checking &&
    !saving &&
    (availability === null ||
      (availability.checkedTag === formatCheck.normalized && availability.available));

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !canClaim) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      const updated = await claimGoarTag({
        profile: currentUser,
        desiredTag: formatCheck.normalized,
        displayName: displayNameInput,
        avatarColor: accentInput,
      });
      onProfileUpdated(updated);
      setSaveSuccess(`GoarTag @${updated.goarTag} claimed and synced across all games!`);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not claim GoarTag right now."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="GoarTag Identity & Cloud Gameplay Vault"
      className="fixed inset-0 top-14 bottom-[74px] z-[45] bg-[#08080c] flex flex-col overflow-hidden"
    >
      {/* Top Passport Header */}
      <div className="shrink-0 border-b border-white/[0.08] bg-[#0b0b10]/95 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
              <AtSign className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                GoarTag &amp; Cloud Gameplay Vault
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                One unique @goartag identity &amp; Firebase cloud save across all 100+ games
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close GoarTag Passport"
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 inline-flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {!currentUser ? (
            <div className="max-w-lg mx-auto my-8 rounded-3xl border border-white/10 bg-[#111117] p-6 sm:p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff1e2d] to-[#b91038] flex items-center justify-center text-white mx-auto shadow-[0_0_28px_rgba(239,68,68,0.4)]">
                <AtSign className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Claim Your Unique GoarTag
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Sign in with Google via Firebase Auth to reserve your permanent{" "}
                  <strong className="text-white">@goartag</strong> and automatically save
                  your high scores, waves, unlocks, and game progress across every existing
                  and newly created game on goar.app.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1">
                  <AtSign className="w-4 h-4 text-red-400" />
                  <div className="text-xs font-bold text-white">Unique @GoarTag</div>
                  <div className="text-[11px] text-zinc-400">
                    Your callsign in every game, chat &amp; tournament.
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1">
                  <Cloud className="w-4 h-4 text-sky-400" />
                  <div className="text-xs font-bold text-white">Auto Cloud Saves</div>
                  <div className="text-[11px] text-zinc-400">
                    Scores, levels &amp; progress sync across devices.
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <div className="text-xs font-bold text-white">Verified Events</div>
                  <div className="text-[11px] text-zinc-400">
                    Compete for prizes &amp; host your own tournaments.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignIn}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(239,68,68,0.38)] cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google &amp; Claim GoarTag</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
              {/* Left Column: GoarTag Claim & Identity Card */}
              <form
                onSubmit={handleSaveIdentity}
                className="rounded-3xl border border-white/10 bg-[#111117] p-5 sm:p-6 space-y-5 h-fit"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black text-white shrink-0 shadow-lg"
                      style={{ backgroundColor: accentInput }}
                    >
                      {(displayNameInput || currentUser.displayName)
                        .slice(0, 1)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-lg font-extrabold text-white truncate">
                        @{normalizeGoarTag(tagInput) || currentUser.goarTag}
                      </div>
                      <div className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          {currentUser.goarTagClaimed
                            ? "Verified GoarTag Active"
                            : "Reserve Your Custom GoarTag"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* GoarTag Input */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Unique GoarTag
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-400 font-bold text-sm">
                      @
                    </span>
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => {
                        setTagInput(e.target.value.replace(/^@+/, ""));
                        setSaveSuccess(null);
                        setSaveError(null);
                      }}
                      maxLength={20}
                      placeholder="your_goartag"
                      className="w-full h-11 pl-8 pr-10 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm font-mono font-bold text-white placeholder:text-zinc-500 outline-none"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {checking ? (
                        <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />
                      ) : formatCheck.valid &&
                        availability?.checkedTag === formatCheck.normalized &&
                        availability.available ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : !formatCheck.valid ||
                        (availability && !availability.available) ? (
                        <XCircle className="w-4 h-4 text-red-400" />
                      ) : null}
                    </div>
                  </div>

                  {/* Live Validation & Availability Message */}
                  <div className="text-[11px] min-h-[16px]">
                    {!formatCheck.valid ? (
                      <span className="text-red-400">{formatCheck.error}</span>
                    ) : checking ? (
                      <span className="text-zinc-400">
                        Checking @{formatCheck.normalized} availability…
                      </span>
                    ) : availability?.checkedTag === formatCheck.normalized ? (
                      availability.available ? (
                        <span className="text-emerald-400 font-semibold">
                          @{formatCheck.normalized} is available and ready to claim!
                        </span>
                      ) : (
                        <span className="text-red-400">{availability.reason}</span>
                      )
                    ) : null}
                  </div>
                </div>

                {/* Display Name */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Player Name
                  </label>
                  <input
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    maxLength={48}
                    placeholder="Display name"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 focus:border-red-500 text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                </div>

                {/* Avatar Accent Swatch */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    GoarTag Badge Color
                  </label>
                  <div className="flex items-center gap-2.5">
                    {ACCENT_SWATCHES.map((hex) => {
                      const selected = accentInput.toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setAccentInput(hex)}
                          aria-label={`Select color ${hex}`}
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-transform cursor-pointer ${
                            selected
                              ? "ring-2 ring-white ring-offset-2 ring-offset-[#111117] scale-110"
                              : "opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: hex }}
                        >
                          {selected && <Check className="w-4 h-4 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {saveSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 font-semibold">
                    {saveSuccess}
                  </div>
                )}
                {saveError && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200">
                    {saveError}
                  </div>
                )}

                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={!canClaim}
                    className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff1e2d] to-[#e11d5c] hover:brightness-110 disabled:opacity-45 text-xs sm:text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(239,68,68,0.32)] cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Claiming GoarTag…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {currentUser.goarTagClaimed
                            ? "Update GoarTag & Sync"
                            : "Claim Unique GoarTag"}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      onClose();
                    }}
                    className="w-full h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </form>

              {/* Right Column: Cloud Gameplay Vault Across All Games */}
              <div className="space-y-5">
                {/* Summary Stat Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-[#111117] p-4">
                    <div className="text-[11px] text-zinc-400 font-semibold">Games Saved</div>
                    <div className="font-mono text-2xl font-extrabold text-white mt-1">
                      {stats.gamesCount}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111117] p-4">
                    <div className="text-[11px] text-zinc-400 font-semibold">Total Runs</div>
                    <div className="font-mono text-2xl font-extrabold text-red-400 mt-1">
                      {stats.totalPlays}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111117] p-4">
                    <div className="text-[11px] text-zinc-400 font-semibold">Total Best</div>
                    <div className="font-mono text-2xl font-extrabold text-amber-300 mt-1 truncate">
                      {stats.totalBestScore.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111117] p-4">
                    <div className="text-[11px] text-zinc-400 font-semibold">Achievements</div>
                    <div className="font-mono text-2xl font-extrabold text-emerald-400 mt-1">
                      {stats.totalAchievements}
                    </div>
                  </div>
                </div>

                {/* Per-Game Cloud Saves List */}
                <div className="rounded-3xl border border-white/10 bg-[#111117] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-300 inline-flex items-center gap-1.5">
                      <Cloud className="w-4 h-4 text-sky-400" />
                      Your Cloud Game Saves (@{currentUser.goarTag})
                    </h3>
                    <span className="text-[11px] text-emerald-400 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Auto-Sync Active
                    </span>
                  </div>

                  {savedList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center space-y-2">
                      <Gamepad2 className="w-7 h-7 text-red-400 mx-auto" />
                      <p className="text-sm font-bold text-white">
                        Ready to save your gameplay automatically!
                      </p>
                      <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                        Play any of the 100 flagship games or build your own—your best score,
                        waves, unlocks, and achievements automatically save here under{" "}
                        <strong className="text-white">@{currentUser.goarTag}</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {savedList.map((save) => {
                        const customKeys = Object.keys(save.saveData || {}).length;
                        return (
                          <div
                            key={save.gameId}
                            className="p-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] hover:border-white/20 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-display text-sm font-bold text-white truncate">
                                  {save.gameTitle}
                                </span>
                                <span className="text-[10px] text-zinc-500 shrink-0">
                                  {formatRelative(save.updatedAtMs)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-400 mt-1">
                                <span className="text-amber-300 font-bold">
                                  Best {save.bestScore.toLocaleString()}
                                </span>
                                <span>Wave {save.bestWave}</span>
                                <span>{save.playsCount} runs</span>
                                {save.achievements.length > 0 && (
                                  <span className="text-emerald-400 inline-flex items-center gap-1">
                                    <Award className="w-3 h-3" />
                                    {save.achievements.length}
                                  </span>
                                )}
                                {customKeys > 0 && (
                                  <span className="text-sky-300">
                                    {customKeys} saved states
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                onLaunchSavedGame(save.gameId);
                                onClose();
                              }}
                              className="h-9 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Resume</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
