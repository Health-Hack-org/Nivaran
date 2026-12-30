from typing import Optional
import logging
from fastapi import Depends, Header, HTTPException, status
from supabase import Client
from app.core.config import settings
from app.core.database import get_supabase_client

logger = logging.getLogger(__name__)


def require_service_role_client() -> Client:
    """
    Returns the Supabase service-role client for read-only admin queries.
    Fails cleanly with HTTP 500 if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.
    """
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Admin service unavailable: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured on the backend.",
        )

    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Admin service unavailable: failed to initialize Supabase service-role client.",
        )
    return client


def is_email_admin(email: Optional[str]) -> bool:
    if not email:
        return False
    return email.strip().lower() in settings.get_admin_emails_set()


def get_verified_user(
    authorization: Optional[str] = Header(default=None),
) -> dict[str, str]:
    """
    Validates Authorization: Bearer <jwt> via Supabase Auth and returns {id, email}.
    Raises 401 Unauthorized on missing, malformed, or invalid tokens.
    """
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer token.",
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty Bearer token.",
        )

    client = require_service_role_client()
    try:
        user_resp = client.auth.get_user(token)
        user = getattr(user_resp, "user", None)
        if not user or not getattr(user, "id", None):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired Supabase session token.",
            )
        email = (getattr(user, "email", None) or "").strip().lower()
        return {"id": str(user.id), "email": email}
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning(f"JWT verification failed: {exc}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not verify session token.",
        )


def require_admin(
    verified_user: dict[str, str] = Depends(get_verified_user),
) -> dict[str, str]:
    """
    Ensures the verified Supabase user email is present in ADMIN_EMAILS.
    Raises 403 Forbidden otherwise.
    """
    if not is_email_admin(verified_user.get("email")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted: account is not authorized for the Admin Console.",
        )
    return verified_user
