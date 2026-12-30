import logging
import uuid
from typing import Any, Mapping, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.core.config import settings
from app.core.admin_auth import (
    get_verified_user,
    is_email_admin,
    require_admin,
    require_service_role_client,
)

router = APIRouter()
logger = logging.getLogger(__name__)

VALID_TRACKS = {"sm", "sa", "gm", "jf"}


def _normalize_timezone(tz: Optional[str]) -> str:
    if not tz:
        return "Asia/Kolkata"
    if tz == "Asia/Calcutta":
        return "Asia/Kolkata"
    return tz


def _to_row_list(data: Any) -> list[dict[str, Any]]:
    if not isinstance(data, list):
        return []
    return [dict(item) for item in data if isinstance(item, Mapping)]


def _fetch_auth_emails_map(client: Any) -> dict[str, Optional[str]]:
    """
    Safely fetches user_id -> email map via Supabase auth.admin.list_users() with pagination.
    Falls back cleanly to empty map if lookup fails.
    """
    email_map: dict[str, Optional[str]] = {}
    try:
        page = 1
        per_page = 200
        while page <= 25:
            users_resp = client.auth.admin.list_users(page=page, per_page=per_page)
            users = users_resp if isinstance(users_resp, list) else getattr(users_resp, "users", [])
            if not users:
                break
            for u in users:
                uid = getattr(u, "id", None)
                uemail = getattr(u, "email", None)
                if uid:
                    email_map[str(uid)] = str(uemail).strip().lower() if uemail else None
            if len(users) < per_page:
                break
            page += 1
    except Exception as exc:
        logger.warning(f"auth.admin.list_users lookup failed (continuing with null emails): {exc}")
    return email_map


@router.get("/me")
async def get_admin_status(
    verified_user: dict[str, str] = Depends(get_verified_user),
) -> dict[str, Any]:
    """Returns whether the authenticated user is whitelisted in ADMIN_EMAILS."""
    email = verified_user.get("email") or ""
    return {
        "is_admin": is_email_admin(email),
        "email": email,
    }


@router.get("/patients")
async def list_patients(
    search: Optional[str] = Query(default=None, description="Match username or email"),
    track: Optional[str] = Query(default="all", description="sm | sa | gm | jf | all"),
    _admin: dict[str, str] = Depends(require_admin),
) -> list[dict[str, Any]]:
    """
    Strictly READ-ONLY aggregated patient overview for whitelisted admins.
    """
    client = require_service_role_client()
    track_filter = (track or "all").strip().lower()
    if track_filter != "all" and track_filter not in VALID_TRACKS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid track filter. Expected one of: sm, sa, gm, jf, all.",
        )

    profiles_resp = (
        client.table("profiles")
        .select("id, username, active_track, updated_at")
        .execute()
    )
    profiles = _to_row_list(profiles_resp.data)

    progress_resp = (
        client.table("track_progress")
        .select(
            "user_id, track, current_day, target_days, streak, shields, "
            "severity_score, severity_level, started_date, timezone, updated_at"
        )
        .execute()
    )
    progress_rows = _to_row_list(progress_resp.data)

    relics_resp = (
        client.table("user_relics")
        .select("user_id, track, relic_key, stage")
        .execute()
    )
    relic_rows = _to_row_list(relics_resp.data)

    email_map = _fetch_auth_emails_map(client)
    admin_emails = settings.get_admin_emails_set()

    progress_by_user: dict[str, list[dict[str, Any]]] = {}
    for row in progress_rows:
        uid = str(row.get("user_id") or "")
        if uid:
            progress_by_user.setdefault(uid, []).append(row)

    relic_count_by_user: dict[str, int] = {}
    for r in relic_rows:
        uid = str(r.get("user_id") or "")
        if uid:
            relic_count_by_user[uid] = relic_count_by_user.get(uid, 0) + 1

    search_q = (search or "").strip().lower()
    results: list[dict[str, Any]] = []

    for prof in profiles:
        uid = str(prof.get("id") or "")
        if not uid:
            continue
        username = str(prof.get("username") or "Unnamed")
        email = email_map.get(uid)
        # Never display whitelisted admin accounts in the patient monitor or summary counts
        if email and email.strip().lower() in admin_emails:
            continue
        active_track = str(prof.get("active_track") or "sm")
        user_tracks = progress_by_user.get(uid, [])

        # Match track filter if specified
        if track_filter != "all":
            has_matching_track = active_track == track_filter or any(
                str(t.get("track") or "") == track_filter for t in user_tracks
            )
            if not has_matching_track:
                continue

        # Match search query against username or email
        if search_q:
            haystack_name = username.lower()
            haystack_email = (email or "").lower()
            if search_q not in haystack_name and search_q not in haystack_email:
                continue

        selected_track_row: Optional[dict[str, Any]] = None
        target_lookup = track_filter if track_filter != "all" else active_track
        for t in user_tracks:
            if str(t.get("track") or "") == target_lookup:
                selected_track_row = t
                break
        if selected_track_row is None and user_tracks:
            selected_track_row = user_tracks[0]

        current_day = int(selected_track_row.get("current_day") or 1) if selected_track_row else 1
        target_days = int(selected_track_row.get("target_days") or 28) if selected_track_row else 28
        raw_sev_score = selected_track_row.get("severity_score") if selected_track_row else None
        severity_score = float(raw_sev_score) if raw_sev_score is not None else None
        severity_level = (
            str(selected_track_row.get("severity_level"))
            if selected_track_row and selected_track_row.get("severity_level") is not None
            else None
        )
        streak = int(selected_track_row.get("streak") or 0) if selected_track_row else 0
        shields = int(selected_track_row.get("shields") or 0) if selected_track_row else 0

        # Most recent timestamp across profile and track_progress
        timestamps = [
            str(ts)
            for ts in [prof.get("updated_at")] + [t.get("updated_at") for t in user_tracks]
            if ts
        ]
        last_active_at = max(timestamps) if timestamps else None

        tracks_started = [
            str(t.get("track")) for t in user_tracks if t.get("track")
        ]

        results.append(
            {
                "user_id": uid,
                "email": email,
                "username": username,
                "active_track": active_track,
                "tracks_started": tracks_started,
                "current_day": current_day,
                "target_days": target_days,
                "severity_score": severity_score,
                "severity_level": severity_level,
                "streak": streak,
                "shields": shields,
                "relic_count": relic_count_by_user.get(uid, 0),
                "last_active_at": last_active_at,
                "timezone": _normalize_timezone(
                    str(selected_track_row.get("timezone")) if selected_track_row else None
                ),
            }
        )

    results.sort(key=lambda item: item.get("last_active_at") or "", reverse=True)
    return results


@router.get("/patients/{user_id}")
async def get_patient_detail(
    user_id: str,
    _admin: dict[str, str] = Depends(require_admin),
) -> dict[str, Any]:
    """
    Strictly READ-ONLY full clinical snapshot for a single patient UUID.
    """
    try:
        uuid.UUID(str(user_id))
    except (ValueError, AttributeError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user_id UUID format.",
        )

    client = require_service_role_client()

    prof_resp = (
        client.table("profiles")
        .select(
            "id, username, age, gender, height_cm, weight_kg, "
            "dietary_preference, medical_flags, active_track, updated_at"
        )
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    prof_rows = _to_row_list(prof_resp.data)
    if not prof_rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found.",
        )

    prof = prof_rows[0]

    # Safely resolve single user email
    email: Optional[str] = None
    try:
        auth_resp = client.auth.admin.get_user_by_id(user_id)
        auth_user = getattr(auth_resp, "user", None)
        raw_email = getattr(auth_user, "email", None)
        email = str(raw_email).strip().lower() if raw_email else None
    except Exception as exc:
        logger.warning(f"Failed to fetch auth email for {user_id}: {exc}")

    progress_resp = (
        client.table("track_progress")
        .select(
            "track, current_day, target_days, streak, shields, "
            "severity_score, severity_level, survey_responses, "
            "started_date, timezone, updated_at"
        )
        .eq("user_id", user_id)
        .execute()
    )
    progress_rows = _to_row_list(progress_resp.data)
    for row in progress_rows:
        row["timezone"] = _normalize_timezone(str(row.get("timezone") or "Asia/Kolkata"))
        if not isinstance(row.get("survey_responses"), list):
            row["survey_responses"] = []

    logs_resp = (
        client.table("daily_logs")
        .select("track, day_number, tasks_completed, late_tasks, completed_at")
        .eq("user_id", user_id)
        .order("track", desc=False)
        .order("day_number", desc=True)
        .execute()
    )
    raw_logs = _to_row_list(logs_resp.data)
    daily_logs: list[dict[str, Any]] = []
    for log in raw_logs:
        tasks_completed = log.get("tasks_completed")
        late_tasks = log.get("late_tasks")
        daily_logs.append(
            {
                "track": str(log.get("track") or ""),
                "day_number": int(log.get("day_number") or 1),
                "tasks_completed": tasks_completed if isinstance(tasks_completed, list) else [],
                "late_tasks": late_tasks if isinstance(late_tasks, list) else [],
                "completed_at": log.get("completed_at"),
            }
        )

    relics_resp = (
        client.table("user_relics")
        .select("track, relic_key, stage, metadata, unlocked_at")
        .eq("user_id", user_id)
        .order("unlocked_at", desc=True)
        .execute()
    )
    user_relics = _to_row_list(relics_resp.data)

    # Summary stats per track
    track_stats: dict[str, dict[str, int]] = {}
    for row in progress_rows:
        t = str(row.get("track") or "")
        if t:
            track_stats.setdefault(
                t,
                {"total_on_time_tasks": 0, "total_late_tasks": 0, "completed_days_count": 0},
            )

    for log in daily_logs:
        t = log["track"]
        stat = track_stats.setdefault(
            t,
            {"total_on_time_tasks": 0, "total_late_tasks": 0, "completed_days_count": 0},
        )
        stat["total_on_time_tasks"] += len(log["tasks_completed"])
        stat["total_late_tasks"] += len(log["late_tasks"])
        if log.get("completed_at"):
            stat["completed_days_count"] += 1

    return {
        "profile": {
            "id": str(prof.get("id") or user_id),
            "email": email,
            "username": str(prof.get("username") or "Unnamed"),
            "age": prof.get("age"),
            "gender": prof.get("gender"),
            "height_cm": float(prof["height_cm"]) if prof.get("height_cm") is not None else None,
            "weight_kg": float(prof["weight_kg"]) if prof.get("weight_kg") is not None else None,
            "dietary_preference": prof.get("dietary_preference"),
            "medical_flags": prof.get("medical_flags") if isinstance(prof.get("medical_flags"), list) else [],
            "active_track": str(prof.get("active_track") or "sm"),
            "updated_at": prof.get("updated_at"),
        },
        "track_progress": progress_rows,
        "daily_logs": daily_logs,
        "user_relics": user_relics,
        "track_stats": track_stats,
    }
