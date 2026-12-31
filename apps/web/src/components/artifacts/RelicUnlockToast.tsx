"use client";

import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { X, Sparkles } from "lucide-react";
import { ArtifactRenderer } from "@/components/artifacts/ArtifactRenderer";
import {
  getDisplayTier,
  RELIC_BY_KEY,
  TRACK_ARTIFACTS,
  type ArtifactStage,
  type RelicKey,
  type TrackCode,
} from "@/lib/constants/artifacts";

export interface RelicRevealPayload {
  /** Optional unique ID for this reveal instance so auto-dismiss never resets on re-renders */
  instanceId?: string;
  track: TrackCode;
  stage: ArtifactStage;
  progressPercent?: number;
  stageUpgraded?: boolean;
  newRelicKeys: RelicKey[];
  kintsugiNotice?: boolean;
}

export interface RelicUnlockToastProps {
  payload: RelicRevealPayload | null;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 2700;

export function RelicUnlockToast({ payload, onDismiss }: RelicUnlockToastProps) {
  const onDismissRef = useRef(onDismiss);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const payloadRef = useRef<RelicRevealPayload | null>(payload);
  const firedConfettiKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    payloadRef.current = payload;
  }, [payload]);

  // Stable primitive key so unrelated parent re-renders or inline callbacks never reset the timer
  const toastKey = payload
    ? payload.instanceId ||
      `${payload.track}:${payload.stage}:${payload.stageUpgraded ? "up" : "0"}:${
        payload.kintsugiNotice ? "k" : "0"
      }:${payload.newRelicKeys.join(",")}`
    : null;

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!toastKey) {
      try {
        confetti.reset();
      } catch {}
      return;
    }

    const activePayload = payloadRef.current;
    if (
      activePayload &&
      !activePayload.kintsugiNotice &&
      !firedConfettiKeysRef.current.has(toastKey)
    ) {
      firedConfettiKeysRef.current.add(toastKey);
      try {
        confetti({
          particleCount: 60,
          spread: 68,
          origin: { y: 0.72 },
          colors: ["#FFF3B0", "#D4AF37", "#CBD5E1", "#C97A36"],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti failures in non-canvas environments
      }
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      try {
        confetti.reset();
      } catch {}
      onDismissRef.current();
    }, AUTO_DISMISS_MS);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      try {
        confetti.reset();
      } catch {}
    };
  }, [toastKey]);

  const handleManualDismiss = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    try {
      confetti.reset();
    } catch {}
    onDismissRef.current();
  };

  if (!payload) return null;

  const tierMeta = getDisplayTier(payload.stage, payload.progressPercent ?? 100);
  const primaryRelicKey = payload.newRelicKeys[0];
  const primaryRelic = primaryRelicKey ? RELIC_BY_KEY[primaryRelicKey] : null;
  const trackArtifact = TRACK_ARTIFACTS[payload.track];

  const heading = payload.kintsugiNotice
    ? "Streak Repaired with Gold"
    : payload.stageUpgraded && payload.newRelicKeys.length === 0
      ? `Forged into ${tierMeta.label}`
      : primaryRelic
        ? `Relic Unlocked: ${primaryRelic.title}`
        : `Forged into ${tierMeta.label}`;

  const subline = payload.kintsugiNotice
    ? "A Kintsugi Shield preserved your unbroken streak across a missed day."
    : payload.newRelicKeys.length > 1
      ? `+${payload.newRelicKeys.length - 1} more relic${
          payload.newRelicKeys.length > 2 ? "s" : ""
        } added to your Sanctuary Vault.`
      : payload.stageUpgraded
        ? `${trackArtifact.name} evolved to ${tierMeta.label}.`
        : primaryRelic?.description || "Added to your Sanctuary Vault.";

  return (
    <div
      className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] w-[92vw] max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300"
      role="status"
      aria-live="polite"
    >
      <div
        className="pointer-events-auto rounded-2xl p-4 border shadow-2xl flex items-center gap-3.5 bg-white/95 text-[#2D221A] dark:bg-[#241E19]/95 dark:text-[#FAF6F0] backdrop-blur-md"
        style={{
          borderColor: tierMeta.borderColor,
          boxShadow: tierMeta.glowShadow,
        }}
      >
        <ArtifactRenderer
          artifactType={primaryRelic ? "relic" : "track"}
          id={primaryRelic ? primaryRelic.key : payload.track}
          stage={payload.stage}
          progressPercent={payload.progressPercent ?? 100}
          embossed={Boolean(primaryRelic)}
          kintsugiRepaired={Boolean(payload.kintsugiNotice)}
          size="md"
          className="flex-shrink-0"
        />

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#EED06B]">
            <Sparkles className="w-3 h-3" />
            <span>{payload.kintsugiNotice ? "Kintsugi Shield" : tierMeta.label}</span>
          </div>
          <div className="text-sm font-black text-[#2D221A] dark:text-[#FAF6F0] truncate">
            {heading}
          </div>
          <p className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5] leading-snug line-clamp-2">
            {subline}
          </p>
        </div>

        <button
          type="button"
          onClick={handleManualDismiss}
          className="p-1.5 rounded-lg text-[#6E5D52] hover:text-[#2D221A] hover:bg-[#F0ECE7] dark:text-[#C5B4A5] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default RelicUnlockToast;
