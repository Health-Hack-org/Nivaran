"use client";

import React, { useMemo } from "react";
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
    ctx.beginPath();
    ctx.roundRect(-20, -28, 40, 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-20, 22, 40, 6, 3);
    ctx.fill();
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
  } else if (track === "sa") {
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
  } else if (track === "gm") {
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
    ctx.beginPath();
    ctx.moveTo(-22, 22);
    ctx.quadraticCurveTo(-22, -22, 24, -24);
    ctx.quadraticCurveTo(24, 22, -22, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#FFF9C4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 26);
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
    relics
      .filter((r) => r.track === activeTrack)
      .forEach((r) => map.set(r.relic_key, r));
    return map;
  }, [relics, activeTrack]);

  const unlockedCount = activeTrackRelicMap.size;
  const trackOrder: TrackCode[] = ["sm", "sa", "gm", "jf"];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sanctuary Vault"
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto scrollbar-vault rounded-3xl border shadow-2xl p-6 sm:p-8 space-y-7 bg-[#F8F7F4]/98 border-[#EAE5DE] text-[#2D221A] dark:bg-[#1E1915]/98 dark:border-white/15 dark:text-[#FAF6F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EAE5DE] dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#8C6A4F] dark:text-[#E2BA91]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sanctuary Vault</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-[#2D221A] dark:text-[#FAF6F0]">
              Forged Artifacts & Relics
            </h2>
            <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5]">
              Every track physically forges from Burnished Bronze → Sterling Silver → Forged Gold → Sovereign Gold.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#6E5D52] hover:text-[#2D221A] hover:bg-[#EAE5DE]/60 dark:text-[#C5B4A5] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close Sanctuary Vault"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section 1: Master Track Artifacts (size="lg" = 88px) */}
        <section className="space-y-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
            Master Track Artifacts
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {trackOrder.map((code) => {
              const def = TRACK_ARTIFACTS[code];
              const prog = allTracksProgress[code];
              const targetDays = Math.max(1, prog?.targetDays || 28);
              const completedDays = Math.max(0, (prog?.currentDay || 1) - 1);
              const isStarted =
                code === activeTrack ||
                completedDays > 0 ||
                (prog?.streak || 0) > 0 ||
                relics.some((r) => r.track === code);
              const sovereignRelic = relics.find(
                (r) => r.track === code && r.relic_key === "sovereign_finish"
              );
              const isGoldComplete = completedDays >= targetDays || Boolean(sovereignRelic);
              const percent = isGoldComplete
                ? 100
                : Math.min(100, Math.round((completedDays / targetDays) * 100));
              const visualPercent =
                isStarted && percent === 0 ? 8 : percent;
              const stage = isGoldComplete ? "gold" : getArtifactStage(completedDays, targetDays);
              const tierMeta = getDisplayTier(stage, percent);
              const severityLabel = prog?.severityLevel || "moderate";

              return (
                <div
                  key={code}
                  className={`rounded-2xl p-5 border flex flex-col items-center text-center gap-3 transition-all ${
                    isStarted
                      ? "bg-white dark:bg-[#27201B] shadow-sm"
                      : "bg-[#F0ECE7]/55 border-[#EAE5DE]/80 opacity-80 dark:bg-white/[0.02] dark:border-white/10"
                  }`}
                  style={
                    isStarted
                      ? {
                          borderColor: tierMeta.borderColor,
                          boxShadow: tierMeta.glowShadow,
                        }
                      : undefined
                  }
                >
                  <ArtifactRenderer
                    artifactType="track"
                    id={code}
                    stage={stage}
                    progressPercent={visualPercent}
                    locked={!isStarted}
                    kintsugiRepaired={code === activeTrack && kintsugiRepaired}
                    size="lg"
                  />

                  <div className="space-y-0.5">
                    <div className="text-sm font-extrabold text-[#2D221A] dark:text-[#FAF6F0]">
                      {def.name}
                    </div>
                    <div className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5]">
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
                      <div className="text-[11px] font-semibold text-[#6E5D52] dark:text-[#C5B4A5]">
                        {Math.min(completedDays, targetDays)}/{targetDays} days · {percent}%
                      </div>
                    </div>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8E2DA] text-[#6E5D52] dark:bg-white/10 dark:text-[#A8988B]">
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
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#8C6A4F] text-white hover:bg-[#73543B] transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Export Proof Card</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: Consistency Relics (Bold Embossed Metallic Medallion Coins) */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
              Consistency Relics — {unlockedCount}/7
            </h3>
            <span className="text-[11px] font-semibold text-[#8C6A4F] dark:text-[#E2BA91]">
              {TRACK_ARTIFACTS[activeTrack]?.subtitle}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {CONSISTENCY_RELICS.map((relic) => {
              const unlockedRow = activeTrackRelicMap.get(relic.key);
              const isUnlocked = Boolean(unlockedRow);
              const stage = unlockedRow?.stage || "bronze";
              const isSovereignRelic = relic.key === "sovereign_finish" && isUnlocked;
              const tierMeta = getDisplayTier(
                isSovereignRelic ? "gold" : stage,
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
                <div
                  key={relic.key}
                  className={`rounded-2xl p-4 border flex items-start gap-3.5 transition-all ${
                    isUnlocked
                      ? "bg-white dark:bg-[#27201B] shadow-sm"
                      : "bg-[#EFEBE5]/70 border-[#E0D7CC] dark:bg-white/[0.02] dark:border-white/10"
                  }`}
                  style={
                    isUnlocked
                      ? {
                          borderColor: tierMeta.borderColor,
                        }
                      : undefined
                  }
                >
                  <ArtifactRenderer
                    artifactType="relic"
                    id={relic.key}
                    stage={isSovereignRelic ? "gold" : stage}
                    progressPercent={isUnlocked ? 100 : 0}
                    embossed={isUnlocked}
                    locked={!isUnlocked}
                    kintsugiRepaired={isUnlocked && relic.key === "kintsugi_return"}
                    size="md"
                    className="flex-shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-extrabold truncate ${
                          isUnlocked
                            ? "text-[#2D221A] dark:text-[#FAF6F0]"
                            : "text-[#7A6B5D] dark:text-[#9A8C7E]"
                        }`}
                      >
                        {relic.title}
                      </span>
                      {!isUnlocked && (
                        <Lock className="w-3.5 h-3.5 text-[#A89A8D] dark:text-white/30 flex-shrink-0" />
                      )}
                    </div>

                    <p
                      className={`text-[11px] leading-snug ${
                        isUnlocked
                          ? "text-[#5C4C42] dark:text-[#D1C2B4]"
                          : "text-[#8A7B6D] dark:text-[#8E8074]"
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
                        <span className="text-[10px] font-medium text-[#8C6A4F] dark:text-[#C5B4A5]">
                          {unlockedDate}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export default SanctuaryVaultModal;
