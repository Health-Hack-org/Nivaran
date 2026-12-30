import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { RelicStage } from "@/types";
import type { TrackCode } from "@/lib/constants/artifacts";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface AdminMeResponse {
  is_admin: boolean;
  email: string | null;
}

export interface AdminPatientSummary {
  user_id: string;
  email: string | null;
  username: string;
  active_track: TrackCode | string;
  tracks_started: string[];
  current_day: number;
  target_days: number;
  severity_score: number | null;
  severity_level: "minor" | "moderate" | "severe" | string | null;
  streak: number;
  shields: number;
  relic_count: number;
  last_active_at: string | null;
  timezone: string;
}

export interface AdminPatientProfile {
  id: string;
  email: string | null;
  username: string;
  age: number | null;
  gender: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  dietary_preference: string | null;
  medical_flags: string[];
  active_track: string;
  updated_at: string | null;
}

export interface AdminTrackProgressRow {
  track: string;
  current_day: number;
  target_days: number;
  streak: number;
  shields: number;
  severity_score: number | null;
  severity_level: string | null;
  survey_responses: Array<{
    questionId?: number;
    question?: string;
    score?: number;
    answerLabel?: string;
  }>;
  started_date: string | null;
  timezone: string;
  updated_at: string | null;
}

export interface AdminDailyLogRow {
  track: string;
  day_number: number;
  tasks_completed: string[];
  late_tasks: string[];
  completed_at: string | null;
}

export interface AdminRelicRow {
  track: TrackCode | string;
  relic_key: string;
  stage: RelicStage;
  metadata: Record<string, any>;
  unlocked_at: string;
}

export interface AdminTrackStat {
  total_on_time_tasks: number;
  total_late_tasks: number;
  completed_days_count: number;
}

export interface AdminPatientDetail {
  profile: AdminPatientProfile;
  track_progress: AdminTrackProgressRow[];
  daily_logs: AdminDailyLogRow[];
  user_relics: AdminRelicRow[];
  track_stats: Record<string, AdminTrackStat>;
}

async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) return null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

/**
 * Strict staff check using an explicit access token (throws if backend is unreachable or returns 5xx).
 * Used by the Clinical Portal login flow to distinguish network failure from unauthorized access.
 */
export async function verifyAdminAccess(accessToken?: string | null): Promise<AdminMeResponse> {
  const token = accessToken || (await getAccessToken());
  if (!token) {
    throw new Error("Missing session token.");
  }

  const res = await fetch(`${API_BASE_URL}/api/v1/admin/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Admin verification failed (${res.status}).`);
  }

  const data = await res.json();
  return {
    is_admin: Boolean(data?.is_admin),
    email: typeof data?.email === "string" ? data.email : null,
  };
}

/**
 * Checks whether the current Supabase session user is whitelisted in backend ADMIN_EMAILS.
 * Returns { is_admin: false, email: null } cleanly for guests, unauthenticated sessions, or offline API.
 */
export async function checkAdminStatus(): Promise<AdminMeResponse> {
  try {
    const token = await getAccessToken();
    if (!token) {
      return { is_admin: false, email: null };
    }
    return await verifyAdminAccess(token);
  } catch {
    return { is_admin: false, email: null };
  }
}

export async function fetchAdminPatients(params?: {
  search?: string;
  track?: string;
}): Promise<AdminPatientSummary[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Authentication required.");
  }

  const query = new URLSearchParams();
  if (params?.search && params.search.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.track && params.track !== "all") {
    query.set("track", params.track);
  }

  const qs = query.toString();
  const url = `${API_BASE_URL}/api/v1/admin/patients${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to load patients." }));
    throw new Error(err?.detail || `Failed to load patients (${res.status})`);
  }

  return res.json();
}

export async function fetchAdminPatientDetail(userId: string): Promise<AdminPatientDetail> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Authentication required.");
  }

  const res = await fetch(
    `${API_BASE_URL}/api/v1/admin/patients/${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to load patient details." }));
    throw new Error(err?.detail || `Failed to load patient details (${res.status})`);
  }

  return res.json();
}
