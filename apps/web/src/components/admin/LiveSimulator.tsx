"use client";

import React, { useMemo, useState } from "react";
import {
  RotateCcw,
  FastForward,
  Award,
  Clock,
  Utensils,
  Dumbbell,
  Brain,
  FlaskConical,
  Lock,
  Check,
  Sparkles,
} from "lucide-react";
import { TrophyProgress } from "@/components/dashboard/TrophyProgress";
import { LivingMandala } from "@/components/mandala/LivingMandala";
import { SpringCheck } from "@/components/ui/SpringCheck";
import { SanctuaryVaultModal, type VaultTrackSummary } from "@/components/artifacts/SanctuaryVaultModal";
import { RelicUnlockToast, type RelicRevealPayload } from "@/components/artifacts/RelicUnlockToast";
import {
  calculateShieldGrant,
  evaluateDailyUnlocks,
  getArtifactStage,
} from "@/lib/gamification/evaluateRelics";
import type { RelicKey, TrackCode } from "@/lib/constants/artifacts";
import type { UserRelicRow } from "@/types";
import {
  getSimulatorPreset,
  SIMULATOR_TIMELINES,
  SIMULATOR_TRACK_LABELS,
} from "@/lib/admin/simulatorPresets";

interface DaySnapshot {
  onTime: Record<number, boolean>;
  late: Record<number, boolean>;
}

const TRACK_OPTIONS: { code: TrackCode; short: string }[] = [
  { code: "sm", short: "Mobile" },
  { code: "sa", short: "Smoking / Alcohol" },
  { code: "gm", short: "Gaming" },
  { code: "jf", short: "Junk Food" },
];

function createEmptyProgressMap(): Record<TrackCode, VaultTrackSummary> {
  return {
    sm: { currentDay: 1, streak: 0, shields: 0, targetDays: 35, severityLevel: "moderate" },
    sa: { currentDay: 1, streak: 0, shields: 0, targetDays: 35, severityLevel: "moderate" },
    gm: { currentDay: 1, streak: 0, shields: 0, targetDays: 35, severityLevel: "moderate" },
    jf: { currentDay: 1, streak: 0, shields: 0, targetDays: 35, severityLevel: "moderate" },
  };
}

/**
 * 100% isolated React sandbox — NEVER writes to Supabase or localStorage.
 * Reuses TrophyProgress, LivingMandala, SpringCheck, SanctuaryVaultModal, RelicUnlockToast,
 * evaluateRelics.ts, and artifacts.ts directly so visual updates reflect automatically.
 */
export function LiveSimulator() {
  const [track, setTrack] = useState<TrackCode>("sm");
  const [targetDays, setTargetDays] = useState<21 | 35 | 54>(35);

  const [simulatedDay, setSimulatedDay] = useState<number>(1);
  const [viewingDay, setViewingDay] = useState<number>(1);
  const [streak, setStreak] = useState<number>(0);
  const [shields, setShields] = useState<number>(0);
  const [consecutiveFullDays, setConsecutiveFullDays] = useState<number>(0);
  const [isComplete100, setIsComplete100] = useState<boolean>(false);

  const [daySnapshots, setDaySnapshots] = useState<Record<number, DaySnapshot>>({});
  const [sandboxRelics, setSandboxRelics] = useState<UserRelicRow[]>([]);
  const [isVaultOpen, setIsVaultOpen] = useState<boolean>(false);
  const [revealPayload, setRevealPayload] = useState<RelicRevealPayload | null>(null);
  const [isMandalaPulsing, setIsMandalaPulsing] = useState<boolean>(false);

  const timelineMeta = useMemo(
    () => SIMULATOR_TIMELINES.find((t) => t.days === targetDays) || SIMULATOR_TIMELINES[1],
    [targetDays]
  );

  const activePreset = useMemo(
    () => getSimulatorPreset(track, viewingDay, targetDays),
    [track, viewingDay, targetDays]
  );

  const currentSnapshot: DaySnapshot = daySnapshots[viewingDay] || {
    onTime: {},
    late: {},
  };

  const completedDays = isComplete100 ? targetDays : Math.max(0, simulatedDay - 1);
  const isViewingPastDay = viewingDay < simulatedDay;

  const currentDayTaskCount = activePreset.tasks.length;
  const checkedOnTimeCount = activePreset.tasks.reduce(
    (sum, _, idx) => (currentSnapshot.onTime[idx] ? sum + 1 : sum),
    0
  );
  const alignmentPercent =
    currentDayTaskCount > 0
      ? Math.round((checkedOnTimeCount / currentDayTaskCount) * 100)
      : 0;

  const vaultProgressMap = useMemo<Record<TrackCode, VaultTrackSummary>>(() => {
    const base = createEmptyProgressMap();
    base[track] = {
      currentDay: isComplete100 ? targetDays + 1 : simulatedDay,
      streak,
      shields,
      targetDays,
      severityLevel: timelineMeta.severityLevel,
    };
    return base;
  }, [track, simulatedDay, targetDays, streak, shields, timelineMeta.severityLevel, isComplete100]);

  const pulseMandala = () => {
    setIsMandalaPulsing(true);
    setTimeout(() => setIsMandalaPulsing(false), 1800);
  };

  const resetSandbox = (nextTrack: TrackCode = track, nextTarget: 21 | 35 | 54 = targetDays) => {
    setTrack(nextTrack);
    setTargetDays(nextTarget);
    setSimulatedDay(1);
    setViewingDay(1);
    setStreak(0);
    setShields(0);
    setConsecutiveFullDays(0);
    setIsComplete100(false);
    setDaySnapshots({});
    setSandboxRelics([]);
    setRevealPayload(null);
    setIsVaultOpen(false);
  };

  const handleToggleOnTimeTask = (index: number) => {
    if (isViewingPastDay) return;
    setDaySnapshots((prev) => {
      const existing = prev[viewingDay] || { onTime: {}, late: {} };
      return {
        ...prev,
        [viewingDay]: {
          ...existing,
          onTime: {
            ...existing.onTime,
            [index]: !existing.onTime[index],
          },
        },
      };
    });
  };

  // Late task toggle strictly on past days — zero streak/shield/relic credit
  const handleToggleLateTask = (index: number) => {
    if (!isViewingPastDay) return;
    const existing = daySnapshots[viewingDay] || { onTime: {}, late: {} };
    if (existing.onTime[index]) return;
    setDaySnapshots((prev) => {
      const cur = prev[viewingDay] || { onTime: {}, late: {} };
      return {
        ...prev,
        [viewingDay]: {
          ...cur,
          late: {
            ...cur.late,
            [index]: !cur.late[index],
          },
        },
      };
    });
  };

  const appendNewRelics = (newKeys: RelicKey[], stage: UserRelicRow["stage"], meta: Record<string, any>) => {
    if (newKeys.length === 0) return;
    const nowIso = new Date().toISOString();
    setSandboxRelics((prev) => {
      const merged = [...prev];
      newKeys.forEach((key) => {
        if (!merged.some((r) => r.track === track && r.relic_key === key)) {
          merged.push({
            id: `sim-${track}-${key}-${Date.now()}`,
            user_id: "simulator-sandbox",
            track,
            relic_key: key,
            stage,
            metadata: meta,
            unlocked_at: nowIso,
          });
        }
      });
      return merged;
    });
  };

  // 1. [Simulate Midnight (+1 Day)]
  const handleSimulateMidnight = () => {
    if (isComplete100) return;
    pulseMandala();

    const presetForCurrent = getSimulatorPreset(track, simulatedDay, targetDays);
    const snap = daySnapshots[simulatedDay] || { onTime: {}, late: {} };
    const onTimeCount = presetForCurrent.tasks.reduce(
      (sum, _, i) => (snap.onTime[i] ? sum + 1 : sum),
      0
    );
    const isFullDay = onTimeCount >= presetForCurrent.tasks.length && presetForCurrent.tasks.length > 0;

    // Preserve snapshot so unticked items remain eligible as Late tasks when browsing back
    setDaySnapshots((prev) => ({
      ...prev,
      [simulatedDay]: snap,
    }));

    const prevCompleted = Math.max(0, simulatedDay - 1);
    const nextCompleted = simulatedDay;
    const prevStage = getArtifactStage(prevCompleted, targetDays);
    const nextStage = getArtifactStage(nextCompleted, targetDays);

    const nextStreak = streak + 1;
    const nextShields = calculateShieldGrant(nextStreak, shields);
    const nextConsecutiveFull = isFullDay ? consecutiveFullDays + 1 : 0;

    const existingKeys = sandboxRelics
      .filter((r) => r.track === track)
      .map((r) => r.relic_key as RelicKey);

    const unlockResult = evaluateDailyUnlocks({
      track,
      completedDays: nextCompleted,
      targetDays,
      streak: nextStreak,
      consecutiveFullDays: nextConsecutiveFull,
      shieldUsedNow: false,
      existingRelicKeys: existingKeys,
    });

    appendNewRelics(unlockResult.newRelicKeys, unlockResult.stage, unlockResult.metadata);

    setStreak(nextStreak);
    setShields(nextShields);
    setConsecutiveFullDays(nextConsecutiveFull);

    if (nextCompleted >= targetDays) {
      setIsComplete100(true);
      setSimulatedDay(targetDays);
      setViewingDay(targetDays);
    } else {
      setSimulatedDay(simulatedDay + 1);
      setViewingDay(simulatedDay + 1);
    }

    const stageUpgraded = nextStage !== prevStage;
    const pct = Math.min(100, Math.round((nextCompleted / targetDays) * 100));
    if (unlockResult.newRelicKeys.length > 0 || stageUpgraded) {
      setRevealPayload({
        track,
        stage: nextStage,
        progressPercent: pct,
        stageUpgraded,
        newRelicKeys: unlockResult.newRelicKeys,
      });
    }
  };

  // 2. [Simulate 50%]
  const handleSimulateHalfway = () => {
    pulseMandala();
    const halfDay = Math.ceil(targetDays / 2);
    const prevCompleted = completedDays;
    const prevStage = getArtifactStage(prevCompleted, targetDays);

    // Fill realistic completed history up to halfDay - 1
    const nextSnaps: Record<number, DaySnapshot> = { ...daySnapshots };
    for (let d = 1; d < halfDay; d += 1) {
      const p = getSimulatorPreset(track, d, targetDays);
      const onTime: Record<number, boolean> = {};
      p.tasks.forEach((_, idx) => {
        onTime[idx] = true;
      });
      nextSnaps[d] = { onTime, late: {} };
    }
    setDaySnapshots(nextSnaps);

    const newStreak = Math.max(streak, halfDay);
    const newShields = Math.min(3, Math.floor(newStreak / 5));
    const existingKeys = sandboxRelics
      .filter((r) => r.track === track)
      .map((r) => r.relic_key as RelicKey);

    const unlockResult = evaluateDailyUnlocks({
      track,
      completedDays: halfDay,
      targetDays,
      streak: newStreak,
      consecutiveFullDays: Math.max(consecutiveFullDays, 3),
      shieldUsedNow: false,
      existingRelicKeys: existingKeys,
    });

    appendNewRelics(unlockResult.newRelicKeys, unlockResult.stage, unlockResult.metadata);

    setIsComplete100(false);
    setSimulatedDay(halfDay + 1 <= targetDays ? halfDay + 1 : targetDays);
    setViewingDay(halfDay + 1 <= targetDays ? halfDay + 1 : targetDays);
    setStreak(newStreak);
    setShields(newShields);
    setConsecutiveFullDays(Math.max(consecutiveFullDays, 3));

    const stageUpgraded = unlockResult.stage !== prevStage;
    const pct = Math.min(100, Math.round((halfDay / targetDays) * 100));
    setRevealPayload({
      track,
      stage: unlockResult.stage,
      progressPercent: pct,
      stageUpgraded,
      newRelicKeys: unlockResult.newRelicKeys,
    });
  };

  // 3. [Simulate 100%]
  const handleSimulateComplete = () => {
    pulseMandala();
    const nextSnaps: Record<number, DaySnapshot> = { ...daySnapshots };
    for (let d = 1; d <= targetDays; d += 1) {
      const p = getSimulatorPreset(track, d, targetDays);
      const onTime: Record<number, boolean> = {};
      p.tasks.forEach((_, idx) => {
        onTime[idx] = true;
      });
      nextSnaps[d] = { onTime, late: {} };
    }
    setDaySnapshots(nextSnaps);

    const existingKeys = sandboxRelics
      .filter((r) => r.track === track)
      .map((r) => r.relic_key as RelicKey);

    const unlockResult = evaluateDailyUnlocks({
      track,
      completedDays: targetDays,
      targetDays,
      streak: targetDays,
      consecutiveFullDays: Math.max(consecutiveFullDays, 3),
      shieldUsedNow: false,
      existingRelicKeys: existingKeys,
    });

    appendNewRelics(unlockResult.newRelicKeys, "gold", unlockResult.metadata);

    setIsComplete100(true);
    setSimulatedDay(targetDays);
    setViewingDay(targetDays);
    setStreak(targetDays);
    setShields(3);
    setConsecutiveFullDays(targetDays);

    setRevealPayload({
      track,
      stage: "gold",
      progressPercent: 100,
      stageUpgraded: true,
      newRelicKeys: unlockResult.newRelicKeys,
    });
  };

  const dayNumbers = useMemo(() => {
    const start = Math.max(1, viewingDay - 6);
    const end = Math.min(targetDays, start + 13);
    const list: number[] = [];
    for (let d = Math.max(1, end - 13); d <= end; d += 1) {
      list.push(d);
    }
    return list;
  }, [viewingDay, targetDays]);

  return (
    <div className="space-y-5">
      {/* Sandbox Safety Banner */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/35">
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Live Simulator Sandbox — Changes stay local and never touch real users.</span>
        </span>
      </div>

      {/* Step 1: Selection Bar */}
      <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5] mr-1">
            Track:
          </span>
          {TRACK_OPTIONS.map((t) => {
            const active = track === t.code;
            return (
              <button
                key={t.code}
                type="button"
                onClick={() => resetSandbox(t.code, targetDays)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? "bg-[#8C6A4F] text-white border-[#8C6A4F]"
                    : "bg-[#F8F7F4] text-[#2D221A] border-[#EAE5DE] hover:bg-[#F0ECE7] dark:bg-white/5 dark:text-[#FAF6F0] dark:border-white/10 dark:hover:bg-white/10"
                }`}
              >
                {t.short}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5] mr-1">
            Timeline:
          </span>
          {SIMULATOR_TIMELINES.map((opt) => {
            const active = targetDays === opt.days;
            return (
              <button
                key={opt.days}
                type="button"
                onClick={() => resetSandbox(track, opt.days)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? "bg-[#35291F] text-white border-[#35291F] dark:bg-[#E2BA91] dark:text-[#1A1613] dark:border-[#E2BA91]"
                    : "bg-[#F8F7F4] text-[#6E5D52] border-[#EAE5DE] hover:text-[#2D221A] dark:bg-white/5 dark:text-[#C5B4A5] dark:border-white/10"
                }`}
              >
                {opt.days}d
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => resetSandbox(track, targetDays)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-[#EAE5DE] bg-white text-[#6E5D52] hover:text-[#2D221A] hover:bg-[#F0ECE7] dark:bg-white/5 dark:border-white/12 dark:text-[#C5B4A5] dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Step 2: Sandbox Dashboard View */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Progress & Trophy Card (2 cols) */}
        <section className="xl:col-span-2 rounded-2xl p-6 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs space-y-5">
          <TrophyProgress
            track={track}
            currentDay={isComplete100 ? targetDays + 1 : simulatedDay}
            targetDays={targetDays}
            streak={streak}
            shields={shields}
            unlockedRelicCount={sandboxRelics.filter((r) => r.track === track).length}
            totalRelics={7}
            severityScore={timelineMeta.severityScore}
            severityLevel={timelineMeta.severityLevel}
            phaseLabel={`Phase ${activePreset.phase} · ${activePreset.phaseLabel}`}
            onOpenVault={() => setIsVaultOpen(true)}
          />

          {/* Compact Horizontal Day Strip */}
          <div className="pt-3 border-t border-[#EAE5DE] dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#6E5D52] dark:text-[#C5B4A5]">
              <span>
                {SIMULATOR_TRACK_LABELS[track]} · Viewing Day {viewingDay}
                {isViewingPastDay ? " (Past — Late tasks enabled)" : ""}
              </span>
              <span>Active: Day {simulatedDay}</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-days-hidden">
              {dayNumbers.map((d) => {
                const isSelected = d === viewingDay;
                const isFuture = d > simulatedDay;
                const isPast = d < simulatedDay;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={isFuture}
                    onClick={() => setViewingDay(d)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all inline-flex items-center gap-1 ${
                      isSelected
                        ? "bg-[#8C6A4F] text-white border-[#8C6A4F] shadow-xs cursor-pointer"
                        : isFuture
                        ? "bg-[#F8F7F4] text-[#A89A8D] border-[#EAE5DE] opacity-60 cursor-not-allowed dark:bg-white/[0.02] dark:border-white/10 dark:text-white/30"
                        : isPast
                        ? "bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-50 cursor-pointer dark:bg-emerald-500/12 dark:text-emerald-200 dark:border-emerald-400/30"
                        : "bg-white text-[#2D221A] border-[#EAE5DE] hover:bg-[#F0ECE7] cursor-pointer dark:bg-white/5 dark:text-[#FAF6F0] dark:border-white/10"
                    }`}
                  >
                    <span>Day {d}</span>
                    {isFuture && <Lock className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bound LivingMandala */}
        <div className="flex flex-col">
          <LivingMandala
            specialMissionCompleted={checkedOnTimeCount > 0}
            routineHabitsCompleted={alignmentPercent >= 60}
            nutritionCompleted={checkedOnTimeCount >= Math.min(3, currentDayTaskCount)}
            mindMovementCompleted={checkedOnTimeCount >= currentDayTaskCount && currentDayTaskCount > 0}
            alignmentPercentage={isComplete100 ? 100 : alignmentPercent}
            currentDay={simulatedDay}
            completedDays={completedDays}
            targetDays={targetDays}
            streak={streak}
            shields={shields}
            isPulsing={isMandalaPulsing}
          />
        </div>
      </div>

      {/* Simulation Controls Bar (Replaces Normal Complete Day Button) */}
      <section className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs font-semibold text-[#6E5D52] dark:text-[#C5B4A5]">
          Demo Controls · Instantly test relic thresholds, shields, and metallic forging:
        </div>
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            disabled={isComplete100}
            onClick={handleSimulateMidnight}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#8C6A4F] hover:bg-[#73543B] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer active:scale-95"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Simulate Midnight (+1 Day)</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateHalfway}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-slate-500/70 bg-slate-200/80 text-slate-800 hover:bg-slate-200 dark:bg-slate-300/18 dark:text-slate-100 dark:border-slate-300/45 transition-all cursor-pointer active:scale-95"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Simulate 50%</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateComplete}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-[#D4AF37]/80 bg-[#D4AF37]/25 text-[#6B4A05] hover:bg-[#D4AF37]/35 dark:text-[#FFF6BE] dark:border-[#F2C94C]/65 transition-all cursor-pointer active:scale-95"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Simulate 100%</span>
          </button>

          <button
            type="button"
            onClick={() => resetSandbox(track, targetDays)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#EAE5DE] bg-[#F8F7F4] text-[#6E5D52] hover:text-[#2D221A] dark:bg-white/5 dark:border-white/12 dark:text-[#C5B4A5] dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Tasks & Protocols */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 rounded-2xl p-6 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#EAE5DE] dark:border-white/10 pb-3">
            <div>
              <h3 className="text-base font-black text-[#2D221A] dark:text-[#FAF6F0]">
                Day {viewingDay} Daily Tasks
              </h3>
              <p className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5]">
                Phase {activePreset.phase} · {activePreset.phaseLabel}
              </p>
            </div>
            <span className="text-xs font-bold text-[#8C6A4F] dark:text-[#E2BA91]">
              {checkedOnTimeCount}/{currentDayTaskCount} On-Time
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F0ECE7]/65 border border-[#EAE5DE] dark:bg-white/5 dark:border-white/10 space-y-1">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91]">
              <Sparkles className="w-3 h-3" />
              <span>Special Mission</span>
            </div>
            <p className="text-xs font-semibold text-[#2D221A] dark:text-[#FAF6F0] leading-relaxed">
              {activePreset.mission}
            </p>
          </div>

          {!isViewingPastDay ? (
            <SpringCheck
              tasks={activePreset.tasks}
              checkedState={currentSnapshot.onTime}
              onToggleTask={handleToggleOnTimeTask}
            />
          ) : (
            <div className="space-y-2">
              {activePreset.tasks.map((task, idx) => {
                const doneOnTime = Boolean(currentSnapshot.onTime[idx]);
                const doneLate = Boolean(currentSnapshot.late[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={doneOnTime}
                    onClick={() => handleToggleLateTask(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                      doneOnTime
                        ? "bg-emerald-50/60 border-emerald-200 cursor-default dark:bg-emerald-500/10 dark:border-emerald-400/25"
                        : doneLate
                        ? "bg-amber-50/70 border-amber-300 cursor-pointer dark:bg-amber-500/15 dark:border-amber-400/35"
                        : "bg-white border-[#EAE5DE] hover:border-amber-400/60 cursor-pointer dark:bg-white/[0.03] dark:border-white/10"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                        doneOnTime
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : doneLate
                          ? "bg-amber-500 border-amber-500 text-white"
                          : "border-amber-500/50 bg-white dark:bg-transparent"
                      }`}
                    >
                      {(doneOnTime || doneLate) && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span
                        className={`text-sm font-semibold block leading-relaxed ${
                          doneOnTime || doneLate
                            ? "line-through text-[#6E5D52] dark:text-[#C5B4A5]"
                            : "text-[#2D221A] dark:text-[#FAF6F0]"
                        }`}
                      >
                        {task}
                      </span>
                    </div>

                    {doneOnTime ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                        On-Time
                      </span>
                    ) : doneLate ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40">
                        Late (No Credit)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0ECE7] text-[#6E5D52] dark:bg-white/10 dark:text-[#C5B4A5]">
                        Mark Late
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Compact Protocol Summary Cards */}
        <aside className="space-y-4">
          <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#8C6A4F] dark:text-[#E2BA91]">
              <Utensils className="w-4 h-4" />
              <span>Diet Anchor</span>
            </div>
            <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5] leading-relaxed">
              {activePreset.dietTip}
            </p>
          </div>

          <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#8C6A4F] dark:text-[#E2BA91]">
              <Dumbbell className="w-4 h-4" />
              <span>Movement Protocol</span>
            </div>
            <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5] leading-relaxed">
              {activePreset.exerciseTip}
            </p>
          </div>

          <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#8C6A4F] dark:text-[#E2BA91]">
              <Brain className="w-4 h-4" />
              <span>Mental Anchor</span>
            </div>
            <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5] leading-relaxed">
              {activePreset.mentalAnchor}
            </p>
          </div>
        </aside>
      </div>

      {/* Reused Vault Modal & Unlock Toast (100% isolated state) */}
      <SanctuaryVaultModal
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        activeTrack={track}
        allTracksProgress={vaultProgressMap}
        relics={sandboxRelics}
      />

      <RelicUnlockToast
        payload={revealPayload}
        onDismiss={() => setRevealPayload(null)}
      />
    </div>
  );
}

export default LiveSimulator;
