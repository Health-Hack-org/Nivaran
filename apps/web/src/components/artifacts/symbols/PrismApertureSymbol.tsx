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
 * Mobile & Screen Detox (sm) — "Aperture Prism" (viewBox 0 0 120 120)
 * Octagonal glass lens framing a sleek screen silhouette crossed by a clean
 * rising horizon/sun arc symbolizing clarity returning over endless scrolling.
 */
export function PrismApertureSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const prismGradId = `pa-prism-${uid}`;
  const sunGradId = `pa-sun-${uid}`;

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
        <linearGradient id={prismGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
        </linearGradient>
        <radialGradient id={sunGradId} cx="50%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <MedallionFrame
        fill={fill}
        stroke={stroke}
        isOutline={isOutline}
        bezelClassName="emblem-sm-bezel"
      />

      {/* Octagonal glass lens frame */}
      <g className="emblem-sm-prism" style={{ transformOrigin: "60px 60px" }}>
        <polygon
          points="44,24 76,24 96,44 96,76 76,96 44,96 24,76 24,44"
          fill={fill}
          fillOpacity={isOutline ? 0.14 : 0.94}
          stroke={stroke}
          strokeOpacity={isOutline ? 0.36 : 0.96}
          strokeWidth={isOutline ? "1.8" : "1.2"}
          strokeLinejoin="round"
        />

        {!isOutline && (
          <>
            <polygon
              points="44,24 76,24 96,44 96,76 76,96 44,96 24,76 24,44"
              fill={`url(#${prismGradId})`}
            />
            {/* Inner recessed octagonal glass facet */}
            <polygon
              points="46,29 74,29 91,46 91,74 74,91 46,91 29,74 29,46"
              fill="#000000"
              fillOpacity="0.24"
              stroke="#FFFFFF"
              strokeOpacity="0.36"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Shattered-signal prism diagonal facet highlights */}
            <path
              d="M29 46L46 29L60 60L29 46ZM91 74L74 91L60 60L91 74Z"
              fill="#FFFFFF"
              fillOpacity="0.14"
            />
          </>
        )}

        {/* Sleek stylized screen silhouette inside lens */}
        <rect
          x="45"
          y="36"
          width="30"
          height="48"
          rx="5"
          fill={isOutline ? "none" : "#000000"}
          fillOpacity={isOutline ? 0 : 0.28}
          stroke={isOutline ? stroke : "#FFFFFF"}
          strokeOpacity={isOutline ? 0.38 : 0.72}
          strokeWidth={isOutline ? "1.8" : "1.6"}
        />

        {/* Rising horizon & sun arc crossing cleanly across the screen */}
        <path
          d="M35 64H85"
          stroke={isOutline ? stroke : "#FFFFFF"}
          strokeOpacity={isOutline ? 0.34 : 0.92}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M44 64C44 54.6 51.2 48 60 48C68.8 48 76 54.6 76 64"
          fill={isOutline ? "none" : `url(#${sunGradId})`}
          stroke={isOutline ? stroke : "#FFFFFF"}
          strokeOpacity={isOutline ? 0.34 : 0.9}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {!isOutline && (
          <>
            {/* Delicate clarity rays above the rising sun */}
            <path
              d="M60 40V44M49 45L51.5 47.5M71 45L68.5 47.5"
              stroke="#FFFFFF"
              strokeOpacity="0.72"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* Minimal home indicator dot below horizon */}
            <circle cx="60" cy="76" r="2.2" fill="#FFFFFF" fillOpacity="0.78" />
            {/* Crisp left-top octagonal rim specular bevel */}
            <path
              d="M27 46L46 27H74"
              stroke="#FFFFFF"
              strokeOpacity="0.62"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </g>
    </svg>
  );
}

export default PrismApertureSymbol;
