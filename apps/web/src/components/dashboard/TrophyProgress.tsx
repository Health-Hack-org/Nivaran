"use client";

import React from "react";
import { Shield, Archive, Flame } from "lucide-react";
import { ArtifactRenderer } from "@/components/artifacts/ArtifactRenderer";
import {
  getDisplayTier,
  TRACK_ARTIFACTS,
  type TrackCode,
} from "@/lib/constants/artifacts";
import {
  getArtifactStage,
  getNextTierMilestone,
} from "@/lib/gamification/evaluateRelics";

export interface TrophyProgressProps {
  track?: TrackCode;
  currentDay: number;
  targetDays?: number;
  streak: number;
  shields?: number;
  unlockedRelicCount?: number;
  totalRelics?: number;
  severityScore?: number;
  severityLevel?: "minor" | "moderate" | "severe";
  phaseLabel?: string;
  kintsugiRepaired?: boolean;
  onOpenVault?: () => void;
}

export function TrophyProgress({
  track = "sm",
  currentDay = 1,
  targetDays = 28,
  streak = 0,
  shields = 1,
  unlockedRelicCount = 0,
  totalRelics = 7,
  severityScore,
  severityLevel,
  phaseLabel,
  kintsugiRepaired = false,
  onOpenVault,
}: TrophyProgressProps) {
  const safeTarget = Math.max(1, targetDays || 28);
  const completedDays = Math.max(0, Math.min(safeTarget, currentDay - 1));
  const rawPercent = (completedDays / safeTarget) * 100;
  // Show a gentle baseline glint on Day 1 (e.g. 6%) when nothing is completed yet so the bronze edge is visible
  const visualPercent = completedDays === 0 ? 8 : Math.min(100, Math.round(rawPercent));
  const displayPercent = Math.min(100, Math.round(rawPercent));

  const stage = getArtifactStage(completedDays, safeTarget);
  const tierMeta = getDisplayTier(stage, displayPercent);
  const milestone = getNextTierMilestone(completedDays, safeTarget);
  const artifact = TRACK_ARTIFACTS[track] || TRACK_ARTIFACTS.sm;
  const cappedShields = Math.max(0, Math.min(3, shields));

  const markers = [
    { label: "Bronze", pct: 0, reached: true },
    { label: "Silver", pct: 34, reached: displayPercent >= 34 },
    { label: "Gold", pct: 67, reached: displayPercent >= 67 },
    { label: "Sovereign", pct: 100, reached: displayPercent >= 100 },
  ];

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-6">
      {/* Left: Hero Forging Artifact (112px) */}
      <div className="flex flex-col items-center justify-center flex-shrink-0 gap-2">
        <ArtifactRenderer
          artifactType="track"
          id={track}
          stage={stage}
          progressPercent={visualPercent}
          kintsugiRepaired={kintsugiRepaired}
          size="hero"
        />
        <span className="text-[11px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] tracking-wide">
          {displayPercent}% Forged
        </span>
      </div>

      {/* Right: Unified Progress Content (Single Progress Bar — Zero Redundancy) */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Top Row: Day Counter + Artifact Title + Metallic Tier Pill + Streak */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-black text-[#2D221A] dark:text-[#FAF6F0] leading-none">
                Day {Math.min(currentDay, safeTarget)}
                <span className="text-[#6E5D52] dark:text-[#C5B4A5] font-semibold text-lg sm:text-xl">
                  {" "}
                  / {safeTarget}
                </span>
              </h2>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border tracking-wide ${tierMeta.badgeClass}`}
              >
                {tierMeta.label}
              </span>

              {severityScore !== undefined && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    severityLevel === "minor"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30"
                      : severityLevel === "severe"
                      ? "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30"
                      : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span className="capitalize">{severityLevel || "moderate"}</span>
                  <span className="opacity-75">· {severityScore.toFixed(1)}/10</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs text-[#6E5D52] dark:text-[#C5B4A5]">
              <span className="font-bold text-[#2D221A] dark:text-[#FAF6F0]">
                {artifact.name}
              </span>
              {phaseLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{phaseLabel}</span>
                </>
              )}
            </div>
          </div>

          {/* Streak Counter */}
          <div className="bg-[#F0ECE7] text-[#8C6A4F] border border-[#EAE5DE] dark:bg-white/8 dark:text-[#F2B880] dark:border-white/12 px-3.5 py-1.5 rounded-xl font-bold text-sm flex items-center gap-1.5 flex-shrink-0">
            <Flame className="w-4 h-4 fill-[#C97A36] text-[#C97A36] dark:fill-[#F2B880] dark:text-[#F2B880]" />
            <span>{streak}d Streak</span>
          </div>
        </div>

        {/* ONE Unified Metallic Progress Bar with Milestone Markers */}
        <div className="space-y-2">
          <div className="relative w-full h-3 rounded-full bg-[#ECE6DE] dark:bg-white/10 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.max(displayPercent, completedDays === 0 ? 4 : 0)}%`,
                background: tierMeta.cssGradient,
                boxShadow: displayPercent > 0 ? tierMeta.glowShadow : undefined,
              }}
            />
            {/* Milestone tick dividers */}
            <span
              className="pointer-events-none absolute top-0 bottom-0 left-[34%] w-[2px] bg-white/80 dark:bg-[#1A1613]/80"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute top-0 bottom-0 left-[67%] w-[2px] bg-white/80 dark:bg-[#1A1613]/80"
              aria-hidden="true"
            />
          </div>

          {/* Marker Labels */}
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
            {markers.map((m) => (
              <span
                key={m.label}
                className={
                  m.reached
                    ? "text-[#2D221A] dark:text-[#FAF6F0]"
                    : "text-[#9A8B7E] dark:text-white/35"
                }
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-0.5">
            <span className="text-xs font-medium text-[#6E5D52] dark:text-[#C5B4A5]">
              {milestone.nextTierLabel && milestone.unlockDay ? (
                <>
                  <strong className="text-[#2D221A] dark:text-[#FAF6F0] font-bold">
                    {milestone.nextTierLabel}
                  </strong>{" "}
                  unlocks at Day {milestone.unlockDay} ({milestone.daysLeft} day
                  {milestone.daysLeft === 1 ? "" : "s"} left)
                </>
              ) : (
                <span className="text-[#8F6508] dark:text-[#FBE285] font-bold">
                  Sovereign Gold achieved — proof card ready in Vault
                </span>
              )}
            </span>

            {/* Shield Pips (0–3) & Prominent Vault Button */}
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <div
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F8F7F4] border border-[#EAE5DE] dark:bg-white/5 dark:border-white/10"
                title={`${cappedShields} of 3 Kintsugi Shields active (+1 every 5 streak days)`}
              >
                {[0, 1, 2].map((idx) => {
                  const active = idx < cappedShields;
                  return (
                    <Shield
                      key={idx}
                      className={`w-3.5 h-3.5 transition-colors ${
                        active
                          ? "text-[#C59648] fill-[#D4AF37]/30 dark:text-[#F2C94C] dark:fill-[#F2C94C]/25"
                          : "text-[#CBC1B5] dark:text-white/20"
                      }`}
                    />
                  );
                })}
                <span className="text-[11px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] ml-0.5">
                  {cappedShields}/3
                </span>
              </div>

              {onOpenVault && (
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#8C6A4F] hover:bg-[#73543B] border border-[#8C6A4F] shadow-sm transition-all cursor-pointer active:scale-95"
                  aria-label={`Open Sanctuary Vault (${unlockedRelicCount} of ${totalRelics} relics unlocked)`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>
                    Sanctuary Vault ({unlockedRelicCount}/{totalRelics})
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TrophyProgress;
