"use client";

import React, { useMemo } from "react";
import { Sparkles, Flame, Shield, X } from "lucide-react";
import { getArtifactStage } from "@/lib/gamification/evaluateRelics";
import { STAGE_STYLES } from "@/lib/constants/artifacts";

interface LivingMandalaProps {
  specialMissionCompleted: boolean;
  routineHabitsCompleted: boolean;
  nutritionCompleted: boolean;
  mindMovementCompleted: boolean;
  alignmentPercentage: number;
  currentDay?: number;
  completedDays?: number;
  targetDays?: number;
  streak?: number;
  shields?: number;
  isPulsing?: boolean;
  kintsugiRepaired?: boolean;
  onClose?: () => void;
}

export function LivingMandala({
  specialMissionCompleted,
  routineHabitsCompleted,
  nutritionCompleted,
  mindMovementCompleted,
  alignmentPercentage,
  currentDay = 1,
  completedDays,
  targetDays = 28,
  streak = 0,
  shields = 1,
  isPulsing = false,
  kintsugiRepaired = false,
  onClose,
}: LivingMandalaProps) {
  const safeTarget = Math.max(1, targetDays || 28);
  const resolvedCompleted = completedDays ?? Math.max(0, currentDay - 1);
  const progressRatio = Math.min(1, Math.max(0, resolvedCompleted / safeTarget));
  const stage = getArtifactStage(resolvedCompleted, safeTarget);
  const stageMeta = STAGE_STYLES[stage];

  // 12 outer mandala petals that illuminate progressively with overall recovery progress
  const petalAngles = useMemo(
    () => [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330],
    []
  );
  const litPetals = Math.round(progressRatio * petalAngles.length);

  // 4 Daily Recovery Pillars
  const rings = [
    {
      id: "ring1",
      name: "Special Mission",
      r: 28,
      completed: specialMissionCompleted,
      color: "#66350F",
    },
    {
      id: "ring2",
      name: "Routine Habits",
      r: 44,
      completed: routineHabitsCompleted,
      color: "#8C4A15",
    },
    {
      id: "ring3",
      name: "Nutrition",
      r: 60,
      completed: nutritionCompleted,
      color: "#2A7B4C",
    },
    {
      id: "ring4",
      name: "Mind & Movement",
      r: 76,
      completed: mindMovementCompleted,
      color: "#D4AF37",
    },
  ];

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 bg-white dark:bg-[#241E19]"
      style={{
        border: isPulsing
          ? "1.5px solid #D4AF37"
          : "1px solid rgba(42, 21, 3, 0.08)",
        boxShadow: isPulsing
          ? "0 0 24px rgba(212, 175, 55, 0.25), 0 4px 14px rgba(42, 21, 3, 0.04)"
          : "0 4px 14px rgba(42, 21, 3, 0.04)",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-bold tracking-widest uppercase text-[#66350F] dark:text-[#E2BA91] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
          Living Mandala
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#66350F]/70 dark:text-[#C5B4A5]">
            Day {Math.min(currentDay, safeTarget)} / {safeTarget}
          </span>
          <div className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#66350F]/10 text-[#66350F] dark:bg-white/10 dark:text-[#FAF6F0]">
            {alignmentPercentage}%
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-[#2A1503]/60 hover:text-[#2A1503] dark:text-[#C5B4A5] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close Mandala Popover"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Center SVG Mandala + Clean Bullet Legend */}
      <div className="flex items-center gap-5 my-2">
        <div
          className={`relative w-36 h-36 flex-shrink-0 flex items-center justify-center transition-transform duration-500 ${
            isPulsing ? "scale-105" : "scale-100"
          }`}
        >
          <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 180 180">
            <defs>
              <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Progressively illuminated outer petals based on completedDays / targetDays */}
            <g transform="translate(90 90)">
              {petalAngles.map((deg, idx) => {
                const isLit = idx < litPetals;
                return (
                  <path
                    key={deg}
                    d="M0,-88 C6,-82 6,-74 0,-68 C-6,-74 -6,-82 0,-88 Z"
                    transform={`rotate(${deg})`}
                    fill={isLit ? stageMeta.color : "transparent"}
                    fillOpacity={isLit ? 0.55 : 0}
                    stroke={isLit ? stageMeta.color : "#E8D8C4"}
                    strokeWidth={isLit ? "1" : "0.75"}
                    opacity={isLit ? 1 : 0.45}
                    className="transition-all duration-500"
                  />
                );
              })}
            </g>

            {/* Subtle background guide circles */}
            <circle cx="90" cy="90" r="82" stroke="#E8D8C4" strokeWidth="0.9" fill="none" opacity="0.35" />
            <circle cx="90" cy="90" r="20" stroke="#E8D8C4" strokeWidth="1" fill="none" opacity="0.45" />

            {/* 4 Concentric Pillar Rings */}
            {rings.map((ring) => {
              const circ = 2 * Math.PI * ring.r;
              const offset = ring.completed ? 0 : circ;

              return (
                <g key={ring.id}>
                  <circle
                    cx="90"
                    cy="90"
                    r={ring.r}
                    stroke="#E8D8C4"
                    strokeWidth="5"
                    fill="none"
                    opacity="0.55"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={ring.r}
                    stroke={ring.completed ? ring.color : "transparent"}
                    strokeWidth="5.5"
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    fill="none"
                    filter={ring.completed ? "url(#goldGlow)" : undefined}
                    style={{
                      transition: "stroke-dashoffset 0.6s ease-in-out, stroke 0.4s ease",
                    }}
                  />
                </g>
              );
            })}

            {/* Center Core Bindu */}
            <circle
              cx="90"
              cy="90"
              r="14"
              fill={alignmentPercentage === 100 || isPulsing ? "#D4AF37" : stageMeta.color}
              className="transition-colors duration-400"
            />
            <circle cx="90" cy="90" r="8" fill="#FFF8EE" />

            {/* Delicate warm-gold Kintsugi repair seam when a shield protected the streak */}
            {kintsugiRepaired && (
              <path
                d="M24 38 L62 68 L54 88 L94 110 L114 96 L156 142"
                stroke="#D4AF37"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                filter="url(#goldGlow)"
                opacity="0.95"
              />
            )}
          </svg>

          {/* Center alignment overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[11px] font-black text-[#2A1503]">
              {alignmentPercentage}%
            </span>
          </div>
        </div>

        {/* Minimalist 4 Pillars Legend */}
        <div className="flex-1 min-w-0 space-y-2">
          {rings.map((r) => (
            <div key={r.id} className="flex items-center gap-2 text-xs">
              {r.completed ? (
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black text-white flex-shrink-0 shadow-xs"
                  style={{ backgroundColor: r.color }}
                >
                  ✓
                </span>
              ) : (
                <span
                  className="w-4 h-4 rounded-full border flex items-center justify-center text-[10px] text-transparent flex-shrink-0"
                  style={{ borderColor: "#C2B280" }}
                >
                  ○
                </span>
              )}

              <span
                className={`truncate text-xs ${
                  r.completed
                    ? "text-[#2A1503] dark:text-[#FAF6F0] font-semibold"
                    : "text-[#2A1503]/55 dark:text-[#C5B4A5]/60 font-medium"
                }`}
              >
                {r.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Clean Single-Line Telemetry Strip */}
      <div className="mt-3 pt-3 border-t border-[#2A1503]/8 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#2A1503] dark:text-[#FAF6F0] flex-wrap gap-2">
        <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
          <Flame className="w-3.5 h-3.5 fill-amber-600 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
          <span>{streak}d Streak</span>
        </div>

        <div className="hidden sm:block h-3.5 w-[1px] bg-[#2A1503]/10 dark:bg-white/10" />

        <div className="flex items-center gap-1.5 text-[#8C6A4F] dark:text-[#EED06B]">
          <Shield className="w-3.5 h-3.5 fill-[#D4AF37]/25" />
          <span>{shields}/3 Shields</span>
        </div>

        <div className="hidden sm:block h-3.5 w-[1px] bg-[#2A1503]/10 dark:bg-white/10" />

        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${stageMeta.badgeClass}`}
        >
          {stageMeta.label}
        </span>
      </div>
    </div>
  );
}

export default LivingMandala;
