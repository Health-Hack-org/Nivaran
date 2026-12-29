import React from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

export function CompassSymbol({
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
      {/* Bold sculpted outer bezel */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M32 6C46.36 6 58 17.64 58 32C58 46.36 46.36 58 32 58C17.64 58 6 46.36 6 32C6 17.64 17.64 6 32 6ZM32 12.5C21.23 12.5 12.5 21.23 12.5 32C12.5 42.77 21.23 51.5 32 51.5C42.77 51.5 51.5 42.77 51.5 32C51.5 21.23 42.77 12.5 32 12.5Z"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.1" : "0.5"}
      />
      {/* Sculpted 4-point North Star rose */}
      <path
        d="M32 12L37.5 26.5L52 32L37.5 37.5L32 52L26.5 37.5L12 32L26.5 26.5L32 12Z"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.3" : "0.7"}
        strokeLinejoin="round"
      />
      {/* Diagonal minor points */}
      <path
        d="M21 21L29 27L27 29L21 21ZM43 21L37 29L35 27L43 21ZM21 43L27 35L29 37L21 43ZM43 43L35 37L37 35L43 43Z"
        fill={fill}
        fillOpacity={isOutline ? 0.1 : 0.72}
      />
      {/* Facet contrast highlights */}
      {!isOutline && (
        <>
          <path d="M32 12L37.5 26.5L32 32V12Z" fill="#FFFFFF" fillOpacity="0.34" />
          <path d="M52 32L37.5 37.5L32 32H52Z" fill="#000000" fillOpacity="0.18" />
          <path d="M12 32L26.5 26.5L32 32H12Z" fill="#000000" fillOpacity="0.16" />
          <path d="M32 52L26.5 37.5L32 32V52Z" fill="#FFFFFF" fillOpacity="0.22" />
          <circle cx="32" cy="32" r="3.6" fill="#FFFFFF" fillOpacity="0.72" />
          <circle cx="32" cy="32" r="1.8" fill="#000000" fillOpacity="0.28" />
        </>
      )}
    </svg>
  );
}

export default CompassSymbol;
