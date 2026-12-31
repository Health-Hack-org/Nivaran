import {
  BiometricInput,
  PrescriptionResponse,
  UrgeLogRequest,
  UrgeLogResponse
} from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Deduplicate concurrent prescription generation calls for the same (user, track, day)
const inFlightPrescriptionRequests = new Map<string, Promise<PrescriptionResponse>>();

/**
 * Generate a personalized daily recovery prescription based on user biometrics.
 * Concurrent requests for the same (user, track, day) share one in-flight promise.
 */
export async function generatePrescription(
  payload: BiometricInput,
  forceRefresh: boolean = false
): Promise<PrescriptionResponse> {
  const effectiveDay = Number(payload.day_number ?? payload.current_day ?? 1);
  const reqKey = `${payload.user_id || "guest"}_${payload.track}_${effectiveDay}_${forceRefresh ? "force" : "std"}`;

  if (!forceRefresh) {
    const existing = inFlightPrescriptionRequests.get(reqKey);
    if (existing) {
      return existing;
    }
  }

  const url = forceRefresh
    ? `${API_BASE_URL}/api/v1/prescriptions/generate?force_refresh=true`
    : `${API_BASE_URL}/api/v1/prescriptions/generate`;

  const promise = (async () => {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ detail: "Unknown error occurred" }));
      throw new Error(errorData.detail || `Failed to generate prescription (${res.status})`);
    }

    return (await res.json()) as PrescriptionResponse;
  })();

  if (!forceRefresh) {
    inFlightPrescriptionRequests.set(reqKey, promise);
  }

  try {
    return await promise;
  } finally {
    if (!forceRefresh && inFlightPrescriptionRequests.get(reqKey) === promise) {
      inFlightPrescriptionRequests.delete(reqKey);
    }
  }
}

/**
 * Recalculate profile and regenerate current day prescription.
 */
export async function recalculateProfilePrescription(payload: BiometricInput): Promise<PrescriptionResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/prescriptions/recalculate-profile`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: "Unknown error occurred" }));
    throw new Error(errorData.detail || `Failed to recalculate prescription (${res.status})`);
  }

  return res.json();
}

/**
 * Log an emergency urge or craving surfing event.
 */
export async function logUrgeEvent(payload: UrgeLogRequest): Promise<UrgeLogResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/urges/log`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: "Unknown error occurred" }));
    throw new Error(errorData.detail || `Failed to log urge event (${res.status})`);
  }

  return res.json();
}
