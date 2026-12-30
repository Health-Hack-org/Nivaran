"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  Search,
  RefreshCw,
  Users,
  Activity,
  Flame,
  Award,
  Shield,
  Eye,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  fetchAdminPatients,
  type AdminPatientSummary,
} from "@/lib/api/admin";
import { PatientDetailDrawer } from "@/components/admin/PatientDetailDrawer";

const TRACK_CHIPS = [
  { id: "all", label: "All Tracks" },
  { id: "sm", label: "Mobile" },
  { id: "sa", label: "Smoking / Alcohol" },
  { id: "gm", label: "Gaming" },
  { id: "jf", label: "Junk Food" },
] as const;

const TRACK_NAMES: Record<string, string> = {
  sm: "Mobile & Screen",
  sa: "Smoking & Alcohol",
  gm: "Compulsive Gaming",
  jf: "Junk Food & Sugar",
};

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "—";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function PatientMonitor() {
  const [patients, setPatients] = useState<AdminPatientSummary[]>([]);
  const [search, setSearch] = useState("");
  const [trackFilter, setTrackFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadPatients = useCallback(async (q: string, trk: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminPatients({ search: q, track: trk });
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load patient list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients(search, trackFilter);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, trackFilter, loadPatients]);

  const metrics = useMemo(() => {
    const totalPatients = patients.length;
    const activeTracks = patients.reduce(
      (sum, p) => sum + (p.tracks_started?.length || 0),
      0
    );
    const avgStreak =
      totalPatients > 0
        ? (
            patients.reduce((sum, p) => sum + (p.streak || 0), 0) / totalPatients
          ).toFixed(1)
        : "0.0";
    const completedTracks = patients.filter(
      (p) => p.target_days > 0 && p.current_day - 1 >= p.target_days
    ).length;

    return { totalPatients, activeTracks, avgStreak, completedTracks };
  }, [patients]);

  return (
    <div className="space-y-5">
      {/* Read-Only Safety Pill */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F0ECE7] text-[#35291F] border border-[#EAE5DE] dark:bg-white/8 dark:text-[#E2BA91] dark:border-white/12">
          <Eye className="w-3.5 h-3.5 text-[#8C6A4F] dark:text-[#E2BA91]" />
          <span>Read-Only Monitor — Patient data cannot be altered here.</span>
        </span>

        <button
          type="button"
          onClick={() => loadPatients(search, trackFilter)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border bg-white border-[#EAE5DE] text-[#2D221A] hover:bg-[#F0ECE7] dark:bg-[#251F1A] dark:border-white/10 dark:text-[#FAF6F0] dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Top Summary Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
            <span>Total Patients</span>
            <Users className="w-4 h-4 text-[#8C6A4F] dark:text-[#E2BA91]" />
          </div>
          <div className="text-2xl font-black text-[#2D221A] dark:text-[#FAF6F0] mt-1.5">
            {metrics.totalPatients}
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
            <span>Active Tracks</span>
            <Activity className="w-4 h-4 text-[#8C6A4F] dark:text-[#E2BA91]" />
          </div>
          <div className="text-2xl font-black text-[#2D221A] dark:text-[#FAF6F0] mt-1.5">
            {metrics.activeTracks}
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
            <span>Avg Streak</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-[#F2B880]" />
          </div>
          <div className="text-2xl font-black text-[#2D221A] dark:text-[#FAF6F0] mt-1.5">
            {metrics.avgStreak}d
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
            <span>Completed (Gold)</span>
            <Award className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-black text-[#2D221A] dark:text-[#FAF6F0] mt-1.5">
            {metrics.completedTracks}
          </div>
        </div>
      </div>

      {/* Search & Track Filter Chips */}
      <div className="rounded-2xl p-4 bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#8C6A4F] dark:text-[#E2BA91] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by username or email..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#EAE5DE] bg-[#F8F7F4] text-xs font-medium text-[#2D221A] placeholder:text-[#8A7B6D] focus:border-[#8C6A4F] outline-none dark:bg-[#1A1613] dark:border-white/12 dark:text-[#FAF6F0] dark:placeholder:text-white/40"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-days-hidden">
          {TRACK_CHIPS.map((chip) => {
            const active = trackFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setTrackFilter(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  active
                    ? "bg-[#8C6A4F] text-white border-[#8C6A4F]"
                    : "bg-[#F8F7F4] text-[#6E5D52] border-[#EAE5DE] hover:text-[#2D221A] dark:bg-white/5 dark:text-[#C5B4A5] dark:border-white/10 dark:hover:text-[#FAF6F0]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Responsive Patient Table */}
      <div className="rounded-2xl bg-white border border-[#EAE5DE] dark:bg-[#251F1A] dark:border-white/10 shadow-xs overflow-hidden">
        <div className="overflow-x-auto scrollbar-vault">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead>
              <tr className="border-b border-[#EAE5DE] dark:border-white/10 bg-[#F8F7F4] dark:bg-white/[0.03] text-[10px] font-bold uppercase tracking-wider text-[#6E5D52] dark:text-[#C5B4A5]">
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Active Track</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4">Streak & Shields</th>
                <th className="py-3 px-4">Relics</th>
                <th className="py-3 px-4">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE5DE] dark:divide-white/8">
              {loading && patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#6E5D52] dark:text-[#C5B4A5]">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#8C6A4F]" />
                      <span>Loading patient records...</span>
                    </div>
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#6E5D52] dark:text-[#C5B4A5]">
                    No patients match your current filters.
                  </td>
                </tr>
              ) : (
                patients.map((p) => {
                  const pct = Math.min(
                    100,
                    Math.round((Math.max(0, p.current_day - 1) / Math.max(1, p.target_days)) * 100)
                  );
                  return (
                    <tr
                      key={p.user_id}
                      onClick={() => setSelectedUserId(p.user_id)}
                      className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#2D221A] dark:text-[#FAF6F0]">
                          {p.username}
                        </div>
                        <div className="text-[11px] text-[#6E5D52] dark:text-[#C5B4A5]">
                          {p.email || "No email"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#2D221A] dark:text-[#FAF6F0]">
                          {TRACK_NAMES[p.active_track] || p.active_track.toUpperCase()}
                        </div>
                        <div className="text-[10px] uppercase text-[#8C6A4F] dark:text-[#E2BA91] font-bold">
                          {p.active_track}
                          {p.tracks_started.length > 1
                            ? ` (+${p.tracks_started.length - 1})`
                            : ""}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {p.severity_level ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                              p.severity_level === "minor"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30"
                                : p.severity_level === "severe"
                                ? "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30"
                                : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30"
                            }`}
                          >
                            {p.severity_level}
                            {p.severity_score !== null ? ` · ${p.severity_score.toFixed(1)}/10` : ""}
                          </span>
                        ) : (
                          <span className="text-[#6E5D52] dark:text-[#C5B4A5]">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#2D221A] dark:text-[#FAF6F0]">
                          <span>
                            Day {p.current_day} / {p.target_days}
                          </span>
                          <span className="text-[#6E5D52] dark:text-[#C5B4A5]">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#ECE6DE] dark:bg-white/10 mt-1 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#8C6A4F] dark:bg-[#E2BA91]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 font-bold">
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-[#F2B880]">
                            <Flame className="w-3.5 h-3.5 fill-amber-600 text-amber-600 dark:fill-[#F2B880] dark:text-[#F2B880]" />
                            {p.streak}d
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#8C6A4F] dark:text-[#EED06B]">
                            <Shield className="w-3.5 h-3.5 fill-[#D4AF37]/25" />
                            {p.shields}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#2D221A] dark:text-[#FAF6F0]">
                        {p.relic_count}
                      </td>

                      <td className="py-3.5 px-4 text-[#6E5D52] dark:text-[#C5B4A5] font-medium whitespace-nowrap">
                        {formatRelativeTime(p.last_active_at)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Detail Drawer */}
      <PatientDetailDrawer
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />
    </div>
  );
}

export default PatientMonitor;
