import React from "react";
import {
  DEFAULT_STUDIO_TUNING,
  type LightingPresetId,
  type StudioRuleBlocks,
  type StudioTuningState,
  type WeatherMode,
} from "../engine3d/types";

interface StudioInspectorProps {
  open: boolean;
  tuning: StudioTuningState;
  bloomSupported: boolean;
  isTweaking: boolean;
  hasGeminiKey: boolean;
  onChange: (next: StudioTuningState) => void;
  onReset: () => void;
  onBakeWithAi: (instruction: string) => void;
  onClose: () => void;
}

const LIGHTING_OPTIONS: Array<{ id: LightingPresetId | null; label: string; dot: string }> = [
  { id: null, label: "Game Default", dot: "#fafafa" },
  { id: "golden-dusk", label: "Golden Dusk", dot: "#f59e0b" },
  { id: "emerald-ruins", label: "Emerald Ruins", dot: "#34d399" },
  { id: "deep-orbital", label: "Deep Orbital", dot: "#38bdf8" },
  { id: "alpine-twilight", label: "Alpine Twilight", dot: "#fb7185" },
];

const WEATHER_OPTIONS: Array<{ id: WeatherMode | null; label: string; dot: string }> = [
  { id: null, label: "Default", dot: "#9ca3af" },
  { id: "clear", label: "Clear", dot: "#fef08a" },
  { id: "rain", label: "Rain Squall", dot: "#38bdf8" },
  { id: "fireflies", label: "Fireflies", dot: "#facc15" },
  { id: "mist", label: "Coastal Mist", dot: "#cbd5e1" },
];

const DAY_CYCLE_OPTIONS: Array<{ speed: number; label: string }> = [
  { speed: 0, label: "Static" },
  { speed: 0.25, label: "Live" },
  { speed: 0.9, label: "Fast" },
  { speed: 2.2, label: "Timelapse" },
];

const RULE_BLOCK_META: Array<{
  key: keyof StudioRuleBlocks;
  title: string;
  trigger: string;
  action: string;
}> = [
  {
    key: "comboShield",
    title: "Combo Shield",
    trigger: "WHEN Combo >= 5x",
    action: "DO Absorb Next Hit",
  },
  {
    key: "slowMoImpact",
    title: "Hit-Stop Impact",
    trigger: "WHEN Heavy Impact",
    action: "DO Micro Freeze Frame",
  },
  {
    key: "doubleScore",
    title: "Double Score",
    trigger: "WHEN Points Scored",
    action: "DO Multiply x2",
  },
  {
    key: "extraLives",
    title: "Vanguard Armor",
    trigger: "WHEN Run Starts",
    action: "DO Grant +2 Lives",
  },
  {
    key: "turboSpeed",
    title: "Turbo Overdrive",
    trigger: "ALWAYS",
    action: "DO Boost Speed 1.25x",
  },
];

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  open,
  tuning,
  bloomSupported,
  isTweaking,
  hasGeminiKey,
  onChange,
  onReset,
  onBakeWithAi,
  onClose,
}) => {
  if (!open) return null;

  const updateField = <K extends keyof StudioTuningState>(key: K, val: StudioTuningState[K]) => {
    onChange({ ...tuning, [key]: val });
  };

  const toggleRule = (key: keyof StudioRuleBlocks) => {
    onChange({
      ...tuning,
      rules: {
        ...tuning.rules,
        [key]: !tuning.rules[key],
      },
    });
  };

  const handleBakeClick = () => {
    const activeRules = RULE_BLOCK_META.filter((r) => tuning.rules[r.key]).map(
      (r) => `${r.title} (${r.trigger} -> ${r.action})`
    );
    const parts = [
      `Apply these live Player One No-Code Studio settings permanently into the 3D game:`,
      `- Target gameplay pace multiplier: ${tuning.timeScale.toFixed(2)}x`,
      `- Target camera FOV: ${Math.round(tuning.fov)} degrees`,
      tuning.lightingOverride ? `- Lighting preset: ${tuning.lightingOverride}` : "",
      tuning.weatherOverride
        ? `- Dynamic Weather via ctx.studio.worldCraft.createAtmosphereController: ${tuning.weatherOverride}`
        : "",
      tuning.dayCycleSpeed > 0
        ? `- Autonomous Day/Night Sky Cycle speed: ${tuning.dayCycleSpeed.toFixed(2)}`
        : "",
      activeRules.length > 0
        ? `- Active Visual Rule Blocks: ${activeRules.join("; ")}`
        : "- Keep standard arcade rules",
      `Enhance visual polish using world-taste framing and crisp tactile particles.`,
    ].filter(Boolean);
    onBakeWithAi(parts.join("\n"));
  };

  const isModified =
    JSON.stringify(tuning) !== JSON.stringify(DEFAULT_STUDIO_TUNING);

  return (
    <div className="fixed inset-x-0 bottom-[74px] z-40 flex justify-center px-2.5 sm:inset-x-auto sm:right-4 sm:bottom-20 sm:w-[390px] sm:px-0">
      <div
        className="w-full max-w-[440px] max-h-[72vh] flex flex-col rounded-2xl border border-[#2d2d34] shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        style={{ background: "rgba(11, 11, 14, 0.96)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#232329]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#ef4444]/15 border border-[#ef4444]/40 text-[#ef4444]">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            </span>
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-white">
                No-Code Live Studio
              </h3>
              <p className="text-[11px] text-[#9ca3af]">
                Instant physics, atmosphere & rule blocks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isModified && (
              <button
                type="button"
                onClick={onReset}
                className="px-2.5 py-1 rounded-lg bg-[#1c1c22] border border-[#2e2e36] text-[11px] font-semibold text-[#d4d4d8] hover:text-white hover:border-[#4b4b55] transition"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="w-8 h-8 rounded-lg bg-[#18181d] border border-[#2a2a32] text-[#a1a1aa] hover:text-white flex items-center justify-center transition"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 py-3.5 space-y-4">
          {/* Sliders */}
          <div className="space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af]">
              Real-Time World & Camera
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <SliderRow
                label="Game Speed"
                valueText={`${tuning.timeScale.toFixed(2)}x`}
                min={0.5}
                max={1.8}
                step={0.05}
                value={tuning.timeScale}
                onChange={(v) => updateField("timeScale", v)}
              />
              <SliderRow
                label="Camera FOV"
                valueText={`${Math.round(tuning.fov)}°`}
                min={48}
                max={82}
                step={1}
                value={tuning.fov}
                onChange={(v) => updateField("fov", v)}
              />
              <SliderRow
                label="Exposure"
                valueText={tuning.exposure.toFixed(2)}
                min={0.75}
                max={1.5}
                step={0.05}
                value={tuning.exposure}
                onChange={(v) => updateField("exposure", v)}
              />
              <SliderRow
                label="Atmospheric Fog"
                valueText={`${Math.round(tuning.fogMultiplier * 100)}%`}
                min={0.2}
                max={2.0}
                step={0.1}
                value={tuning.fogMultiplier}
                onChange={(v) => updateField("fogMultiplier", v)}
              />
              {bloomSupported && (
                <SliderRow
                  label="HDR Bloom"
                  valueText={tuning.bloomStrength.toFixed(2)}
                  min={0}
                  max={1.1}
                  step={0.05}
                  value={tuning.bloomStrength}
                  onChange={(v) => updateField("bloomStrength", v)}
                />
              )}
            </div>
          </div>

          {/* Lighting Mood Override */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af]">
              World-Taste Lighting Mood
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {LIGHTING_OPTIONS.map((opt) => {
                const active = tuning.lightingOverride === opt.id;
                return (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => updateField("lightingOverride", opt.id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold transition ${
                      active
                        ? "bg-[#ef4444]/15 border-[#ef4444] text-white"
                        : "bg-[#151519] border-[#26262e] text-[#cbd5e1] hover:border-[#3e3e49]"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.dot }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* StarKnightt Dynamic Weather & Day/Night Sky Cycle */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af]">
                World-Craft Weather &amp; Day/Night
              </span>
              <span className="text-[10px] font-mono text-[#ef4444]">LIVE</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_OPTIONS.map((opt) => {
                const active = tuning.weatherOverride === opt.id;
                return (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => updateField("weatherOverride", opt.id)}
                    className={`flex items-center gap-1.5 px-2 py-2 rounded-xl border text-left text-[11px] font-semibold transition ${
                      active
                        ? "bg-[#ef4444]/15 border-[#ef4444] text-white"
                        : "bg-[#151519] border-[#26262e] text-[#cbd5e1] hover:border-[#3e3e49]"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: opt.dot }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {DAY_CYCLE_OPTIONS.map((opt) => {
                const active = Math.abs(tuning.dayCycleSpeed - opt.speed) < 0.05;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => updateField("dayCycleSpeed", opt.speed)}
                    className={`px-2 py-1.5 rounded-lg border text-center text-[11px] font-semibold transition ${
                      active
                        ? "bg-[#ef4444]/20 border-[#ef4444] text-white"
                        : "bg-[#141418] border-[#26262e] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* GDevelop-Style Visual Rule Blocks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ca3af]">
                Visual Rule Blocks (No-Code)
              </span>
              <span className="text-[10px] font-mono text-[#ef4444]">
                LIVE
              </span>
            </div>

            <div className="space-y-1.5">
              {RULE_BLOCK_META.map((rule) => {
                const enabled = tuning.rules[rule.key];
                return (
                  <button
                    key={rule.key}
                    type="button"
                    onClick={() => toggleRule(rule.key)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left transition ${
                      enabled
                        ? "bg-[#1a1315] border-[#ef4444]/70"
                        : "bg-[#141418] border-[#24242b] hover:border-[#373742]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-white flex items-center gap-2">
                        <span>{rule.title}</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] font-mono">
                        <span className="text-[#9ca3af]">{rule.trigger}</span>
                        <span className="text-[#ef4444]">→</span>
                        <span className="text-[#e5e7eb]">{rule.action}</span>
                      </div>
                    </div>

                    <div
                      className={`w-10 h-5 rounded-full p-0.5 transition shrink-0 ${
                        enabled ? "bg-[#ef4444]" : "bg-[#27272f]"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-4 py-3 border-t border-[#232329] bg-[#0e0e11]">
          <button
            type="button"
            disabled={!hasGeminiKey || isTweaking}
            onClick={handleBakeClick}
            className="w-full py-2.5 px-3 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-50 text-white text-[12px] font-bold tracking-wide transition flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
            </svg>
            <span>
              {isTweaking ? "Baking into 3D Code..." : "Bake Rules into Game Code"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface SliderRowProps {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <label className="block">
    <div className="flex items-center justify-between text-[11px] mb-1">
      <span className="font-medium text-[#d4d4d8]">{label}</span>
      <span className="font-mono font-semibold text-white">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 rounded-lg appearance-none bg-[#27272f] accent-[#ef4444] cursor-pointer"
    />
  </label>
);
