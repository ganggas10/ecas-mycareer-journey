-- ============================================================================
-- MyCareer Journey (ECAS MyCareer) — Migration 202612310001:
-- 1. ATS CV / Resume Builder (user_resumes + get_shared_resume RPC)
-- 2. Public Portfolio Verified Certificates RPC (get_public_portfolio_certificates)
-- 3. Unified Career Calendar (user_calendar_events)
-- 4. Admin Security Monitor RPCs & Contact Inbox (contact_messages + submit RPC)
-- 5. Daily Learning Streak & Weekly Quests (user_learning_streaks, weekly_quest_claims + RPCs)
-- Strict RLS per account, SECURITY DEFINER RPCs, non-destructive & idempotent.
-- ============================================================================

-- ============================================================================
-- 1. ATS CV / RESUME BUILDER
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  share_token TEXT NOT NULL UNIQUE DEFAULT ('cv-' || lower(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 12))),
  is_shareable BOOLEAN NOT NULL DEFAULT TRUE,
  template TEXT NOT NULL DEFAULT 'ats_classic'
    CHECK (template IN ('ats_classic', 'modern_executive', 'tech_clean')),
  full_name_override TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  email_display TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  show_education BOOLEAN NOT NULL DEFAULT TRUE,
  show_experience BOOLEAN NOT NULL DEFAULT TRUE,
  show_skills BOOLEAN NOT NULL DEFAULT TRUE,
  show_projects BOOLEAN NOT NULL DEFAULT TRUE,
  show_certificates BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_resumes_share_token ON public.user_resumes(share_token);

DROP TRIGGER IF EXISTS trg_user_resumes_updated_at ON public.user_resumes;
CREATE TRIGGER trg_user_resumes_updated_at
  BEFORE UPDATE ON public.user_resumes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_resumes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_resumes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_resumes TO authenticated;

DROP POLICY IF EXISTS "Users manage own resume" ON public.user_resumes;
CREATE POLICY "Users manage own resume"
  ON public.user_resumes FOR ALL
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin((select auth.uid())))
  WITH CHECK (user_id = (select auth.uid()));

-- Privacy-safe public/HR resume view via unique share_token
DROP FUNCTION IF EXISTS public.get_shared_resume(TEXT);
CREATE OR REPLACE FUNCTION public.get_shared_resume(_share_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := lower(trim(COALESCE(_share_token, '')));
  v_resume RECORD;
  v_profile RECORD;
  v_portfolio RECORD;
  v_projects JSONB := '[]'::jsonb;
  v_certs JSONB := '[]'::jsonb;
BEGIN
  IF char_length(v_clean) < 6 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_resume
  FROM public.user_resumes
  WHERE lower(share_token) = v_clean
    AND is_shareable = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT full_name, location, occupation, bio, educations, experiences, skills
  INTO v_profile
  FROM public.profiles
  WHERE id = v_resume.user_id;

  SELECT id, public_slug, headline, professional_summary, social_links, is_public
  INTO v_portfolio
  FROM public.portfolio_profiles
  WHERE user_id = v_resume.user_id;

  IF v_resume.show_projects AND v_portfolio.id IS NOT NULL THEN
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'title', pi.title,
        'description', pi.description,
        'category', pi.category,
        'external_url', pi.external_url,
        'skills', pi.skills
      ) ORDER BY pi.display_order ASC
    ), '[]'::jsonb)
    INTO v_projects
    FROM public.portfolio_items pi
    WHERE pi.portfolio_id = v_portfolio.id AND pi.is_public = TRUE;
  END IF;

  IF v_resume.show_certificates THEN
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'certificate_number', c.certificate_number,
        'verification_code', c.verification_code,
        'issued_at', c.issued_at,
        'score_percentage', c.score_percentage,
        'title_id', COALESCE(crs.title_id, asm.title_id, 'Sertifikat ECAS MyCareer'),
        'title_en', COALESCE(crs.title_en, asm.title_en, 'ECAS MyCareer Certificate')
      ) ORDER BY c.issued_at DESC
    ), '[]'::jsonb)
    INTO v_certs
    FROM public.certificates c
    LEFT JOIN public.courses crs ON crs.id = c.course_id
    LEFT JOIN public.assessments asm ON asm.id = c.assessment_id
    WHERE c.user_id = v_resume.user_id AND c.status = 'active';
  END IF;

  RETURN jsonb_build_object(
    'share_token', v_resume.share_token,
    'template', v_resume.template,
    'full_name', COALESCE(NULLIF(v_resume.full_name_override, ''), v_profile.full_name, 'Kandidat'),
    'headline', COALESCE(NULLIF(v_resume.headline, ''), NULLIF(v_portfolio.headline, ''), v_profile.occupation, ''),
    'summary', COALESCE(NULLIF(v_resume.summary, ''), NULLIF(v_portfolio.professional_summary, ''), v_profile.bio, ''),
    'email_display', v_resume.email_display,
    'phone', v_resume.phone,
    'location', COALESCE(NULLIF(v_resume.location, ''), v_profile.location, ''),
    'linkedin_url', v_resume.linkedin_url,
    'github_url', v_resume.github_url,
    'website_url', v_resume.website_url,
    'portfolio_slug', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN v_portfolio.public_slug ELSE NULL END,
    'show_education', v_resume.show_education,
    'show_experience', v_resume.show_experience,
    'show_skills', v_resume.show_skills,
    'show_projects', v_resume.show_projects,
    'show_certificates', v_resume.show_certificates,
    'educations', CASE WHEN v_resume.show_education THEN COALESCE(v_profile.educations, '[]'::jsonb) ELSE '[]'::jsonb END,
    'experiences', CASE WHEN v_resume.show_experience THEN COALESCE(v_profile.experiences, '[]'::jsonb) ELSE '[]'::jsonb END,
    'skills', CASE WHEN v_resume.show_skills THEN COALESCE(v_profile.skills, '[]'::jsonb) ELSE '[]'::jsonb END,
    'projects', v_projects,
    'certificates', v_certs,
    'updated_at', v_resume.updated_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_shared_resume(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_resume(TEXT) TO anon, authenticated;

-- ============================================================================
-- 2. PUBLIC PORTFOLIO VERIFIED CERTIFICATES RPC (NO PII LEAK)
-- ============================================================================
DROP FUNCTION IF EXISTS public.get_public_portfolio_certificates(TEXT);
CREATE OR REPLACE FUNCTION public.get_public_portfolio_certificates(_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := lower(trim(COALESCE(_slug, '')));
  v_owner_id UUID;
  v_result JSONB := '[]'::jsonb;
BEGIN
  IF v_clean = '' THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT user_id INTO v_owner_id
  FROM public.portfolio_profiles
  WHERE lower(public_slug) = v_clean
    AND is_public = TRUE
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', c.id,
      'certificate_number', c.certificate_number,
      'verification_code', c.verification_code,
      'issued_at', c.issued_at,
      'score_percentage', c.score_percentage,
      'source_type', c.source_type,
      'title_id', COALESCE(crs.title_id, asm.title_id, 'Sertifikat ECAS MyCareer'),
      'title_en', COALESCE(crs.title_en, asm.title_en, 'ECAS MyCareer Certificate')
    ) ORDER BY c.issued_at DESC
  ), '[]'::jsonb)
  INTO v_result
  FROM public.certificates c
  LEFT JOIN public.courses crs ON crs.id = c.course_id
  LEFT JOIN public.assessments asm ON asm.id = c.assessment_id
  WHERE c.user_id = v_owner_id
    AND c.status = 'active';

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_portfolio_certificates(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_portfolio_certificates(TEXT) TO anon, authenticated;

-- ============================================================================
-- 3. UNIFIED CAREER CALENDAR EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  description TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL DEFAULT 'custom'
    CHECK (event_type IN ('interview', 'mentoring', 'project_deadline', 'learning', 'custom')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NULL,
  location_or_link TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_calendar_events_user_start
  ON public.user_calendar_events(user_id, start_at ASC);

DROP TRIGGER IF EXISTS trg_user_calendar_events_updated_at ON public.user_calendar_events;
CREATE TRIGGER trg_user_calendar_events_updated_at
  BEFORE UPDATE ON public.user_calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_calendar_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_calendar_events FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_calendar_events TO authenticated;

DROP POLICY IF EXISTS "Users manage own calendar events" ON public.user_calendar_events;
CREATE POLICY "Users manage own calendar events"
  ON public.user_calendar_events FOR ALL
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- ============================================================================
-- 4. CONTACT SUPPORT INBOX + ADMIN ANTI-BOT SECURITY MONITOR
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 5 AND 160),
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) BETWEEN 3 AND 180),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 4000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
  admin_notes TEXT NOT NULL DEFAULT '',
  handled_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created
  ON public.contact_messages(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_contact_messages_updated_at ON public.contact_messages;
CREATE TRIGGER trg_contact_messages_updated_at
  BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contact_messages FROM anon;
GRANT SELECT, UPDATE ON public.contact_messages TO authenticated;

DROP POLICY IF EXISTS "Admins manage contact messages" ON public.contact_messages;
CREATE POLICY "Admins manage contact messages"
  ON public.contact_messages FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- Safe public RPC to submit contact message with simple rate guard
DROP FUNCTION IF EXISTS public.submit_contact_message(TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.submit_contact_message(
  _name TEXT,
  _email TEXT,
  _subject TEXT,
  _message TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(trim(COALESCE(_email, '')));
  v_recent INTEGER := 0;
  v_new_id UUID;
BEGIN
  IF char_length(trim(COALESCE(_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Nama minimal 2 karakter.';
  END IF;
  IF position('@' IN v_email) < 2 THEN
    RAISE EXCEPTION 'Email tidak valid.';
  END IF;
  IF char_length(trim(COALESCE(_subject, ''))) < 3 THEN
    RAISE EXCEPTION 'Subjek minimal 3 karakter.';
  END IF;
  IF char_length(trim(COALESCE(_message, ''))) < 10 THEN
    RAISE EXCEPTION 'Pesan minimal 10 karakter.';
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_recent
  FROM public.contact_messages
  WHERE lower(email) = v_email
    AND created_at >= NOW() - INTERVAL '15 minutes';

  IF v_recent >= 5 THEN
    RAISE EXCEPTION 'Terlalu banyak pesan dikirim. Coba lagi dalam beberapa menit.';
  END IF;

  INSERT INTO public.contact_messages (user_id, name, email, subject, message)
  VALUES (auth.uid(), trim(_name), v_email, trim(_subject), trim(_message))
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_contact_message(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_contact_message(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- Admin Security Monitor: list anti-bot events + active lockout summary
DROP FUNCTION IF EXISTS public.admin_get_security_monitor();
CREATE OR REPLACE FUNCTION public.admin_get_security_monitor()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_events JSONB := '[]'::jsonb;
  v_active_locks JSONB := '[]'::jsonb;
  v_blocked_24h INTEGER := 0;
  v_blocked_7d INTEGER := 0;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_blocked_24h
  FROM public.auth_security_events
  WHERE created_at >= NOW() - INTERVAL '24 hours';

  SELECT COUNT(*)::INTEGER INTO v_blocked_7d
  FROM public.auth_security_events
  WHERE created_at >= NOW() - INTERVAL '7 days';

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', e.id,
      'fingerprint', e.fingerprint,
      'action', e.action,
      'reason', e.reason,
      'created_at', e.created_at
    ) ORDER BY e.created_at DESC
  ), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT id, fingerprint, action, reason, created_at
    FROM public.auth_security_events
    ORDER BY created_at DESC
    LIMIT 60
  ) e;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'fingerprint', g.fingerprint,
      'attempts_15m', g.cnt,
      'last_seen_at', g.last_seen
    ) ORDER BY g.last_seen DESC
  ), '[]'::jsonb)
  INTO v_active_locks
  FROM (
    SELECT fingerprint, COUNT(*)::INTEGER AS cnt, MAX(created_at) AS last_seen
    FROM public.auth_security_events
    WHERE created_at >= NOW() - INTERVAL '15 minutes'
    GROUP BY fingerprint
    HAVING COUNT(*) >= 4
  ) g;

  RETURN jsonb_build_object(
    'blocked_24h', v_blocked_24h,
    'blocked_7d', v_blocked_7d,
    'active_lockouts', v_active_locks,
    'recent_events', v_events
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_security_monitor() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_security_monitor() TO authenticated;

-- Admin Unblock Bot Fingerprint (for legitimate users blocked by mistake)
DROP FUNCTION IF EXISTS public.admin_unblock_bot_fingerprint(TEXT);
CREATE OR REPLACE FUNCTION public.admin_unblock_bot_fingerprint(_fingerprint TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  DELETE FROM public.auth_security_events
  WHERE fingerprint = trim(COALESCE(_fingerprint, ''))
    AND created_at >= NOW() - INTERVAL '15 minutes';

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_unblock_bot_fingerprint(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_unblock_bot_fingerprint(TEXT) TO authenticated;

-- ============================================================================
-- 5. DAILY LEARNING STREAK & WEEKLY QUESTS (XP CENTER)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_learning_streaks (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  total_active_days INTEGER NOT NULL DEFAULT 0 CHECK (total_active_days >= 0),
  last_activity_date DATE NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.weekly_quest_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_key TEXT NOT NULL,
  quest_code TEXT NOT NULL CHECK (quest_code IN ('weekly_lessons_3', 'weekly_assessment_1', 'weekly_project_1', 'weekly_job_apply_1')),
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, week_key, quest_code)
);

CREATE INDEX IF NOT EXISTS idx_weekly_quest_claims_user_week
  ON public.weekly_quest_claims(user_id, week_key);

ALTER TABLE public.user_learning_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_quest_claims ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_learning_streaks FROM anon;
REVOKE ALL ON public.weekly_quest_claims FROM anon;
GRANT SELECT ON public.user_learning_streaks TO authenticated;
GRANT SELECT ON public.weekly_quest_claims TO authenticated;

DROP POLICY IF EXISTS "Users read own learning streak" ON public.user_learning_streaks;
CREATE POLICY "Users read own learning streak"
  ON public.user_learning_streaks FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users read own weekly quest claims" ON public.weekly_quest_claims;
CREATE POLICY "Users read own weekly quest claims"
  ON public.weekly_quest_claims FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

-- Helper: Credit XP atomically into user_xp_balances + xp_transactions
CREATE OR REPLACE FUNCTION public._credit_user_xp_internal(
  _user_id UUID,
  _activity_code TEXT,
  _xp INTEGER,
  _description TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_total INTEGER;
  v_new_level INTEGER;
BEGIN
  INSERT INTO public.user_xp_balances (user_id, current_xp, total_earned, current_level)
  VALUES (_user_id, 0, 0, 1)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.user_xp_balances
  SET current_xp = current_xp + _xp,
      total_earned = total_earned + _xp,
      updated_at = NOW()
  WHERE user_id = _user_id
  RETURNING total_earned INTO v_new_total;

  v_new_level := GREATEST(1, FLOOR(COALESCE(v_new_total, 0) / 250.0)::INTEGER + 1);
  UPDATE public.user_xp_balances
  SET current_level = v_new_level
  WHERE user_id = _user_id;

  INSERT INTO public.xp_transactions (
    user_id,
    activity_code,
    transaction_type,
    xp_amount,
    status,
    description
  )
  VALUES (
    _user_id,
    _activity_code,
    'earn',
    _xp,
    'completed',
    _description
  );
END;
$$;

REVOKE ALL ON FUNCTION public._credit_user_xp_internal(UUID, TEXT, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;

-- 5A. Daily Learning Check-in (Asia/Jakarta date) + +10 XP once per day
DROP FUNCTION IF EXISTS public.record_daily_learning_checkin();
CREATE OR REPLACE FUNCTION public.record_daily_learning_checkin()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
  v_row RECORD;
  v_next_streak INTEGER := 1;
  v_next_longest INTEGER := 1;
  v_next_total INTEGER := 1;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_row FROM public.user_learning_streaks WHERE user_id = v_uid FOR UPDATE;

  IF FOUND AND v_row.last_activity_date = v_today THEN
    RETURN jsonb_build_object(
      'checked_in_today', TRUE,
      'awarded_xp', 0,
      'current_streak', v_row.current_streak,
      'longest_streak', v_row.longest_streak,
      'total_active_days', v_row.total_active_days,
      'last_activity_date', v_row.last_activity_date
    );
  END IF;

  IF FOUND THEN
    IF v_row.last_activity_date = v_today - 1 THEN
      v_next_streak := v_row.current_streak + 1;
    ELSE
      v_next_streak := 1;
    END IF;
    v_next_longest := GREATEST(v_row.longest_streak, v_next_streak);
    v_next_total := v_row.total_active_days + 1;

    UPDATE public.user_learning_streaks
    SET current_streak = v_next_streak,
        longest_streak = v_next_longest,
        total_active_days = v_next_total,
        last_activity_date = v_today,
        updated_at = NOW()
    WHERE user_id = v_uid;
  ELSE
    INSERT INTO public.user_learning_streaks (
      user_id, current_streak, longest_streak, total_active_days, last_activity_date
    )
    VALUES (v_uid, 1, 1, 1, v_today);
  END IF;

  PERFORM public._credit_user_xp_internal(
    v_uid,
    'daily_streak_checkin',
    10,
    'Daily Learning Streak Check-in (' || v_today::TEXT || ' · Hari ke-' || v_next_streak || ')'
  );

  RETURN jsonb_build_object(
    'checked_in_today', TRUE,
    'awarded_xp', 10,
    'current_streak', v_next_streak,
    'longest_streak', v_next_longest,
    'total_active_days', v_next_total,
    'last_activity_date', v_today
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_daily_learning_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_daily_learning_checkin() TO authenticated;

-- 5B. Get Live Streak + Weekly Quests Progress (computed from real DB activity!)
DROP FUNCTION IF EXISTS public.get_my_streak_and_quests();
CREATE OR REPLACE FUNCTION public.get_my_streak_and_quests()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now_jkt TIMESTAMP := (NOW() AT TIME ZONE 'Asia/Jakarta');
  v_today DATE := v_now_jkt::DATE;
  v_week_start TIMESTAMPTZ := (date_trunc('week', v_now_jkt) AT TIME ZONE 'Asia/Jakarta');
  v_week_key TEXT := to_char(v_now_jkt, 'IYYY-"W"IW');
  v_streak RECORD;
  v_lessons_cnt INTEGER := 0;
  v_asm_cnt INTEGER := 0;
  v_proj_cnt INTEGER := 0;
  v_job_cnt INTEGER := 0;
  v_claimed TEXT[] := ARRAY[]::TEXT[];
  v_effective_streak INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_streak FROM public.user_learning_streaks WHERE user_id = v_uid;
  IF FOUND AND v_streak.last_activity_date >= v_today - 1 THEN
    v_effective_streak := v_streak.current_streak;
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_lessons_cnt
  FROM public.lesson_progress
  WHERE user_id = v_uid AND completed = TRUE AND completed_at >= v_week_start;

  SELECT COUNT(*)::INTEGER INTO v_asm_cnt
  FROM public.assessment_attempts
  WHERE user_id = v_uid AND status = 'completed' AND completed_at >= v_week_start;

  SELECT COUNT(*)::INTEGER INTO v_proj_cnt
  FROM public.project_submissions
  WHERE user_id = v_uid AND submitted_at >= v_week_start;

  SELECT COUNT(*)::INTEGER INTO v_job_cnt
  FROM public.job_applications
  WHERE user_id = v_uid AND created_at >= v_week_start;

  SELECT COALESCE(array_agg(quest_code), ARRAY[]::TEXT[])
  INTO v_claimed
  FROM public.weekly_quest_claims
  WHERE user_id = v_uid AND week_key = v_week_key;

  RETURN jsonb_build_object(
    'week_key', v_week_key,
    'streak', jsonb_build_object(
      'current_streak', v_effective_streak,
      'longest_streak', COALESCE(v_streak.longest_streak, 0),
      'total_active_days', COALESCE(v_streak.total_active_days, 0),
      'checked_in_today', COALESCE(v_streak.last_activity_date = v_today, FALSE),
      'last_activity_date', v_streak.last_activity_date
    ),
    'quests', jsonb_build_array(
      jsonb_build_object(
        'code', 'weekly_lessons_3',
        'progress', v_lessons_cnt,
        'target', 3,
        'xp_reward', 40,
        'claimed', ('weekly_lessons_3' = ANY(v_claimed))
      ),
      jsonb_build_object(
        'code', 'weekly_assessment_1',
        'progress', v_asm_cnt,
        'target', 1,
        'xp_reward', 50,
        'claimed', ('weekly_assessment_1' = ANY(v_claimed))
      ),
      jsonb_build_object(
        'code', 'weekly_project_1',
        'progress', v_proj_cnt,
        'target', 1,
        'xp_reward', 60,
        'claimed', ('weekly_project_1' = ANY(v_claimed))
      ),
      jsonb_build_object(
        'code', 'weekly_job_apply_1',
        'progress', v_job_cnt,
        'target', 1,
        'xp_reward', 35,
        'claimed', ('weekly_job_apply_1' = ANY(v_claimed))
      )
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_streak_and_quests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_streak_and_quests() TO authenticated;

-- 5C. Claim Weekly Quest Reward (verified against live DB progress, zero double-claim)
DROP FUNCTION IF EXISTS public.claim_weekly_quest(TEXT);
CREATE OR REPLACE FUNCTION public.claim_weekly_quest(_quest_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now_jkt TIMESTAMP := (NOW() AT TIME ZONE 'Asia/Jakarta');
  v_week_start TIMESTAMPTZ := (date_trunc('week', v_now_jkt) AT TIME ZONE 'Asia/Jakarta');
  v_week_key TEXT := to_char(v_now_jkt, 'IYYY-"W"IW');
  v_progress INTEGER := 0;
  v_target INTEGER := 1;
  v_xp INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF _quest_code = 'weekly_lessons_3' THEN
    v_target := 3; v_xp := 40;
    SELECT COUNT(*)::INTEGER INTO v_progress
    FROM public.lesson_progress
    WHERE user_id = v_uid AND completed = TRUE AND completed_at >= v_week_start;
  ELSIF _quest_code = 'weekly_assessment_1' THEN
    v_target := 1; v_xp := 50;
    SELECT COUNT(*)::INTEGER INTO v_progress
    FROM public.assessment_attempts
    WHERE user_id = v_uid AND status = 'completed' AND completed_at >= v_week_start;
  ELSIF _quest_code = 'weekly_project_1' THEN
    v_target := 1; v_xp := 60;
    SELECT COUNT(*)::INTEGER INTO v_progress
    FROM public.project_submissions
    WHERE user_id = v_uid AND submitted_at >= v_week_start;
  ELSIF _quest_code = 'weekly_job_apply_1' THEN
    v_target := 1; v_xp := 35;
    SELECT COUNT(*)::INTEGER INTO v_progress
    FROM public.job_applications
    WHERE user_id = v_uid AND created_at >= v_week_start;
  ELSE
    RAISE EXCEPTION 'Unknown weekly quest: %', _quest_code;
  END IF;

  IF v_progress < v_target THEN
    RAISE EXCEPTION 'QUEST_NOT_COMPLETED: Progres misi belum mencapai target (%/%).', v_progress, v_target;
  END IF;

  INSERT INTO public.weekly_quest_claims (user_id, week_key, quest_code, xp_awarded)
  VALUES (v_uid, v_week_key, _quest_code, v_xp)
  ON CONFLICT (user_id, week_key, quest_code) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('awarded', FALSE, 'xp_amount', 0, 'week_key', v_week_key);
  END IF;

  PERFORM public._credit_user_xp_internal(
    v_uid,
    _quest_code,
    v_xp,
    'Weekly Quest Completed: ' || _quest_code || ' (' || v_week_key || ')'
  );

  RETURN jsonb_build_object('awarded', TRUE, 'xp_amount', v_xp, 'week_key', v_week_key);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_weekly_quest(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_weekly_quest(TEXT) TO authenticated;
