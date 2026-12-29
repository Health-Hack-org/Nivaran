-- ====================================================================
-- NIVARAN Migration: 003_complete_schema_upgrade.sql
-- Consolidated idempotent upgrade: Audit Fixes + Relics + Midnight Lock
-- ====================================================================

-- 1. AUDIT FIXES: daily_logs, daily_prescriptions & profiles RLS
ALTER TABLE public.daily_logs
  ALTER COLUMN completed_at DROP DEFAULT,
  ALTER COLUMN completed_at DROP NOT NULL;

ALTER TABLE public.daily_logs
  ADD COLUMN IF NOT EXISTS late_tasks JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.daily_prescriptions
  ADD COLUMN IF NOT EXISTS why_this_works TEXT;

DROP POLICY IF EXISTS "Allow public username check" ON public.profiles;

CREATE OR REPLACE FUNCTION public.is_username_taken(candidate TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE LOWER(username) = LOWER(TRIM(candidate))
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_username_taken(TEXT) TO anon, authenticated;

-- 2. MIDNIGHT CALENDAR LOCK: track_progress anchor date & timezone
ALTER TABLE public.track_progress
  ADD COLUMN IF NOT EXISTS severity_score NUMERIC(3,1) DEFAULT 5.0,
  ADD COLUMN IF NOT EXISTS severity_level TEXT DEFAULT 'moderate',
  ADD COLUMN IF NOT EXISTS target_days INT DEFAULT 28,
  ADD COLUMN IF NOT EXISTS survey_responses JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.track_progress
  ADD COLUMN IF NOT EXISTS started_date DATE,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';

UPDATE public.track_progress
SET started_date = CURRENT_DATE - (GREATEST(COALESCE(current_day, 1), 1) - 1)
WHERE started_date IS NULL;

ALTER TABLE public.track_progress
  ALTER COLUMN started_date SET DEFAULT CURRENT_DATE,
  ALTER COLUMN started_date SET NOT NULL;

-- 3. MODULAR RELICS SYSTEM: public.user_relics (Zero visual coupling)
CREATE TABLE IF NOT EXISTS public.user_relics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track TEXT NOT NULL CHECK (track IN ('sm', 'sa', 'gm', 'jf')),
  relic_key TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'clay' CHECK (stage IN ('clay', 'bronze', 'brass', 'gold')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, track, relic_key)
);

CREATE INDEX IF NOT EXISTS idx_user_relics_user_track
  ON public.user_relics (user_id, track);

ALTER TABLE public.user_relics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own relics" ON public.user_relics;
CREATE POLICY "Users manage own relics"
  ON public.user_relics
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
