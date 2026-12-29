import React from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

export function LotusSymbol({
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
      {/* Outer left & right sculpted petals */}
      <path
        d="M32 45C17 46 8 38 7 27C16 26 25 32 32 45Z"
        fill={fill}
        fillOpacity={isOutline ? fillOpacity : 0.86}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.3" : "0.7"}
        strokeLinejoin="round"
      />
      <path
        d="M32 45C47 46 56 38 57 27C48 26 39 32 32 45Z"
        fill={fill}
        fillOpacity={isOutline ? fillOpacity : 0.86}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.3" : "0.7"}
        strokeLinejoin="round"
      />
      {/* Mid left & right sculpted petals */}
      <path
        d="M32 45C20 41 14 29 15 16C24 20 29 30 32 45Z"
        fill={fill}
        fillOpacity={isOutline ? fillOpacity : 0.94}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.3" : "0.7"}
        strokeLinejoin="round"
      />
      <path
        d="M32 45C44 41 50 29 49 16C40 20 35 30 32 45Z"
        fill={fill}
        fillOpacity={isOutline ? fillOpacity : 0.94}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.3" : "0.7"}
        strokeLinejoin="round"
      />
      {/* Center crown petal */}
      <path
        d="M32 9C40 19 40 34 32 46C24 34 24 19 32 9Z"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.4" : "0.9"}
        strokeLinejoin="round"
      />
      {/* Sculpted pedestal base */}
      <rect
        x="15"
        y="49"
        width="34"
        height="4.5"
        rx="2.25"
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={isOutline ? "1.1" : "0.5"}
      />
      {/* Inner sculptural facets */}
      {!isOutline && (
        <>
          <path
            d="M32 14C34.5 22 34.5 31 32 39C29.5 31 29.5 22 32 14Z"
            fill="#FFFFFF"
            fillOpacity="0.28"
          />
          <circle cx="32" cy="31" r="2.8" fill="#FFFFFF" fillOpacity="0.65" />
          <path d="M23 36C21 31 19 25 18 20" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M41 36C43 31 45 25 46 20" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default LotusSymbol;
