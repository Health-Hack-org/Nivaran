import React from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

export function HourglassSymbol({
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
      {/* Bold sculpted top & bottom caps */}
      <rect
        x="15"
        y="9"
        width="34"
        height="5.5"
        rx="2.75"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.2" : "0.6"}
      />
      <rect
        x="15"
        y="49.5"
        width="34"
        height="5.5"
        rx="2.75"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.2" : "0.6"}
      />
      {/* Solid hourglass vessel silhouette */}
      <path
        d="M19.5 14.5H44.5V19C44.5 26.2 36.2 29.2 32 32C36.2 34.8 44.5 37.8 44.5 45V49.5H19.5V45C19.5 37.8 27.8 34.8 32 32C27.8 29.2 19.5 26.2 19.5 19V14.5Z"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.4" : "0.9"}
        strokeLinejoin="round"
      />
      {/* Recessed inner chamber bevels (visible on metallic fill) */}
      {!isOutline && (
        <>
          <path
            d="M24 19H40C39.2 23.4 35.8 26.2 32 28.4C28.2 26.2 24.8 23.4 24 19Z"
            fill="#000000"
            fillOpacity="0.16"
          />
          <path
            d="M24.5 45.5H39.5C38.6 41.2 35.4 38.6 32 36.4C28.6 38.6 25.4 41.2 24.5 45.5Z"
            fill="#FFFFFF"
            fillOpacity="0.24"
          />
          <circle cx="32" cy="32" r="2.2" fill="#FFFFFF" fillOpacity="0.6" />
        </>
      )}
    </svg>
  );
}

export default HourglassSymbol;
