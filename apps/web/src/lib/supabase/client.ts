import { createBrowserClient } from "@supabase/ssr";
import { SupabaseClient } from "@supabase/supabase-js";
import { UserProfile, TrackProgress, DailyLogRow, UserRelicRow } from "@/types";

export type { DailyLogRow, UserRelicRow };

/**
 * Returns the user's current local calendar date formatted as YYYY-MM-DD in the given IANA timezone.
 */
export function getLocalDateString(timeZone?: string): string {
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

let clientInstance: SupabaseClient | null = null;

export const isSupabaseConfigured = (): boolean => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
    anonKey &&
    url !== "https://your-project-ref.supabase.co" &&
    !url.includes("your-project-ref")
  );
};

export const getSupabaseBrowserClient = (): SupabaseClient | null => {
  if (typeof window === "undefined") return null;

  if (clientInstance) return clientInstance;

  if (isSupabaseConfigured()) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    clientInstance = createBrowserClient(url, anonKey);
    return clientInstance;
  }

  return null;
};

/**
 * Validates whether a given ID string is a valid RFC 4122 UUID.
 * Prevents PostgreSQL syntax errors when running in guest/local mode.
 */
export function isValidUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
}

/**
 * Returns true when a username is empty or an auto-generated guest placeholder ("Seeker" / "Seeker_xxxx").
 */
export function isPlaceholderUsername(name?: string | null): boolean {
  if (!name || typeof name !== "string") return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  return /^seeker(_[a-f0-9]{4})?$/i.test(trimmed);
}

/**
 * Strips non-database fields from profile objects before sending to Supabase PostgREST
 * to guarantee compatibility with public.profiles table schema.
 */
export function sanitizeProfileForDb(profile: Partial<UserProfile>) {
  // If no custom username provided, generate unique fallback with user id suffix to prevent profiles_username_key constraint error
  const suffix = profile.id ? profile.id.replace(/-/g, "").slice(0, 4) : "";
  const defaultName = suffix ? `Seeker_${suffix}` : "Seeker";
  const finalUsername = profile.username && profile.username.trim() !== "" ? profile.username.trim() : defaultName;

  return {
    id: profile.id,
    username: finalUsername,
    gender: profile.gender || "male",
    age: Number(profile.age) || 24,
    height_cm: Number(profile.height_cm) || 175,
    weight_kg: Number(profile.weight_kg) || 70,
    activity_level: profile.activity_level || "light",
    active_track: profile.active_track || "sm",
    medical_flags: profile.medical_flags || [],
    medical_notes: profile.medical_notes || "",
    dietary_preference: profile.dietary_preference || "vegetarian",
    avatar_url: profile.avatar_url || null,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Prepares track_progress rows for Supabase upsert while preserving diagnostic survey and calendar-lock columns
 */
export function sanitizeTrackProgressForDb(progress: Partial<TrackProgress>) {
  const row: Record<string, any> = {
    user_id: progress.user_id,
    track: progress.track,
    current_day: progress.current_day || 1,
    streak: progress.streak || 0,
    shields: progress.shields ?? 1,
    updated_at: new Date().toISOString(),
  };

  if (progress.severity_score !== undefined) {
    row.severity_score = progress.severity_score;
  }
  if (progress.severity_level !== undefined) {
    row.severity_level = progress.severity_level;
  }
  const targetDays = progress.target_days ?? progress.targetDays;
  if (targetDays !== undefined) {
    row.target_days = targetDays;
  }
  if (progress.survey_responses !== undefined) {
    row.survey_responses = progress.survey_responses;
  }
  if (progress.started_date !== undefined) {
    row.started_date = progress.started_date;
  }
  if (progress.timezone !== undefined) {
    row.timezone = progress.timezone;
  }

  return row;
}
