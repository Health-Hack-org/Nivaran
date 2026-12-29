import type { ArtifactStage, RelicKey, TrackCode } from "@/lib/constants/artifacts";

/**
 * Pure deterministic stage mapping based on completedDays / targetDays.
 * Keeps DB values strictly inside CHECK constraint ('clay' | 'bronze' | 'brass' | 'gold'):
 * - < 34%  -> 'bronze' (Bronze Tier)
 * - 34–66% -> 'brass'  (Silver Tier)
 * - 67–99% -> 'gold'   (Forged Gold)
 * - 100%   -> 'gold'   (Sovereign Gold)
 */
export function getArtifactStage(completedDays: number, targetDays: number): ArtifactStage {
  const safeTarget = Math.max(1, targetDays || 28);
  const percent = (Math.max(0, completedDays) / safeTarget) * 100;
  if (percent >= 67) return "gold";
  if (percent >= 34) return "brass";
  return "bronze";
}

export interface TierMilestoneInfo {
  nextTierLabel: string | null;
  unlockDay: number | null;
  daysLeft: number;
  silverUnlockDay: number;
  goldUnlockDay: number;
}

/**
 * Computes exact day numbers for Silver (34%), Forged Gold (67%), and Sovereign Gold (100%) tiers.
 */
export function getNextTierMilestone(completedDays: number, targetDays: number): TierMilestoneInfo {
  const safeTarget = Math.max(1, targetDays || 28);
  const safeCompleted = Math.max(0, completedDays);
  const silverUnlockDay = Math.max(2, Math.ceil(safeTarget * 0.34));
  const goldUnlockDay = Math.max(silverUnlockDay + 1, Math.ceil(safeTarget * 0.67));

  if (safeCompleted >= safeTarget) {
    return {
      nextTierLabel: null,
      unlockDay: null,
      daysLeft: 0,
      silverUnlockDay,
      goldUnlockDay,
    };
  }
  if (safeCompleted < silverUnlockDay) {
    return {
      nextTierLabel: "Silver Tier",
      unlockDay: silverUnlockDay,
      daysLeft: silverUnlockDay - safeCompleted,
      silverUnlockDay,
      goldUnlockDay,
    };
  }
  if (safeCompleted < goldUnlockDay) {
    return {
      nextTierLabel: "Forged Gold",
      unlockDay: goldUnlockDay,
      daysLeft: goldUnlockDay - safeCompleted,
      silverUnlockDay,
      goldUnlockDay,
    };
  }
  return {
    nextTierLabel: "Sovereign Gold",
    unlockDay: safeTarget,
    daysLeft: safeTarget - safeCompleted,
    silverUnlockDay,
    goldUnlockDay,
  };
}

function toLocalYmd(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

function calendarDaysBetween(earlierYmd: string, laterYmd: string): number {
  const [y1, m1, d1] = earlierYmd.split("-").map(Number);
  const [y2, m2, d2] = laterYmd.split("-").map(Number);
  const utc1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / 86_400_000);
}

export interface KintsugiCheckInput {
  lastUpdatedAt?: string | null;
  currentStreak: number;
  shields: number;
  timezone?: string;
}

export interface KintsugiCheckResult {
  action: "none" | "repaired" | "reset";
  newStreak: number;
  newShields: number;
  kintsugiRepaired: boolean;
}

/**
 * Evaluates missed calendar days in the user's timezone on dashboard load.
 * - 0 full days missed (diff <= 1): no action.
 * - Exactly 1 full calendar day missed (diff === 2) and currentStreak > 0:
 *   - If shields > 0: consume 1 shield, preserve streak, mark kintsugiRepaired.
 *   - If shields === 0: reset streak to 0.
 * - More than 1 full calendar day missed (diff > 2) and currentStreak > 0: reset streak to 0.
 */
export function checkKintsugiShieldOnLoad({
  lastUpdatedAt,
  currentStreak,
  shields,
  timezone = "Asia/Kolkata",
}: KintsugiCheckInput): KintsugiCheckResult {
  if (!lastUpdatedAt || currentStreak <= 0) {
    return { action: "none", newStreak: currentStreak, newShields: shields, kintsugiRepaired: false };
  }

  const parsed = new Date(lastUpdatedAt);
  if (Number.isNaN(parsed.getTime())) {
    return { action: "none", newStreak: currentStreak, newShields: shields, kintsugiRepaired: false };
  }

  const lastYmd = toLocalYmd(parsed, timezone);
  const todayYmd = toLocalYmd(new Date(), timezone);
  const diffDays = calendarDaysBetween(lastYmd, todayYmd);

  // diffDays === 2 means exactly 1 full calendar day was skipped between last activity and today
  if (diffDays === 2) {
    if (shields > 0) {
      return {
        action: "repaired",
        newStreak: currentStreak,
        newShields: Math.max(0, shields - 1),
        kintsugiRepaired: true,
      };
    }
    return {
      action: "reset",
      newStreak: 0,
      newShields: 0,
      kintsugiRepaired: false,
    };
  }

  if (diffDays > 2) {
    return {
      action: "reset",
      newStreak: 0,
      newShields: shields,
      kintsugiRepaired: false,
    };
  }

  return { action: "none", newStreak: currentStreak, newShields: shields, kintsugiRepaired: false };
}

/**
 * Grants +1 Kintsugi Shield for every 5 consecutive streak days, capped at 3 max shields.
 */
export function calculateShieldGrant(newStreak: number, currentShields: number): number {
  const safeShields = Math.max(0, Math.min(3, currentShields));
  if (newStreak > 0 && newStreak % 5 === 0) {
    return Math.min(3, safeShields + 1);
  }
  return safeShields;
}

export interface EvaluateUnlocksInput {
  track: TrackCode;
  completedDays: number;
  targetDays: number;
  streak: number;
  consecutiveFullDays: number;
  shieldUsedNow: boolean;
  existingRelicKeys: RelicKey[];
}

export interface EvaluateUnlocksResult {
  newRelicKeys: RelicKey[];
  stage: ArtifactStage;
  metadata: {
    track: TrackCode;
    completedDays: number;
    targetDays: number;
    streak: number;
    consecutiveFullDays: number;
  };
}

/**
 * Pure deterministic unlock evaluator (zero AI calls).
 * Never duplicates keys already present in existingRelicKeys.
 */
export function evaluateDailyUnlocks({
  track,
  completedDays,
  targetDays,
  streak,
  consecutiveFullDays,
  shieldUsedNow,
  existingRelicKeys,
}: EvaluateUnlocksInput): EvaluateUnlocksResult {
  const safeTarget = Math.max(1, targetDays || 28);
  const stage = getArtifactStage(completedDays, safeTarget);
  const existing = new Set<RelicKey>(existingRelicKeys);
  const candidates: RelicKey[] = [];

  if (completedDays >= 1) candidates.push("first_spark");
  if (completedDays >= 3 || streak >= 3) candidates.push("wall_72h");
  if (streak >= 7) candidates.push("full_circle");
  if (consecutiveFullDays >= 3) candidates.push("clean_sweep");
  if (completedDays >= Math.ceil(safeTarget * 0.5)) candidates.push("halfway_forge");
  if (shieldUsedNow) candidates.push("kintsugi_return");
  if (completedDays >= safeTarget) candidates.push("sovereign_finish");

  const newRelicKeys = candidates.filter((key) => !existing.has(key));

  return {
    newRelicKeys,
    stage,
    metadata: {
      track,
      completedDays,
      targetDays: safeTarget,
      streak,
      consecutiveFullDays,
    },
  };
}
