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
 * Compulsive Gaming Reset (gm) — "Geometric Compass-Crest" (viewBox 0 0 120 120)
 * Angular 4-point directional cross/d-pad fused with a recessed diamond core
 * and fine tactical crosshair notch marks.
 */
export function CompassSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const crestLightId = `gm-lt-${uid}`;
  const coreGemId = `gm-gem-${uid}`;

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
        <linearGradient id={crestLightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
        </linearGradient>
        <radialGradient id={coreGemId} cx="42%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
        </radialGradient>
      </defs>

      {/* Outer compass bezel ring runs crisp 45deg micro-lock rotation on hover */}
      <MedallionFrame
        fill={fill}
        stroke={stroke}
        isOutline={isOutline}
        bezelClassName="emblem-gm-bezel"
      />

      {/* Tactical diagonal crosshair notch marks */}
      <g
        stroke={isOutline ? stroke : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.24 : 0.42}
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <line x1="29" y1="29" x2="39" y2="39" />
        <line x1="91" y1="29" x2="81" y2="39" />
        <line x1="29" y1="91" x2="39" y2="81" />
        <line x1="91" y1="91" x2="81" y2="81" />
      </g>

      {/* Angular 4-point directional cross / d-pad crest */}
      <path
        d="M60 18L69 44L76 51L102 60L76 69L69 76L60 102L51 76L44 69L18 60L44 51L51 44L60 18Z"
        fill={fill}
        fillOpacity={isOutline ? 0.14 : 0.96}
        stroke={stroke}
        strokeOpacity={isOutline ? 0.36 : 0.96}
        strokeWidth={isOutline ? "1.8" : "1.1"}
        strokeLinejoin="miter"
      />

      {!isOutline && (
        <>
          <path
            d="M60 18L69 44L76 51L102 60L76 69L69 76L60 102L51 76L44 69L18 60L44 51L51 44L60 18Z"
            fill={`url(#${crestLightId})`}
          />
          {/* Chiseled light / shadow split facets on all 4 tactical arms */}
          <polygon points="60,18 69,44 60,60" fill="#FFFFFF" fillOpacity="0.4" />
          <polygon points="60,18 51,44 60,60" fill="#000000" fillOpacity="0.14" />
          <polygon points="102,60 76,51 60,60" fill="#FFFFFF" fillOpacity="0.22" />
          <polygon points="102,60 76,69 60,60" fill="#000000" fillOpacity="0.28" />
          <polygon points="60,102 69,76 60,60" fill="#000000" fillOpacity="0.22" />
          <polygon points="60,102 51,76 60,60" fill="#FFFFFF" fillOpacity="0.26" />
          <polygon points="18,60 44,51 60,60" fill="#FFFFFF" fillOpacity="0.26" />
          <polygon points="18,60 44,69 60,60" fill="#000000" fillOpacity="0.24" />
          {/* Cardinal precision tick lines etched into each arm */}
          <path
            d="M60 28V38M60 82V92M28 60H38M82 60H92"
            stroke="#FFFFFF"
            strokeOpacity="0.68"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Recessed diamond core */}
      <polygon
        points="60,46 74,60 60,74 46,60"
        fill={isOutline ? "none" : "#000000"}
        fillOpacity={isOutline ? 0 : 0.34}
        stroke={isOutline ? stroke : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.36 : 0.72}
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {!isOutline && (
        <>
          <polygon
            points="60,51 69,60 60,69 51,60"
            fill={`url(#${coreGemId})`}
            stroke="#FFFFFF"
            strokeOpacity="0.6"
            strokeWidth="0.9"
          />
          <circle cx="60" cy="60" r="2.2" fill="#FFFFFF" fillOpacity="0.95" />
        </>
      )}
    </svg>
  );
}

export default CompassSymbol;
