"use client";

import React, { useId } from "react";
import {
  ArtifactStage,
  CORE_ARTIFACT_SYMBOL,
  getDisplayTier,
  RELIC_BY_KEY,
  RelicKey,
  TRACK_ARTIFACTS,
  TrackCode,
} from "@/lib/constants/artifacts";

export interface ArtifactRendererProps {
  artifactType: "core" | "track" | "relic";
  id: TrackCode | RelicKey;
  stage: ArtifactStage;
  /** 0 to 100 bottom-to-top liquid-forging fill percentage (defaults to 100 for unlocked relics) */
  progressPercent?: number;
  locked?: boolean;
  kintsugiRepaired?: boolean;
  /** Render as a bold embossed metallic coin medallion (used for unlocked Vault relics) */
  embossed?: boolean;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 44, symbol: "w-9 h-9", stroke: 2.4, halo: false },
  md: { box: 64, symbol: "w-[54px] h-[54px]", stroke: 2.8, halo: true },
  lg: { box: 88, symbol: "w-[76px] h-[76px]", stroke: 3.4, halo: true },
  hero: { box: 112, symbol: "w-[98px] h-[98px]", stroke: 4, halo: true },
} as const;

/**
 * Shared stage-matched diagonal glass sheen gradients for Bronze, Silver (brass), and Gold artifacts.
 * Ensures unified specular reflections across /dashboard and SanctuaryVaultModal.
 */
export function getArtifactSheenGradient(
  stage: ArtifactStage,
  variant: "ambient" | "impact" = "ambient"
): string {
  if (stage === "gold") {
    return variant === "impact"
      ? "linear-gradient(90deg, rgba(255,248,224,0) 0%, rgba(255,248,224,0.22) 26%, rgba(255,250,236,0.72) 50%, rgba(255,248,224,0.22) 74%, rgba(255,248,224,0) 100%)"
      : "linear-gradient(90deg, rgba(255,248,224,0) 0%, rgba(255,246,216,0.18) 28%, rgba(255,250,236,0.55) 50%, rgba(255,246,216,0.18) 72%, rgba(255,248,224,0) 100%)";
  }

  if (stage === "brass") {
    // Silver: crisp cool-ivory specular sheen
    return variant === "impact"
      ? "linear-gradient(90deg, rgba(248,250,252,0) 0%, rgba(248,250,252,0.18) 26%, rgba(248,250,252,0.58) 50%, rgba(248,250,252,0.18) 74%, rgba(248,250,252,0) 100%)"
      : "linear-gradient(90deg, rgba(248,250,252,0) 0%, rgba(248,250,252,0.12) 28%, rgba(248,250,252,0.36) 50%, rgba(248,250,252,0.12) 72%, rgba(248,250,252,0) 100%)";
  }

  // Bronze / Clay: warm copper-amber reflection
  return variant === "impact"
    ? "linear-gradient(90deg, rgba(255,214,170,0) 0%, rgba(255,214,170,0.16) 26%, rgba(255,214,170,0.48) 50%, rgba(255,214,170,0.16) 74%, rgba(255,214,170,0) 100%)"
    : "linear-gradient(90deg, rgba(255,214,170,0) 0%, rgba(255,214,170,0.10) 28%, rgba(255,214,170,0.28) 50%, rgba(255,214,170,0.10) 72%, rgba(255,214,170,0) 100%)";
}

export function ArtifactRenderer({
  artifactType,
  id,
  stage,
  progressPercent = 100,
  locked = false,
  kintsugiRepaired = false,
  embossed = false,
  size = "md",
  className = "",
}: ArtifactRendererProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `nv-metal-${uid}`;
  const arcGradId = `nv-arc-${uid}`;

  const clamped = locked ? 0 : Math.max(0, Math.min(100, progressPercent));
  const tierMeta = getDisplayTier(stage, clamped);
  const isSovereign = !locked && stage === "gold" && clamped >= 100;
  const isSilver = !locked && stage === "brass";

  const entry =
    artifactType === "relic"
      ? RELIC_BY_KEY[id as RelicKey]
      : TRACK_ARTIFACTS[id as TrackCode] || TRACK_ARTIFACTS.sm;

  const dims = SIZE_MAP[size];
  const SymbolComponent =
    artifactType === "core" ? CORE_ARTIFACT_SYMBOL : entry?.symbolComponent;
  const imageSrc = artifactType === "core" ? undefined : entry?.imageSrc;

  // Circular medallion progress arc geometry
  const ringSize = dims.box;
  const radius = (ringSize - dims.stroke * 2) / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const arcOffset = circumference - (clamped / 100) * circumference;

  const ariaLabel = entry ? ("name" in entry ? entry.name : entry.title) : String(id);
  const [stopTop, stopMid, stopBot] = tierMeta.gradientStops;

  const emblemKey =
    artifactType === "core" ? "core" : artifactType === "track" ? id : undefined;

  return (
    <div
      data-emblem={emblemKey}
      className={`relative inline-flex items-center justify-center flex-shrink-0 select-none overflow-visible ${className}`}
      style={{ width: dims.box, height: dims.box }}
      aria-label={ariaLabel}
    >
      {/* Hidden SVG gradient defs scoped to this artifact instance */}
      <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stopTop} />
            <stop offset="48%" stopColor={stopMid} />
            <stop offset="100%" stopColor={stopBot} />
          </linearGradient>
          <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stopTop} />
            <stop offset="55%" stopColor={stopMid} />
            <stop offset="100%" stopColor={stopBot} />
          </linearGradient>
        </defs>
      </svg>

      {/* Sovereign Gold static dashed mandala halo ring */}
      {isSovereign && dims.halo && (
        <svg
          className="pointer-events-none absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)]"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="56"
            stroke="#D4AF37"
            strokeWidth="1.4"
            strokeDasharray="3.5 5.5"
            opacity="0.7"
          />
          <circle cx="60" cy="4" r="2.6" fill="#E5B83B" />
          <circle cx="60" cy="116" r="2.6" fill="#E5B83B" />
          <circle cx="4" cy="60" r="2.6" fill="#E5B83B" />
          <circle cx="116" cy="60" r="2.6" fill="#E5B83B" />
        </svg>
      )}

      {/* Outer circular medallion disc + sheen clip */}
      <div
        className={`relative w-full h-full rounded-full flex items-center justify-center overflow-hidden transition-all duration-300 ${locked
          ? "bg-[#EFEBE5] border border-[#D4CCC2] text-[#A29587] dark:bg-white/[0.03] dark:border-white/10 dark:text-[#66594F]"
          : embossed
            ? "border-2"
            : isSilver
              ? "bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-300/60 border border-[#64748B] text-[#64748B] dark:from-[#2C333B] dark:via-[#232930] dark:to-[#1B1F24] dark:border-slate-300/55 dark:text-slate-300"
              : "border border-transparent"
          }`}
        style={
          locked
            ? undefined
            : embossed
              ? {
                background: tierMeta.cssGradient,
                borderColor: tierMeta.rimColor,
                boxShadow: `${tierMeta.glowShadow}, inset 0 2px 6px rgba(255,255,255,0.55), inset 0 -3px 8px rgba(0,0,0,0.22)`,
              }
              : {
                backgroundColor: isSilver ? undefined : tierMeta.bgTint,
                borderColor: tierMeta.rimColor,
                boxShadow: tierMeta.glowShadow,
              }
        }
      >
        {/* Inner embossed ring shine */}
        {embossed && !locked && (
          <span
            className="pointer-events-none absolute inset-1 rounded-full border border-white/50"
            aria-hidden="true"
          />
        )}

        {/* Base Recessed Etched Silhouette + Static Sculpted Metallic Fill */}
        <div
          className={`relative ${dims.symbol} flex items-center justify-center overflow-visible`}
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={ariaLabel}
              className="w-full h-full object-contain opacity-25 grayscale"
            />
          ) : SymbolComponent ? (
            <SymbolComponent
              isOutline
              stage={stage}
              className={`w-full h-full ${locked
                ? "text-[#9C8E80] dark:text-[#6B5E53]"
                : embossed
                  ? "text-white/30"
                  : isSilver
                    ? "text-[#475569] dark:text-slate-300"
                    : "text-[#8C6A4F] dark:text-[#E2BA91]"
                }`}
            />
          ) : null}

          {/* Liquid-Forged Metallic Fill Layer (bottom-to-top clipPath with gentle spring settle) */}
          {!locked && clamped > 0 && (
            <div
              className="absolute inset-0"
              style={{
                clipPath: `inset(${100 - clamped}% 0 0 0)`,
                transition: "clip-path 980ms cubic-bezier(0.34, 1.32, 0.64, 1)",
              }}
            >
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={ariaLabel}
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              ) : SymbolComponent ? (
                <SymbolComponent
                  stage={stage}
                  fillUrl={embossed ? "#FFFFFF" : `url(#${gradId})`}
                  className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
                />
              ) : null}
            </div>
          )}

          {/* Subtle molten metallic surface line at the rising fill horizon */}
          {!locked && !embossed && clamped > 2 && clamped < 99 && (
            <span
              className="pointer-events-none absolute left-0 right-0 h-[2px] rounded-full"
              style={{
                bottom: `${clamped}%`,
                background: `linear-gradient(90deg, transparent 0%, #FFFFFF 50%, transparent 100%)`,
                boxShadow: `0 0 6px ${stopTop}`,
                opacity: 0.9,
                transition: "bottom 980ms cubic-bezier(0.34, 1.32, 0.64, 1)",
              }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Periodic diagonal specular glass sheen sweep (Bronze, Silver, Gold & Embossed coins) */}
        {!locked && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            aria-hidden="true"
          >
            <div
              className="artifact-sheen-sweep absolute -inset-y-4 w-1/2"
              style={{
                background: getArtifactSheenGradient(stage, "ambient"),
              }}
            />
          </div>
        )}

        {/* Kintsugi golden hairline repair vein */}
        {kintsugiRepaired && !locked && (
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M9 15L22 26L18 34L34 42L40 36L55 50"
              stroke="#FFF3B0"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9 15L22 26L18 34L34 42L40 36L55 50"
              stroke="#D4AF37"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {/* Outer Circular Forged Medallion Progress Arc */}
      {!embossed && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
          viewBox={`0 0 ${ringSize} ${ringSize}`}
          aria-hidden="true"
        >
          {/* Recessed track ring */}
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            stroke={locked ? "#D4CCC2" : isSilver ? "#94A3B8" : "#D9CFC3"}
            strokeWidth={dims.stroke}
            fill="none"
            opacity={locked ? 0.35 : isSilver ? 0.4 : 0.32}
          />
          {/* Active metallic arc */}
          {!locked && clamped > 0 && (
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              stroke={`url(#${arcGradId})`}
              strokeWidth={dims.stroke}
              strokeDasharray={circumference}
              strokeDashoffset={arcOffset}
              strokeLinecap="round"
              fill="none"
              style={{ transition: "stroke-dashoffset 980ms cubic-bezier(0.34, 1.32, 0.64, 1)" }}
            />
          )}
        </svg>
      )}
    </div>
  );
}

export default ArtifactRenderer;
