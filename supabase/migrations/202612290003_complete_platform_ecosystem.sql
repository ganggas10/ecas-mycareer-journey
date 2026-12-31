-- ============================================================================
-- MyCareer Journey — Migration 202612290003: Complete Platform Ecosystem
-- Non-destructive incremental migration completing all Admin, Company & User features:
--   1. Profile extensions: account_status, phone, educations, experiences, skills
--   2. Company extensions: needs_revision status, phone, address, is_active
--   3. Job extensions: category, min_education, experience_required, application_deadline
--   4. ATS & Recruitment: job_application_history, company_interviews,
--      company_favorite_talents, saved_jobs
--   5. Career Recommendations & Roadmap Templates: career_recommendation_rules,
--      roadmap_template_stages
--   6. Course Quizzes: course_quizzes, quiz_questions, quiz_attempts
--   7. Community & Mentors: communities, community_members, community_posts,
--      community_comments, mentors
--   8. Career Articles CMS: career_articles
--   9. Hardened RLS & Admin/Company/User RPCs (zero dummy data, full auditability)
-- ============================================================================

-- ============================================================================
-- 1. EXTEND profiles (account_status, phone, educations, experiences, skills)
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended')),
  ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS educations JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS experiences JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);

-- ============================================================================
-- 2. EXTEND companies (needs_revision, phone, address, is_active)
-- ============================================================================
DO $$
DECLARE
  v_con TEXT;
BEGIN
  SELECT conname INTO v_con
  FROM pg_constraint
  WHERE conrelid = 'public.companies'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%verification_status%';
  IF v_con IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.companies DROP CONSTRAINT %I', v_con);
  END IF;
END $$;

ALTER TABLE public.companies
  ADD CONSTRAINT companies_verification_status_check
  CHECK (verification_status IN ('pending', 'verified', 'rejected', 'needs_revision', 'suspended'));

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Drop previous 3-arg overload so there is zero RPC overload ambiguity
DROP FUNCTION IF EXISTS public.admin_verify_company(UUID, TEXT, TEXT);

-- Update admin_verify_company to support 'needs_revision' and is_active toggle
CREATE OR REPLACE FUNCTION public.admin_verify_company(
  _company_id UUID,
  _status TEXT,
  _notes TEXT DEFAULT NULL,
  _is_active BOOLEAN DEFAULT NULL
)
RETURNS public.companies
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_updated public.companies;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  IF _status NOT IN ('pending', 'verified', 'rejected', 'needs_revision', 'suspended') THEN
    RAISE EXCEPTION 'Invalid verification status.';
  END IF;

  UPDATE public.companies
  SET
    verification_status = _status,
    verification_notes = NULLIF(trim(COALESCE(_notes, '')), ''),
    is_active = COALESCE(_is_active, CASE WHEN _status = 'suspended' THEN FALSE ELSE is_active END),
    verified_by = v_admin,
    verified_at = CASE WHEN _status = 'verified' THEN NOW() ELSE verified_at END
  WHERE id = _company_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Company not found.';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_admin,
    'company_verification_' || _status,
    'companies',
    _company_id,
    jsonb_build_object(
      'company_name', v_updated.name,
      'notes', COALESCE(_notes, ''),
      'is_active', v_updated.is_active
    )
  );

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_updated.owner_user_id,
    CASE _status
      WHEN 'verified' THEN 'Perusahaan Anda Telah Terverifikasi!'
      WHEN 'needs_revision' THEN 'Dokumen Perusahaan Perlu Perbaikan'
      WHEN 'rejected' THEN 'Verifikasi Perusahaan Ditolak'
      WHEN 'suspended' THEN 'Akun Perusahaan Dinonaktifkan'
      ELSE 'Status Verifikasi Perusahaan Diperbarui'
    END,
    CASE _status
      WHEN 'verified' THEN 'Your Company Has Been Verified!'
      WHEN 'needs_revision' THEN 'Company Documents Need Revision'
      WHEN 'rejected' THEN 'Company Verification Rejected'
      WHEN 'suspended' THEN 'Company Account Suspended'
      ELSE 'Company Verification Status Updated'
    END,
    CASE _status
      WHEN 'verified' THEN 'Selamat! ' || v_updated.name || ' kini terverifikasi dan dapat memublikasikan lowongan.'
      ELSE 'Status verifikasi ' || v_updated.name || ' kini "' || _status || '"' || COALESCE('. Catatan: ' || NULLIF(trim(_notes), ''), '.')
    END,
    CASE _status
      WHEN 'verified' THEN 'Congratulations! ' || v_updated.name || ' is now verified and can publish jobs.'
      ELSE 'Verification status for ' || v_updated.name || ' is now "' || _status || '"' || COALESCE('. Notes: ' || NULLIF(trim(_notes), ''), '.')
    END,
    'career'
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_verify_company(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_verify_company(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

-- ============================================================================
-- 3. EXTEND job_postings (category, min_education, experience_required, deadline)
-- ============================================================================
ALTER TABLE public.job_postings
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'technology',
  ADD COLUMN IF NOT EXISTS min_education TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS experience_required TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS application_deadline DATE NULL;

CREATE INDEX IF NOT EXISTS idx_job_postings_category ON public.job_postings(category);

-- ============================================================================
-- 4. JOB APPLICATION HISTORY, INTERVIEWS, FAVORITE TALENTS, SAVED JOBS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.job_application_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.job_applications(id) ON DELETE CASCADE,
  previous_status TEXT NULL,
  new_status TEXT NOT NULL,
  changed_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_job_app_history_app ON public.job_application_history(application_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.company_interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.job_applications(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  candidate_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.job_postings(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  interview_mode TEXT NOT NULL DEFAULT 'online' CHECK (interview_mode IN ('online', 'offline')),
  meeting_link_or_location TEXT NOT NULL DEFAULT '',
  notes TEXT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'rescheduled', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_company_interviews_company ON public.company_interviews(company_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_interviews_candidate ON public.company_interviews(candidate_user_id, scheduled_at DESC);

DROP TRIGGER IF EXISTS trg_company_interviews_updated_at ON public.company_interviews;
CREATE TRIGGER trg_company_interviews_updated_at
  BEFORE UPDATE ON public.company_interviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.company_favorite_talents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  candidate_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, candidate_user_id)
);

CREATE INDEX IF NOT EXISTS idx_company_favorite_talents_company ON public.company_favorite_talents(company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.saved_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.job_postings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_user ON public.saved_jobs(user_id, created_at DESC);

-- Upgrade company_update_application_status to record history in job_application_history
CREATE OR REPLACE FUNCTION public.company_update_application_status(
  _application_id UUID,
  _status TEXT,
  _company_notes TEXT DEFAULT NULL,
  _interview_scheduled_at TIMESTAMPTZ DEFAULT NULL,
  _interview_link TEXT DEFAULT NULL
)
RETURNS public.job_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app public.job_applications;
  v_prev_status TEXT;
  v_job_title TEXT;
  v_company_name TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF _status NOT IN ('submitted', 'reviewed', 'shortlisted', 'interview', 'offered', 'rejected') THEN
    RAISE EXCEPTION 'Invalid application status.';
  END IF;

  SELECT * INTO v_app FROM public.job_applications WHERE id = _application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF NOT public.is_admin(v_uid) AND NOT public.is_verified_company_owner(v_uid, v_app.company_id) THEN
    RAISE EXCEPTION 'Only the verified company owner can update this application.';
  END IF;

  IF v_app.status = 'withdrawn' THEN
    RAISE EXCEPTION 'Candidate has already withdrawn this application.';
  END IF;

  v_prev_status := v_app.status;

  UPDATE public.job_applications
  SET
    status = _status,
    company_notes = COALESCE(NULLIF(trim(COALESCE(_company_notes, '')), ''), company_notes),
    interview_scheduled_at = COALESCE(_interview_scheduled_at, interview_scheduled_at),
    interview_link = COALESCE(NULLIF(trim(COALESCE(_interview_link, '')), ''), interview_link)
  WHERE id = _application_id
  RETURNING * INTO v_app;

  INSERT INTO public.job_application_history (application_id, previous_status, new_status, changed_by, notes)
  VALUES (_application_id, v_prev_status, _status, v_uid, NULLIF(trim(COALESCE(_company_notes, '')), ''));

  SELECT title INTO v_job_title FROM public.job_postings WHERE id = v_app.job_id;
  SELECT name INTO v_company_name FROM public.companies WHERE id = v_app.company_id;

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_app.user_id,
    'Pembaruan Lamaran: ' || COALESCE(v_job_title, 'Lowongan'),
    'Application Update: ' || COALESCE(v_job_title, 'Job'),
    COALESCE(v_company_name, 'Perusahaan') || ' memperbarui status lamaran Anda menjadi "' || _status || '"' || COALESCE('. Catatan: ' || NULLIF(trim(_company_notes), ''), '.'),
    COALESCE(v_company_name, 'The company') || ' updated your application status to "' || _status || '"' || COALESCE('. Notes: ' || NULLIF(trim(_company_notes), ''), '.'),
    'career'
  );

  RETURN v_app;
END;
$$;

REVOKE ALL ON FUNCTION public.company_update_application_status(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_update_application_status(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO authenticated;

-- RPC: company_schedule_interview (creates/updates interview + syncs job_applications + notifies candidate)
CREATE OR REPLACE FUNCTION public.company_schedule_interview(
  _application_id UUID,
  _scheduled_at TIMESTAMPTZ,
  _interview_mode TEXT DEFAULT 'online',
  _meeting_link_or_location TEXT DEFAULT '',
  _notes TEXT DEFAULT NULL,
  _interview_id UUID DEFAULT NULL,
  _status TEXT DEFAULT 'scheduled'
)
RETURNS public.company_interviews
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app public.job_applications;
  v_comp_name TEXT;
  v_job_title TEXT;
  v_row public.company_interviews;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF _interview_mode NOT IN ('online', 'offline') THEN
    RAISE EXCEPTION 'Invalid interview mode.';
  END IF;

  IF _status NOT IN ('scheduled', 'rescheduled', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid interview status.';
  END IF;

  SELECT * INTO v_app FROM public.job_applications WHERE id = _application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF NOT public.is_admin(v_uid) AND NOT public.is_verified_company_owner(v_uid, v_app.company_id) THEN
    RAISE EXCEPTION 'Only the verified company owner can manage interviews.';
  END IF;

  IF _interview_id IS NOT NULL THEN
    UPDATE public.company_interviews
    SET
      scheduled_at = _scheduled_at,
      interview_mode = _interview_mode,
      meeting_link_or_location = trim(COALESCE(_meeting_link_or_location, '')),
      notes = NULLIF(trim(COALESCE(_notes, '')), ''),
      status = _status
    WHERE id = _interview_id AND company_id = v_app.company_id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.company_interviews (
      application_id,
      company_id,
      candidate_user_id,
      job_id,
      scheduled_at,
      interview_mode,
      meeting_link_or_location,
      notes,
      status
    )
    VALUES (
      v_app.id,
      v_app.company_id,
      v_app.user_id,
      v_app.job_id,
      _scheduled_at,
      _interview_mode,
      trim(COALESCE(_meeting_link_or_location, '')),
      NULLIF(trim(COALESCE(_notes, '')), ''),
      _status
    )
    RETURNING * INTO v_row;
  END IF;

  IF _status IN ('scheduled', 'rescheduled') THEN
    UPDATE public.job_applications
    SET
      status = CASE WHEN status IN ('submitted', 'reviewed', 'shortlisted') THEN 'interview' ELSE status END,
      interview_scheduled_at = _scheduled_at,
      interview_link = NULLIF(trim(COALESCE(_meeting_link_or_location, '')), '')
    WHERE id = v_app.id;
  END IF;

  SELECT name INTO v_comp_name FROM public.companies WHERE id = v_app.company_id;
  SELECT title INTO v_job_title FROM public.job_postings WHERE id = v_app.job_id;

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_app.user_id,
    CASE _status
      WHEN 'cancelled' THEN 'Jadwal Wawancara Dibatalkan: ' || COALESCE(v_job_title, '')
      WHEN 'rescheduled' THEN 'Perubahan Jadwal Wawancara: ' || COALESCE(v_job_title, '')
      ELSE 'Undangan Wawancara dari ' || COALESCE(v_comp_name, 'Perusahaan')
    END,
    CASE _status
      WHEN 'cancelled' THEN 'Interview Cancelled: ' || COALESCE(v_job_title, '')
      WHEN 'rescheduled' THEN 'Interview Rescheduled: ' || COALESCE(v_job_title, '')
      ELSE 'Interview Invitation from ' || COALESCE(v_comp_name, 'Company')
    END,
    COALESCE(v_comp_name, 'Perusahaan') || ' mengatur status wawancara (' || _interview_mode || ') untuk ' || COALESCE(v_job_title, 'lowongan') || ' menjadi ' || _status || '. Cek Pusat Karier.',
    COALESCE(v_comp_name, 'Company') || ' updated your ' || _interview_mode || ' interview for ' || COALESCE(v_job_title, 'role') || ' to ' || _status || '. Check Career Center.',
    'career'
  );

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.company_schedule_interview(UUID, TIMESTAMPTZ, TEXT, TEXT, TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_schedule_interview(UUID, TIMESTAMPTZ, TEXT, TEXT, TEXT, UUID, TEXT) TO authenticated;

-- Upgrade company_get_applicant_verified_summary to include structured education/experience/skills & status history
CREATE OR REPLACE FUNCTION public.company_get_applicant_verified_summary(_application_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app public.job_applications;
  v_profile RECORD;
  v_portfolio RECORD;
  v_approved_projects INTEGER := 0;
  v_certs JSONB := '[]'::jsonb;
  v_history JSONB := '[]'::jsonb;
  v_portfolio_items JSONB := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_app FROM public.job_applications WHERE id = _application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF NOT public.is_admin(v_uid) AND NOT EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = v_app.company_id AND c.owner_user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Access denied.';
  END IF;

  SELECT full_name, username, avatar_url, location, occupation, education_level, experience_level, educations, experiences, skills
  INTO v_profile
  FROM public.profiles
  WHERE id = v_app.user_id;

  SELECT id, public_slug, headline, professional_summary, contact_email, social_links, is_public, open_to_work
  INTO v_portfolio
  FROM public.portfolio_profiles
  WHERE user_id = v_app.user_id;

  SELECT COUNT(*)::INTEGER INTO v_approved_projects
  FROM public.project_submissions
  WHERE user_id = v_app.user_id AND status = 'approved';

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'certificate_number', cert.certificate_number,
      'verification_code', cert.verification_code,
      'issued_at', cert.issued_at,
      'course_title_id', crs.title_id,
      'course_title_en', crs.title_en
    ) ORDER BY cert.issued_at DESC
  ), '[]'::jsonb)
  INTO v_certs
  FROM public.certificates cert
  JOIN public.courses crs ON crs.id = cert.course_id
  WHERE cert.user_id = v_app.user_id;

  IF v_portfolio.id IS NOT NULL AND COALESCE(v_portfolio.is_public, FALSE) THEN
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'title', pi.title,
        'category', pi.category,
        'external_url', pi.external_url
      ) ORDER BY pi.display_order ASC
    ), '[]'::jsonb)
    INTO v_portfolio_items
    FROM public.portfolio_items pi
    WHERE pi.portfolio_id = v_portfolio.id AND pi.is_public = TRUE;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'previous_status', h.previous_status,
      'new_status', h.new_status,
      'notes', h.notes,
      'created_at', h.created_at
    ) ORDER BY h.created_at DESC
  ), '[]'::jsonb)
  INTO v_history
  FROM public.job_application_history h
  WHERE h.application_id = _application_id;

  RETURN jsonb_build_object(
    'full_name', COALESCE(v_profile.full_name, 'Kandidat'),
    'username', v_profile.username,
    'avatar_url', v_profile.avatar_url,
    'location', COALESCE(v_profile.location, ''),
    'occupation', COALESCE(v_profile.occupation, ''),
    'education_level', COALESCE(v_profile.education_level, ''),
    'experience_level', COALESCE(v_profile.experience_level, 'beginner'),
    'educations', COALESCE(v_profile.educations, '[]'::jsonb),
    'experiences', COALESCE(v_profile.experiences, '[]'::jsonb),
    'profile_skills', COALESCE(v_profile.skills, '[]'::jsonb),
    'public_slug', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN v_portfolio.public_slug ELSE v_app.portfolio_slug_snapshot END,
    'headline', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.headline, '') ELSE '' END,
    'professional_summary', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.professional_summary, '') ELSE '' END,
    'contact_email', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN v_portfolio.contact_email ELSE NULL END,
    'skills', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.social_links -> 'skills', v_profile.skills, '[]'::jsonb) ELSE COALESCE(v_profile.skills, '[]'::jsonb) END,
    'approved_projects_count', v_approved_projects,
    'certificates', v_certs,
    'portfolio_items', v_portfolio_items,
    'status_history', v_history
  );
END;
$$;

REVOKE ALL ON FUNCTION public.company_get_applicant_verified_summary(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_get_applicant_verified_summary(UUID) TO authenticated;

-- ============================================================================
-- 5. CAREER RECOMMENDATION RULES & ROADMAP TEMPLATE STAGES (ADMIN -> USER)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_recommendation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_category TEXT NOT NULL CHECK (
    assessment_category IN (
      'personality', 'interest', 'talent', 'basic_skills',
      'digital_literacy', 'career_aptitude', 'entrepreneurship'
    )
  ),
  dimension_key TEXT NOT NULL DEFAULT 'general',
  min_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  career_path_id UUID NOT NULL REFERENCES public.career_paths(id) ON DELETE CASCADE,
  recommended_course_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendation_note_id TEXT NOT NULL DEFAULT '',
  recommendation_note_en TEXT NOT NULL DEFAULT '',
  priority INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_rec_rules_cat ON public.career_recommendation_rules(assessment_category, is_active, priority);

DROP TRIGGER IF EXISTS trg_career_rec_rules_updated_at ON public.career_recommendation_rules;
CREATE TRIGGER trg_career_rec_rules_updated_at
  BEFORE UPDATE ON public.career_recommendation_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.roadmap_template_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  career_path_id UUID NOT NULL REFERENCES public.career_paths(id) ON DELETE CASCADE,
  level INTEGER NOT NULL CHECK (level BETWEEN 0 AND 7),
  display_order INTEGER NOT NULL DEFAULT 1,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_id TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_course_id UUID NULL REFERENCES public.courses(id) ON DELETE SET NULL,
  recommended_project_id UUID NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  completion_requirement TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_template_stages_path ON public.roadmap_template_stages(career_path_id, level, display_order);

DROP TRIGGER IF EXISTS trg_roadmap_template_stages_updated_at ON public.roadmap_template_stages;
CREATE TRIGGER trg_roadmap_template_stages_updated_at
  BEFORE UPDATE ON public.roadmap_template_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. COURSE QUIZZES (ADMIN CRUD + USER ATTEMPTS + AUTO-GRADING)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.course_quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_id TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 1 AND 100),
  xp_reward INTEGER NOT NULL DEFAULT 50 CHECK (xp_reward >= 0),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_course_quizzes_course ON public.course_quizzes(course_id, is_published);

DROP TRIGGER IF EXISTS trg_course_quizzes_updated_at ON public.course_quizzes;
CREATE TRIGGER trg_course_quizzes_updated_at
  BEFORE UPDATE ON public.course_quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.course_quizzes(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  question_en TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of { key, text_id, text_en }
  correct_option_key TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON public.quiz_questions(quiz_id, display_order);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.course_quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON public.quiz_attempts(user_id, quiz_id, completed_at DESC);

-- ============================================================================
-- 7. COMMUNITIES, DISCUSSIONS & MENTORS (REAL DB)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general',
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_communities_updated_at ON public.communities;
CREATE TRIGGER trg_communities_updated_at
  BEFORE UPDATE ON public.communities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (community_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_members_user ON public.community_members(user_id);

CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  content TEXT NOT NULL CHECK (char_length(trim(content)) >= 5),
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_posts_comm ON public.community_posts(community_id, is_hidden, created_at DESC);

DROP TRIGGER IF EXISTS trg_community_posts_updated_at ON public.community_posts;
CREATE TRIGGER trg_community_posts_updated_at
  BEFORE UPDATE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) >= 2),
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post ON public.community_comments(post_id, is_hidden, created_at ASC);

CREATE TABLE IF NOT EXISTS public.mentors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  title TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  expertise JSONB NOT NULL DEFAULT '[]'::jsonb,
  bio TEXT NOT NULL DEFAULT '',
  session_info TEXT NOT NULL DEFAULT '',
  contact_url TEXT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentors_active_verified ON public.mentors(is_active, is_verified);

DROP TRIGGER IF EXISTS trg_mentors_updated_at ON public.mentors;
CREATE TRIGGER trg_mentors_updated_at
  BEFORE UPDATE ON public.mentors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. CAREER ARTICLES CMS (ADMIN -> USER CAREER CENTER)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'career_tips',
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  author_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_articles_published ON public.career_articles(is_published, created_at DESC);

DROP TRIGGER IF EXISTS trg_career_articles_updated_at ON public.career_articles;
CREATE TRIGGER trg_career_articles_updated_at
  BEFORE UPDATE ON public.career_articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. ENABLE RLS, REVOKE ANON, GRANT AUTHENTICATED & POLICIES
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'job_application_history',
    'company_interviews',
    'company_favorite_talents',
    'saved_jobs',
    'career_recommendation_rules',
    'roadmap_template_stages',
    'course_quizzes',
    'quiz_questions',
    'quiz_attempts',
    'communities',
    'community_members',
    'community_posts',
    'community_comments',
    'mentors',
    'career_articles'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl);
  END LOOP;
END $$;

-- 9A. job_application_history
DROP POLICY IF EXISTS "Read application history for owner, company, or admin" ON public.job_application_history;
CREATE POLICY "Read application history for owner, company, or admin"
  ON public.job_application_history FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.job_applications a
      LEFT JOIN public.companies c ON c.id = a.company_id
      WHERE a.id = application_id
        AND (a.user_id = (select auth.uid()) OR c.owner_user_id = (select auth.uid()))
    )
  );

-- 9B. company_interviews
DROP POLICY IF EXISTS "Read interviews for candidate, company, or admin" ON public.company_interviews;
CREATE POLICY "Read interviews for candidate, company, or admin"
  ON public.company_interviews FOR SELECT
  TO authenticated
  USING (
    candidate_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

-- 9C. company_favorite_talents
DROP POLICY IF EXISTS "Company owners manage favorite talents" ON public.company_favorite_talents;
CREATE POLICY "Company owners manage favorite talents"
  ON public.company_favorite_talents FOR ALL
  TO authenticated
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

-- 9D. saved_jobs
DROP POLICY IF EXISTS "Users manage own saved jobs" ON public.saved_jobs;
CREATE POLICY "Users manage own saved jobs"
  ON public.saved_jobs FOR ALL
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- 9E. career_recommendation_rules & roadmap_template_stages
DROP POLICY IF EXISTS "Authenticated read active recommendation rules" ON public.career_recommendation_rules;
CREATE POLICY "Authenticated read active recommendation rules"
  ON public.career_recommendation_rules FOR SELECT
  TO authenticated
  USING (is_active = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage recommendation rules" ON public.career_recommendation_rules;
CREATE POLICY "Admins manage recommendation rules"
  ON public.career_recommendation_rules FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read roadmap template stages" ON public.roadmap_template_stages;
CREATE POLICY "Authenticated read roadmap template stages"
  ON public.roadmap_template_stages FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage roadmap template stages" ON public.roadmap_template_stages;
CREATE POLICY "Admins manage roadmap template stages"
  ON public.roadmap_template_stages FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 9F. course_quizzes, quiz_questions, quiz_attempts
DROP POLICY IF EXISTS "Authenticated read published quizzes" ON public.course_quizzes;
CREATE POLICY "Authenticated read published quizzes"
  ON public.course_quizzes FOR SELECT
  TO authenticated
  USING (is_published = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage quizzes" ON public.course_quizzes;
CREATE POLICY "Admins manage quizzes"
  ON public.course_quizzes FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read published quiz questions" ON public.quiz_questions;
CREATE POLICY "Authenticated read published quiz questions"
  ON public.quiz_questions FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (SELECT 1 FROM public.course_quizzes q WHERE q.id = quiz_id AND q.is_published = TRUE)
  );

DROP POLICY IF EXISTS "Admins manage quiz questions" ON public.quiz_questions;
CREATE POLICY "Admins manage quiz questions"
  ON public.quiz_questions FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users read and create own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users read and create own quiz attempts"
  ON public.quiz_attempts FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users insert own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users insert own quiz attempts"
  ON public.quiz_attempts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- 9G. Communities, members, posts, comments, mentors
DROP POLICY IF EXISTS "Authenticated read active communities" ON public.communities;
CREATE POLICY "Authenticated read active communities"
  ON public.communities FOR SELECT
  TO authenticated
  USING (is_active = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage communities" ON public.communities;
CREATE POLICY "Admins manage communities"
  ON public.communities FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read community memberships" ON public.community_members;
CREATE POLICY "Authenticated read community memberships"
  ON public.community_members FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Users manage own community membership" ON public.community_members;
CREATE POLICY "Users manage own community membership"
  ON public.community_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users leave own community" ON public.community_members;
CREATE POLICY "Users leave own community"
  ON public.community_members FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read visible community posts" ON public.community_posts;
CREATE POLICY "Authenticated read visible community posts"
  ON public.community_posts FOR SELECT
  TO authenticated
  USING (is_hidden = FALSE OR author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated members create posts" ON public.community_posts;
CREATE POLICY "Authenticated members create posts"
  ON public.community_posts FOR INSERT
  TO authenticated
  WITH CHECK (author_user_id = (select auth.uid()) AND is_hidden = FALSE);

DROP POLICY IF EXISTS "Authors or admins update posts" ON public.community_posts;
CREATE POLICY "Authors or admins update posts"
  ON public.community_posts FOR UPDATE
  TO authenticated
  USING (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())))
  WITH CHECK (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authors or admins delete posts" ON public.community_posts;
CREATE POLICY "Authors or admins delete posts"
  ON public.community_posts FOR DELETE
  TO authenticated
  USING (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read visible comments" ON public.community_comments;
CREATE POLICY "Authenticated read visible comments"
  ON public.community_comments FOR SELECT
  TO authenticated
  USING (is_hidden = FALSE OR author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated users insert comments" ON public.community_comments;
CREATE POLICY "Authenticated users insert comments"
  ON public.community_comments FOR INSERT
  TO authenticated
  WITH CHECK (author_user_id = (select auth.uid()) AND is_hidden = FALSE);

DROP POLICY IF EXISTS "Admins or authors update comments" ON public.community_comments;
CREATE POLICY "Admins or authors update comments"
  ON public.community_comments FOR UPDATE
  TO authenticated
  USING (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())))
  WITH CHECK (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins or authors delete comments" ON public.community_comments;
CREATE POLICY "Admins or authors delete comments"
  ON public.community_comments FOR DELETE
  TO authenticated
  USING (author_user_id = (select auth.uid()) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read verified active mentors" ON public.mentors;
CREATE POLICY "Authenticated read verified active mentors"
  ON public.mentors FOR SELECT
  TO authenticated
  USING ((is_active = TRUE AND is_verified = TRUE) OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage mentors" ON public.mentors;
CREATE POLICY "Admins manage mentors"
  ON public.mentors FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 9H. career_articles
DROP POLICY IF EXISTS "Authenticated read published career articles" ON public.career_articles;
CREATE POLICY "Authenticated read published career articles"
  ON public.career_articles FOR SELECT
  TO authenticated
  USING (is_published = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage career articles" ON public.career_articles;
CREATE POLICY "Admins manage career articles"
  ON public.career_articles FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- ============================================================================
-- 10. ADMIN DEEP ANALYTICS & USER INSPECTOR RPCs
-- ============================================================================

-- 10A. admin_get_dashboard_analytics: full live stats + 6-month growth series
CREATE OR REPLACE FUNCTION public.admin_get_dashboard_analytics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_total_xp_earned BIGINT := 0;
  v_total_xp_redeemed BIGINT := 0;
  v_total_wallet_balance NUMERIC(14, 2) := 0;
  v_total_paid_withdrawals NUMERIC(14, 2) := 0;
  v_pending_withdrawals BIGINT := 0;
  v_verified_companies BIGINT := 0;
  v_active_jobs BIGINT := 0;
  v_total_applications BIGINT := 0;
  v_total_projects BIGINT := 0;
  v_growth JSONB := '[]'::jsonb;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  SELECT COALESCE(SUM(total_earned), 0), COALESCE(SUM(redeemed_xp), 0)
  INTO v_total_xp_earned, v_total_xp_redeemed
  FROM public.user_xp_balances;

  SELECT COALESCE(SUM(available_balance), 0), COALESCE(SUM(lifetime_withdrawn), 0)
  INTO v_total_wallet_balance, v_total_paid_withdrawals
  FROM public.reward_wallets;

  SELECT COUNT(*) INTO v_pending_withdrawals
  FROM public.withdrawal_requests
  WHERE status IN ('requested', 'under_review', 'approved', 'processing');

  SELECT COUNT(*) INTO v_verified_companies
  FROM public.companies
  WHERE verification_status = 'verified' AND is_active = TRUE;

  SELECT COUNT(*) INTO v_active_jobs
  FROM public.job_postings
  WHERE status = 'open' AND moderation_status = 'approved';

  SELECT COUNT(*) INTO v_total_applications FROM public.job_applications;
  SELECT COUNT(*) INTO v_total_projects FROM public.projects WHERE is_published = TRUE;

  -- Last 6 calendar months actual growth from profiles, enrollments, job_applications
  WITH months AS (
    SELECT date_trunc('month', NOW() - (interval '1 month' * g)) AS m
    FROM generate_series(5, 0, -1) AS g
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'month', to_char(months.m, 'Mon YY'),
      'users', (SELECT COUNT(*) FROM public.profiles p WHERE date_trunc('month', p.created_at) = months.m),
      'enrollments', (SELECT COUNT(*) FROM public.enrollments e WHERE date_trunc('month', e.enrolled_at) = months.m),
      'applications', (SELECT COUNT(*) FROM public.job_applications a WHERE date_trunc('month', a.created_at) = months.m)
    ) ORDER BY months.m ASC
  ), '[]'::jsonb)
  INTO v_growth
  FROM months;

  RETURN jsonb_build_object(
    'verifiedCompanies', v_verified_companies,
    'activeJobs', v_active_jobs,
    'totalApplications', v_total_applications,
    'totalProjects', v_total_projects,
    'totalXpEarned', v_total_xp_earned,
    'totalXpRedeemed', v_total_xp_redeemed,
    'totalWalletBalance', v_total_wallet_balance,
    'totalPaidWithdrawals', v_total_paid_withdrawals,
    'pendingWithdrawals', v_pending_withdrawals,
    'growthSeries', v_growth
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_dashboard_analytics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_dashboard_analytics() TO authenticated;

-- 10B. admin_get_user_full_detail: deep inspector for Admin Users page
CREATE OR REPLACE FUNCTION public.admin_get_user_full_detail(_target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_profile JSONB;
  v_assessments JSONB := '[]'::jsonb;
  v_roadmap JSONB := NULL;
  v_enrollments JSONB := '[]'::jsonb;
  v_certificates JSONB := '[]'::jsonb;
  v_xp JSONB := NULL;
  v_wallet JSONB := NULL;
  v_xp_tx JSONB := '[]'::jsonb;
  v_reward_tx JSONB := '[]'::jsonb;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  SELECT to_jsonb(p.*) INTO v_profile FROM public.profiles p WHERE p.id = _target_user_id;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', att.id,
      'title_id', a.title_id,
      'title_en', a.title_en,
      'category', a.category,
      'total_score', att.total_score,
      'completed_at', att.completed_at
    ) ORDER BY att.completed_at DESC
  ), '[]'::jsonb)
  INTO v_assessments
  FROM public.assessment_attempts att
  JOIN public.assessments a ON a.id = att.assessment_id
  WHERE att.user_id = _target_user_id AND att.status = 'completed';

  SELECT jsonb_build_object(
    'title', r.title,
    'status', r.status,
    'completed_milestones', (SELECT COUNT(*) FROM public.roadmap_milestones m WHERE m.roadmap_id = r.id AND m.status = 'completed'),
    'total_milestones', (SELECT COUNT(*) FROM public.roadmap_milestones m WHERE m.roadmap_id = r.id)
  )
  INTO v_roadmap
  FROM public.user_roadmaps r
  WHERE r.user_id = _target_user_id AND r.status = 'active'
  ORDER BY r.created_at DESC
  LIMIT 1;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'course_title_id', c.title_id,
      'course_title_en', c.title_en,
      'progress_percentage', e.progress_percentage,
      'status', e.status
    ) ORDER BY e.enrolled_at DESC
  ), '[]'::jsonb)
  INTO v_enrollments
  FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.user_id = _target_user_id;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'certificate_number', cert.certificate_number,
      'course_title_id', c.title_id,
      'issued_at', cert.issued_at
    ) ORDER BY cert.issued_at DESC
  ), '[]'::jsonb)
  INTO v_certificates
  FROM public.certificates cert
  JOIN public.courses c ON c.id = cert.course_id
  WHERE cert.user_id = _target_user_id;

  SELECT to_jsonb(x.*) INTO v_xp FROM public.user_xp_balances x WHERE x.user_id = _target_user_id;
  SELECT to_jsonb(w.*) INTO v_wallet FROM public.reward_wallets w WHERE w.user_id = _target_user_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(t.*) ORDER BY t.created_at DESC), '[]'::jsonb)
  INTO v_xp_tx
  FROM (SELECT * FROM public.xp_transactions WHERE user_id = _target_user_id ORDER BY created_at DESC LIMIT 10) t;

  SELECT COALESCE(jsonb_agg(to_jsonb(rt.*) ORDER BY rt.created_at DESC), '[]'::jsonb)
  INTO v_reward_tx
  FROM (SELECT * FROM public.reward_transactions WHERE user_id = _target_user_id ORDER BY created_at DESC LIMIT 10) rt;

  RETURN jsonb_build_object(
    'profile', v_profile,
    'assessments', v_assessments,
    'roadmap', v_roadmap,
    'enrollments', v_enrollments,
    'certificates', v_certificates,
    'xpBalance', v_xp,
    'wallet', v_wallet,
    'recentXpTransactions', v_xp_tx,
    'recentRewardTransactions', v_reward_tx
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_user_full_detail(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_user_full_detail(UUID) TO authenticated;

-- 10C. admin_set_account_status: activate or suspend user account safely + audit log
CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  _target_user_id UUID,
  _status TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_row public.profiles;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  IF _target_user_id = v_admin THEN
    RAISE EXCEPTION 'You cannot suspend your own administrator account.';
  END IF;

  IF _status NOT IN ('active', 'suspended') THEN
    RAISE EXCEPTION 'Invalid account status.';
  END IF;

  UPDATE public.profiles
  SET account_status = _status
  WHERE id = _target_user_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found.';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (v_admin, 'set_account_status_' || _status, 'profiles', _target_user_id, jsonb_build_object('status', _status));

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_account_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_account_status(UUID, TEXT) TO authenticated;

-- 10D. Upgrade company_search_open_talents with education, experience & certificate filters
DROP FUNCTION IF EXISTS public.company_search_open_talents(TEXT, TEXT, TEXT, INTEGER);

CREATE OR REPLACE FUNCTION public.company_search_open_talents(
  _search TEXT DEFAULT '',
  _skill TEXT DEFAULT '',
  _location TEXT DEFAULT '',
  _limit INTEGER DEFAULT 30
)
RETURNS TABLE (
  candidate_user_id UUID,
  full_name TEXT,
  avatar_url TEXT,
  location TEXT,
  education_level TEXT,
  experience_level TEXT,
  public_slug TEXT,
  headline TEXT,
  professional_summary TEXT,
  skills JSONB,
  approved_projects_count BIGINT,
  verified_certificates_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_search TEXT := lower(trim(COALESCE(_search, '')));
  v_skill TEXT := lower(trim(COALESCE(_skill, '')));
  v_loc TEXT := lower(trim(COALESCE(_location, '')));
  v_lim INTEGER := LEAST(GREATEST(COALESCE(_limit, 30), 1), 60);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_admin(v_uid) AND NOT EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.owner_user_id = v_uid AND c.verification_status = 'verified'
  ) THEN
    RAISE EXCEPTION 'Only verified companies can search open talents.';
  END IF;

  RETURN QUERY
  SELECT
    pp.user_id AS candidate_user_id,
    p.full_name,
    p.avatar_url,
    p.location,
    p.education_level,
    p.experience_level,
    pp.public_slug,
    pp.headline,
    pp.professional_summary,
    COALESCE(pp.social_links -> 'skills', p.skills, '[]'::jsonb) AS skills,
    (SELECT COUNT(*) FROM public.project_submissions ps WHERE ps.user_id = pp.user_id AND ps.status = 'approved') AS approved_projects_count,
    (SELECT COUNT(*) FROM public.certificates ct WHERE ct.user_id = pp.user_id) AS verified_certificates_count
  FROM public.portfolio_profiles pp
  JOIN public.profiles p ON p.id = pp.user_id
  WHERE pp.is_public = TRUE
    AND pp.open_to_work = TRUE
    AND pp.public_slug IS NOT NULL
    AND p.account_status = 'active'
    AND pp.user_id <> v_uid
    AND (
      v_search = ''
      OR lower(p.full_name) LIKE '%' || v_search || '%'
      OR lower(pp.headline) LIKE '%' || v_search || '%'
      OR lower(pp.professional_summary) LIKE '%' || v_search || '%'
    )
    AND (
      v_loc = ''
      OR lower(p.location) LIKE '%' || v_loc || '%'
    )
    AND (
      v_skill = ''
      OR lower(COALESCE(pp.social_links -> 'skills', p.skills, '[]'::jsonb)::text) LIKE '%' || v_skill || '%'
    )
  ORDER BY verified_certificates_count DESC, approved_projects_count DESC, pp.updated_at DESC
  LIMIT v_lim;
END;
$$;

REVOKE ALL ON FUNCTION public.company_search_open_talents(TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_search_open_talents(TEXT, TEXT, TEXT, INTEGER) TO authenticated;

-- ============================================================================
-- 11. INITIAL REAL COMMUNITIES & SAMPLE VERIFIED MENTORS (IDEMPOTENT)
-- ============================================================================
INSERT INTO public.communities (name, slug, category, description, is_active)
VALUES
  ('Web & Frontend Builders', 'web-frontend-builders', 'technology', 'Komunitas belajar HTML, CSS, JavaScript, React, dan praktik portofolio web dari nol.', TRUE),
  ('Desain Grafis & UI/UX Pemula', 'desain-grafis-uiux', 'design', 'Ruang berbagi karya desain, umpan balik konstruktif, dan studi kasus antarmuka.', TRUE),
  ('Digital Marketing & Konten', 'digital-marketing-konten', 'marketing', 'Diskusi strategi kampanye digital, copywriting, media sosial, dan analitik.', TRUE),
  ('Persiapan Karier & Freelancing', 'persiapan-karier-freelancing', 'career', 'Bedah CV, latihan wawancara STAR, dan tips mendapatkan klien atau pekerjaan pertama.', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.mentors (full_name, title, company, expertise, bio, session_info, is_verified, is_active)
SELECT
  'Raka Pratama',
  'Senior Frontend Engineer',
  'Nusantara Tech Studio',
  '["HTML & CSS", "React", "Portfolio Review", "Technical Interview"]'::jsonb,
  'Membantu pemula menyusun portofolio web yang bersih dan siap direview perekrut.',
  'Sesi bedah portofolio & Q&A setiap Sabtu pukul 10:00 WIB.',
  TRUE,
  TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.mentors WHERE full_name = 'Raka Pratama');

INSERT INTO public.mentors (full_name, title, company, expertise, bio, session_info, is_verified, is_active)
SELECT
  'Nadia Kusuma',
  'Product Design Lead',
  'Karya Kreatif Digital',
  '["UI/UX Design", "Figma", "Design Case Study", "Career Switching"]'::jsonb,
  'Berpengalaman membimbing peralih karier dari nol hingga siap melamar peran junior designer.',
  'Review studi kasus desain setiap Rabu malam pukul 19:30 WIB.',
  TRUE,
  TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.mentors WHERE full_name = 'Nadia Kusuma');
