import type * as THREE from "three";
import type {
  DecalFrameId,
  DecalPatternId,
  DecalSymbolId,
  Game3DBlueprint,
  GameDecalConfig,
} from "./types";

export const DECAL_SYMBOLS: Array<{ id: DecalSymbolId; label: string }> = [
  { id: "turbo-wing", label: "Turbo Wing" },
  { id: "cyber-wolf", label: "Cyber Wolf" },
  { id: "mecha-skull", label: "Mecha Skull" },
  { id: "nova-star", label: "Nova Star" },
  { id: "dragon-crest", label: "Dragon Crest" },
  { id: "laser-reticle", label: "Laser Reticle" },
  { id: "crown-shield", label: "Crown Shield" },
  { id: "lightning-bolt", label: "Lightning Bolt" },
  { id: "cobra-fang", label: "Cobra Fang" },
  { id: "orbital-ring", label: "Orbital Ring" },
];

export const DECAL_PATTERNS: Array<{ id: DecalPatternId; label: string }> = [
  { id: "neon-grid", label: "Neon Grid" },
  { id: "hazard-stripe", label: "Hazard Stripe" },
  { id: "carbon-hex", label: "Carbon Hex" },
  { id: "sunburst", label: "Arcade Sunburst" },
  { id: "cyber-circuit", label: "Cyber Circuit" },
  { id: "topographical", label: "Topo Contour" },
];

export const DECAL_FRAMES: Array<{ id: DecalFrameId; label: string }> = [
  { id: "squircle-metallic", label: "Metallic Squircle" },
  { id: "hex-armor", label: "Hex Armor Crest" },
  { id: "arcade-crest", label: "Arcade Shield" },
  { id: "neon-ring", label: "Orbital Ring" },
];

export const DECAL_COLOR_PRESETS: Array<{
  label: string;
  primary: string;
  accent: string;
}> = [
  { label: "Crimson Apex", primary: "#ef4444", accent: "#f97316" },
  { label: "Cyber Cyan", primary: "#06b6d4", accent: "#ef4444" },
  { label: "Solar Gold", primary: "#f59e0b", accent: "#ef4444" },
  { label: "Emerald Volt", primary: "#10b981", accent: "#38bdf8" },
  { label: "Plasma Rose", primary: "#f43f5e", accent: "#e879f9" },
  { label: "Titanium Ice", primary: "#e4e4e7", accent: "#ef4444" },
  { label: "Hyper Violet", primary: "#8b5cf6", accent: "#ec4899" },
  { label: "Acid Lime", primary: "#84cc16", accent: "#14b8a6" },
];

const HEADER_PREFIX = "/* @p1-decal:";
const HEADER_REGEX = /^\/\*\s*@p1-decal:(\{[^\n*]*\})\s*\*\/\n?/;

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function computeDefaultBadgeText(title: string): string {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "P1";
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function getDefaultDecalForBlueprint(blueprint: Game3DBlueprint): GameDecalConfig {
  if (blueprint.decal) {
    return { ...blueprint.decal };
  }

  const seed = hashString(
    `${blueprint.title}|${blueprint.genre}|${blueprint.heroName}|${blueprint.lighting}`
  );

  const genreDefaultSymbol: Record<string, DecalSymbolId> = {
    racer: "turbo-wing",
    shooter: "laser-reticle",
    platformer: "nova-star",
    maze: "crown-shield",
    arena: "mecha-skull",
    dodger: "cobra-fang",
  };

  // Mix genre affinity with deterministic title hash so games in the same genre still differ
  const useGenreSymbol = (seed & 1) === 0;
  const symbolIdx = (seed >>> 0) % DECAL_SYMBOLS.length;
  const symbol: DecalSymbolId = useGenreSymbol
    ? genreDefaultSymbol[blueprint.genre] || DECAL_SYMBOLS[symbolIdx].id
    : DECAL_SYMBOLS[symbolIdx].id;

  const patternIdx = (seed >>> 3) % DECAL_PATTERNS.length;
  const frameIdx = (seed >>> 6) % DECAL_FRAMES.length;
  const pattern = (DECAL_PATTERNS[patternIdx] || DECAL_PATTERNS[0]).id;
  const frame = (DECAL_FRAMES[frameIdx] || DECAL_FRAMES[0]).id;

  return {
    symbol,
    pattern,
    frame,
    badgeText: computeDefaultBadgeText(blueprint.title),
    primaryColor: blueprint.accentColor || "#ef4444",
    accentColor: blueprint.secondaryColor || "#f59e0b",
    glowIntensity: 0.85,
    showFloorDecal: true,
    showHoloBanners: true,
  };
}

export function sanitizeDecalConfig(
  raw: Partial<GameDecalConfig> | null | undefined,
  fallbackBlueprint: Game3DBlueprint
): GameDecalConfig {
  const base = getDefaultDecalForBlueprint(fallbackBlueprint);
  if (!raw || typeof raw !== "object") return base;

  const validSymbol = DECAL_SYMBOLS.some((s) => s.id === raw.symbol)
    ? (raw.symbol as DecalSymbolId)
    : base.symbol;
  const validPattern = DECAL_PATTERNS.some((p) => p.id === raw.pattern)
    ? (raw.pattern as DecalPatternId)
    : base.pattern;
  const validFrame = DECAL_FRAMES.some((f) => f.id === raw.frame)
    ? (raw.frame as DecalFrameId)
    : base.frame;

  const badgeText =
    typeof raw.badgeText === "string" && raw.badgeText.trim().length > 0
      ? raw.badgeText.trim().slice(0, 4).toUpperCase()
      : base.badgeText;

  const hexRe = /^#[0-9a-fA-F]{6}$/;
  const primaryColor =
    typeof raw.primaryColor === "string" && hexRe.test(raw.primaryColor)
      ? raw.primaryColor
      : base.primaryColor;
  const accentColor =
    typeof raw.accentColor === "string" && hexRe.test(raw.accentColor)
      ? raw.accentColor
      : base.accentColor;

  return {
    symbol: validSymbol,
    pattern: validPattern,
    frame: validFrame,
    badgeText,
    primaryColor,
    accentColor,
    glowIntensity:
      typeof raw.glowIntensity === "number"
        ? Math.max(0.2, Math.min(1.5, raw.glowIntensity))
        : base.glowIntensity,
    showFloorDecal:
      typeof raw.showFloorDecal === "boolean" ? raw.showFloorDecal : base.showFloorDecal,
    showHoloBanners:
      typeof raw.showHoloBanners === "boolean"
        ? raw.showHoloBanners
        : base.showHoloBanners,
  };
}

export function extractDecalFromSource(
  source: string,
  blueprint: Game3DBlueprint
): GameDecalConfig {
  if (typeof source === "string") {
    const match = source.match(HEADER_REGEX);
    if (match && match[1]) {
      try {
        const parsed = JSON.parse(match[1]) as Partial<GameDecalConfig>;
        return sanitizeDecalConfig(parsed, blueprint);
      } catch {
        // fallback below
      }
    }
  }
  return sanitizeDecalConfig(blueprint.decal, blueprint);
}

export function embedDecalInSource(source: string, decal: GameDecalConfig): string {
  const cleanedSource = (source || "").replace(HEADER_REGEX, "");
  const payload = JSON.stringify({
    symbol: decal.symbol,
    pattern: decal.pattern,
    frame: decal.frame,
    badgeText: decal.badgeText,
    primaryColor: decal.primaryColor,
    accentColor: decal.accentColor,
    glowIntensity: Number(decal.glowIntensity.toFixed(2)),
    showFloorDecal: decal.showFloorDecal,
    showHoloBanners: decal.showHoloBanners,
  });
  return `${HEADER_PREFIX}${payload} */\n${cleanedSource}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawFramePath(
  ctx: CanvasRenderingContext2D,
  size: number,
  pad: number,
  frame: DecalFrameId
) {
  const cx = size / 2;
  const cy = size / 2;
  const w = size - pad * 2;
  const h = size - pad * 2;

  if (frame === "hex-armor") {
    const r = w / 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (frame === "arcade-crest") {
    const left = pad;
    const right = size - pad;
    const top = pad;
    const bottom = size - pad;
    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(right, top + h * 0.16);
    ctx.lineTo(right - w * 0.06, bottom - h * 0.25);
    ctx.quadraticCurveTo(cx, bottom + h * 0.04, left + w * 0.06, bottom - h * 0.25);
    ctx.lineTo(left, top + h * 0.16);
    ctx.closePath();
  } else if (frame === "neon-ring") {
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.closePath();
  } else {
    drawRoundedRectPath(ctx, pad, pad, w, h, size * 0.23);
  }
}

function drawPatternLayer(
  ctx: CanvasRenderingContext2D,
  size: number,
  pattern: DecalPatternId,
  primaryColor: string,
  accentColor: string
) {
  const cx = size / 2;
  const cy = size / 2;
  ctx.save();

  if (pattern === "neon-grid") {
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = Math.max(1, size * 0.008);
    const step = size / 8;
    for (let p = step; p < size; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  } else if (pattern === "hazard-stripe") {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.16;
    const stripeW = size * 0.11;
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 5);
    for (let x = -size; x < size; x += stripeW * 2) {
      ctx.fillRect(x, -size, stripeW, size * 2);
    }
  } else if (pattern === "sunburst") {
    ctx.fillStyle = primaryColor;
    ctx.globalAlpha = 0.18;
    const rays = 14;
    for (let i = 0; i < rays; i += 2) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = ((i + 1) / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, size * 0.78, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === "carbon-hex") {
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = Math.max(1, size * 0.007);
    const r = size * 0.085;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let col = -1; col < 10; col++) {
      for (let row = -1; row < 10; row++) {
        const hx = col * dx;
        const hy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i;
          const px = hx + Math.cos(ang) * r * 0.85;
          const py = hy + Math.sin(ang) * r * 0.85;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (pattern === "cyber-circuit") {
    ctx.strokeStyle = primaryColor;
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = Math.max(1.5, size * 0.011);
    const nodes: Array<[number, number, number, number]> = [
      [0.18, 0.22, 0.42, 0.22],
      [0.42, 0.22, 0.52, 0.34],
      [0.82, 0.26, 0.64, 0.26],
      [0.64, 0.26, 0.54, 0.38],
      [0.2, 0.76, 0.38, 0.76],
      [0.38, 0.76, 0.48, 0.62],
      [0.8, 0.72, 0.62, 0.72],
    ];
    for (const [x1, y1, x2, y2] of nodes) {
      ctx.beginPath();
      ctx.moveTo(x1 * size, y1 * size);
      ctx.lineTo(x2 * size, y2 * size);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x1 * size, y1 * size, size * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === "topographical") {
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = Math.max(1, size * 0.008);
    for (let i = 1; i <= 6; i++) {
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        size * 0.1 * i,
        size * 0.072 * i,
        (i * Math.PI) / 9,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSymbolVector(
  ctx: CanvasRenderingContext2D,
  size: number,
  symbol: DecalSymbolId,
  primaryColor: string,
  accentColor: string
) {
  const cx = size / 2;
  const cy = size * 0.47;
  const s = size * 0.27;

  ctx.save();
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = size * 0.07;

  const grad = ctx.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.45, primaryColor);
  grad.addColorStop(1, accentColor);

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.5, size * 0.015);
  ctx.lineJoin = "round";

  if (symbol === "turbo-wing") {
    // Twin swept supersonic wings + center core
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.92);
    ctx.lineTo(cx + s * 1.05, cy - s * 0.15);
    ctx.lineTo(cx + s * 0.68, cy + s * 0.55);
    ctx.lineTo(cx + s * 0.18, cy + s * 0.22);
    ctx.lineTo(cx, cy + s * 0.85);
    ctx.lineTo(cx - s * 0.18, cy + s * 0.22);
    ctx.lineTo(cx - s * 0.68, cy + s * 0.55);
    ctx.lineTo(cx - s * 1.05, cy - s * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "cyber-wolf") {
    // Angular geometric cyber wolf crest
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.72);
    ctx.lineTo(cx + s * 0.35, cy - s * 0.48);
    ctx.lineTo(cx + s * 0.78, cy - s * 0.96);
    ctx.lineTo(cx + s * 0.88, cy - s * 0.1);
    ctx.lineTo(cx + s * 0.54, cy + s * 0.55);
    ctx.lineTo(cx, cy + s * 0.96);
    ctx.lineTo(cx - s * 0.54, cy + s * 0.55);
    ctx.lineTo(cx - s * 0.88, cy - s * 0.1);
    ctx.lineTo(cx - s * 0.78, cy - s * 0.96);
    ctx.lineTo(cx - s * 0.35, cy - s * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing visor eyes
    ctx.fillStyle = "#09090d";
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.45, cy - s * 0.05);
    ctx.lineTo(cx - s * 0.15, cy + s * 0.12);
    ctx.lineTo(cx - s * 0.4, cy + s * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + s * 0.45, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.15, cy + s * 0.12);
    ctx.lineTo(cx + s * 0.4, cy + s * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === "mecha-skull") {
    // Armored mech visor helmet crest
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.65, cy - s * 0.72);
    ctx.lineTo(cx + s * 0.65, cy - s * 0.72);
    ctx.lineTo(cx + s * 0.88, cy - s * 0.08);
    ctx.lineTo(cx + s * 0.52, cy + s * 0.86);
    ctx.lineTo(cx - s * 0.52, cy + s * 0.86);
    ctx.lineTo(cx - s * 0.88, cy - s * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark tactical T-visor
    ctx.fillStyle = "#09090d";
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.58, cy - s * 0.18);
    ctx.lineTo(cx + s * 0.58, cy - s * 0.18);
    ctx.lineTo(cx + s * 0.38, cy + s * 0.1);
    ctx.lineTo(cx + s * 0.12, cy + s * 0.1);
    ctx.lineTo(cx + s * 0.12, cy + s * 0.62);
    ctx.lineTo(cx - s * 0.12, cy + s * 0.62);
    ctx.lineTo(cx - s * 0.12, cy + s * 0.1);
    ctx.lineTo(cx - s * 0.38, cy + s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === "nova-star") {
    // 8-point radiant arcade star
    const pts = 8;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? s * 0.98 : s * 0.38;
      const a = (i * Math.PI) / pts - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "dragon-crest") {
    // Stylized dragon flame crest
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.98);
    ctx.quadraticCurveTo(cx + s * 0.95, cy - s * 0.45, cx + s * 0.72, cy + s * 0.35);
    ctx.lineTo(cx + s * 0.25, cy + s * 0.12);
    ctx.lineTo(cx + s * 0.45, cy + s * 0.88);
    ctx.lineTo(cx, cy + s * 0.54);
    ctx.lineTo(cx - s * 0.45, cy + s * 0.88);
    ctx.lineTo(cx - s * 0.25, cy + s * 0.12);
    ctx.lineTo(cx - s * 0.72, cy + s * 0.35);
    ctx.quadraticCurveTo(cx - s * 0.95, cy - s * 0.45, cx, cy - s * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "laser-reticle") {
    // Precision sniper / starfighter target reticle
    ctx.lineWidth = Math.max(2, size * 0.028);
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs
    const gap = s * 0.22;
    const ext = s * 1.04;
    ctx.beginPath();
    ctx.moveTo(cx - ext, cy);
    ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy);
    ctx.lineTo(cx + ext, cy);
    ctx.moveTo(cx, cy - ext);
    ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap);
    ctx.lineTo(cx, cy + ext);
    ctx.stroke();
  } else if (symbol === "crown-shield") {
    // Royal tournament crown
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.84, cy + s * 0.64);
    ctx.lineTo(cx - s * 0.94, cy - s * 0.45);
    ctx.lineTo(cx - s * 0.42, cy + s * 0.05);
    ctx.lineTo(cx, cy - s * 0.86);
    ctx.lineTo(cx + s * 0.42, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.94, cy - s * 0.45);
    ctx.lineTo(cx + s * 0.84, cy + s * 0.64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "lightning-bolt") {
    // High-voltage arcade bolt
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.22, cy - s * 0.98);
    ctx.lineTo(cx - s * 0.68, cy + s * 0.06);
    ctx.lineTo(cx - s * 0.08, cy + s * 0.06);
    ctx.lineTo(cx - s * 0.32, cy + s * 0.98);
    ctx.lineTo(cx + s * 0.72, cy - s * 0.12);
    ctx.lineTo(cx + s * 0.1, cy - s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "cobra-fang") {
    // Twin striking serpent fangs & hood
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.92);
    ctx.lineTo(cx + s * 0.88, cy - s * 0.28);
    ctx.lineTo(cx + s * 0.48, cy + s * 0.92);
    ctx.lineTo(cx + s * 0.22, cy + s * 0.15);
    ctx.lineTo(cx, cy + s * 0.55);
    ctx.lineTo(cx - s * 0.22, cy + s * 0.15);
    ctx.lineTo(cx - s * 0.48, cy + s * 0.92);
    ctx.lineTo(cx - s * 0.88, cy - s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // orbital-ring
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = Math.max(2, size * 0.026);
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.98, s * 0.36, -Math.PI / 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a high-craft Mobile App Icon / Game Decal into any 2D Canvas context.
 */
export function drawGameIconToContext(
  ctx: CanvasRenderingContext2D,
  size: number,
  decal: GameDecalConfig,
  _title?: string
): void {
  ctx.clearRect(0, 0, size, size);
  const pad = size * 0.05;

  ctx.save();
  drawFramePath(ctx, size, pad, decal.frame);
  ctx.clip();

  // 1. Deep Obsidian + Primary Radial Backdrop
  const bgGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.32,
    size * 0.04,
    size * 0.5,
    size * 0.55,
    size * 0.68
  );
  bgGrad.addColorStop(0, decal.primaryColor);
  bgGrad.addColorStop(0.45, "#171118");
  bgGrad.addColorStop(1, "#07070b");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // 2. Custom Pattern Layer
  drawPatternLayer(ctx, size, decal.pattern, decal.primaryColor, decal.accentColor);

  // 3. Center Emblem Symbol
  drawSymbolVector(ctx, size, decal.symbol, decal.primaryColor, decal.accentColor);

  // 4. Glossy Top-Left Specular Arc (App Store / Mobile Portal Sheen)
  const gloss = ctx.createLinearGradient(0, 0, 0, size * 0.46);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  gloss.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, size, size * 0.46);

  // 5. Bottom Monogram Badge Plate
  if (decal.badgeText) {
    const plateW = size * 0.54;
    const plateH = size * 0.17;
    const plateX = (size - plateW) / 2;
    const plateY = size * 0.74;

    ctx.fillStyle = "rgba(8, 8, 12, 0.88)";
    drawRoundedRectPath(ctx, plateX, plateY, plateW, plateH, plateH * 0.45);
    ctx.fill();

    ctx.lineWidth = Math.max(1.2, size * 0.012);
    ctx.strokeStyle = decal.primaryColor;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(size * 0.105)}px "Syne", "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(decal.badgeText.slice(0, 4), size / 2, plateY + plateH * 0.52);
  }

  ctx.restore();

  // 6. Outer Metallic + Glowing Rim Frame
  ctx.save();
  drawFramePath(ctx, size, pad, decal.frame);
  const rimGrad = ctx.createLinearGradient(0, 0, size, size);
  rimGrad.addColorStop(0, "#ffffff");
  rimGrad.addColorStop(0.5, decal.primaryColor);
  rimGrad.addColorStop(1, decal.accentColor);
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(2, size * 0.032);
  ctx.stroke();
  ctx.restore();
}

export function renderGameIconDataUrl(
  decal: GameDecalConfig,
  title: string,
  size = 256
): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  drawGameIconToContext(ctx, size, decal, title);
  return canvas.toDataURL("image/png");
}

function createFloorDecalTexture(
  THREE_NS: typeof THREE,
  decal: GameDecalConfig,
  title: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Outer glowing holographic stadium ring
  const glowGrad = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 0.48);
  glowGrad.addColorStop(0, "rgba(239, 68, 68, 0.24)");
  glowGrad.addColorStop(0.65, "rgba(15, 15, 22, 0.55)");
  glowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Segmented tech ring
  ctx.strokeStyle = decal.primaryColor;
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 14]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = decal.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.38, 0, Math.PI * 2);
  ctx.stroke();

  // Center emblem
  drawSymbolVector(ctx, size * 0.86, decal.symbol, decal.primaryColor, decal.accentColor);

  // Title banner plate across lower arc
  const cleanTitle = (title || "PLAYER ONE").toUpperCase().slice(0, 22);
  ctx.fillStyle = "rgba(8, 8, 12, 0.85)";
  drawRoundedRectPath(ctx, size * 0.14, size * 0.72, size * 0.72, size * 0.11, 18);
  ctx.fill();
  ctx.strokeStyle = decal.primaryColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = '800 24px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cleanTitle, cx, size * 0.775);

  const tex = new THREE_NS.CanvasTexture(canvas);
  tex.colorSpace = THREE_NS.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHoloBannerTexture(
  THREE_NS: typeof THREE,
  decal: GameDecalConfig,
  title: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Translucent dark stadium banner body
  ctx.fillStyle = "rgba(9, 9, 14, 0.84)";
  drawRoundedRectPath(ctx, 6, 6, w - 12, h - 12, 22);
  ctx.fill();

  // Pattern accent strip
  ctx.save();
  drawRoundedRectPath(ctx, 6, 6, w - 12, h - 12, 22);
  ctx.clip();
  drawPatternLayer(ctx, w, decal.pattern, decal.primaryColor, decal.accentColor);
  ctx.restore();

  // Glowing frame border
  ctx.strokeStyle = decal.primaryColor;
  ctx.lineWidth = 5;
  drawRoundedRectPath(ctx, 6, 6, w - 12, h - 12, 22);
  ctx.stroke();

  // Draw mini icon badge on left of banner
  const iconCanvas = document.createElement("canvas");
  iconCanvas.width = 116;
  iconCanvas.height = 116;
  const iconCtx = iconCanvas.getContext("2d");
  if (iconCtx) {
    drawGameIconToContext(iconCtx, 116, decal, title);
    ctx.drawImage(iconCanvas, 22, 22, 116, 116);
  }

  // Draw Game Title & Badge Monogram on right
  ctx.fillStyle = decal.primaryColor;
  ctx.font = '800 16px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`PLAYER ONE · ${decal.badgeText}`, 156, 34);

  ctx.fillStyle = "#ffffff";
  ctx.font = '900 32px "Syne", "Space Grotesk", system-ui, sans-serif';
  ctx.fillText((title || "ARCADE 3D").toUpperCase().slice(0, 18), 156, 64);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("OFFICIAL 3D ARENA DECAL", 156, 108);

  const tex = new THREE_NS.CanvasTexture(canvas);
  tex.colorSpace = THREE_NS.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Stamps custom 3D In-World Decals (Center-Court Arena Floor Crest + 4 Floating Holographic Stadium Jumbotrons)
 * directly into the live Three.js game scene so every game world looks unmistakably branded.
 */
export function create3DWorldDecalRig(
  THREE_NS: typeof THREE,
  decal: GameDecalConfig,
  title: string,
  trackTexture?: (tex: THREE.Texture) => void
): THREE.Group {
  const rig = new THREE_NS.Group();
  rig.name = "PlayerOne3DDecalRig";

  // 1. Center-Court / Track Arena Floor Decal (projected slightly above ground with polygonOffset)
  if (decal.showFloorDecal) {
    const floorTex = createFloorDecalTexture(THREE_NS, decal, title);
    trackTexture?.(floorTex);

    const floorGeo = new THREE_NS.PlaneGeometry(13.5, 13.5);
    const floorMat = new THREE_NS.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      opacity: Math.min(0.95, 0.68 * decal.glowIntensity),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const floorMesh = new THREE_NS.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0.05, 0);
    floorMesh.renderOrder = 2;
    rig.add(floorMesh);
  }

  // 2. 4 Floating 3D Holographic Stadium Jumbotron Banners around the arena perimeter
  if (decal.showHoloBanners) {
    const bannerTex = createHoloBannerTexture(THREE_NS, decal, title);
    trackTexture?.(bannerTex);

    const bannerGeo = new THREE_NS.PlaneGeometry(11.5, 3.6);
    const bannerMat = new THREE_NS.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      opacity: Math.min(0.96, 0.85 * decal.glowIntensity),
      side: THREE_NS.DoubleSide,
      depthWrite: false,
    });

    const placements: Array<{ x: number; y: number; z: number; ry: number }> = [
      { x: 0, y: 9.5, z: -26, ry: 0 },
      { x: 26, y: 9.5, z: 0, ry: -Math.PI / 2 },
      { x: -26, y: 9.5, z: 0, ry: Math.PI / 2 },
      { x: 0, y: 9.5, z: 26, ry: Math.PI },
    ];

    for (const p of placements) {
      const mesh = new THREE_NS.Mesh(bannerGeo, bannerMat);
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.y = p.ry;
      rig.add(mesh);
    }
  }

  return rig;
}
