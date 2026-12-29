import React from "react";
import type { ArtifactStage } from "@/lib/constants/artifacts";

export interface SymbolProps {
  className?: string;
  stage?: ArtifactStage;
  fillUrl?: string;
  isOutline?: boolean;
}

export function FirstSparkSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 5L29.5 18.5L43 24L29.5 29.5L24 43L18.5 29.5L5 24L18.5 18.5L24 5Z"
        fill={fill}
        fillOpacity={op}
        stroke="currentColor"
        strokeOpacity={isOutline ? 0.35 : 0.25}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {!isOutline && <circle cx="24" cy="24" r="4" fill="#FFFFFF" fillOpacity="0.65" />}
    </svg>
  );
}

export function Wall72hSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="8" y="13" width="8.5" height="24" rx="2.8" fill={fill} fillOpacity={op} stroke="currentColor" strokeOpacity={isOutline ? 0.35 : 0.2} strokeWidth="1.1" />
      <rect x="19.75" y="7" width="8.5" height="34" rx="2.8" fill={fill} fillOpacity={op} stroke="currentColor" strokeOpacity={isOutline ? 0.35 : 0.2} strokeWidth="1.1" />
      <rect x="31.5" y="13" width="8.5" height="24" rx="2.8" fill={fill} fillOpacity={op} stroke="currentColor" strokeOpacity={isOutline ? 0.35 : 0.2} strokeWidth="1.1" />
      {!isOutline && <rect x="22" y="11" width="2.2" height="26" rx="1.1" fill="#FFFFFF" fillOpacity="0.4" />}
    </svg>
  );
}

export function FullCircleSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M24 6C33.94 6 42 14.06 42 24C42 33.94 33.94 42 24 42C14.06 42 6 33.94 6 24C6 14.06 14.06 6 24 6ZM24 14C18.48 14 14 18.48 14 24C14 29.52 18.48 34 24 34C29.52 34 34 29.52 34 24C34 18.48 29.52 14 24 14Z"
        fill={fill}
        fillOpacity={op}
        stroke="currentColor"
        strokeOpacity={isOutline ? 0.35 : 0.2}
        strokeWidth="1.1"
      />
      <circle cx="24" cy="24" r="4.5" fill={fill} fillOpacity={op} />
      {!isOutline && <circle cx="24" cy="10" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />}
    </svg>
  );
}

export function CleanSweepSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 5L42 24L24 43L6 24L24 5Z"
        fill={fill}
        fillOpacity={op}
        stroke="currentColor"
        strokeOpacity={isOutline ? 0.35 : 0.2}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 24.5L22 30L32 18.5"
        stroke={isOutline ? "currentColor" : "#FFFFFF"}
        strokeOpacity={isOutline ? 0.45 : 0.92}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HalfwayForgeSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="16.5"
        fill={fill}
        fillOpacity={isOutline ? 0.12 : 0.28}
        stroke={fill}
        strokeOpacity={isOutline ? 0.35 : 1}
        strokeWidth="2.8"
      />
      <path
        d="M24 7.5A16.5 16.5 0 0 1 24 40.5V7.5Z"
        fill={fill}
        fillOpacity={op}
      />
      {!isOutline && <line x1="24" y1="6" x2="24" y2="42" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
  );
}

export function KintsugiReturnSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 5L40 12V24.5C40 34.2 33 40 24 43.5C15 40 8 34.2 8 24.5V12L24 5Z"
        fill={fill}
        fillOpacity={op}
        stroke="currentColor"
        strokeOpacity={isOutline ? 0.35 : 0.25}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M13 15L22 23.5L18.5 29.5L28 34L35 38"
        stroke={isOutline ? "currentColor" : "#FFF3B0"}
        strokeOpacity={isOutline ? 0.45 : 0.96}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SovereignFinishSymbol({
  className = "w-7 h-7",
  fillUrl,
  isOutline = false,
}: SymbolProps) {
  const fill = isOutline ? "currentColor" : fillUrl || "currentColor";
  const op = isOutline ? 0.18 : 1;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 33L11.5 14.5L24 23L36.5 14.5L40 33H8Z"
        fill={fill}
        fillOpacity={op}
        stroke="currentColor"
        strokeOpacity={isOutline ? 0.35 : 0.25}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="10" y="35.5" width="28" height="4.5" rx="2.25" fill={fill} fillOpacity={op} />
      <circle cx="24" cy="10" r="2.8" fill={fill} fillOpacity={op} />
      {!isOutline && (
        <>
          <circle cx="11.5" cy="14.5" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="36.5" cy="14.5" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="24" cy="23" r="2.2" fill="#FFFFFF" fillOpacity="0.65" />
        </>
      )}
    </svg>
  );
}
