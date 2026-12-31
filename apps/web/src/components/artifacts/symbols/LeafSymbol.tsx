import React, { useId } from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";
import { MedallionFrame } from "@/components/artifacts/symbols/MedallionFrame";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

/**
 * Junk Food & Sugar Freedom (jf) — "Alchemical Chalice & Sprout" (viewBox 0 0 120 120)
 * Clean faceted bowl/seed base supporting a rising twin-leaf sprout and centered
 * vertical symmetry line representing metabolic balance and grounding.
 */
export function LeafSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const bowlGradId = `jf-bowl-${uid}`;
  const sproutGradId = `jf-spr-${uid}`;

  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const stroke = isOutline ? "currentColor" : fillUrl || "currentColor";

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      className={`${className} overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bowlGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={sproutGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.46" />
        </linearGradient>
      </defs>

      <MedallionFrame fill={fill} stroke={stroke} isOutline={isOutline} />

      {/* Centered vertical metabolic balance symmetry axis */}
      <line
        x1="60"
        y1="20"
        x2="60"
        y2="98"
        stroke={isOutline ? stroke : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.2 : 0.34}
        strokeWidth="1.2"
        strokeDasharray="2.5 3.5"
      />

      {/* Rising twin-leaf sprout motif (gentle vertical lift/pulse on hover) */}
      <g className="emblem-jf-sprout" style={{ transformOrigin: "60px 64px" }}>
        {/* Stem */}
        <path
          d="M60 66V38"
          stroke={isOutline ? stroke : "#FFFFFF"}
          strokeOpacity={isOutline ? 0.36 : 0.9}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Left & Right balanced twin leaves */}
        <path
          d="M60 52C44 52 34 43 34 31C46 31 56 38 60 52Z"
          fill={isOutline ? fill : `url(#${sproutGradId})`}
          fillOpacity={isOutline ? 0.14 : 1}
          stroke={stroke}
          strokeOpacity={isOutline ? 0.36 : 0.92}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M60 52C76 52 86 43 86 31C74 31 64 38 60 52Z"
          fill={isOutline ? fill : `url(#${sproutGradId})`}
          fillOpacity={isOutline ? 0.14 : 0.9}
          stroke={stroke}
          strokeOpacity={isOutline ? 0.36 : 0.92}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Center bud diamond */}
        <polygon
          points="60,26 65,33 60,40 55,33"
          fill={isOutline ? fill : "#FFFFFF"}
          fillOpacity={isOutline ? 0.18 : 0.92}
          stroke={stroke}
          strokeOpacity={isOutline ? 0.34 : 0.68}
          strokeWidth="0.9"
        />
        {!isOutline && (
          <path
            d="M40 35C45 36.5 51 41 56 48M80 35C75 36.5 69 41 64 48"
            stroke="#000000"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Faceted alchemical bowl / chalice base & grounding pedestal */}
      <g
        fill={fill}
        fillOpacity={isOutline ? 0.15 : 0.96}
        stroke={stroke}
        strokeOpacity={isOutline ? 0.36 : 0.96}
        strokeWidth={isOutline ? "1.8" : "1"}
        strokeLinejoin="round"
      >
        <path d="M30 62H90L82 79L60 88L38 79L30 62Z" />
        <rect x="44" y="90" width="32" height="6" rx="3" />
      </g>

      {!isOutline && (
        <>
          <path d="M30 62H90L82 79L60 88L38 79L30 62Z" fill={`url(#${bowlGradId})`} />
          {/* Faceted underside geometry splits */}
          <polygon points="30,62 60,62 60,88 38,79" fill="#FFFFFF" fillOpacity="0.16" />
          <polygon points="60,62 90,62 82,79 60,88" fill="#000000" fillOpacity="0.22" />
          {/* Crisp top rim highlight + grounding seed node */}
          <line x1="33" y1="64" x2="87" y2="64" stroke="#FFFFFF" strokeOpacity="0.66" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="60" cy="74" r="3" fill="#FFFFFF" fillOpacity="0.82" stroke="#000000" strokeOpacity="0.2" strokeWidth="0.7" />
          <line x1="47" y1="92" x2="73" y2="92" stroke="#FFFFFF" strokeOpacity="0.56" strokeWidth="1.1" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default LeafSymbol;
