-- ====================================================================
-- NIVARAN Migration: 003_audit_fixes.sql
-- Audit fixes for daily_logs, daily_prescriptions, and profiles RLS
-- ====================================================================

-- 1. Prevent mid-day task toggles from auto-marking a day completed
ALTER TABLE public.daily_logs
  ALTER COLUMN completed_at DROP DEFAULT;

-- 2. Add missing why_this_works column to daily_prescriptions
ALTER TABLE public.daily_prescriptions
  ADD COLUMN IF NOT EXISTS why_this_works TEXT;

-- 3. Remove overly broad public SELECT policy on profiles
-- (Strict auth.uid() = id SELECT/INSERT/UPDATE policies from 001_initial_schema.sql remain active)
DROP POLICY IF EXISTS "Allow public username check" ON public.profiles;

-- 4. Safe RPC to check username availability without exposing profile columns
CREATE OR REPLACE FUNCTION public.is_username_taken(candidate TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE LOWER(username) = LOWER(TRIM(candidate))
  );
$$;

REVOKE ALL ON FUNCTION public.is_username_taken(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_username_taken(TEXT) TO anon, authenticated;
