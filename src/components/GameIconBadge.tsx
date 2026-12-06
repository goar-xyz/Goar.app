import React, { useEffect, useRef } from "react";
import type { Game3DBlueprint, GameDecalConfig } from "../engine3d/types";
import {
  drawGameIconToContext,
  extractDecalFromSource,
  getDefaultDecalForBlueprint,
} from "../engine3d/decalSystem";

interface GameIconBadgeProps {
  blueprint: Game3DBlueprint;
  source?: string;
  decalOverride?: GameDecalConfig;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  onClick?: () => void;
  titleAttr?: string;
}

const PIXEL_MAP = {
  sm: 44,
  md: 56,
  lg: 76,
  xl: 112,
} as const;

const RADIUS_MAP = {
  sm: "rounded-xl",
  md: "rounded-2xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
} as const;

export const GameIconBadge: React.FC<GameIconBadgeProps> = ({
  blueprint,
  source,
  decalOverride,
  size = "md",
  className = "",
  onClick,
  titleAttr,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const px = PIXEL_MAP[size];

  const resolvedDecal: GameDecalConfig = React.useMemo(() => {
    if (decalOverride) return decalOverride;
    if (source) return extractDecalFromSource(source, blueprint);
    return getDefaultDecalForBlueprint(blueprint);
  }, [blueprint, source, decalOverride]);

  const artworkIconUrl = resolvedDecal.artworkIconUrl;

  useEffect(() => {
    if (artworkIconUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderSize = px * dpr;
    canvas.width = renderSize;
    canvas.height = renderSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawGameIconToContext(ctx, renderSize, resolvedDecal, blueprint.title);
  }, [px, resolvedDecal, blueprint.title, artworkIconUrl]);

  const InteractiveTag = onClick ? "button" : "div";

  return (
    <InteractiveTag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      title={titleAttr || `${blueprint.title} App Icon`}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        onClick
          ? "cursor-pointer transition-transform hover:scale-105 active:scale-95"
          : ""
      } ${className}`}
      style={{ width: px, height: px }}
    >
      {artworkIconUrl ? (
        <img
          src={artworkIconUrl}
          alt={`${blueprint.title} icon`}
          className={`w-full h-full object-cover block border border-white/20 shadow-[0_8px_20px_rgba(0,0,0,0.65)] ${RADIUS_MAP[size]}`}
          style={{ width: px, height: px }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="w-full h-full block drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
          style={{ width: px, height: px }}
        />
      )}
    </InteractiveTag>
  );
};
