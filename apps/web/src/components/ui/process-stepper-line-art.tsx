// © 2026 Andrii Boichuk · https://aboichuk.com · Code: MIT License, keep this notice (https://aboichuk.com/privacy/#license) · ref ab-fbf82ebd
"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

export interface ProcessStep {
  title: string;
  description: string;
}

export interface ProcessStepperProps {
  heading?: string;
  headingMuted?: string;
  steps?: ProcessStep[];
  /** Scroll distance per step in svh units. Default: 58. */
  stepLength?: number;
  /** Multiplier for SVG line-art draw speed. Default: 1.05. */
  drawSpeed?: number;
  /** Offset from top of viewport for sticky pinning (px) when a fixed header sits above. Default: 0. */
  stickyTop?: number;
  /** Mobile (< 768px) top offset override (px) when mobile header height differs. */
  stickyTopMobile?: number;
  className?: string;
}

export const NIVARAN_PROCESS_STEPS: ProcessStep[] = [
  {
    title: "Honest baseline",
    description:
      "Answer a calm 10-question check-in for your chosen track to measure severity and map a realistic 21, 35, or 54-day timeline.",
  },
  {
    title: "Tailored protocol",
    description:
      "Receive a daily plan built around your routine—a clear mission, bite-sized actions, nutrition cues, movement, and why each habit works.",
  },
  {
    title: "Steady daily rituals",
    description:
      "Check off tasks at your pace while your living mandala unfolds, streaks compound, and Kintsugi shields cushion rare off-days.",
  },
  {
    title: "Forged milestones",
    description:
      "Every honest day casts your track emblem from Bronze toward Sovereign Gold and unlocks 7 consistency relics inside your private Vault.",
  },
  {
    title: "Lasting sovereignty",
    description:
      "Close your cycle with a grounded rhythm, a completed Sovereign crest, and a privacy-safe proof card—free of personal biometrics.",
  },
];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Gentle ease-in-out detent so each step has a calm reading dwell while staying scroll-responsive. */
function mapProgressWithDetent(progress: number, stepCount: number): number {
  if (stepCount <= 1) return 0;
  const maxIndex = stepCount - 1;
  const raw = clamp(progress, 0, 1) * maxIndex;
  const base = Math.floor(raw);
  if (base >= maxIndex) return maxIndex;
  const local = raw - base;
  const dwellStart = 0.14;
  const dwellEnd = 0.86;
  if (local <= dwellStart) return base;
  if (local >= dwellEnd) return base + 1;
  const u = (local - dwellStart) / (dwellEnd - dwellStart);
  const eased = u * u * (3 - 2 * u);
  return base + eased;
}

/** Find the nearest scrollable ancestor container (or null when window scrolls). */
function getScrollParent(node: HTMLElement | null): HTMLElement | null {
  let parent = node?.parentElement ?? null;
  while (parent) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    const isScrollable =
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      parent.scrollHeight > parent.clientHeight + 2;
    if (isScrollable && parent !== document.documentElement && parent !== document.body) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/** Helper to safely wrap multiline SVG text lines using join/split instead of raw literals. */
function splitLines(text: string): string[] {
  return text.split("\n");
}

function SvgCalloutText({
  x,
  y,
  text,
  anchor = "start",
  className = "",
  style,
}: {
  x: number;
  y: number;
  text: string;
  anchor?: "start" | "middle" | "end";
  className?: string;
  style?: React.CSSProperties;
}) {
  const lines = splitLines(text);
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      className={`ps-t ${className}`.trim()}
      style={style}
    >
      {lines.map((line, i) => (
        <tspan key={`${line}-${i}`} x={x} dy={i === 0 ? 0 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/* =====================================================================
   CUSTOM NIVARAN ARCHITECTURAL LINE-ART SCENES (viewBox="0 0 616 486")
   ===================================================================== */

function SceneBaseline({ halftoneId }: { halftoneId: string }) {
  const calibrationTicks = Array.from({ length: 24 }, (_, i) => i * 15);
  const gaugeTicks = [-170, -145, -120, -90, -60, -35, -10];
  const surveyRows = [228, 258, 288, 318];
  const selectedCols = [2, 1, 3, 2];

  return (
    <g>
      {/* Horizon baseline */}
      <line x1="36" y1="424" x2="580" y2="424" className="ps-z" />

      {/* Calibration background ring & radial dashed guides */}
      <circle cx="324" cy="222" r="168" className="ps-d" />
      <circle cx="324" cy="222" r="186" className="ps-z" />
      {calibrationTicks.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const r1 = deg % 90 === 0 ? 158 : 164;
        const r2 = deg % 90 === 0 ? 176 : 172;
        return (
          <line
            key={`cal-${deg}`}
            x1={324 + Math.cos(rad) * r1}
            y1={222 + Math.sin(rad) * r1}
            x2={324 + Math.cos(rad) * r2}
            y2={222 + Math.sin(rad) * r2}
            className="ps-z"
          />
        );
      })}

      {/* Diagonal construction projections */}
      <line x1="150" y1="92" x2="210" y2="152" className="ps-d" />
      <line x1="498" y1="360" x2="438" y2="300" className="ps-d" />

      {/* Rear offset diagnostic sheet */}
      <rect
        x="166"
        y="94"
        width="246"
        height="282"
        rx="14"
        className="ps-w"
      />
      <rect
        x="166"
        y="94"
        width="246"
        height="282"
        rx="14"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.04 } as React.CSSProperties}
      />

      {/* Front centered diagnostic sheet */}
      <rect
        x="196"
        y="70"
        width="256"
        height="306"
        rx="14"
        className="ps-w"
      />
      <rect
        x="196"
        y="70"
        width="256"
        height="306"
        rx="14"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.08 } as React.CSSProperties}
      />

      {/* Sheet top minimal header marks */}
      <line
        x1="224"
        y1="94"
        x2="288"
        y2="94"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.14 } as React.CSSProperties}
      />
      <circle cx="420" cy="94" r="3" className="ps-o" />
      <circle cx="408" cy="94" r="2.2" className="ps-l" pathLength={1} style={{ "--g": 0.15 } as React.CSSProperties} />

      {/* Semicircular Severity Gauge (3 bands: Minor / Moderate / Severe) */}
      <path
        d="M 294 121 A 64 64 0 0 1 354 121 L 348 134 A 50 50 0 0 0 300 134 Z"
        fill={`url(#${halftoneId})`}
        className="ps-h"
      />
      {/* Minor arc */}
      <path
        d="M 260 176 A 64 64 0 0 1 288 123"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.18 } as React.CSSProperties}
      />
      {/* Moderate arc */}
      <path
        d="M 294 120 A 64 64 0 0 1 354 120"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.22 } as React.CSSProperties}
      />
      {/* Severe arc */}
      <path
        d="M 360 123 A 64 64 0 0 1 388 176"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.26 } as React.CSSProperties}
      />
      {/* Inner delicate baseline arc */}
      <path d="M 276 176 A 48 48 0 0 1 372 176" className="ps-d" />
      {gaugeTicks.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={`gt-${deg}`}
            x1={324 + Math.cos(rad) * 57}
            y1={176 + Math.sin(rad) * 57}
            x2={324 + Math.cos(rad) * 64}
            y2={176 + Math.sin(rad) * 64}
            className="ps-z"
          />
        );
      })}
      {/* Gauge needle pointing toward Moderate */}
      <line
        x1="324"
        y1="176"
        x2="338"
        y2="132"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.3 } as React.CSSProperties}
      />
      <circle cx="324" cy="176" r="4" className="ps-o" />
      <circle cx="338" cy="132" r="2.6" className="ps-o" />

      {/* Divider below gauge */}
      <line x1="220" y1="202" x2="428" y2="202" className="ps-z" />

      {/* 4 minimalist 0-3 survey rows */}
      {surveyRows.map((ry, idx) => (
        <g key={`sr-${ry}`}>
          <line
            x1="224"
            y1={ry}
            x2={idx % 2 === 0 ? 316 : 302}
            y2={ry}
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.32 + idx * 0.04 } as React.CSSProperties}
          />
          {[0, 1, 2, 3].map((col) => {
            const cx = 352 + col * 22;
            const selected = selectedCols[idx] === col;
            return (
              <g key={`r-${idx}-${col}`}>
                <circle
                  cx={cx}
                  cy={ry}
                  r="5.5"
                  pathLength={1}
                  className="ps-l"
                  style={{ "--g": 0.36 + idx * 0.04 } as React.CSSProperties}
                />
                {selected && <circle cx={cx} cy={ry} r="2.4" className="ps-o" />}
              </g>
            );
          })}
        </g>
      ))}

      {/* Timeline mapping bar (21 / 35 / 54 days) */}
      <line x1="224" y1="352" x2="424" y2="352" className="ps-z" />
      <line
        x1="224"
        y1="352"
        x2="348"
        y2="352"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.5 } as React.CSSProperties}
      />
      {[224, 324, 424].map((tx, i) => (
        <g key={`tl-${tx}`}>
          <line x1={tx} y1="346" x2={tx} y2="358" className="ps-l" pathLength={1} style={{ "--g": 0.52 + i * 0.03 } as React.CSSProperties} />
          {i === 1 && <circle cx={tx} cy="352" r="3" className="ps-o" />}
        </g>
      ))}

      {/* Outward leaders + crisp mono callout labels */}
      <line x1="382" y1="138" x2="472" y2="114" className="ps-d" />
      <circle cx="382" cy="138" r="2.2" className="ps-o" />
      <SvgCalloutText x={478} y={117} text={"Severity\nindex"} />

      <line x1="196" y1="262" x2="132" y2="262" className="ps-d" />
      <circle cx="196" cy="262" r="2.2" className="ps-o" />
      <SvgCalloutText x={126} y={260} anchor="end" text={"10\nquestions"} />

      <line x1="428" y1="352" x2="474" y2="352" className="ps-d" />
      <circle cx="428" cy="352" r="2.2" className="ps-o" />
      <SvgCalloutText x={480} y={355} text="21–54 days" />
    </g>
  );
}

function SceneProtocol({ halftoneId }: { halftoneId: string }) {
  return (
    <g>
      {/* Horizon baseline */}
      <line x1="36" y1="424" x2="580" y2="424" className="ps-z" />

      {/* Subtle architectural frame marks */}
      <line x1="76" y1="68" x2="76" y2="90" className="ps-z" />
      <line x1="76" y1="68" x2="98" y2="68" className="ps-z" />
      <line x1="540" y1="398" x2="540" y2="376" className="ps-z" />
      <line x1="540" y1="398" x2="518" y2="398" className="ps-z" />

      {/* Rear angled "science note" card */}
      <g transform="rotate(5.5 398 228)">
        <rect x="298" y="96" width="194" height="262" rx="13" className="ps-w" />
        <rect
          x="298"
          y="96"
          width="194"
          height="262"
          rx="13"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.06 } as React.CSSProperties}
        />
        {/* Halftone top margin accent */}
        <rect
          x="320"
          y="120"
          width="86"
          height="14"
          rx="4"
          fill={`url(#${halftoneId})`}
          className="ps-h"
        />
        <line x1="320" y1="152" x2="466" y2="152" className="ps-z" />

        {/* Minimalist habit-loop curve inside science note */}
        <path
          d="M 326 226 C 354 226, 368 176, 404 176 C 430 176, 444 202, 466 196"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.24 } as React.CSSProperties}
        />
        <line x1="324" y1="226" x2="468" y2="226" className="ps-d" />
        <circle cx="404" cy="176" r="2.8" className="ps-o" />

        {/* Paragraph lines */}
        {[256, 274, 292, 310].map((ly, i) => (
          <line
            key={`sn-${ly}`}
            x1="322"
            y1={ly}
            x2={i === 3 ? 416 : 464}
            y2={ly}
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.34 + i * 0.04 } as React.CSSProperties}
          />
        ))}
        <circle cx="464" cy="336" r="3" className="ps-o" />
      </g>

      {/* Front sanctuary blueprint card */}
      <rect x="114" y="76" width="254" height="308" rx="14" className="ps-w" />
      <rect
        x="114"
        y="76"
        width="254"
        height="308"
        rx="14"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.1 } as React.CSSProperties}
      />

      {/* Card header */}
      <line
        x1="138"
        y1="104"
        x2="232"
        y2="104"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.16 } as React.CSSProperties}
      />
      <rect
        x="312"
        y="94"
        width="32"
        height="20"
        rx="6"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.18 } as React.CSSProperties}
      />
      <text x="328" y="108" textAnchor="middle" className="ps-t" style={{ fontSize: "9px" }}>
        01
      </text>
      <line x1="138" y1="126" x2="344" y2="126" className="ps-z" />

      {/* Block 1: Daily Mission */}
      <rect
        x="138"
        y="142"
        width="206"
        height="54"
        rx="9"
        fill={`url(#${halftoneId})`}
        className="ps-h"
      />
      <rect
        x="138"
        y="142"
        width="206"
        height="54"
        rx="9"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.22 } as React.CSSProperties}
      />
      <circle cx="158" cy="169" r="9" pathLength={1} className="ps-l" style={{ "--g": 0.26 } as React.CSSProperties} />
      <circle cx="158" cy="169" r="2.6" className="ps-o" />
      <line x1="180" y1="162" x2="316" y2="162" pathLength={1} className="ps-l" style={{ "--g": 0.28 } as React.CSSProperties} />
      <line x1="180" y1="178" x2="274" y2="178" pathLength={1} className="ps-l" style={{ "--g": 0.3 } as React.CSSProperties} />

      {/* Block 2: Body & Mind 3 micro-tiles (leaf, water, movement) */}
      {[0, 1, 2].map((i) => {
        const tx = 138 + i * 72;
        return (
          <rect
            key={`tile-${i}`}
            x={tx}
            y="212"
            width="62"
            height="62"
            rx="10"
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.32 + i * 0.04 } as React.CSSProperties}
          />
        );
      })}
      {/* Leaf glyph */}
      <path
        d="M 169 256 C 155 248, 155 232, 169 226 C 183 232, 183 248, 169 256 Z"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.38 } as React.CSSProperties}
      />
      <line x1="169" y1="256" x2="169" y2="233" pathLength={1} className="ps-l" style={{ "--g": 0.4 } as React.CSSProperties} />
      {/* Water droplet glyph */}
      <path
        d="M 241 226 C 241 226, 229 241, 229 247 A 12 12 0 0 0 253 247 C 253 241, 241 226, 241 226 Z"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.42 } as React.CSSProperties}
      />
      {/* Movement arc/pulse glyph */}
      <path
        d="M 297 248 L 305 248 L 310 232 L 317 254 L 322 242 L 329 242"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.44 } as React.CSSProperties}
      />

      {/* Block 3: Bite-sized routine steps */}
      <rect
        x="138"
        y="290"
        width="206"
        height="72"
        rx="9"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.46 } as React.CSSProperties}
      />
      {[310, 328, 346].map((ry, i) => (
        <g key={`rt-${ry}`}>
          <circle cx="156" cy={ry} r="2.2" className="ps-o" />
          <line
            x1="170"
            y1={ry}
            x2={i === 2 ? 276 : 316}
            y2={ry}
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.48 + i * 0.03 } as React.CSSProperties}
          />
        </g>
      ))}

      {/* Dashed connector guides linking front card to science note */}
      <line x1="344" y1="168" x2="394" y2="176" className="ps-d" />
      <circle cx="344" cy="168" r="2.2" className="ps-o" />
      <line x1="344" y1="244" x2="390" y2="274" className="ps-d" />

      {/* Crisp mono labels */}
      <line x1="114" y1="168" x2="78" y2="168" className="ps-d" />
      <SvgCalloutText x={72} y={165} anchor="end" text={"Daily\nmission"} />

      <line x1="114" y1="244" x2="78" y2="244" className="ps-d" />
      <SvgCalloutText x={72} y={241} anchor="end" text={"Body\n& mind"} />

      <line x1="482" y1="322" x2="516" y2="338" className="ps-d" />
      <circle cx="482" cy="322" r="2.2" className="ps-o" />
      <SvgCalloutText x={522} y={336} text={"Why it\nworks"} />
    </g>
  );
}

function SceneRituals({ halftoneId }: { halftoneId: string }) {
  const petalAngles = Array.from({ length: 8 }, (_, i) => i * 45);
  const checkRows = [166, 208, 250, 292];

  return (
    <g>
      {/* Horizon baseline */}
      <line x1="36" y1="424" x2="580" y2="424" className="ps-z" />

      {/* Left: Checklist card */}
      <rect x="76" y="106" width="212" height="232" rx="14" className="ps-w" />
      <rect
        x="76"
        y="106"
        width="212"
        height="232"
        rx="14"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.06 } as React.CSSProperties}
      />
      {/* Progress bar at top of card */}
      <line x1="100" y1="132" x2="264" y2="132" className="ps-z" />
      <line
        x1="100"
        y1="132"
        x2="214"
        y2="132"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.14 } as React.CSSProperties}
      />
      <circle cx="214" cy="132" r="2.6" className="ps-o" />

      {/* 4 minimalist task check rows */}
      {checkRows.map((cy, idx) => {
        const done = idx < 3;
        return (
          <g key={`chk-${cy}`}>
            {idx === 2 && (
              <rect
                x="92"
                y={cy - 14}
                width="180"
                height="28"
                rx="7"
                fill={`url(#${halftoneId})`}
                className="ps-h"
              />
            )}
            <rect
              x="100"
              y={cy - 8}
              width="16"
              height="16"
              rx="4.5"
              pathLength={1}
              className="ps-l"
              style={{ "--g": 0.18 + idx * 0.05 } as React.CSSProperties}
            />
            {done && (
              <path
                d={`M 104 ${cy} L 107.2 ${cy + 3.2} L 112.5 ${cy - 3.2}`}
                pathLength={1}
                className="ps-l"
                style={{ "--g": 0.24 + idx * 0.05 } as React.CSSProperties}
              />
            )}
            <line
              x1="130"
              y1={cy}
              x2={done ? 248 - idx * 14 : 216}
              y2={cy}
              pathLength={1}
              className="ps-l"
              style={{ "--g": 0.2 + idx * 0.05 } as React.CSSProperties}
            />
          </g>
        );
      })}

      {/* Subtle 7-day strip below checklist */}
      <line x1="76" y1="366" x2="288" y2="366" className="ps-d" />
      {Array.from({ length: 7 }, (_, i) => {
        const rx = 80 + i * 30;
        const filled = i < 4;
        return (
          <g key={`day-${i}`}>
            <rect
              x={rx}
              y="356"
              width="20"
              height="20"
              rx="6"
              fill={filled ? `url(#${halftoneId})` : "none"}
              className={filled ? "ps-h" : ""}
            />
            <rect
              x={rx}
              y="356"
              width="20"
              height="20"
              rx="6"
              pathLength={1}
              className="ps-l"
              style={{ "--g": 0.34 + i * 0.025 } as React.CSSProperties}
            />
            {filled && <circle cx={rx + 10} cy="366" r="2.1" className="ps-o" />}
          </g>
        );
      })}

      {/* Dashed flow connector from checklist to mandala */}
      <path d="M 288 202 C 312 202, 316 198, 336 198" className="ps-d" />
      <circle cx="288" cy="202" r="2.2" className="ps-o" />
      <path d="M 288 366 C 344 366, 360 356, 390 350" className="ps-d" />

      {/* Right: Symmetrical Unfolding Living Mandala */}
      <circle cx="430" cy="198" r="98" className="ps-d" />
      <circle
        cx="430"
        cy="198"
        r="84"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.24 } as React.CSSProperties}
      />
      <circle cx="430" cy="198" r="38" fill={`url(#${halftoneId})`} className="ps-h" />
      <circle
        cx="430"
        cy="198"
        r="54"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.3 } as React.CSSProperties}
      />
      <circle
        cx="430"
        cy="198"
        r="24"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.36 } as React.CSSProperties}
      />
      {petalAngles.map((deg, idx) => (
        <g key={`mp-${deg}`} transform={`rotate(${deg} 430 198)`}>
          <path
            d="M 430 116 C 446 138, 446 162, 430 174 C 414 162, 414 138, 430 116 Z"
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.28 + idx * 0.028 } as React.CSSProperties}
          />
          <circle cx="430" cy="116" r="2" className="ps-o" />
        </g>
      ))}
      <circle cx="430" cy="198" r="4" className="ps-o" />

      {/* Below Mandala: Minimalist Kintsugi Shield with subtle repair seam */}
      <path
        d="M 430 318 L 456 327 C 456 350, 446 368, 430 378 C 414 368, 404 350, 404 327 Z"
        className="ps-w"
      />
      <path
        d="M 430 318 L 456 327 C 456 350, 446 368, 430 378 C 414 368, 404 350, 404 327 Z"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.48 } as React.CSSProperties}
      />
      {/* Delicate hairline Kintsugi repair seam */}
      <path
        d="M 412 342 L 424 348 L 434 339 L 448 352"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.56 } as React.CSSProperties}
      />
      <circle cx="434" cy="339" r="2.4" className="ps-o" />

      {/* Mono callout labels */}
      <SvgCalloutText x={76} y={88} text="Check-ins" />
      <SvgCalloutText x={430} y={80} anchor="middle" text="Living mandala" />
      <line x1="464" y1="348" x2="492" y2="348" className="ps-d" />
      <SvgCalloutText x={498} y={345} text={"Kintsugi\nshield"} />
    </g>
  );
}

function SceneMilestones({ halftoneId }: { halftoneId: string }) {
  const pedestals = [146, 254, 362, 470];
  const relics = [132, 190, 248, 306, 364, 422, 480];

  const hexPoints = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = ((i * 60 - 30) * Math.PI) / 180;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    }).join(" ");

  return (
    <g>
      {/* Horizon baseline */}
      <line x1="36" y1="424" x2="580" y2="424" className="ps-z" />

      {/* Subtle Vault outer architectural frame */}
      <rect x="68" y="72" width="480" height="328" rx="18" className="ps-d" />
      {/* Corner ticks */}
      <path d="M 68 92 L 68 72 L 88 72" className="ps-l" pathLength={1} style={{ "--g": 0.04 } as React.CSSProperties} />
      <path d="M 528 72 L 548 72 L 548 92" className="ps-l" pathLength={1} style={{ "--g": 0.05 } as React.CSSProperties} />
      <path d="M 68 380 L 68 400 L 88 400" className="ps-l" pathLength={1} style={{ "--g": 0.06 } as React.CSSProperties} />
      <path d="M 528 400 L 548 400 L 548 380" className="ps-l" pathLength={1} style={{ "--g": 0.07 } as React.CSSProperties} />

      {/* Upper Row: 4 Arched Pedestals */}
      {pedestals.map((cx, i) => (
        <g key={`ped-${cx}`}>
          {/* Ascending halo arc behind emblem */}
          <path
            d={`M ${cx - 30} 182 A 30 30 0 0 1 ${cx + 30} 182`}
            className="ps-d"
          />
          {/* Arched pedestal frame */}
          <path
            d={`M ${cx - 42} 248 L ${cx - 42} 166 A 42 42 0 0 1 ${cx + 42} 166 L ${cx + 42} 248 Z`}
            className="ps-w"
          />
          {i === 0 && (
            <path
              d={`M ${cx - 42} 248 L ${cx - 42} 214 L ${cx + 42} 214 L ${cx + 42} 248 Z`}
              fill={`url(#${halftoneId})`}
              className="ps-h"
            />
          )}
          <path
            d={`M ${cx - 42} 248 L ${cx - 42} 166 A 42 42 0 0 1 ${cx + 42} 166 L ${cx + 42} 248 Z`}
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.1 + i * 0.05 } as React.CSSProperties}
          />
          {/* Pedestal plinth line */}
          <line x1={cx - 26} y1="234" x2={cx + 26} y2="234" className="ps-z" />
        </g>
      ))}

      {/* Emblem 1: Still Hourglass (sm) at cx=146 */}
      <g>
        <line x1="130" y1="158" x2="162" y2="158" pathLength={1} className="ps-l" style={{ "--g": 0.24 } as React.CSSProperties} />
        <line x1="130" y1="210" x2="162" y2="210" pathLength={1} className="ps-l" style={{ "--g": 0.26 } as React.CSSProperties} />
        <path
          d="M 134 158 L 158 158 L 146 184 L 158 210 L 134 210 L 146 184 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.28 } as React.CSSProperties}
        />
        <line x1="140" y1="201" x2="152" y2="201" className="ps-z" />
        <circle cx="146" cy="192" r="1.8" className="ps-o" />
      </g>

      {/* Emblem 2: Prana Lotus (sa) at cx=254 */}
      <g>
        <path
          d="M 254 154 C 266 170, 266 194, 254 206 C 242 194, 242 170, 254 154 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.3 } as React.CSSProperties}
        />
        <path
          d="M 254 206 C 236 200, 228 184, 232 170 C 242 174, 250 188, 254 206 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.33 } as React.CSSProperties}
        />
        <path
          d="M 254 206 C 272 200, 280 184, 276 170 C 266 174, 258 188, 254 206 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.35 } as React.CSSProperties}
        />
        <path d="M 234 212 Q 254 218 274 212" className="ps-z" />
        <circle cx="254" cy="184" r="2" className="ps-o" />
      </g>

      {/* Emblem 3: North Star Compass (gm) at cx=362 */}
      <g>
        <circle
          cx="362"
          cy="184"
          r="24"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.36 } as React.CSSProperties}
        />
        <path
          d="M 362 156 L 368 178 L 390 184 L 368 190 L 362 212 L 356 190 L 334 184 L 356 178 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.39 } as React.CSSProperties}
        />
        <circle cx="362" cy="184" r="2.6" className="ps-o" />
      </g>

      {/* Emblem 4: Vitality Leaf (jf) at cx=470 */}
      <g>
        <path
          d="M 470 156 C 492 168, 492 198, 470 212 C 448 198, 448 168, 470 156 Z"
          pathLength={1}
          className="ps-l"
          style={{ "--g": 0.42 } as React.CSSProperties}
        />
        <line x1="470" y1="212" x2="470" y2="168" pathLength={1} className="ps-l" style={{ "--g": 0.44 } as React.CSSProperties} />
        <line x1="470" y1="192" x2="480" y2="182" className="ps-z" />
        <line x1="470" y1="184" x2="460" y2="174" className="ps-z" />
        <circle cx="470" cy="212" r="2" className="ps-o" />
      </g>

      {/* Divider shelf rule */}
      <line x1="100" y1="276" x2="516" y2="276" className="ps-z" />

      {/* Lower Shelf: 7 Relic Medallions (first 3 shaded with halftone progression) */}
      {relics.map((rx, idx) => {
        const isHex = idx % 2 === 1;
        const unlocked = idx < 3;
        return (
          <g key={`rel-${rx}`}>
            {isHex ? (
              <>
                {unlocked && (
                  <polygon
                    points={hexPoints(rx, 336, 20)}
                    fill={`url(#${halftoneId})`}
                    className="ps-h"
                  />
                )}
                <polygon
                  points={hexPoints(rx, 336, 20)}
                  pathLength={1}
                  className="ps-l"
                  style={{ "--g": 0.46 + idx * 0.03 } as React.CSSProperties}
                />
              </>
            ) : (
              <>
                {unlocked && (
                  <circle cx={rx} cy="336" r="20" fill={`url(#${halftoneId})`} className="ps-h" />
                )}
                <circle
                  cx={rx}
                  cy="336"
                  r="20"
                  pathLength={1}
                  className="ps-l"
                  style={{ "--g": 0.46 + idx * 0.03 } as React.CSSProperties}
                />
              </>
            )}
            <circle
              cx={rx}
              cy="336"
              r={unlocked ? 3.2 : 1.8}
              className={unlocked ? "ps-o" : "ps-z"}
            />
          </g>
        );
      })}

      {/* Mono callout labels */}
      <SvgCalloutText x={104} y={98} text="4 track emblems" />
      <SvgCalloutText x={104} y={300} text="7 relics" />
      <SvgCalloutText x={516} y={386} anchor="end" text="Private vault" />
    </g>
  );
}

function SceneSovereignty({ halftoneId }: { halftoneId: string }) {
  const rays12 = Array.from({ length: 12 }, (_, i) => i * 30);
  const milestonePts: Array<[number, number]> = [
    [96, 358],
    [164, 336],
    [232, 306],
    [300, 282],
  ];

  return (
    <g>
      {/* Horizon baseline */}
      <line x1="36" y1="424" x2="580" y2="424" className="ps-z" />

      {/* Left/Center: Radiant Symmetrical Sovereign Mandala Crest */}
      <circle cx="222" cy="196" r="112" className="ps-d" />
      <circle
        cx="222"
        cy="196"
        r="94"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.08 } as React.CSSProperties}
      />
      <circle cx="222" cy="196" r="64" fill={`url(#${halftoneId})`} className="ps-h" />
      <circle
        cx="222"
        cy="196"
        r="64"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.16 } as React.CSSProperties}
      />
      <circle
        cx="222"
        cy="196"
        r="34"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.24 } as React.CSSProperties}
      />
      {rays12.map((deg, idx) => (
        <g key={`sov-${deg}`} transform={`rotate(${deg} 222 196)`}>
          <path
            d="M 222 104 C 236 126, 236 150, 222 162 C 208 150, 208 126, 222 104 Z"
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.18 + idx * 0.02 } as React.CSSProperties}
          />
          <line x1="222" y1="88" x2="222" y2="98" className="ps-z" />
        </g>
      ))}
      <polygon
        points="222,172 246,196 222,220 198,196"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.36 } as React.CSSProperties}
      />
      <circle cx="222" cy="196" r="4.5" className="ps-o" />

      {/* Dashed link between Sovereign crest and Proof Card */}
      <line x1="334" y1="164" x2="378" y2="164" className="ps-d" />
      <circle cx="334" cy="164" r="2.2" className="ps-o" />

      {/* Smooth upward progression curve (Unbroken rhythm) */}
      <path
        d="M 64 368 C 122 356, 174 334, 232 306 C 282 282, 326 270, 360 264"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.4 } as React.CSSProperties}
      />
      <path d="M 64 368 L 64 424" className="ps-d" />
      <path d="M 232 306 L 232 424" className="ps-d" />
      {milestonePts.map(([mx, my], i) => (
        <circle
          key={`ms-${i}`}
          cx={mx}
          cy={my}
          r={i === milestonePts.length - 1 ? 3.5 : 2.5}
          className="ps-o"
        />
      ))}

      {/* Right: Framed Privacy-Safe Proof Card Outline */}
      <rect x="378" y="106" width="172" height="248" rx="14" className="ps-w" />
      <rect
        x="378"
        y="106"
        width="172"
        height="248"
        rx="14"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.28 } as React.CSSProperties}
      />
      {/* Delicate inset border */}
      <rect x="387" y="115" width="154" height="230" rx="9" className="ps-d" />

      {/* Small Sovereign crest placeholder */}
      <circle cx="464" cy="162" r="26" fill={`url(#${halftoneId})`} className="ps-h" />
      <circle
        cx="464"
        cy="162"
        r="26"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.38 } as React.CSSProperties}
      />
      <path
        d="M 464 144 L 469 157 L 482 162 L 469 167 L 464 180 L 459 167 L 446 162 L 459 157 Z"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.44 } as React.CSSProperties}
      />
      <circle cx="464" cy="162" r="2.2" className="ps-o" />

      {/* 3 clean summary bars (Track, Timeline, Severity Cleared — zero biometrics) */}
      <line x1="406" y1="210" x2="522" y2="210" className="ps-z" />
      {[232, 256, 280].map((by, i) => (
        <g key={`pb-${by}`}>
          <line x1="408" y1={by} x2="438" y2={by} className="ps-z" />
          <line
            x1="452"
            y1={by}
            x2={i === 1 ? 514 : 520}
            y2={by}
            pathLength={1}
            className="ps-l"
            style={{ "--g": 0.48 + i * 0.04 } as React.CSSProperties}
          />
        </g>
      ))}

      {/* Subtle circular Seal */}
      <circle
        cx="508"
        cy="318"
        r="17"
        pathLength={1}
        className="ps-l"
        style={{ "--g": 0.56 } as React.CSSProperties}
      />
      <circle cx="508" cy="318" r="12.5" className="ps-d" />
      <circle cx="508" cy="318" r="2.2" className="ps-o" />
      <line x1="408" y1="318" x2="464" y2="318" className="ps-z" />

      {/* Mono callout labels */}
      <SvgCalloutText x={222} y={70} anchor="middle" text="Sovereign crest" />
      <SvgCalloutText x={72} y={398} text="Unbroken rhythm" />
      <SvgCalloutText x={464} y={380} anchor="middle" text="Proof card" />
    </g>
  );
}

/* =====================================================================
   MAIN COMPONENT
   ===================================================================== */

export function ProcessStepper({
  heading = "5 steps",
  headingMuted = "from honest check-in to lasting rhythm",
  steps = NIVARAN_PROCESS_STEPS,
  stepLength = 58,
  drawSpeed = 1.05,
  stickyTop = 0,
  stickyTopMobile,
  className = "",
}: ProcessStepperProps) {
  const uid = useId().replace(/:/g, "");
  const gooId = `ps-goo-${uid}`;
  const halftoneId = `ps-ht-${uid}`;

  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  // Smooth spring-lagged lead & trail positions for goo stretching/necking + sideways filmstrip
  const targetPosRef = useRef(0);
  const leadPosRef = useRef(0);
  const trailPosRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [leadPos, setLeadPos] = useState(0);
  const [trailPos, setTrailPos] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const resolvedMobileTop = stickyTopMobile ?? stickyTop;

  const stepCount = steps.length;
  const maxIndex = Math.max(1, stepCount - 1);
  const subDivisions = 5;
  const totalTicks = maxIndex * subDivisions + 1;

  // Track prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Measure scroll progress & drive smooth goo-pill physics + sideways slide
  useEffect(() => {
    const track = trackRef.current;
    const stickyEl = stickyRef.current;
    if (!track || !stickyEl || stepCount === 0) return;

    const scrollParent = getScrollParent(track);

    const readProgress = () => {
      const rect = track.getBoundingClientRect();
      const stickyTopPx = parseFloat(window.getComputedStyle(stickyEl).top) || 0;
      const stickyH = stickyEl.getBoundingClientRect().height || window.innerHeight;
      const parentTop = scrollParent ? scrollParent.getBoundingClientRect().top : 0;
      const scrollable = Math.max(1, rect.height - stickyH);
      const passed = parentTop + stickyTopPx - rect.top;
      return clamp(passed / scrollable, 0, 1);
    };

    const tick = () => {
      rafRef.current = 0;
      const target = targetPosRef.current;
      if (reducedMotion) {
        leadPosRef.current = target;
        trailPosRef.current = target;
        setLeadPos(target);
        setTrailPos(target);
        return;
      }

      const nextLead = leadPosRef.current + (target - leadPosRef.current) * 0.24;
      const nextTrail = trailPosRef.current + (target - trailPosRef.current) * 0.11;
      const settled =
        Math.abs(target - nextLead) < 0.001 && Math.abs(target - nextTrail) < 0.001;

      leadPosRef.current = settled ? target : nextLead;
      trailPosRef.current = settled ? target : nextTrail;

      setLeadPos(leadPosRef.current);
      setTrailPos(trailPosRef.current);

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      const p = readProgress();
      const mapped = mapProgressWithDetent(p, stepCount);
      targetPosRef.current = mapped;
      const nearest = clamp(Math.round(mapped), 0, stepCount - 1);
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    // Initial sync
    onScroll();

    const targetEl: Window | HTMLElement = scrollParent ?? window;
    targetEl.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      targetEl.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [stepCount, reducedMotion]);

  const jumpToStep = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const stickyEl = stickyRef.current;
      if (!track || !stickyEl || stepCount <= 1) return;
      const scrollParent = getScrollParent(track);
      const stickyTopPx = parseFloat(window.getComputedStyle(stickyEl).top) || 0;
      const stickyH = stickyEl.getBoundingClientRect().height || window.innerHeight;
      const scrollable = Math.max(0, track.offsetHeight - stickyH);
      const targetProgress = clamp(index / (stepCount - 1), 0, 1);

      if (scrollParent) {
        const trackTopInParent = track.offsetTop;
        scrollParent.scrollTo({
          top: trackTopInParent + targetProgress * scrollable - stickyTopPx,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      } else {
        const absoluteTop = track.getBoundingClientRect().top + window.scrollY - stickyTopPx;
        window.scrollTo({
          top: absoluteTop + targetProgress * scrollable,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    },
    [stepCount, reducedMotion]
  );

  const onRulerKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        jumpToStep(Math.min(stepCount - 1, activeIndex + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        jumpToStep(Math.max(0, activeIndex - 1));
      }
    },
    [activeIndex, jumpToStep, stepCount]
  );

  // Percentage positions for lead/trail goo blobs along ruler width
  const leadPct = (leadPos / maxIndex) * 100;
  const trailPct = (trailPos / maxIndex) * 100;
  const stretchDelta = Math.abs(leadPos - trailPos);

  // Edge-flip logic for compact tooltip & floating index badge
  const edgeAlign: "left" | "center" | "right" =
    leadPct < 18 ? "left" : leadPct > 82 ? "right" : "center";
  const tooltipTransform =
    edgeAlign === "left"
      ? "translateX(-12%)"
      : edgeAlign === "right"
        ? "translateX(-88%)"
        : "translateX(-50%)";

  const activeStep = steps[activeIndex] ?? steps[0];

  const scenes = useMemo(
    () => [
      <SceneBaseline key="scene-0" halftoneId={halftoneId} />,
      <SceneProtocol key="scene-1" halftoneId={halftoneId} />,
      <SceneRituals key="scene-2" halftoneId={halftoneId} />,
      <SceneMilestones key="scene-3" halftoneId={halftoneId} />,
      <SceneSovereignty key="scene-4" halftoneId={halftoneId} />,
    ],
    [halftoneId]
  );

  const drawDuration = reducedMotion ? 0 : Math.max(0.35, 0.9 / Math.max(0.35, drawSpeed));
  const trackMinHeight = `calc(100svh - var(--ps-sticky-top, 0px) + ${Math.max(1, stepCount - 1) * stepLength + 20}svh)`;

  return (
    <section
      className={`ps-root relative w-full font-sans ${className}`.trim()}
      aria-label="Process steps"
      style={
        {
          "--ps-sticky-top": `${resolvedMobileTop}px`,
          "--ps-sticky-top-desktop": `${stickyTop}px`,
        } as React.CSSProperties
      }
    >
      <style>{`
        .ps-root {
          --ps-canvas: #F7F8F3;
          --ps-well: #EFEAE1;
          --ps-plate: rgba(45, 34, 26, 0.035);
          --ps-plate-bg: #F3EFE7;
          --ps-ink: #2D221A;
          --ps-pill-bg: #2D221A;
          --ps-pill-fg: #FAF8F5;
          --ps-muted: #6B5D50;
          --ps-line: #CFC6B9;
          --ps-line-soft: rgba(45, 34, 26, 0.16);
          --ps-line-subtle: rgba(45, 34, 26, 0.09);
          --ps-ht-dot: rgba(45, 34, 26, 0.22);
          --ps-draw-dur: ${drawDuration}s;
          background-color: var(--ps-canvas);
          color: var(--ps-ink);
        }

        @media (min-width: 768px) {
          .ps-root {
            --ps-sticky-top: var(--ps-sticky-top-desktop, 0px);
          }
        }

        .ps-sticky-stage {
          position: sticky;
          top: var(--ps-sticky-top, 0px);
          height: calc(100svh - var(--ps-sticky-top, 0px));
        }

        html.dark .ps-root {
          --ps-canvas: #161310;
          --ps-well: rgba(255, 255, 255, 0.045);
          --ps-plate: rgba(226, 186, 145, 0.045);
          --ps-plate-bg: #1D1814;
          --ps-ink: #F5EFEB;
          --ps-pill-bg: #EFE7DC;
          --ps-pill-fg: #1C1612;
          --ps-muted: #C2B2A3;
          --ps-line: #4A3E34;
          --ps-line-soft: rgba(226, 186, 145, 0.26);
          --ps-line-subtle: rgba(245, 239, 235, 0.12);
          --ps-ht-dot: rgba(226, 186, 145, 0.26);
        }

        /* SVG line-art architectural layer classes */
        .ps-svg .ps-z {
          fill: none;
          stroke: var(--ps-line-subtle);
          stroke-width: 1;
        }
        .ps-svg .ps-d {
          fill: none;
          stroke: var(--ps-line-soft);
          stroke-width: 1;
          stroke-dasharray: 3.5 4.5;
        }
        .ps-svg .ps-w {
          fill: var(--ps-plate-bg);
          stroke: none;
        }
        .ps-svg .ps-l {
          fill: none;
          stroke: var(--ps-ink);
          stroke-width: 1.15;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 1;
          stroke-dashoffset: 1;
          transition: stroke-dashoffset var(--ps-draw-dur) cubic-bezier(0.22, 1, 0.36, 1);
          transition-delay: calc(var(--g, 0) * 0.45s);
        }
        .ps-svg[data-active="true"] .ps-l {
          stroke-dashoffset: 0;
        }
        .ps-svg .ps-h {
          opacity: 0;
          transition: opacity calc(var(--ps-draw-dur) * 0.8) ease;
          transition-delay: 0.18s;
        }
        .ps-svg[data-active="true"] .ps-h {
          opacity: 1;
        }
        .ps-svg .ps-o {
          fill: var(--ps-ink);
          opacity: 0;
          transition: opacity 0.4s ease;
          transition-delay: 0.25s;
        }
        .ps-svg[data-active="true"] .ps-o {
          opacity: 1;
        }
        .ps-svg .ps-t {
          fill: var(--ps-muted);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
          font-size: 10.5px;
          letter-spacing: 0.06em;
          opacity: 0;
          transition: opacity 0.45s ease;
          transition-delay: 0.28s;
        }
        .ps-svg[data-active="true"] .ps-t {
          opacity: 1;
        }

        /* Sideways filmstrip reveal track */
        .ps-filmstrip {
          display: flex;
          height: 100%;
          will-change: transform;
        }
        .ps-slide {
          flex: 0 0 auto;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: opacity 0.35s ease;
        }
        .ps-slide[data-near="false"] {
          opacity: 0.22;
        }
        .ps-slide[data-near="true"] {
          opacity: 1;
        }

        @keyframes psSlideIn {
          from {
            opacity: 0;
            transform: translateX(14px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .ps-copy-active {
          animation: psSlideIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        /* Gooey capsule styling */
        .ps-goo-blob {
          position: absolute;
          top: 50%;
          border-radius: 9999px;
          background-color: var(--ps-pill-bg);
          transform: translate(-50%, -50%);
          will-change: left, width;
        }

        @media (prefers-reduced-motion: reduce) {
          .ps-svg .ps-l {
            stroke-dashoffset: 0 !important;
            transition: none !important;
          }
          .ps-svg .ps-h,
          .ps-svg .ps-o,
          .ps-svg .ps-t,
          .ps-slide {
            opacity: 1 !important;
            transition: none !important;
          }
          .ps-copy-active {
            animation: none !important;
          }
        }
      `}</style>

      {/* Hidden SVG filter definition for liquid gooey pill stretching/necking */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={gooId} colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Scroll Track */}
      <div
        ref={trackRef}
        className="relative w-full"
        style={{ height: trackMinHeight }}
      >
        {/* Sticky Viewport (locks cleanly while scenes glide sideways) */}
        <div
          ref={stickyRef}
          className="ps-sticky-stage w-full flex flex-col justify-between px-5 sm:px-8 lg:px-12 py-5 sm:py-7 lg:py-8"
        >
          {/* Main Split Stage */}
          <div className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-14 items-center justify-center">
            {/* Left Copy Column (Desktop) + Compact Header (Mobile) */}
            <div className="w-full lg:col-span-5 flex flex-col justify-center space-y-4 lg:space-y-7 shrink-0">
              {/* Heading */}
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--ps-muted)]">
                  How NIVARAN Works
                </p>
                <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.1] text-[var(--ps-ink)]">
                  <span>{heading}</span>{" "}
                  <span className="font-normal text-[var(--ps-muted)]">{headingMuted}</span>
                </h2>
              </div>

              {/* Active Step Description (Desktop full block — glides sideways on step change) */}
              <div
                className="hidden lg:block min-h-[144px] pt-2 border-t border-[var(--ps-line-subtle)] overflow-x-clip"
                aria-live="polite"
              >
                <div key={`copy-${activeIndex}`} className="ps-copy-active">
                  <div className="flex items-center gap-3 mb-2.5 pt-3">
                    <span className="font-mono text-xs font-medium tracking-[0.12em] px-2.5 py-0.5 rounded-full bg-[var(--ps-pill-bg)] text-[var(--ps-pill-fg)]">
                      {pad2(activeIndex + 1)}
                    </span>
                    <h3 className="text-xl font-semibold tracking-tight text-[var(--ps-ink)]">
                      {activeStep.title}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-[var(--ps-muted)] max-w-md text-pretty">
                    {activeStep.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Architectural Line-Art Plate (Scroll-locked sideways filmstrip) */}
            <div className="w-full lg:col-span-7 flex-1 min-h-0 flex items-center justify-center py-3 lg:py-0">
              <div
                className="relative w-full max-w-[616px] aspect-[616/486] rounded-2xl border overflow-hidden"
                style={{
                  backgroundColor: "var(--ps-plate)",
                  borderColor: "var(--ps-line-subtle)",
                }}
              >
                {/* Shared subtle halftone dot pattern for all 5 scenes */}
                <svg
                  width="0"
                  height="0"
                  className="absolute pointer-events-none"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern
                      id={halftoneId}
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle cx="1.6" cy="1.6" r="0.95" fill="var(--ps-ht-dot)" />
                    </pattern>
                  </defs>
                </svg>

                {/* Horizontal Filmstrip Track sliding sideways 1:1 with scroll progress */}
                <div
                  className="ps-filmstrip"
                  style={{
                    width: `${stepCount * 100}%`,
                    transform: `translate3d(-${(leadPos / stepCount) * 100}%, 0, 0)`,
                  }}
                >
                  {steps.map((step, idx) => {
                    const isActive = idx === activeIndex;
                    const isNear = Math.abs(idx - leadPos) < 0.72;
                    const sceneNode = scenes[idx % scenes.length];
                    return (
                      <div
                        key={`${step.title}-${idx}`}
                        data-near={isNear ? "true" : "false"}
                        aria-hidden={!isActive}
                        className="ps-slide p-2 sm:p-4"
                        style={{ width: `${100 / stepCount}%` }}
                      >
                        <svg
                          viewBox="0 0 616 486"
                          className="ps-svg w-full h-full"
                          data-active={isNear ? "true" : "false"}
                          role="img"
                          aria-label={`Step ${idx + 1}: ${step.title}`}
                        >
                          {sceneNode}
                        </svg>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Interactive Ruler + Goo Pill + Mobile Tooltip Mode */}
          <div className="w-full max-w-6xl mx-auto pt-3 sm:pt-4 lg:pt-6 shrink-0">
            {/* Mobile Compact Active Step Copy */}
            <div className="lg:hidden mb-3 min-h-[70px]" aria-live="polite">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--ps-pill-bg)] text-[var(--ps-pill-fg)]">
                  {pad2(activeIndex + 1)} / {pad2(stepCount)}
                </span>
                <h3 className="text-sm font-semibold text-[var(--ps-ink)] truncate">
                  {activeStep.title}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ps-muted)] line-clamp-2">
                {activeStep.description}
              </p>
            </div>

            {/* Ruler Well */}
            <div
              ref={rulerRef}
              role="tablist"
              aria-label="Steps"
              onKeyDown={onRulerKeyDown}
              className="relative rounded-2xl px-5 sm:px-8 pt-8 pb-4 border"
              style={{
                backgroundColor: "var(--ps-well)",
                borderColor: "var(--ps-line-subtle)",
              }}
            >
              {/* Floating Edge-Flipping Tooltip Chip (Desktop & Mobile compact) */}
              <div className="relative w-full h-0">
                <div
                  className="pointer-events-none absolute -top-6 z-20 whitespace-nowrap font-mono text-[10.5px] tracking-[0.06em] px-2.5 py-1 rounded-md border transition-colors"
                  style={{
                    left: `${leadPct}%`,
                    transform: tooltipTransform,
                    backgroundColor: "var(--ps-canvas)",
                    borderColor: "var(--ps-line-subtle)",
                    color: "var(--ps-ink)",
                  }}
                >
                  <span className="opacity-65 mr-1.5">{pad2(activeIndex + 1)}</span>
                  <span className="font-sans font-medium tracking-normal">{activeStep.title}</span>
                </div>
              </div>

              {/* Swelling Tick Rail + SVG Goo Pill Layer */}
              <div className="relative w-full h-11 flex items-center">
                {/* Ruler Ticks */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-none"
                >
                  {Array.from({ length: totalTicks }, (_, t) => {
                    const tickPos = (t / (totalTicks - 1)) * maxIndex;
                    const isMajor = t % subDivisions === 0;
                    const dist = Math.abs(tickPos - leadPos);
                    const swell = Math.exp(-(dist * dist) / (2 * 0.22 * 0.22));
                    const baseH = isMajor ? 14 : 7;
                    const height = baseH + swell * (isMajor ? 14 : 11);
                    const opacity = (isMajor ? 0.55 : 0.3) + swell * 0.45;
                    return (
                      <span
                        key={`tick-${t}`}
                        className="block w-[1.25px] rounded-full transition-[height,opacity] duration-75"
                        style={{
                          height: `${height}px`,
                          opacity,
                          backgroundColor: swell > 0.35 ? "var(--ps-ink)" : "var(--ps-line)",
                        }}
                      />
                    );
                  })}
                </div>

                {/* Gooey Pill Filter Layer (lead + trail blobs stretch & neck) */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={reducedMotion ? undefined : { filter: `url(#${gooId})` }}
                >
                  {/* Trail blob (lags slightly behind for liquid necking) */}
                  {!reducedMotion && stretchDelta > 0.015 && (
                    <span
                      className="ps-goo-blob"
                      style={{
                        left: `${trailPct}%`,
                        width: `${clamp(28 + stretchDelta * 14, 24, 42)}px`,
                        height: `${clamp(26 - stretchDelta * 6, 18, 26)}px`,
                      }}
                    />
                  )}
                  {/* Lead capsule */}
                  <span
                    className="ps-goo-blob"
                    style={{
                      left: `${leadPct}%`,
                      width: `${clamp(46 + stretchDelta * 12, 44, 60)}px`,
                      height: "28px",
                    }}
                  />
                </div>

                {/* Crisp unblurred active step number floating over lead pill */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 font-mono text-[11px] font-medium tracking-[0.06em]"
                  style={{
                    left: `${leadPct}%`,
                    color: "var(--ps-pill-fg)",
                  }}
                >
                  {pad2(activeIndex + 1)}
                </div>

                {/* Click-to-Jump Step Buttons overlaid accurately at major ticks */}
                {steps.map((step, idx) => {
                  const pct = (idx / maxIndex) * 100;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={`jump-${step.title}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-current={isActive ? "step" : undefined}
                      aria-label={`Jump to step ${idx + 1}: ${step.title}`}
                      onClick={() => jumpToStep(idx)}
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full z-20 flex items-center justify-center cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A4F]/60"
                      style={{ left: `${pct}%` }}
                    >
                      <span className="sr-only">
                        {pad2(idx + 1)} {step.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Numbered Step Labels Row beneath Ruler (pixel-aligned to major ticks) */}
              <div className="relative h-9 md:h-11 mt-1.5 w-full">
                {steps.map((step, idx) => {
                  const pct = (idx / maxIndex) * 100;
                  const isActive = idx === activeIndex;
                  const isFirst = idx === 0;
                  const isLast = idx === maxIndex;
                  const titleAlignClass = isFirst
                    ? "left-0 text-left"
                    : isLast
                      ? "right-0 text-right"
                      : "left-1/2 -translate-x-1/2 text-center";
                  return (
                    <button
                      key={`lbl-${step.title}-${idx}`}
                      type="button"
                      onClick={() => jumpToStep(idx)}
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center cursor-pointer focus-visible:outline-none group"
                      style={{ left: `${pct}%` }}
                    >
                      <span
                        className="font-mono text-[10.5px] tracking-[0.08em] leading-none transition-colors"
                        style={{
                          color: isActive ? "var(--ps-ink)" : "var(--ps-muted)",
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        {pad2(idx + 1)}
                      </span>
                      <span
                        className={`hidden md:block absolute top-4 whitespace-nowrap text-[11px] transition-colors ${titleAlignClass}`}
                        style={{
                          color: isActive ? "var(--ps-ink)" : "var(--ps-muted)",
                          opacity: isActive ? 1 : 0.72,
                        }}
                      >
                        {step.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProcessStepper;
