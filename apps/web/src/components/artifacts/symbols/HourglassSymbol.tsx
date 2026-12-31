import React, { useId } from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

/**
 * Shared "The Still Hourglass" — Moderately minimal sculpted form (viewBox="0 0 128 128").
 * Essential anatomy only: clean metallic end-caps, smooth tapered glass bulbs,
 * crisp central waist, single left-edge glass highlight, and calm bottom sand mound.
 * Consumed identically by /dashboard (TrophyProgress) and SanctuaryVaultModal.
 */
export function HourglassSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const glassId = `hg-gl-${uid}`;
  const capId = `hg-cap-${uid}`;
  const sandId = `hg-sd-${uid}`;
  const floorId = `hg-fl-${uid}`;

  const metal = isOutline ? "currentColor" : fillUrl || "currentColor";

  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      className={`${className} overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={floorId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.32" />
          <stop offset="60%" stopColor="#000000" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={glassId} x1="15%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#3B312A" stopOpacity="0.62" />
          <stop offset="50%" stopColor="#1E1814" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#120E0B" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={capId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
        </linearGradient>
        <radialGradient id={sandId} cx="50%" cy="68%" r="58%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </radialGradient>
      </defs>

      {/* Soft grounded floor shadow */}
      <ellipse
        cx="64"
        cy="112"
        rx="32"
        ry="5.5"
        fill={`url(#${floorId})`}
        opacity={isOutline ? 0.25 : 0.8}
      />

      {/* Smooth tapered glass bulbs joined at a crisp central waist */}
      <path
        d="M40 28H88V36C88 50 70 57 65.5 62.5C64.6 63.5 64.6 64.5 65.5 65.5C70 71 88 78 88 92V100H40V92C40 78 58 71 62.5 65.5C63.4 64.5 63.4 63.5 62.5 62.5C58 57 40 50 40 36V28Z"
        fill={isOutline ? metal : `url(#${glassId})`}
        fillOpacity={isOutline ? 0.1 : 1}
        stroke={metal}
        strokeOpacity={isOutline ? 0.36 : 0.88}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Clean bottom sand mound */}
      {!isOutline && (
        <>
          <path
            d="M44 97.5C47.5 85.5 55.5 79 64 77.5C72.5 79 80.5 85.5 84 97.5H44Z"
            fill={metal}
          />
          <path
            d="M44 97.5C47.5 85.5 55.5 79 64 77.5C72.5 79 80.5 85.5 84 97.5H44Z"
            fill={`url(#${sandId})`}
          />
          {/* Subtle single vertical curved glass highlight along the left edge */}
          <path
            d="M46 36C46 46 53 52 59 58"
            stroke="#FFFFFF"
            strokeOpacity="0.56"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M46 92C46 82 53 76 59 70"
            stroke="#FFFFFF"
            strokeOpacity="0.34"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Subtle waist focal glint */}
          <circle cx="64" cy="64" r="1.8" fill="#FFFFFF" fillOpacity="0.72" />
        </>
      )}

      {/* Clean rounded top & bottom metallic end-caps (uniform stroke, no rivets) */}
      <g>
        <rect
          x="32"
          y="20"
          width="64"
          height="9"
          rx="4.5"
          fill={metal}
          fillOpacity={isOutline ? 0.16 : 1}
          stroke={metal}
          strokeOpacity={isOutline ? 0.36 : 0.92}
          strokeWidth="2"
        />
        <rect
          x="32"
          y="99"
          width="64"
          height="9"
          rx="4.5"
          fill={metal}
          fillOpacity={isOutline ? 0.16 : 1}
          stroke={metal}
          strokeOpacity={isOutline ? 0.36 : 0.92}
          strokeWidth="2"
        />
        {!isOutline && (
          <>
            <rect x="32" y="20" width="64" height="9" rx="4.5" fill={`url(#${capId})`} />
            <rect x="32" y="99" width="64" height="9" rx="4.5" fill={`url(#${capId})`} />
          </>
        )}
      </g>
    </svg>
  );
}

export default HourglassSymbol;
