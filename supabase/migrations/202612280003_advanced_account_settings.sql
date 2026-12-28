-- ============================================================================
-- MyCareer Journey — Migration 0009: Advanced Account Settings
-- Safe, non-destructive migration reusing existing profiles, user_interests,
-- portfolio_profiles, user_xp_balances, and payout_methods tables.
-- Adds:
--   1. user_settings (appearance, learning, notifications, privacy, accessibility)
--   2. user_login_activities (real login/device session history)
--   3. support_tickets (contact support, problem reports, feedback)
--   4. account_deletion_requests (reversible deletion request workflow)
--   5. payout_methods.is_primary + secure RPCs (set_primary_payout_method, update_payout_method)
-- ============================================================================

-- 1. Extend existing payout_methods with is_primary (non-destructive)
ALTER TABLE public.payout_methods
  ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_payout_methods_user_primary
  ON public.payout_methods(user_id, is_primary)
  WHERE is_active = TRUE;

-- 2. user_settings (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Language & Appearance
  theme_mode TEXT NOT NULL DEFAULT 'light'
    CHECK (theme_mode IN ('light', 'dark', 'system')),
  font_size TEXT NOT NULL DEFAULT 'normal'
    CHECK (font_size IN ('small', 'normal', 'large')),
  accent_color TEXT NOT NULL DEFAULT 'teal'
    CHECK (accent_color IN ('blue', 'teal', 'purple', 'navy')),

  -- Learning Preferences (integrated with Learning Center & Career Roadmap)
  daily_learning_minutes INTEGER NOT NULL DEFAULT 30
    CHECK (daily_learning_minutes BETWEEN 5 AND 480),
  weekly_learning_days INTEGER NOT NULL DEFAULT 5
    CHECK (weekly_learning_days BETWEEN 1 AND 7),
  reminder_time TEXT NOT NULL DEFAULT '19:00',
  target_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  learning_style TEXT NOT NULL DEFAULT 'mixed'
    CHECK (learning_style IN ('video', 'reading', 'project', 'mixed')),
  course_recommendation_mode TEXT NOT NULL DEFAULT 'balanced'
    CHECK (course_recommendation_mode IN ('balanced', 'beginner_first', 'career_focused', 'project_heavy')),
  roadmap_pace TEXT NOT NULL DEFAULT 'steady'
    CHECK (roadmap_pace IN ('relaxed', 'steady', 'intensive')),
  roadmap_auto_sync BOOLEAN NOT NULL DEFAULT TRUE,

  -- Notification Settings (9 categories x in_app / email / push + frequency + quiet hours)
  notification_preferences JSONB NOT NULL DEFAULT '{
    "account_activity": { "in_app": true, "email": true, "push": false },
    "learning": { "in_app": true, "email": true, "push": false },
    "assessment": { "in_app": true, "email": true, "push": false },
    "roadmap": { "in_app": true, "email": true, "push": false },
    "xp_achievement": { "in_app": true, "email": false, "push": false },
    "rewards_withdrawal": { "in_app": true, "email": true, "push": false },
    "career": { "in_app": true, "email": true, "push": false },
    "community": { "in_app": true, "email": false, "push": false },
    "mentorship": { "in_app": true, "email": true, "push": false }
  }'::jsonb,
  notification_frequency TEXT NOT NULL DEFAULT 'instant'
    CHECK (notification_frequency IN ('instant', 'daily_digest', 'weekly_digest')),
  quiet_hours_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_hours_start TEXT NOT NULL DEFAULT '22:00',
  quiet_hours_end TEXT NOT NULL DEFAULT '07:00',

  -- Security & Privacy Controls
  login_activity_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  profile_visibility TEXT NOT NULL DEFAULT 'private'
    CHECK (profile_visibility IN ('public', 'members_only', 'private')),
  xp_visibility BOOLEAN NOT NULL DEFAULT TRUE,
  community_profile_visibility BOOLEAN NOT NULL DEFAULT TRUE,
  mentor_data_access TEXT NOT NULL DEFAULT 'summary_only'
    CHECK (mentor_data_access IN ('none', 'summary_only', 'full_progress')),

  -- Accessibility
  high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
  reduce_motion BOOLEAN NOT NULL DEFAULT FALSE,
  keyboard_focus_enhanced BOOLEAN NOT NULL DEFAULT FALSE,
  screen_reader_hints BOOLEAN NOT NULL DEFAULT FALSE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. user_login_activities (real recorded login sessions & devices)
CREATE TABLE IF NOT EXISTS public.user_login_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL DEFAULT 'Web Browser',
  browser TEXT NOT NULL DEFAULT 'Unknown',
  os TEXT NOT NULL DEFAULT 'Unknown',
  session_fingerprint TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  logged_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_login_activities_user_recent
  ON public.user_login_activities(user_id, last_seen_at DESC);

-- 4. support_tickets (Contact Support, Report a Problem, Send Feedback)
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('support', 'bug_report', 'feedback')),
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) >= 3),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user
  ON public.support_tickets(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. account_deletion_requests
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 5),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cancelled', 'processed')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ NULL,
  processed_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_deletion_requests_user
  ON public.account_deletion_requests(user_id, requested_at DESC);

-- ============================================================================
-- SECURE RPCs FOR PAYOUT METHODS & LOGIN ACTIVITY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_primary_payout_method(_payout_method_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_exists BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.payout_methods
    WHERE id = _payout_method_id AND user_id = v_uid AND is_active = TRUE
  ) INTO v_exists;

  IF NOT v_exists THEN
    RAISE EXCEPTION 'Payout method not found for your account.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.payout_methods
  SET is_primary = FALSE
  WHERE user_id = v_uid AND is_primary = TRUE;

  UPDATE public.payout_methods
  SET is_primary = TRUE
  WHERE id = _payout_method_id AND user_id = v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_payout_method(
  _payout_method_id UUID,
  _account_name TEXT,
  _account_number TEXT DEFAULT NULL,
  _bank_code TEXT DEFAULT NULL
)
RETURNS public.payout_methods
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing public.payout_methods%ROWTYPE;
  v_clean_num TEXT;
  v_updated public.payout_methods%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_existing
  FROM public.payout_methods
  WHERE id = _payout_method_id AND user_id = v_uid AND is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payout method not found for your account.' USING ERRCODE = '42501';
  END IF;

  IF char_length(trim(COALESCE(_account_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Account holder name is required.' USING ERRCODE = '22023';
  END IF;

  IF _account_number IS NOT NULL AND trim(_account_number) <> '' THEN
    v_clean_num := regexp_replace(_account_number, '[^0-9]', '', 'g');
    IF char_length(v_clean_num) < 8 OR char_length(v_clean_num) > 20 THEN
      RAISE EXCEPTION 'Account or e-wallet number must be between 8 and 20 digits.' USING ERRCODE = '22023';
    END IF;

    UPDATE public.payout_methods
    SET
      account_name = trim(_account_name),
      account_number_encrypted = encode(convert_to(v_clean_num, 'UTF8'), 'base64'),
      account_number_masked = public.mask_account_number(v_clean_num),
      bank_code = CASE
        WHEN method_type = 'bank' THEN COALESCE(NULLIF(trim(_bank_code), ''), bank_code)
        ELSE bank_code
      END,
      is_verified = FALSE
    WHERE id = _payout_method_id AND user_id = v_uid
    RETURNING * INTO v_updated;
  ELSE
    UPDATE public.payout_methods
    SET
      account_name = trim(_account_name),
      bank_code = CASE
        WHEN method_type = 'bank' THEN COALESCE(NULLIF(trim(_bank_code), ''), bank_code)
        ELSE bank_code
      END
    WHERE id = _payout_method_id AND user_id = v_uid
    RETURNING * INTO v_updated;
  END IF;

  -- Security notification whenever payout method details are modified
  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_uid,
    'Metode Pencairan Diperbarui',
    'Payout Method Updated',
    'Detail metode pencairan ' || upper(v_updated.provider) || ' (' || v_updated.account_number_masked || ') telah diperbarui.',
    'Your ' || upper(v_updated.provider) || ' (' || v_updated.account_number_masked || ') payout method details were updated.',
    'security'
  );

  RETURN v_updated;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_user_login_activity(
  _device_label TEXT,
  _browser TEXT,
  _os TEXT,
  _session_fingerprint TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing_id UUID;
  v_new_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT id INTO v_existing_id
  FROM public.user_login_activities
  WHERE user_id = v_uid
    AND session_fingerprint = _session_fingerprint
    AND is_active = TRUE
  ORDER BY last_seen_at DESC
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    UPDATE public.user_login_activities
    SET
      device_label = COALESCE(NULLIF(trim(_device_label), ''), device_label),
      browser = COALESCE(NULLIF(trim(_browser), ''), browser),
      os = COALESCE(NULLIF(trim(_os), ''), os),
      last_seen_at = NOW()
    WHERE id = v_existing_id;
    RETURN v_existing_id;
  END IF;

  INSERT INTO public.user_login_activities (
    user_id, device_label, browser, os, session_fingerprint, is_active
  )
  VALUES (
    v_uid,
    COALESCE(NULLIF(trim(_device_label), ''), 'Web Browser'),
    COALESCE(NULLIF(trim(_browser), ''), 'Unknown'),
    COALESCE(NULLIF(trim(_os), ''), 'Unknown'),
    _session_fingerprint,
    TRUE
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ============================================================================

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_login_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_settings FROM anon;
REVOKE ALL ON public.user_login_activities FROM anon;
REVOKE ALL ON public.support_tickets FROM anon;
REVOKE ALL ON public.account_deletion_requests FROM anon;

GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;
GRANT SELECT, UPDATE ON public.user_login_activities TO authenticated;
GRANT SELECT, INSERT ON public.support_tickets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.account_deletion_requests TO authenticated;

-- user_settings policies (owner only)
DROP POLICY IF EXISTS "Users manage own settings" ON public.user_settings;
CREATE POLICY "Users manage own settings"
  ON public.user_settings FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- user_login_activities policies (owner reads & revokes own sessions)
DROP POLICY IF EXISTS "Users read own login activities" ON public.user_login_activities;
CREATE POLICY "Users read own login activities"
  ON public.user_login_activities FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users revoke own login activities" ON public.user_login_activities;
CREATE POLICY "Users revoke own login activities"
  ON public.user_login_activities FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- support_tickets policies (owner reads/creates own; admins read/update all)
DROP POLICY IF EXISTS "Users read own support tickets or admin reads all" ON public.support_tickets;
CREATE POLICY "Users read own support tickets or admin reads all"
  ON public.support_tickets FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users create own support tickets" ON public.support_tickets;
CREATE POLICY "Users create own support tickets"
  ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- account_deletion_requests policies (owner reads/creates/cancels own; admin reads all)
DROP POLICY IF EXISTS "Users read own deletion requests or admin reads all" ON public.account_deletion_requests;
CREATE POLICY "Users read own deletion requests or admin reads all"
  ON public.account_deletion_requests FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users create own deletion request" ON public.account_deletion_requests;
CREATE POLICY "Users create own deletion request"
  ON public.account_deletion_requests FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users cancel own pending deletion request" ON public.account_deletion_requests;
CREATE POLICY "Users cancel own pending deletion request"
  ON public.account_deletion_requests FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id AND status = 'pending')
  WITH CHECK ((select auth.uid()) = user_id AND status = 'cancelled');

-- Lock down RPC EXECUTE grants
REVOKE ALL ON FUNCTION public.set_primary_payout_method(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_primary_payout_method(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.update_payout_method(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_payout_method(UUID, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.log_user_login_activity(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_user_login_activity(TEXT, TEXT, TEXT, TEXT) TO authenticated;
