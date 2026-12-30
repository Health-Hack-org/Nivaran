"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  X,
  User,
  Activity,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Shield,
  Flame,
  ClipboardList,
} from "lucide-react";
import {
  fetchAdminPatientDetail,
  type AdminPatientDetail,
} from "@/lib/api/admin";
import { ArtifactRenderer } from "@/components/artifacts/ArtifactRenderer";
import {
  RELIC_BY_KEY,
  TRACK_ARTIFACTS,
  getDisplayTier,
  type RelicKey,
  type TrackCode,
} from "@/lib/constants/artifacts";

export interface PatientDetailDrawerProps {
  userId: string | null;
  onClose: () => void;
}

const TRACK_LABELS: Record<string, string> = {
  sm: "Mobile & Screen",
  sa: "Smoking & Alcohol",
  gm: "Compulsive Gaming",
  jf: "Junk Food & Sugar",
};

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function PatientDetailDrawer({ userId, onClose }: PatientDetailDrawerProps) {
  const [detail, setDetail] = useState<AdminPatientDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<string>("sm");

  useEffect(() => {
    if (!userId) {
      setDetail(null);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    fetchAdminPatientDetail(userId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        const firstTrack =
          res.profile.active_track || res.track_progress[0]?.track || "sm";
        setSelectedTrack(firstTrack);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load patient details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const availableTracks = useMemo(() => {
    if (!detail) return [];
    const set = new Set<string>();
    if (detail.profile.active_track) set.add(detail.profile.active_track);
    detail.track_progress.forEach((t) => set.add(t.track));
    detail.daily_logs.forEach((l) => set.add(l.track));
    detail.user_relics.forEach((r) => set.add(String(r.track)));
    return Array.from(set);
  }, [detail]);

  const activeTrackRow = useMemo(() => {
    return detail?.track_progress.find((t) => t.track === selectedTrack) || null;
  }, [detail, selectedTrack]);

  const activeTrackStats = detail?.track_stats?.[selectedTrack] || {
    total_on_time_tasks: 0,
    total_late_tasks: 0,
    completed_days_count: 0,
  };

  const activeLogs = useMemo(() => {
    if (!detail) return [];
    return detail.daily_logs
      .filter((l) => l.track === selectedTrack)
      .sort((a, b) => b.day_number - a.day_number);
  }, [detail, selectedTrack]);

  const activeRelics = useMemo(() => {
    if (!detail) return [];
    return detail.user_relics.filter((r) => r.track === selectedTrack);
  }, [detail, selectedTrack]);

  if (!userId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Patient Clinical Snapshot"
    >
      <aside
        className="relative h-full w-full max-w-2xl overflow-y-auto scrollbar-vault border-l shadow-2xl p-6 sm:p-7 space-y-6 bg-[#F8F7F4] border-[#EAE5DE] text-[#2D221A] dark:bg-[#1C1713] dark:border-white/15 dark:text-[#FAF6F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EAE5DE] dark:border-white/10 pb-4">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#F0ECE7] text-[#8C6A4F] border border-[#EAE5DE] dark:bg-white/8 dark:text-[#E2BA91] dark:border-white/12">
              Read-Only Clinical Snapshot
            </span>
            <h2 className="text-xl font-black text-[#2D221A] dark:text-[#FAF6F0] truncate">
              {detail?.profile.username || "Loading patient..."}
            </h2>
            {detail?.profile.email && (
              <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5] truncate">
                {detail.profile.email}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#6E5D52] hover:text-[#2D221A] hover:bg-[#EAE5DE]/60 dark:text-[#C5B4A5] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#6E5D52] dark:text-[#C5B4A5]">
            <Loader2 className="w-6 h-6 animate-spin text-[#8C6A4F] dark:text-[#E2BA91]" />
            <span>Loading patient clinical record...</span>
          </div>
        )}

        {error && !loading && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 text-xs font-semibold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {detail && !loading && (
          <div className="space-y-6">
            {/* 1. Identity & Biometrics */}
            <section className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Identity & Biometrics</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5">
                  <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] uppercase">
                    Age / Sex
                  </div>
                  <div className="font-bold text-[#2D221A] dark:text-[#FAF6F0] mt-0.5 capitalize">
                    {detail.profile.age ?? "—"}y · {detail.profile.gender || "—"}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5">
                  <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] uppercase">
                    Height
                  </div>
                  <div className="font-bold text-[#2D221A] dark:text-[#FAF6F0] mt-0.5">
                    {detail.profile.height_cm ? `${detail.profile.height_cm} cm` : "—"}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5">
                  <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] uppercase">
                    Weight
                  </div>
                  <div className="font-bold text-[#2D221A] dark:text-[#FAF6F0] mt-0.5">
                    {detail.profile.weight_kg ? `${detail.profile.weight_kg} kg` : "—"}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5">
                  <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] uppercase">
                    Diet
                  </div>
                  <div className="font-bold text-[#2D221A] dark:text-[#FAF6F0] mt-0.5 capitalize">
                    {detail.profile.dietary_preference || "—"}
                  </div>
                </div>
              </div>

              <div className="pt-1 flex items-center flex-wrap gap-1.5">
                <span className="text-[10px] font-bold uppercase text-[#6E5D52] dark:text-[#C5B4A5] mr-1">
                  Medical Flags:
                </span>
                {detail.profile.medical_flags.length > 0 ? (
                  detail.profile.medical_flags.map((flag) => (
                    <span
                      key={flag}
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30 capitalize"
                    >
                      {flag.replace(/_/g, " ")}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#6E5D52] dark:text-[#C5B4A5]">None reported</span>
                )}
              </div>
            </section>

            {/* 2. Track Switcher Tabs */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-days-hidden pb-1">
                {availableTracks.map((t) => {
                  const isActive = t === selectedTrack;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTrack(t)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#8C6A4F] text-white border-[#8C6A4F]"
                          : "bg-white text-[#2D221A] border-[#EAE5DE] hover:bg-[#F0ECE7] dark:bg-[#251F1A] dark:text-[#FAF6F0] dark:border-white/10 dark:hover:bg-white/10"
                      }`}
                    >
                      {TRACK_LABELS[t] || t.toUpperCase()}
                    </button>
                  );
                })}
              </div>

              {activeTrackRow ? (
                <div className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="text-sm font-black text-[#2D221A] dark:text-[#FAF6F0]">
                        {TRACK_LABELS[selectedTrack] || selectedTrack.toUpperCase()} — Day{" "}
                        {activeTrackRow.current_day} / {activeTrackRow.target_days}
                      </h4>
                      <div className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5] flex items-center gap-2 flex-wrap mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Started: {activeTrackRow.started_date || "—"}
                        </span>
                        <span>·</span>
                        <span>TZ: {activeTrackRow.timezone}</span>
                      </div>
                    </div>

                    {activeTrackRow.severity_level && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                          activeTrackRow.severity_level === "minor"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30"
                            : activeTrackRow.severity_level === "severe"
                            ? "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30"
                            : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30"
                        }`}
                      >
                        {activeTrackRow.severity_level}
                        {activeTrackRow.severity_score !== null
                          ? ` · ${activeTrackRow.severity_score.toFixed(1)}/10`
                          : ""}
                      </span>
                    )}
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5 text-center">
                      <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] flex items-center justify-center gap-1">
                        <Flame className="w-3 h-3 text-amber-600" /> Streak
                      </div>
                      <div className="font-black text-sm mt-0.5">{activeTrackRow.streak}d</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5 text-center">
                      <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5] flex items-center justify-center gap-1">
                        <Shield className="w-3 h-3 text-[#C59648]" /> Shields
                      </div>
                      <div className="font-black text-sm mt-0.5">{activeTrackRow.shields}/3</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/5 text-center">
                      <div className="text-[10px] font-bold text-[#6E5D52] dark:text-[#C5B4A5]">
                        Days Done
                      </div>
                      <div className="font-black text-sm mt-0.5">
                        {activeTrackStats.completed_days_count}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 text-center">
                      <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                        On-Time Tasks
                      </div>
                      <div className="font-black text-sm text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {activeTrackStats.total_on_time_tasks}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 text-center">
                      <div className="text-[10px] font-bold text-amber-800 dark:text-amber-200">
                        Late Tasks
                      </div>
                      <div className="font-black text-sm text-amber-800 dark:text-amber-200 mt-0.5">
                        {activeTrackStats.total_late_tasks}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 text-xs text-[#6E5D52] dark:text-[#C5B4A5]">
                  No track progress row recorded for this track yet.
                </div>
              )}
            </section>

            {/* 3. Unlocked Relics (via ArtifactRenderer) */}
            <section className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91] flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Unlocked Relics ({activeRelics.length}/7)
                </span>
                {TRACK_ARTIFACTS[selectedTrack as TrackCode] && (
                  <span className="text-[10px] text-[#6E5D52] dark:text-[#C5B4A5] font-semibold">
                    {TRACK_ARTIFACTS[selectedTrack as TrackCode].name}
                  </span>
                )}
              </h3>
              {activeRelics.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeRelics.map((r) => {
                    const def = RELIC_BY_KEY[r.relic_key as RelicKey];
                    const tierMeta = getDisplayTier(
                      r.stage,
                      r.relic_key === "sovereign_finish" ? 100 : 80
                    );
                    return (
                      <div
                        key={`${r.track}-${r.relic_key}`}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-[#EAE5DE] bg-[#F8F7F4] dark:bg-white/5 dark:border-white/10"
                      >
                        <ArtifactRenderer
                          artifactType="relic"
                          id={r.relic_key as RelicKey}
                          stage={r.stage}
                          embossed
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">
                            {def?.title || r.relic_key}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${tierMeta.badgeClass}`}
                            >
                              {tierMeta.label}
                            </span>
                            <span className="text-[10px] text-[#6E5D52] dark:text-[#C5B4A5]">
                              {formatDate(r.unlocked_at)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5]">
                  No relics unlocked yet on this track.
                </p>
              )}
            </section>

            {/* 4. Survey Highlights */}
            {activeTrackRow && activeTrackRow.survey_responses.length > 0 && (
              <section className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91] flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Diagnostic Survey Highlights</span>
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto scrollbar-vault pr-1">
                  {activeTrackRow.survey_responses.map((resp, i) => {
                    const score = Number(resp?.score ?? 0);
                    return (
                      <div
                        key={resp?.questionId ?? i}
                        className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#EAE5DE] dark:bg-white/5 dark:border-white/10 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-semibold text-[#2D221A] dark:text-[#FAF6F0]">
                            {resp?.question || `Question ${i + 1}`}
                          </div>
                          {resp?.answerLabel && (
                            <div className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5]">
                              Answer: {resp.answerLabel}
                            </div>
                          )}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border flex-shrink-0 ${
                            score >= 3
                              ? "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30"
                              : score === 2
                              ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30"
                          }`}
                        >
                          {score}/3
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 5. Daily Logs Breakdown (On-Time vs Late) */}
            <section className="rounded-2xl p-4 sm:p-5 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Daily Logs Breakdown ({activeLogs.length})</span>
              </h3>
              {activeLogs.length > 0 ? (
                <div className="space-y-2.5">
                  {activeLogs.map((log) => (
                    <div
                      key={`${log.track}-${log.day_number}`}
                      className="p-3 rounded-xl border border-[#EAE5DE] bg-[#F8F7F4] dark:bg-white/5 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-[#2D221A] dark:text-[#FAF6F0]">
                            Day {log.day_number}
                          </span>
                          {log.completed_at ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30">
                              <CheckCircle2 className="w-3 h-3" />
                              Completed {formatDate(log.completed_at)}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8E2DA] text-[#6E5D52] dark:bg-white/10 dark:text-[#C5B4A5]">
                              In Progress
                            </span>
                          )}
                          {log.late_tasks.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40">
                              Late ({log.late_tasks.length})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                            On-Time ({log.tasks_completed.length})
                          </div>
                          {log.tasks_completed.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {log.tasks_completed.map((tid) => (
                                <span
                                  key={tid}
                                  className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/25 font-mono text-[10px]"
                                >
                                  {tid}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[#6E5D52] dark:text-[#C5B4A5]">None</span>
                          )}
                        </div>

                        <div>
                          <div className="font-bold text-amber-800 dark:text-amber-300 mb-1">
                            Late ({log.late_tasks.length})
                          </div>
                          {log.late_tasks.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {log.late_tasks.map((tid) => (
                                <span
                                  key={tid}
                                  className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/25 font-mono text-[10px]"
                                >
                                  {tid}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[#6E5D52] dark:text-[#C5B4A5]">None</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6E5D52] dark:text-[#C5B4A5]">
                  No daily task logs recorded yet for this track.
                </p>
              )}
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}

export default PatientDetailDrawer;
