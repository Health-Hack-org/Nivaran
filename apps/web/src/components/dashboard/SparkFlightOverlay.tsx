"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface SparkAnchorRect {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface SparkFlight {
  id: string;
  /** Explicit client viewport origin captured from the Complete Day button rect */
  origin?: SparkAnchorRect;
  startX: number;
  startY: number;
  /** Center X of the hero hourglass / artifact (client viewport coords) */
  endX: number;
  /** Center Y of the hero hourglass / artifact (client viewport coords) */
  endY: number;
  /** Rendered height of the hero hourglass / artifact */
  endHeight?: number;
}

interface SparkFlightOverlayProps {
  flights: SparkFlight[];
  onImpact?: (id: string) => void;
  onComplete: (id: string) => void;
}

interface FlightRuntime {
  flight: SparkFlight;
  startTime: number;
  impactFired: boolean;
  finished: boolean;
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  hRadius: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function evalQuadBezier(
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  t: number
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * sx + 2 * inv * t * cx + t * t * ex,
    y: inv * inv * sy + 2 * inv * t * cy + t * t * ey,
  };
}

function evalQuadBezierNormal(
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  t: number
): { nx: number; ny: number } {
  const dx = 2 * (1 - t) * (cx - sx) + 2 * t * (ex - cx);
  const dy = 2 * (1 - t) * (cy - sy) + 2 * t * (ey - cy);
  const len = Math.hypot(dx, dy) || 1;
  return { nx: -dy / len, ny: dx / len };
}

function computeControlPoint(
  sx: number,
  sy: number,
  hx: number,
  hy: number
): { cx: number; cy: number } {
  const dx = hx - sx;
  const dy = hy - sy;
  const dist = Math.hypot(dx, dy);
  const sweepSide = sx >= hx ? 1 : -1;
  const archX = Math.min(220, Math.max(78, dist * 0.34)) * sweepSide;
  const archY = Math.min(145, Math.max(62, dist * 0.22));
  return {
    cx: (sx + hx) / 2 + archX,
    cy: Math.min(sy, hy) - archY * 0.44,
  };
}

function createFlightRuntime(flight: SparkFlight, now: number): FlightRuntime {
  const rawX = flight.origin?.x ?? flight.startX;
  const rawY = flight.origin?.y ?? flight.startY;
  const hasValidOrigin =
    Number.isFinite(rawX) && Number.isFinite(rawY) && !(rawX === 0 && rawY === 0);

  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  if (!hasValidOrigin && process.env.NODE_ENV !== "production") {
    console.warn(
      "[SparkFlightOverlay] Invalid origin (0, 0) received; falling back to bottom action area.",
      flight
    );
  }

  // Never fall back silently to viewport center (vw/2, vh/2) or (0, 0)
  const sx = hasValidOrigin ? rawX : vw * 0.5;
  const sy = hasValidOrigin ? rawY : Math.max(120, vh - 110);
  const hx = flight.endX;
  const hy = flight.endY;
  const hHeight = Math.max(72, flight.endHeight || 112);
  const hRadius = hHeight / 2;

  const { cx, cy } = computeControlPoint(sx, sy, hx, hy);

  return {
    flight,
    startTime: now,
    impactFired: false,
    finished: false,
    sx,
    sy,
    cx,
    cy,
    hx,
    hy,
    hRadius,
  };
}

// Harmonic Mandala-Arc Transfer timeline (~2050ms total)
const UNFOLD_END = 360; // 0 -> 360ms: single sacred-geometry ring + razor-thin crescent detach
const WAVE_START = 360;
const WAVE_DURATION = 900; // 360 -> 1260ms: tight double-helix wave & diamond anchor ticks
const IMPACT_AT = 1260; // 1260 -> 2050ms: compass/mandala lock-in & 3D artifact pop-out
const TOTAL_DURATION = 2050;

// Exact harmonic crossing nodes where sin(t * 5π) = 0 (4 evenly spaced micro diamond intersections)
const NODE_TS = [0.2, 0.4, 0.6, 0.8] as const;
const RING_ROTATE_RAD = (15 * Math.PI) / 180; // ~15deg subtle sacred-ring rotation

export const SparkFlightOverlay = React.memo(function SparkFlightOverlay({
  flights,
  onImpact,
  onComplete,
}: SparkFlightOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runtimesRef = useRef<Map<string, FlightRuntime>>(new Map());
  const rafRef = useRef<number | null>(null);
  const onImpactRef = useRef(onImpact);
  const onCompleteRef = useRef(onComplete);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    onImpactRef.current = onImpact;
    onCompleteRef.current = onComplete;
  }, [onImpact, onComplete]);

  useEffect(() => {
    if (!mounted || flights.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const timers: number[] = [];
      flights.forEach((f) => {
        if (runtimesRef.current.has(f.id)) return;
        runtimesRef.current.set(f.id, createFlightRuntime(f, performance.now()));
        onImpactRef.current?.(f.id);
        timers.push(
          window.setTimeout(() => {
            runtimesRef.current.delete(f.id);
            onCompleteRef.current(f.id);
          }, 220)
        );
      });
      return () => {
        timers.forEach((id) => window.clearTimeout(id));
      };
    }

    const now = performance.now();
    flights.forEach((f) => {
      if (!runtimesRef.current.has(f.id)) {
        runtimesRef.current.set(f.id, createFlightRuntime(f, now));
      }
    });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let offsetLeft = 0;
    let offsetTop = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      viewW = w;
      viewH = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const cRect = canvas.getBoundingClientRect();
      offsetLeft = cRect.left;
      offsetTop = cRect.top;
      // Map pure client viewport coordinates directly into DPR-scaled canvas pixels
      ctx.setTransform(dpr, 0, 0, dpr, -offsetLeft * dpr, -offsetTop * dpr);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", resize, { passive: true });

    const drawDiamond = (
      x: number,
      y: number,
      radius: number,
      strokeColor: string,
      fillColor: string,
      alpha: number
    ) => {
      if (alpha <= 0.01 || radius <= 0.2) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.rect(-radius, -radius, radius * 2, radius * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawSacredRing = (
      x: number,
      y: number,
      radius: number,
      tickCount: number,
      tickLen: number,
      rotation: number,
      color: string,
      lineWidth: number,
      alpha: number
    ) => {
      if (alpha <= 0.01 || radius <= 1) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < tickCount; i += 1) {
        const angle = (Math.PI * 2 * i) / tickCount;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(cos * (radius - tickLen * 0.5), sin * (radius - tickLen * 0.5));
        ctx.lineTo(cos * (radius + tickLen * 0.65), sin * (radius + tickLen * 0.65));
        ctx.stroke();
      }
      ctx.restore();
    };

    const tick = (frameNow: number) => {
      const isDark = document.documentElement.classList.contains("dark");

      // Theme-tuned sacred-geometry palette (antique champagne gold in Dark, burnished bronze in Light)
      const palette = isDark
        ? {
          primary: "rgba(230, 184, 106, 1)", // #E6B86A antique champagne gold
          secondary: "rgba(242, 214, 162, 0.9)", // soft champagne
          core: "rgba(255, 250, 236, 0.96)", // soft ivory core highlight
          haloRgb: "230, 184, 106",
          tickColor: "rgba(242, 214, 162, 0.78)",
          diamondFill: "rgba(255, 250, 236, 0.88)",
          diamondStroke: "rgba(230, 184, 106, 0.96)",
          shadowColor: "rgba(230, 184, 106, 0.22)",
          vignetteRgb: "10, 7, 5",
          vignetteAlpha: 0.11,
          composite: "lighter" as GlobalCompositeOperation,
        }
        : {
          primary: "rgba(154, 101, 24, 1)", // #9A6518 burnished bronze/amber
          secondary: "rgba(176, 120, 38, 0.86)",
          core: "rgba(255, 247, 224, 0.94)",
          haloRgb: "154, 101, 24",
          tickColor: "rgba(132, 92, 42, 0.72)",
          diamondFill: "rgba(255, 248, 228, 0.94)",
          diamondStroke: "rgba(154, 101, 24, 0.94)",
          shadowColor: "rgba(74, 48, 16, 0.16)",
          vignetteRgb: "45, 34, 26",
          vignetteAlpha: 0.04,
          composite: "source-over" as GlobalCompositeOperation,
        };

      ctx.clearRect(offsetLeft, offsetTop, viewW, viewH);

      // Keep target locked onto the live artifact rect when visible in viewport (mobile/desktop scroll parity)
      const liveTargetEl = document.querySelector<HTMLElement>('[data-artifact-target="true"]');
      const liveTargetRect = liveTargetEl?.getBoundingClientRect() ?? null;
      const liveTargetVisible = Boolean(
        liveTargetRect &&
        liveTargetRect.width > 0 &&
        liveTargetRect.height > 0 &&
        liveTargetRect.bottom > 0 &&
        liveTargetRect.top < viewH
      );

      // Gentle atmospheric focus vignette during transfer (non-blocking)
      let maxVig = 0;
      runtimesRef.current.forEach((rt) => {
        const el = frameNow - rt.startTime;
        if (el >= 0 && el < TOTAL_DURATION) {
          let k = 0;
          if (el < 320) k = el / 320;
          else if (el < IMPACT_AT + 240) k = 1;
          else k = Math.max(0, 1 - (el - (IMPACT_AT + 240)) / (TOTAL_DURATION - (IMPACT_AT + 240)));
          if (k > maxVig) maxVig = k;
        }
      });
      if (maxVig > 0.01) {
        const vw = viewW;
        const vh = viewH;
        const vig = ctx.createRadialGradient(
          vw / 2,
          vh * 0.42,
          Math.min(vw, vh) * 0.2,
          vw / 2,
          vh * 0.5,
          Math.max(vw, vh) * 0.74
        );
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, `rgba(${palette.vignetteRgb}, ${(palette.vignetteAlpha * maxVig).toFixed(3)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(offsetLeft, offsetTop, vw, vh);
      }

      const completedIds: string[] = [];

      runtimesRef.current.forEach((rt, id) => {
        const elapsed = frameNow - rt.startTime;

        if (elapsed >= TOTAL_DURATION) {
          if (!rt.finished) {
            rt.finished = true;
            completedIds.push(id);
          }
          return;
        }

        // Track live hourglass/artifact position cleanly while preserving exact button origin
        if (liveTargetVisible && liveTargetRect) {
          const nextHx = liveTargetRect.left + liveTargetRect.width / 2;
          const nextHy = liveTargetRect.top + liveTargetRect.height / 2;
          rt.hx += (nextHx - rt.hx) * 0.35;
          rt.hy += (nextHy - rt.hy) * 0.35;
          rt.hRadius = Math.max(72, liveTargetRect.height) / 2;
          const nextCtrl = computeControlPoint(rt.sx, rt.sy, rt.hx, rt.hy);
          rt.cx = nextCtrl.cx;
          rt.cy = nextCtrl.cy;
        }

        // --------------------------------------------------------
        // STAGE 1: Detach & Unfold (0ms - 360ms)
        // Single crisp concentric sacred-geometry ring (8 balanced radial ticks, ~15° rotation)
        // + razor-thin luminous crescent node lifting smoothly off the button edge
        // --------------------------------------------------------
        if (elapsed <= UNFOLD_END) {
          const p = Math.min(1, elapsed / UNFOLD_END);
          const eased = easeOutCubic(p);

          // Single crisp sacred ring with 8 balanced radial ticks rotating ~15deg as it fades out
          drawSacredRing(
            rt.sx,
            rt.sy,
            16 + eased * 42,
            8,
            6.5,
            eased * RING_ROTATE_RAD,
            palette.primary,
            isDark ? 1.15 : 1.05,
            (1 - eased) * (isDark ? 0.72 : 0.6)
          );

          // Weightless razor-thin crescent node lifting smoothly along the initial Bézier direction
          const launchPt = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, eased * 0.06);
          const liftY = launchPt.y - eased * 12;
          const tangentAngle = Math.atan2(rt.cy - rt.sy, rt.cx - rt.sx);
          const cAlpha = Math.sin(p * Math.PI) * (isDark ? 0.92 : 0.78);
          if (cAlpha > 0.02) {
            ctx.save();
            ctx.translate(launchPt.x, liftY);
            ctx.rotate(tangentAngle + Math.PI / 2);
            ctx.globalAlpha = cAlpha;
            ctx.strokeStyle = isDark ? palette.core : palette.primary;
            ctx.lineWidth = 1.3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, 0, 10 + eased * 5, Math.PI * 1.16, Math.PI * 1.84);
            ctx.stroke();
            ctx.restore();
          }
        }

        // --------------------------------------------------------
        // STAGE 2: Harmonic Helix & Constellation Bridge (360ms - 1260ms)
        // Two counter-phased sine-wave filaments wrapped tightly around a faint central axis,
        // meeting cleanly at 4 micro diamond nodes with dissolving anchor ticks
        // --------------------------------------------------------
        if (elapsed >= WAVE_START) {
          const rawT = (elapsed - WAVE_START) / WAVE_DURATION;
          const waveFade = rawT <= 1 ? 1 : Math.max(0, 1 - easeOutCubic(Math.min(1, (rawT - 1) / 0.28)));

          if (waveFade > 0.01) {
            const headT = Math.min(1, easeInOutSine(Math.max(0, Math.min(1, rawT))));
            const tailStart =
              rawT <= 1
                ? Math.max(0, headT - 0.58)
                : Math.min(1, 0.42 + easeOutCubic(Math.min(1, (rawT - 1) / 0.28)) * 0.58);

            if (headT > tailStart) {
              ctx.save();
              ctx.globalCompositeOperation = palette.composite;
              ctx.lineCap = "round";
              ctx.lineJoin = "round";

              // Faint central Bézier spine axis
              const segs = 48;
              ctx.strokeStyle = `rgba(${palette.haloRgb}, ${((isDark ? 0.16 : 0.14) * waveFade).toFixed(3)})`;
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              for (let s = 0; s <= segs; s += 1) {
                const t = tailStart + ((headT - tailStart) * s) / segs;
                const p = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, t);
                if (s === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
              }
              ctx.stroke();

              // Tightly wrapped counter-phased sine-wave filaments (5 half-waves crossing at 0.2, 0.4, 0.6, 0.8)
              const maxAmp = 9.5;
              for (const sign of [1, -1] as const) {
                const color = sign === 1 ? palette.primary : palette.secondary;

                for (let s = 0; s < segs; s += 1) {
                  const f0 = s / segs;
                  const f1 = (s + 1) / segs;
                  const t0 = tailStart + (headT - tailStart) * f0;
                  const t1 = tailStart + (headT - tailStart) * f1;

                  const base0 = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, t0);
                  const base1 = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, t1);
                  const n0 = evalQuadBezierNormal(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, t0);
                  const n1 = evalQuadBezierNormal(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, t1);

                  const env0 = Math.sin(t0 * Math.PI);
                  const env1 = Math.sin(t1 * Math.PI);
                  const off0 = sign * maxAmp * env0 * Math.sin(t0 * Math.PI * 5);
                  const off1 = sign * maxAmp * env1 * Math.sin(t1 * Math.PI * 5);

                  // Taper opacity & thickness at both ends (feather-soft tail, brightest at lead head)
                  const tailOpacity = Math.pow(f1, 1.35);
                  const headTip =
                    f1 > 0.88 ? 0.84 + 0.16 * Math.sin(((1 - f1) / 0.12) * (Math.PI / 2)) : 1;
                  const taper = tailOpacity * headTip;
                  const alpha = taper * waveFade * (sign === 1 ? (isDark ? 0.88 : 0.82) : (isDark ? 0.66 : 0.58));

                  const x0 = base0.x + n0.nx * off0;
                  const y0 = base0.y + n0.ny * off0;
                  const x1 = base1.x + n1.nx * off1;
                  const y1 = base1.y + n1.ny * off1;

                  // Delicate whisper-thin shadow/aura hairline (no harsh glow blobs)
                  if (sign === 1 && alpha > 0.08) {
                    ctx.save();
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = isDark
                      ? `rgba(${palette.haloRgb}, ${(alpha * 0.16).toFixed(3)})`
                      : palette.shadowColor;
                    ctx.lineWidth = (1.6 * f1 + 1.1) * (isDark ? 1.5 : 1.1);
                    ctx.beginPath();
                    ctx.moveTo(x0, y0);
                    ctx.lineTo(x1, y1);
                    ctx.stroke();
                    ctx.restore();
                  }

                  // Crisp tapered filament strand
                  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
                  ctx.strokeStyle = color;
                  ctx.lineWidth = sign === 1 ? 0.4 + 1.35 * f1 * headTip : 0.3 + 0.9 * f1 * headTip;
                  ctx.beginPath();
                  ctx.moveTo(x0, y0);
                  ctx.lineTo(x1, y1);
                  ctx.stroke();
                }
              }
              ctx.globalAlpha = 1;

              // Micro diamond nodes + geometric anchor ticks placed strictly at filament intersections
              NODE_TS.forEach((nodeT) => {
                if (headT < nodeT) return;
                const since = headT - nodeT;
                const snapIn = Math.min(1, since / 0.055);
                const dissolve =
                  since <= 0.055 ? 0 : easeOutCubic(Math.min(1, (since - 0.055) / 0.36));
                const nodeAlpha = (since <= 0.055 ? snapIn : Math.max(0, 1 - dissolve)) * waveFade;
                if (nodeAlpha <= 0.02) return;

                const np = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, nodeT);
                const norm = evalQuadBezierNormal(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, nodeT);

                // Paired geometric anchor ticks framing the intersection (cubic ease-out dissolve)
                const innerGap = 5.5 + dissolve * 1.5;
                const outerLen = 9.5 + dissolve * 3.5;
                ctx.save();
                ctx.globalAlpha = nodeAlpha * (isDark ? 0.72 : 0.6);
                ctx.strokeStyle = palette.tickColor;
                ctx.lineWidth = 0.95;
                ctx.beginPath();
                ctx.moveTo(np.x - norm.nx * innerGap, np.y - norm.ny * innerGap);
                ctx.lineTo(np.x - norm.nx * outerLen, np.y - norm.ny * outerLen);
                ctx.moveTo(np.x + norm.nx * innerGap, np.y + norm.ny * innerGap);
                ctx.lineTo(np.x + norm.nx * outerLen, np.y + norm.ny * outerLen);
                ctx.stroke();
                ctx.restore();

                // Micro diamond node at the exact helix crossing
                drawDiamond(
                  np.x,
                  np.y,
                  3.2 + snapIn * 0.4,
                  palette.diamondStroke,
                  palette.diamondFill,
                  nodeAlpha * 0.92
                );
              });

              // Razor-crisp leading diamond node docking the harmonic bridge into the artifact
              if (rawT >= 0 && rawT <= 1) {
                const lead = evalQuadBezier(rt.sx, rt.sy, rt.cx, rt.cy, rt.hx, rt.hy, headT);
                drawDiamond(
                  lead.x,
                  lead.y,
                  4.2,
                  palette.primary,
                  isDark ? palette.core : palette.diamondFill,
                  0.96
                );
              }

              ctx.restore();
            }
          }
        }

        // --------------------------------------------------------
        // STAGE 3: Mandala Lock-In Perimeter Echo (1260ms - 2050ms)
        // Outer hairline ring clears the popped-out logo face so the SVG 8-point
        // compass/mandala halo renders crisply *behind* the 3D artifact
        // --------------------------------------------------------
        if (elapsed >= IMPACT_AT) {
          if (!rt.impactFired) {
            rt.impactFired = true;
            onImpactRef.current?.(id);
          }

          const impactElapsed = elapsed - IMPACT_AT;
          const p = Math.min(1, impactElapsed / (TOTAL_DURATION - IMPACT_AT));
          const eased = easeOutCubic(p);
          const fadeOut = p < 0.16 ? p / 0.16 : Math.max(0, 1 - easeOutCubic((p - 0.16) / 0.84));

          // Delicate outer perimeter echo ring clearing the popped-out 1.2x logo
          drawSacredRing(
            rt.hx,
            rt.hy,
            rt.hRadius * (1.28 + eased * 0.42),
            8,
            7,
            (1 - eased) * RING_ROTATE_RAD,
            palette.primary,
            isDark ? 1.1 : 0.95,
            fadeOut * (isDark ? 0.56 : 0.42)
          );
        }
      });

      completedIds.forEach((id) => {
        runtimesRef.current.delete(id);
        onCompleteRef.current(id);
      });

      if (runtimesRef.current.size > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(offsetLeft, offsetTop, viewW, viewH);
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", resize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (flights.length === 0) {
        runtimesRef.current.clear();
      }
    };
  }, [flights, mounted]);

  // Clean up rAF loops and runtimes on unmount
  useEffect(() => {
    const runtimes = runtimesRef.current;
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      runtimes.clear();
    };
  }, []);

  if (!mounted || flights.length === 0 || typeof document === "undefined") return null;

  // Portal directly to document.body so no ancestor transform/filter can hijack position: fixed
  return createPortal(
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[60]"
      style={{ position: "fixed", inset: 0 }}
      aria-hidden="true"
    />,
    document.body
  );
});

export default SparkFlightOverlay;
