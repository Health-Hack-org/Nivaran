"use client";

import React, { useMemo, useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Download, Lock, Sparkles, CheckCircle2 } from "lucide-react";
import { ArtifactRenderer } from "@/components/artifacts/ArtifactRenderer";
import {
  CONSISTENCY_RELICS,
  getDisplayTier,
  TRACK_ARTIFACTS,
  type TrackCode,
} from "@/lib/constants/artifacts";
import { getArtifactStage } from "@/lib/gamification/evaluateRelics";
import type { UserRelicRow } from "@/types";

export interface VaultTrackSummary {
  currentDay: number;
  streak: number;
  shields: number;
  targetDays?: number;
  severityLevel?: "minor" | "moderate" | "severe";
  startedDate?: string;
}

export interface SanctuaryVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTrack: TrackCode;
  allTracksProgress: Record<TrackCode, VaultTrackSummary>;
  relics: UserRelicRow[];
  kintsugiRepaired?: boolean;
}

function drawTrackEmblemOnCanvas(
  ctx: CanvasRenderingContext2D,
  track: TrackCode,
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Metallic Gold Gradient
  const grad = ctx.createLinearGradient(-44, -44, 44, 44);
  grad.addColorStop(0, "#FFF9C4");
  grad.addColorStop(0.5, "#E5B83B");
  grad.addColorStop(1, "#9A6B11");

  // Halo ring
  ctx.save();
  ctx.strokeStyle = "#D4AF37";
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Solid medallion disc
  ctx.fillStyle = "rgba(212, 175, 55, 0.16)";
  ctx.strokeStyle = "#B8860B";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#9A6B11";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (track === "sm") {
    // Framed prism pillars & calm focus wave arcs
    ctx.save();
    ctx.strokeStyle = "#B8860B";
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -22);
    ctx.lineTo(-22, 22);
    ctx.moveTo(22, -22);
    ctx.lineTo(22, 22);
    ctx.stroke();
    ctx.restore();

    // Sculpted hourglass vessel
    ctx.beginPath();
    ctx.moveTo(-15, -22);
    ctx.lineTo(15, -22);
    ctx.lineTo(15, -14);
    ctx.quadraticCurveTo(15, -4, 0, 0);
    ctx.quadraticCurveTo(15, 4, 15, 14);
    ctx.lineTo(15, 22);
    ctx.lineTo(-15, 22);
    ctx.lineTo(-15, 14);
    ctx.quadraticCurveTo(-15, 4, 0, 0);
    ctx.quadraticCurveTo(-15, -4, -15, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiered beveled caps + rivet ticks
    ctx.beginPath();
    ctx.roundRect(-24, -29, 48, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-24, 22.5, 48, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFF9C4";
    [-16, 0, 16].forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, -25.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx, 25.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
    // Neck highlight glint
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (track === "sa") {
    // Calm breath halo arc
    ctx.save();
    ctx.strokeStyle = "#B8860B";
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -2, 27, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(-24, 12, -26, -12);
    ctx.quadraticCurveTo(-8, -4, 0, 18);
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(24, 12, 26, -12);
    ctx.quadraticCurveTo(8, -4, 0, 18);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(14, -8, 0, 20);
    ctx.quadraticCurveTo(-14, -8, 0, -28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-22, 22, 44, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = "#FFF9C4";
    ctx.beginPath();
    ctx.arc(0, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (track === "gm") {
    // Degree notch ticks
    ctx.save();
    ctx.strokeStyle = "#FFF9C4";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(0, -29);
    ctx.moveTo(0, 29);
    ctx.lineTo(0, 35);
    ctx.moveTo(-35, 0);
    ctx.lineTo(-29, 0);
    ctx.moveTo(29, 0);
    ctx.lineTo(35, 0);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(8, -8);
    ctx.lineTo(30, 0);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 30);
    ctx.lineTo(-8, 8);
    ctx.lineTo(-30, 0);
    ctx.lineTo(-8, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFF9C4";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Chalice cradle arc beneath vitality leaf
    ctx.save();
    ctx.strokeStyle = "#B8860B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4, 24, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(-22, 22);
    ctx.quadraticCurveTo(-22, -22, 24, -24);
    ctx.quadraticCurveTo(24, 22, -22, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#FFF9C4";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-25, 25);
    ctx.lineTo(14, -14);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Generates and downloads a privacy-safe PNG Proof Card via HTML Canvas.
 * Strictly includes ONLY: Track Name, Target Days Completed, Severity Level Cleared,
 * Artifact Emblem, and Completion Date — zero biometrics, age, weight, or medical flags.
 */
function exportProofCardPng(
  track: TrackCode,
  targetDays: number,
  severityLevel: string,
  completionDateIso?: string
) {
  const artifact = TRACK_ARTIFACTS[track] || TRACK_ARTIFACTS.sm;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#F8F7F4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#D4AF37";
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

  ctx.strokeStyle = "rgba(140, 106, 79, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);

  ctx.fillStyle = "#8C6A4F";
  ctx.font = "700 18px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NIVARAN · SOVEREIGN COMPLETION RECORD", canvas.width / 2, 108);

  drawTrackEmblemOnCanvas(ctx, track, canvas.width / 2, 212);

  ctx.fillStyle = "#2D221A";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(artifact.name, canvas.width / 2, 330);

  ctx.fillStyle = "#6E5D52";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(artifact.subtitle, canvas.width / 2, 368);

  ctx.strokeStyle = "#EAE5DE";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 408);
  ctx.lineTo(canvas.width - 220, 408);
  ctx.stroke();

  const formattedDate = new Date(completionDateIso || Date.now()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const severityDisplay = severityLevel.charAt(0).toUpperCase() + severityLevel.slice(1);

  const cols = [
    { label: "TARGET DAYS COMPLETED", value: `${targetDays} Days` },
    { label: "SEVERITY CLEARED", value: severityDisplay },
    { label: "COMPLETION DATE", value: formattedDate },
  ];

  cols.forEach((col, i) => {
    const x = 220 + i * 320;
    ctx.fillStyle = "#8C6A4F";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(col.label, x, 462);

    ctx.fillStyle = "#2D221A";
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(col.value, x, 498);
  });

  ctx.fillStyle = "#8C6A4F";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "No personal biometric or medical data is included on this card.",
    canvas.width / 2,
    568
  );

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `nivaran-proof-${track}-${targetDays}d.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const RELIC_STAGE_GLOW: Record<string, string> = {
  gold: "0 18px 34px -10px rgba(0,0,0,0.34), 0 0 0 1px rgba(212,175,55,0.65), 0 0 22px rgba(229,184,59,0.34)",
  brass: "0 18px 34px -10px rgba(0,0,0,0.3), 0 0 0 1px rgba(148,163,184,0.65), 0 0 20px rgba(148,163,184,0.3)",
  bronze: "0 18px 34px -10px rgba(0,0,0,0.32), 0 0 0 1px rgba(184,115,51,0.65), 0 0 20px rgba(184,115,51,0.32)",
  clay: "0 16px 30px -10px rgba(0,0,0,0.28), 0 0 0 1px rgba(160,120,86,0.55), 0 0 18px rgba(160,120,86,0.26)",
  locked: "0 14px 26px -10px rgba(0,0,0,0.22), 0 0 0 1px rgba(140,106,79,0.28)",
};

function VaultTiltCard({
  isActive,
  stage,
  borderColor,
  baseBoxShadow,
  perspective = 900,
  liftY = 6,
  className = "",
  children,
}: {
  isActive: boolean;
  stage: string;
  borderColor?: string;
  baseBoxShadow?: string;
  perspective?: number;
  liftY?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rotY = (px - 0.5) * 14; // ±7deg
    const rotX = (0.5 - py) * 14; // ±7deg

    el.style.transform = `perspective(${perspective}px) translate3d(0, -${liftY}px, 0) scale(1.04) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    el.style.setProperty("--relic-glare-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--relic-glare-y", `${(py * 100).toFixed(1)}%`);
  };

  const handleMouseEnter = () => {
    setHovered(true);
    const el = cardRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    el.style.transform = `perspective(${perspective}px) translate3d(0, -${liftY}px, 0) scale(1.04) rotateX(0deg) rotateY(0deg)`;
  };

  const handleMouseLeave = () => {
    setHovered(false);
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = `perspective(${perspective}px) translate3d(0, 0, 0) scale(1) rotateX(0deg) rotateY(0deg)`;
  };

  const hoverGlow = isActive
    ? RELIC_STAGE_GLOW[stage] || RELIC_STAGE_GLOW.bronze
    : RELIC_STAGE_GLOW.locked;

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relic-3d-card rounded-2xl border ${isActive
        ? "bg-card text-card-foreground shadow-sm"
        : "bg-muted/75 border-border text-foreground-muted"
        } ${className}`}
      style={{
        borderColor: isActive ? borderColor : undefined,
        boxShadow: hovered ? hoverGlow : baseBoxShadow,
      }}
    >
      <span className="relic-3d-glare" aria-hidden="true" />
      {children}
    </div>
  );
}

export function SanctuaryVaultModal({
  isOpen,
  onClose,
  activeTrack,
  allTracksProgress,
  relics,
  kintsugiRepaired = false,
}: SanctuaryVaultModalProps) {
  const activeTrackRelicMap = useMemo(() => {
    const map = new Map<string, UserRelicRow>();
    const activeProg = allTracksProgress[activeTrack];
    const isResetOrUnstarted =
      (activeProg?.currentDay || 1) <= 1 && (activeProg?.streak || 0) === 0;
    if (isResetOrUnstarted) return map;
    relics
      .filter((r) => r.track === activeTrack)
      .forEach((r) => map.set(r.relic_key, r));
    return map;
  }, [relics, activeTrack, allTracksProgress]);

  const unlockedCount = activeTrackRelicMap.size;
  const trackOrder: TrackCode[] = ["sm", "sa", "gm", "jf"];
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Escape-key dismissal & body scroll lock strictly while modal is open
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/35 dark:bg-black/55 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sanctuary Vault"
    >
      <div
        className="relative max-w-5xl w-full max-h-[88vh] overflow-hidden rounded-2xl border border-border bg-modal text-modal-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle warm amber/brass top edge accent */}
        <span
          className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] z-20"
          style={{
            background:
              "linear-gradient(90deg, rgba(193,154,107,0) 0%, rgba(212,175,55,0.55) 50%, rgba(193,154,107,0) 100%)",
          }}
          aria-hidden="true"
        />

        {/* Ambient radial gradient vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-0 vault-sanctuary-vignette"
          aria-hidden="true"
        />

        {/* Faint rotated mandala watermark */}
        <svg
          className="pointer-events-none absolute -top-24 -right-24 w-[340px] h-[340px] z-0 vault-mandala-watermark"
          viewBox="0 0 600 600"
          aria-hidden="true"
        >
          <g transform="translate(300 300)" fill="none" stroke="var(--mandala-stroke, #8C6A4F)" strokeWidth="2">
            <defs>
              <path
                id="vaultWatermarkPetal"
                d="M0,-240 C40,-180 40,-90 0,-30 C-40,-90 -40,-180 0,-240 Z"
                fill="none"
              />
            </defs>
            <g fill="none">
              {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map((deg) => (
                <use
                  key={deg}
                  href="#vaultWatermarkPetal"
                  transform={deg === 0 ? undefined : `rotate(${deg})`}
                />
              ))}
            </g>
            <circle r="190" stroke="var(--mandala-ring-3, #C19A6B)" strokeWidth="1.4" strokeDasharray="5 5" fill="none" />
            <circle r="145" stroke="var(--mandala-stroke, #8C6A4F)" strokeWidth="1.8" fill="none" />
            <circle r="95" stroke="var(--mandala-ring-3, #C19A6B)" strokeWidth="1.4" strokeDasharray="4 4" fill="none" />
            <circle r="48" stroke="var(--mandala-stroke, #8C6A4F)" strokeWidth="1.8" fill="none" />
            <circle r="12" fill="var(--mandala-ring-3, #C19A6B)" />
          </g>
        </svg>

        {/* Scrollable Sanctuary Content */}
        <div className="relative z-10 max-h-[88vh] overflow-y-auto scrollbar-vault p-6 sm:p-8 space-y-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-4 min-w-0">
              {(() => {
                const resolvedTrack =
                  activeTrack && TRACK_ARTIFACTS[activeTrack] ? activeTrack : null;
                const activeProg = resolvedTrack ? allTracksProgress[resolvedTrack] : undefined;
                const activeTarget = Math.max(1, activeProg?.targetDays || 28);
                const activeCompleted = Math.max(
                  0,
                  Math.min(activeTarget, (activeProg?.currentDay || 1) - 1)
                );
                const activePct = Math.min(100, Math.round((activeCompleted / activeTarget) * 100));
                const activeStage = getArtifactStage(activeCompleted, activeTarget);
                return (
                  <div className="hidden sm:inline-flex flex-shrink-0 overflow-visible">
                    <ArtifactRenderer
                      artifactType={resolvedTrack ? "track" : "core"}
                      id={resolvedTrack ?? "sm"}
                      stage={activeStage}
                      progressPercent={activePct === 0 ? 8 : activePct}
                      kintsugiRepaired={kintsugiRepaired}
                      size="md"
                    />
                  </div>
                );
              })()}
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-primary">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sanctuary Vault</span>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-foreground">
                  Forged Artifacts & Relics
                </h2>
                <p className="text-xs text-foreground-muted">
                  Every track physically forges from Burnished Bronze → Sterling Silver → Forged Gold → Sovereign Gold.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-foreground-muted hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Close Sanctuary Vault"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Section 1: Master Track Artifacts (size="lg" = 88px) */}
          <section className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
              Master Track Artifacts
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-visible py-2 px-1">
              {trackOrder.map((code) => {
                const def = TRACK_ARTIFACTS[code];
                const prog = allTracksProgress[code];
                const targetDays = Math.max(1, prog?.targetDays || 28);
                const completedDays = Math.max(
                  0,
                  Math.min(targetDays, (prog?.currentDay || 1) - 1)
                );
                const hasTrackProgress = completedDays > 0 || (prog?.streak || 0) > 0;
                const isStarted = code === activeTrack || hasTrackProgress;
                const sovereignRelic = relics.find(
                  (r) => r.track === code && r.relic_key === "sovereign_finish"
                );
                // Only treat sovereign proof as valid when the track hasn't been reset back before completion
                const isValidSovereignProof =
                  Boolean(sovereignRelic) &&
                  (targetDays > 1
                    ? (prog?.currentDay || 1) >= targetDays
                    : (prog?.streak || 0) > 0);
                const isGoldComplete = completedDays >= targetDays || isValidSovereignProof;
                const percent = isGoldComplete
                  ? 100
                  : Math.min(100, Math.round((completedDays / targetDays) * 100));
                const visualPercent =
                  isStarted && percent === 0 ? 8 : percent;
                const stage = isGoldComplete ? "gold" : getArtifactStage(completedDays, targetDays);
                const tierMeta = getDisplayTier(stage, percent);
                const severityLabel = prog?.severityLevel || "moderate";

                return (
                  <VaultTiltCard
                    key={code}
                    isActive={isStarted}
                    stage={stage}
                    borderColor={tierMeta.borderColor}
                    baseBoxShadow={isStarted ? tierMeta.glowShadow : undefined}
                    perspective={950}
                    liftY={7}
                    className={`p-5 flex flex-col items-center text-center gap-3 ${isStarted ? "" : "opacity-90"
                      }`}
                  >
                    <div className="artifact-3d-icon overflow-visible">
                      <ArtifactRenderer
                        artifactType="track"
                        id={code}
                        stage={stage}
                        progressPercent={visualPercent}
                        locked={!isStarted}
                        kintsugiRepaired={code === activeTrack && kintsugiRepaired}
                        size="lg"
                      />
                    </div>

                    <div className="artifact-3d-body flex flex-col items-center gap-2.5 w-full">
                      <div className="space-y-0.5">
                        <div className="text-sm font-extrabold text-foreground">
                          {def.name}
                        </div>
                        <div className="text-[11px] text-foreground-muted">
                          {def.subtitle}
                        </div>
                      </div>

                      {isStarted ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${tierMeta.badgeClass}`}
                          >
                            {tierMeta.label}
                          </span>
                          <div className="text-[11px] font-semibold text-foreground-muted">
                            {Math.min(completedDays, targetDays)}/{targetDays} days · {percent}%
                          </div>
                        </div>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-muted border border-border text-foreground-muted">
                          Not Started
                        </span>
                      )}

                      {isGoldComplete && (
                        <div className="w-full pt-2.5 mt-0.5 border-t border-[#D4AF37]/35 space-y-2">
                          <div className="text-[10px] font-bold text-[#7A5E08] dark:text-[#FBE285] flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {targetDays}d · <span className="capitalize">{severityLabel}</span> Cleared
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              exportProofCardPng(
                                code,
                                targetDays,
                                severityLabel,
                                sovereignRelic?.unlocked_at
                              )
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Export Proof Card</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </VaultTiltCard>
                );
              })}
            </div>
          </section>

          {/* Section 2: Consistency Relics (Bold Embossed Metallic Medallion Coins) */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                Consistency Relics — {unlockedCount}/7
              </h3>
              <span className="text-[11px] font-semibold text-primary">
                {TRACK_ARTIFACTS[activeTrack]?.subtitle}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-visible py-2 px-1">
              {CONSISTENCY_RELICS.map((relic) => {
                const unlockedRow = activeTrackRelicMap.get(relic.key);
                const isUnlocked = Boolean(unlockedRow);
                const stage = unlockedRow?.stage || "bronze";
                const isSovereignRelic = relic.key === "sovereign_finish" && isUnlocked;
                const effectiveStage = isSovereignRelic ? "gold" : stage;
                const tierMeta = getDisplayTier(
                  effectiveStage,
                  isSovereignRelic ? 100 : 80
                );
                const unlockedDate = unlockedRow?.unlocked_at
                  ? new Date(unlockedRow.unlocked_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                  : null;

                return (
                  <VaultTiltCard
                    key={relic.key}
                    isActive={isUnlocked}
                    stage={effectiveStage}
                    borderColor={tierMeta.borderColor}
                    className="p-4 flex items-start gap-3.5"
                  >
                    <div className="relic-3d-icon flex-shrink-0">
                      <ArtifactRenderer
                        artifactType="relic"
                        id={relic.key}
                        stage={effectiveStage}
                        progressPercent={isUnlocked ? 100 : 0}
                        embossed={isUnlocked}
                        locked={!isUnlocked}
                        kintsugiRepaired={isUnlocked && relic.key === "kintsugi_return"}
                        size="md"
                      />
                    </div>

                    <div className="relic-3d-body min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-extrabold truncate ${isUnlocked
                            ? "text-foreground"
                            : "text-foreground-muted"
                            }`}
                        >
                          {relic.title}
                        </span>
                        {!isUnlocked && (
                          <Lock className="w-3.5 h-3.5 text-foreground-faint flex-shrink-0" />
                        )}
                      </div>

                      <p
                        className={`text-[11px] leading-snug ${isUnlocked
                          ? "text-foreground-muted"
                          : "text-foreground-faint"
                          }`}
                      >
                        {isUnlocked ? relic.description : relic.unlockHint}
                      </p>

                      {isUnlocked && unlockedDate && (
                        <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${tierMeta.badgeClass}`}
                          >
                            {tierMeta.label}
                          </span>
                          <span className="text-[10px] font-medium text-primary">
                            {unlockedDate}
                          </span>
                        </div>
                      )}
                    </div>
                  </VaultTiltCard>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default SanctuaryVaultModal;
