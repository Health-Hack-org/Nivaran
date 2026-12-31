import type { ComponentType } from "react";
import { HourglassSymbol, type SymbolProps } from "@/components/artifacts/symbols/HourglassSymbol";
import { LotusSymbol } from "@/components/artifacts/symbols/LotusSymbol";
import { CompassSymbol } from "@/components/artifacts/symbols/CompassSymbol";
import { LeafSymbol } from "@/components/artifacts/symbols/LeafSymbol";
import {
  FirstSparkSymbol,
  Wall72hSymbol,
  FullCircleSymbol,
  CleanSweepSymbol,
  HalfwayForgeSymbol,
  KintsugiReturnSymbol,
  SovereignFinishSymbol,
} from "@/components/artifacts/symbols/RelicSymbols";

export type ArtifactStage = "clay" | "bronze" | "brass" | "gold";
export type TrackCode = "sm" | "sa" | "gm" | "jf";
export type RelicKey =
  | "first_spark"
  | "wall_72h"
  | "full_circle"
  | "clean_sweep"
  | "halfway_forge"
  | "kintsugi_return"
  | "sovereign_finish";

export interface StageStyle {
  stage: ArtifactStage;
  label: string;
  rangeLabel: string;
  /** Primary accent/stroke color (high contrast on light off-white canvas) */
  color: string;
  /** Primary accent/stroke color for dark mode */
  darkColor: string;
  /** Multi-stop metallic gradient stops (top -> mid -> bottom) */
  gradientStops: [string, string, string];
  /** Outer medallion rim / bezel color */
  rimColor: string;
  /** Soft translucent metallic tint behind the emblem */
  bgTint: string;
  darkBgTint: string;
  borderColor: string;
  /** CSS gradient for progress bar & embossed coin fills */
  cssGradient: string;
  glowShadow: string;
  ringStyle: "none" | "subtle" | "accent" | "crest";
  badgeClass: string;
}

export const STAGE_ORDER: ArtifactStage[] = ["clay", "bronze", "brass", "gold"];

const BRONZE_STYLE: StageStyle = {
  stage: "bronze",
  label: "Bronze Tier",
  rangeLabel: "0%–33%",
  color: "#9E5822",
  darkColor: "#F2B880",
  gradientStops: ["#F2B880", "#C97A36", "#824416"],
  rimColor: "#A66029",
  bgTint: "rgba(201, 122, 54, 0.14)",
  darkBgTint: "rgba(201, 122, 54, 0.2)",
  borderColor: "rgba(166, 96, 41, 0.65)",
  cssGradient: "linear-gradient(135deg, #F2B880 0%, #C97A36 52%, #824416 100%)",
  glowShadow: "0 6px 20px rgba(201, 122, 54, 0.28)",
  ringStyle: "subtle",
  badgeClass:
    "bg-[#C97A36]/15 text-[#7D4115] border-[#C97A36]/55 dark:bg-[#C97A36]/22 dark:text-[#F6C89A] dark:border-[#F2B880]/45",
};

const SILVER_STYLE: StageStyle = {
  stage: "brass",
  label: "Silver Tier",
  rangeLabel: "34%–66%",
  color: "#475569",
  darkColor: "#E2E8F0",
  gradientStops: ["#FFFFFF", "#CBD5E1", "#7B8794"],
  rimColor: "#64748B",
  bgTint: "rgba(100, 116, 139, 0.14)",
  darkBgTint: "rgba(203, 213, 225, 0.14)",
  borderColor: "#64748B",
  cssGradient: "linear-gradient(135deg, #F8FAFC 0%, #CBD5E1 48%, #64748B 100%)",
  glowShadow: "0 6px 22px rgba(100, 116, 139, 0.30)",
  ringStyle: "accent",
  badgeClass:
    "bg-slate-200/80 text-slate-800 border-slate-500/70 dark:bg-slate-300/18 dark:text-slate-100 dark:border-slate-300/45",
};

const FORGED_GOLD_STYLE: StageStyle = {
  stage: "gold",
  label: "Forged Gold",
  rangeLabel: "67%–99%",
  color: "#9A6B11",
  darkColor: "#FBE285",
  gradientStops: ["#FFF3B0", "#E5B83B", "#9A6B11"],
  rimColor: "#B8860B",
  bgTint: "rgba(229, 184, 59, 0.18)",
  darkBgTint: "rgba(229, 184, 59, 0.2)",
  borderColor: "rgba(184, 134, 11, 0.78)",
  cssGradient: "linear-gradient(135deg, #FFF3B0 0%, #E5B83B 50%, #9A6B11 100%)",
  glowShadow: "0 6px 24px rgba(212, 175, 55, 0.35)",
  ringStyle: "accent",
  badgeClass:
    "bg-[#E5B83B]/20 text-[#7A5208] border-[#B8860B]/60 dark:bg-[#E5B83B]/22 dark:text-[#FFF0A8] dark:border-[#FBE285]/50",
};

export const SOVEREIGN_GOLD_STYLE: StageStyle = {
  stage: "gold",
  label: "Sovereign Gold",
  rangeLabel: "100%",
  color: "#8F6508",
  darkColor: "#FFF0A8",
  gradientStops: ["#FFF9C4", "#F2C94C", "#A8740D"],
  rimColor: "#D4AF37",
  bgTint: "rgba(212, 175, 55, 0.22)",
  darkBgTint: "rgba(212, 175, 55, 0.24)",
  borderColor: "rgba(212, 175, 55, 0.9)",
  cssGradient: "linear-gradient(135deg, #FFF9C4 0%, #F2C94C 45%, #A8740D 100%)",
  glowShadow: "0 0 28px rgba(212, 175, 55, 0.45), 0 8px 24px rgba(184, 134, 11, 0.28)",
  ringStyle: "crest",
  badgeClass:
    "bg-[#D4AF37]/25 text-[#6B4A05] border-[#D4AF37]/80 dark:bg-[#D4AF37]/25 dark:text-[#FFF6BE] dark:border-[#F2C94C]/65",
};

/**
 * Internal DB stage keys remain strictly within the CHECK constraint ('clay' | 'bronze' | 'brass' | 'gold'):
 * - 'clay' / 'bronze' -> Bronze Tier (0%–33%)
 * - 'brass'           -> Silver Tier (34%–66%)
 * - 'gold'            -> Forged Gold (67%–99%) / Sovereign Gold (100%)
 */
export const STAGE_STYLES: Record<ArtifactStage, StageStyle> = {
  clay: { ...BRONZE_STYLE, stage: "clay" },
  bronze: BRONZE_STYLE,
  brass: SILVER_STYLE,
  gold: FORGED_GOLD_STYLE,
};

/**
 * Resolves the exact visual metallic tier style, promoting 'gold' at 100% progress to Sovereign Gold.
 */
export function getDisplayTier(stage: ArtifactStage, progressPercent: number = 100): StageStyle {
  if (stage === "gold" && progressPercent >= 100) {
    return SOVEREIGN_GOLD_STYLE;
  }
  return STAGE_STYLES[stage] || BRONZE_STYLE;
}

export interface TrackArtifactDef {
  id: TrackCode;
  name: string;
  subtitle: string;
  description: string;
  symbolComponent: ComponentType<SymbolProps>;
  /** Optional static asset path (e.g. "/artifacts/hourglass.png") — overrides symbolComponent when set */
  imageSrc?: string;
}

export const CORE_ARTIFACT_SYMBOL: ComponentType<SymbolProps> = HourglassSymbol;

export const TRACK_ARTIFACTS: Record<TrackCode, TrackArtifactDef> = {
  sm: {
    id: "sm",
    name: "The Still Hourglass",
    subtitle: "Mobile & Screen Detox",
    description: "Measures reclaimed attention and deliberate stillness away from algorithmic feeds.",
    symbolComponent: HourglassSymbol,
  },
  sa: {
    id: "sa",
    name: "The Prana Lotus",
    subtitle: "Smoking & Alcohol Recovery",
    description: "Rises unstained through steady breath, clear lungs, and neurochemical calm.",
    symbolComponent: LotusSymbol,
  },
  gm: {
    id: "gm",
    name: "The North Star Compass",
    subtitle: "Compulsive Gaming Reset",
    description: "Reorients drive from synthetic quests toward grounded real-world mastery.",
    symbolComponent: CompassSymbol,
  },
  jf: {
    id: "jf",
    name: "The Vitality Leaf",
    subtitle: "Junk Food & Sugar Freedom",
    description: "Symbolizes balanced blood glucose, quiet cravings, and living nourishment.",
    symbolComponent: LeafSymbol,
  },
};

export interface ConsistencyRelicDef {
  key: RelicKey;
  title: string;
  description: string;
  unlockHint: string;
  symbolComponent: ComponentType<SymbolProps>;
  /** Optional static asset path (e.g. "/artifacts/first_spark.png") — overrides symbolComponent when set */
  imageSrc?: string;
}

export const CONSISTENCY_RELICS: ConsistencyRelicDef[] = [
  {
    key: "first_spark",
    title: "First Spark",
    description: "Ignition of your recovery protocol and completion of your opening day.",
    unlockHint: "Complete Day 1",
    symbolComponent: FirstSparkSymbol,
  },
  {
    key: "wall_72h",
    title: "72-Hour Wall",
    description: "Endured the sharpest acute withdrawal window without surrendering momentum.",
    unlockHint: "Reach Day 3 or a 3-day streak",
    symbolComponent: Wall72hSymbol,
  },
  {
    key: "full_circle",
    title: "First Full Circle",
    description: "Completed a full uninterrupted week of disciplined recovery habits.",
    unlockHint: "Reach a 7-day unbroken streak",
    symbolComponent: FullCircleSymbol,
  },
  {
    key: "clean_sweep",
    title: "Clean Sweep",
    description: "Executed every prescribed daily task with precision across three straight days.",
    unlockHint: "Complete 100% of daily tasks for 3 consecutive days",
    symbolComponent: CleanSweepSymbol,
  },
  {
    key: "halfway_forge",
    title: "Halfway Forge",
    description: "Crossed the midpoint of your personalized clinical recovery timeline.",
    unlockHint: "Complete 50% of your target days",
    symbolComponent: HalfwayForgeSymbol,
  },
  {
    key: "kintsugi_return",
    title: "Kintsugi Return",
    description: "Protected a fractured streak with a Kintsugi Shield — mended stronger with gold.",
    unlockHint: "Auto-repair a streak using a Kintsugi Shield",
    symbolComponent: KintsugiReturnSymbol,
  },
  {
    key: "sovereign_finish",
    title: "Sovereign Finish",
    description: "Completed 100% of your target timeline and forged your master track artifact.",
    unlockHint: "Complete 100% of target days for this track",
    symbolComponent: SovereignFinishSymbol,
  },
];

export const RELIC_BY_KEY: Record<RelicKey, ConsistencyRelicDef> = CONSISTENCY_RELICS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<RelicKey, ConsistencyRelicDef>
);
