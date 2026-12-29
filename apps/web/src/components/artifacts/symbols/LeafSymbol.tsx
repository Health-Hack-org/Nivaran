import React from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

export function LeafSymbol({
  className = "w-8 h-8",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const fillOpacity = isOutline ? 0.14 : 1;
  const stroke = isOutline ? "currentColor" : fillUrl || "currentColor";
  const strokeOpacity = isOutline ? 0.35 : 0.9;

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Bold sculpted leaf body */}
      <path
        d="M14 48C13.5 23 30 10 52 10C52 32 39 48.5 16 49C14.8 49 14 48.6 14 48Z"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.4" : "0.8"}
        strokeLinejoin="round"
      />
      {/* Thick sculpted stem */}
      <path
        d="M10 54L18 46"
        stroke={stroke}
        strokeOpacity={isOutline ? 0.35 : 1}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Carved veins */}
      {!isOutline && (
        <>
          {/* Bright top-left sheen half */}
          <path
            d="M16 46C16.5 25 31 13 49 12.5L16 46Z"
            fill="#FFFFFF"
            fillOpacity="0.24"
          />
          {/* Dark bottom-right sculpted half */}
          <path
            d="M49 12.5C49 32 37 46 16 46L49 12.5Z"
            fill="#000000"
            fillOpacity="0.14"
          />
          {/* Central carved vein & ribs */}
          <path
            d="M15 48C24 39 35 28 45 18"
            stroke="#FFFFFF"
            strokeOpacity="0.58"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M27 36V23M27 36H40M36 27V18M36 27H45"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export default LeafSymbol;
