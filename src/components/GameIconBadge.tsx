import React, { useMemo, useState } from "react";
import type { Game3DBlueprint, GameDecalConfig } from "../engine3d/types";
import {
  extractDecalFromSource,
  getDefaultDecalForBlueprint,
} from "../engine3d/decalSystem";
import { resolveGameArtwork } from "../studio/showcaseArt";

interface GameIconBadgeProps {
  blueprint: Game3DBlueprint;
  gameId?: string;
  source?: string;
  decalOverride?: GameDecalConfig;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  onClick?: () => void;
  titleAttr?: string;
}

const PIXEL_MAP = {
  sm: 46,
  md: 58,
  lg: 80,
  xl: 124,
} as const;

const RADIUS_MAP = {
  sm: "rounded-xl",
  md: "rounded-2xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
} as const;

export const GameIconBadge: React.FC<GameIconBadgeProps> = ({
  blueprint,
  gameId,
  source,
  decalOverride,
  size = "md",
  className = "",
  onClick,
  titleAttr,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const px = PIXEL_MAP[size];
  const radiusCls = RADIUS_MAP[size];

  const resolvedDecal: GameDecalConfig = useMemo(() => {
    if (decalOverride) return decalOverride;
    if (source) return extractDecalFromSource(source, blueprint);
    return getDefaultDecalForBlueprint(blueprint);
  }, [blueprint, source, decalOverride]);

  const artworkUrl = useMemo(() => {
    if (resolvedDecal.artworkIconUrl) return resolvedDecal.artworkIconUrl;
    return resolveGameArtwork(blueprint, gameId).iconUrl;
  }, [resolvedDecal.artworkIconUrl, blueprint, gameId]);

  const InteractiveTag = onClick ? "button" : "div";

  return (
    <InteractiveTag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      title={titleAttr || `${blueprint.title} Cover Icon`}
      className={`group relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden bg-zinc-950 ${radiusCls} ${
        onClick
          ? "cursor-pointer transition-transform duration-200 hover:scale-[1.04] active:scale-95"
          : ""
      } ${className}`}
      style={{
        width: px,
        height: px,
        boxShadow:
          "0 10px 24px -6px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.24)",
        border: `1.5px solid ${resolvedDecal.primaryColor || "rgba(255,255,255,0.22)"}`,
      }}
    >
      {!imgFailed && artworkUrl ? (
        <img
          src={artworkUrl}
          alt={`${blueprint.title} artwork icon`}
          onError={() => setImgFailed(true)}
          draggable={false}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center font-display font-black text-white"
          style={{
            background: `linear-gradient(135deg, ${resolvedDecal.primaryColor}, #121218 70%)`,
            fontSize: Math.round(px * 0.3),
          }}
        >
          {(resolvedDecal.badgeText || blueprint.title.slice(0, 2)).toUpperCase()}
        </div>
      )}

      {/* Subtle commercial App-Store glass bevel & bottom contrast gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 36%, rgba(0,0,0,0.42) 100%)",
        }}
      />
    </InteractiveTag>
  );
};
