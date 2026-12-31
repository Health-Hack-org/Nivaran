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
 * Smoking & Alcohol Recovery (sa) — "Purifying Vessel & Breath Crest" (viewBox 0 0 120 120)
 * Sculpted tapering drop/vessel cradling a crisp veined botanical leaf inside,
 * flanked by two thin ascending wave-lines representing clear lungs & breath.
 */
export function LotusSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const vesselGradId = `sa-ves-${uid}`;
  const leafGradId = `sa-lf-${uid}`;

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
        <linearGradient id={vesselGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={leafGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.42" />
        </linearGradient>
      </defs>

      <MedallionFrame fill={fill} stroke={stroke} isOutline={isOutline} />

      {/* Flanking thin ascending breath wave-lines */}
      <g
        className="emblem-sa-breath"
        stroke={isOutline ? stroke : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.28 : 0.72}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M29 82C25 72 33 64 29 54C26 46 31 39 29 33" />
        <path d="M91 82C95 72 87 64 91 54C94 46 89 39 91 33" />
      </g>

      {/* Sculpted tapering purifying drop / vessel */}
      <path
        d="M60 22C74 42 84 56 84 69C84 82.8 73.2 94 60 94C46.8 94 36 82.8 36 69C36 56 46 42 60 22Z"
        fill={fill}
        fillOpacity={isOutline ? 0.14 : 0.96}
        stroke={stroke}
        strokeOpacity={isOutline ? 0.36 : 0.96}
        strokeWidth={isOutline ? "1.8" : "1.1"}
        strokeLinejoin="round"
      />

      {!isOutline && (
        <>
          <path
            d="M60 22C74 42 84 56 84 69C84 82.8 73.2 94 60 94C46.8 94 36 82.8 36 69C36 56 46 42 60 22Z"
            fill={`url(#${vesselGradId})`}
          />
          {/* Inner recessed cavity ring */}
          <path
            d="M60 28C71 45 78 57 78 68.5C78 79 70 87.5 60 87.5C50 87.5 42 79 42 68.5C42 57 49 45 60 28Z"
            fill="#000000"
            fillOpacity="0.22"
            stroke="#FFFFFF"
            strokeOpacity="0.26"
            strokeWidth="1"
          />
          {/* Left-edge specular rim highlight */}
          <path
            d="M40.5 70C40.5 58 47.5 46 57.5 29"
            stroke="#FFFFFF"
            strokeOpacity="0.62"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Crisp veined botanical leaf nestled cleanly inside the vessel */}
      <path
        d="M60 44C69 52 72 64 60 80C48 64 51 52 60 44Z"
        fill={isOutline ? "none" : `url(#${leafGradId})`}
        stroke={isOutline ? stroke : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.36 : 0.85}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M60 48V82M60 60L54 55M60 60L66 55M60 69L53 64M60 69L67 64"
        stroke={isOutline ? stroke : "#000000"}
        strokeOpacity={isOutline ? 0.24 : 0.28}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {!isOutline && (
        <circle cx="60" cy="40" r="1.8" fill="#FFFFFF" fillOpacity="0.88" />
      )}
    </svg>
  );
}

export default LotusSymbol;
