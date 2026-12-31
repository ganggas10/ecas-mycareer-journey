-- ============================================================================
-- MyCareer Journey — Migration 202612290001: Company Role & Career Ecosystem
-- Non-destructive incremental migration preserving all existing tables & data.
--
-- Features Added:
--   1. Extends user_roles to include 'company' role
--   2. Adds open_to_work privacy toggle to portfolio_profiles (default FALSE)
--   3. Extends projects with optional company_id & approval_status for real_world challenges
--   4. Creates companies, job_postings, job_applications, talent_invitations, company_reports
--   5. Creates company-assets Storage bucket with strict owner-folder policies
--   6. Implements hardened RLS (TO authenticated + (select auth.uid()) + USING/WITH CHECK)
--   7. Implements secure SECURITY DEFINER RPCs with explicit auth.uid() & role verification
-- ============================================================================

-- ============================================================================
-- 1. EXTEND user_roles CHECK CONSTRAINT TO SUPPORT 'company'
-- ============================================================================
DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  SELECT conname
  INTO v_constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.user_roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%role%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT %I', v_constraint_name);
  END IF;
END $$;

ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('user', 'mentor', 'instructor', 'company', 'admin'));

-- Helper function: is_company(_user_id)
CREATE OR REPLACE FUNCTION public.is_company(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'company');
$$;

REVOKE ALL ON FUNCTION public.is_company(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_company(UUID) TO authenticated;

-- ============================================================================
-- 2. EXTEND portfolio_profiles WITH open_to_work (PRIVACY-FIRST DEFAULT FALSE)
-- ============================================================================
ALTER TABLE public.portfolio_profiles
  ADD COLUMN IF NOT EXISTS open_to_work BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_portfolio_profiles_open_to_work
  ON public.portfolio_profiles(is_public, open_to_work)
  WHERE is_public = TRUE AND open_to_work = TRUE;

-- ============================================================================
-- 3. COMPANIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT 'technology',
  company_size TEXT NOT NULL DEFAULT '1-10'
    CHECK (company_size IN ('1-10', '11-50', '51-200', '201-500', '500+')),
  location TEXT NOT NULL DEFAULT '',
  website_url TEXT NULL,
  contact_email TEXT NOT NULL DEFAULT '',
  logo_url TEXT NULL,
  verification_document_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
  verification_notes TEXT NULL,
  verified_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_companies_owner ON public.companies(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_companies_verification_status ON public.companies(verification_status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_slug_lower ON public.companies(lower(slug));

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function: is_verified_company_owner(_user_id, _company_id)
CREATE OR REPLACE FUNCTION public.is_verified_company_owner(_user_id UUID, _company_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.companies c
    WHERE c.id = _company_id
      AND c.owner_user_id = _user_id
      AND c.verification_status = 'verified'
  );
$$;

REVOKE ALL ON FUNCTION public.is_verified_company_owner(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_company_owner(UUID, UUID) TO authenticated;

-- Protect company verification columns from self-escalation by non-admins
CREATE OR REPLACE FUNCTION public.protect_company_verification_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.verification_notes IS DISTINCT FROM OLD.verification_notes
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
      RAISE EXCEPTION 'Only administrators can modify company verification fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_company_verification_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_company_verification ON public.companies;
CREATE TRIGGER trg_protect_company_verification
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.protect_company_verification_fields();

-- ============================================================================
-- 4. EXTEND projects FOR COMPANY-SPONSORED REAL-WORLD CHALLENGES
-- ============================================================================
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS company_id UUID NULL REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS review_notes TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_projects_company ON public.projects(company_id, approval_status);

-- ============================================================================
-- 5. JOB POSTINGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.job_postings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  career_path_id UUID NULL REFERENCES public.career_paths(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  description TEXT NOT NULL DEFAULT '',
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  employment_type TEXT NOT NULL DEFAULT 'full_time'
    CHECK (employment_type IN ('full_time', 'part_time', 'internship', 'freelance', 'contract')),
  work_mode TEXT NOT NULL DEFAULT 'hybrid'
    CHECK (work_mode IN ('onsite', 'hybrid', 'remote')),
  location TEXT NOT NULL DEFAULT '',
  salary_min NUMERIC(14, 2) NULL CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max NUMERIC(14, 2) NULL CHECK (salary_max IS NULL OR salary_max >= 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  recommended_min_level INTEGER NOT NULL DEFAULT 4 CHECK (recommended_min_level BETWEEN 0 AND 7),
  beginner_friendly BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('draft', 'open', 'closed')),
  moderation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderation_notes TEXT NULL,
  expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min)
);

CREATE INDEX IF NOT EXISTS idx_job_postings_company ON public.job_postings(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_postings_public_feed
  ON public.job_postings(status, moderation_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_postings_career_path ON public.job_postings(career_path_id);

DROP TRIGGER IF EXISTS trg_job_postings_updated_at ON public.job_postings;
CREATE TRIGGER trg_job_postings_updated_at
  BEFORE UPDATE ON public.job_postings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent companies from self-approving job moderation_status
CREATE OR REPLACE FUNCTION public.protect_job_moderation_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.moderation_status := 'pending';
      NEW.moderation_notes := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
         OR NEW.moderation_notes IS DISTINCT FROM OLD.moderation_notes THEN
        RAISE EXCEPTION 'Only administrators can modify job moderation fields.';
      END IF;
      -- If a rejected job is edited by company, reset moderation back to pending
      IF OLD.moderation_status = 'rejected'
         AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.description IS DISTINCT FROM OLD.description) THEN
        NEW.moderation_status := 'pending';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_job_moderation_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_job_moderation ON public.job_postings;
CREATE TRIGGER trg_protect_job_moderation
  BEFORE INSERT OR UPDATE ON public.job_postings
  FOR EACH ROW EXECUTE FUNCTION public.protect_job_moderation_fields();

-- ============================================================================
-- 6. JOB APPLICATIONS TABLE (1 APPLICATION PER USER PER JOB)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.job_postings(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cover_note TEXT NOT NULL DEFAULT '',
  portfolio_slug_snapshot TEXT NULL,
  resume_url TEXT NULL,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'reviewed', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn')),
  company_notes TEXT NULL,
  interview_scheduled_at TIMESTAMPTZ NULL,
  interview_link TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_job_applications_user ON public.job_applications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_applications_company ON public.job_applications(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_applications_job ON public.job_applications(job_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. TALENT INVITATIONS TABLE (COMPANY -> OPEN-TO-WORK USER)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.talent_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  candidate_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NULL REFERENCES public.job_postings(id) ON DELETE SET NULL,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_talent_invitations_candidate ON public.talent_invitations(candidate_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_talent_invitations_company ON public.talent_invitations(company_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_talent_invitations_updated_at ON public.talent_invitations;
CREATE TRIGGER trg_talent_invitations_updated_at
  BEFORE UPDATE ON public.talent_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. COMPANY REPORTS TABLE (SAFETY & ANTI-SCAM MODERATION)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.company_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NULL REFERENCES public.companies(id) ON DELETE SET NULL,
  job_id UUID NULL REFERENCES public.job_postings(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 3),
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_notes TEXT NULL,
  resolved_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_company_reports_status ON public.company_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_reports_reporter ON public.company_reports(reporter_user_id);

DROP TRIGGER IF EXISTS trg_company_reports_updated_at ON public.company_reports;
CREATE TRIGGER trg_company_reports_updated_at
  BEFORE UPDATE ON public.company_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. ENABLE RLS & LOCK DOWN ANON ACCESS
-- ============================================================================
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.talent_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.companies FROM anon;
REVOKE ALL ON public.job_postings FROM anon;
REVOKE ALL ON public.job_applications FROM anon;
REVOKE ALL ON public.talent_invitations FROM anon;
REVOKE ALL ON public.company_reports FROM anon;

GRANT SELECT, INSERT, UPDATE ON public.companies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_postings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.job_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.talent_invitations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.company_reports TO authenticated;

-- ============================================================================
-- 10. RLS POLICIES (STRICT TO authenticated + (select auth.uid()))
-- ============================================================================

-- 10A. COMPANIES
DROP POLICY IF EXISTS "Read verified companies, own company, or admin" ON public.companies;
CREATE POLICY "Read verified companies, own company, or admin"
  ON public.companies FOR SELECT
  TO authenticated
  USING (
    verification_status = 'verified'
    OR owner_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
  );

DROP POLICY IF EXISTS "Company owners update own profile or admin" ON public.companies;
CREATE POLICY "Company owners update own profile or admin"
  ON public.companies FOR UPDATE
  TO authenticated
  USING (
    owner_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
  )
  WITH CHECK (
    owner_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
  );

DROP POLICY IF EXISTS "Admins manage all companies" ON public.companies;
CREATE POLICY "Admins manage all companies"
  ON public.companies FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 10B. JOB POSTINGS
DROP POLICY IF EXISTS "Read approved open jobs from verified companies, own jobs, or admin" ON public.job_postings;
CREATE POLICY "Read approved open jobs from verified companies, own jobs, or admin"
  ON public.job_postings FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
    OR (
      status = 'open'
      AND moderation_status = 'approved'
      AND (expires_at IS NULL OR expires_at > NOW())
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = company_id AND c.verification_status = 'verified'
      )
    )
  );

DROP POLICY IF EXISTS "Company owners insert own job postings" ON public.job_postings;
CREATE POLICY "Company owners insert own job postings"
  ON public.job_postings FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id
        AND c.owner_user_id = (select auth.uid())
        AND c.verification_status IN ('pending', 'verified')
    )
  );

DROP POLICY IF EXISTS "Company owners update own job postings or admin" ON public.job_postings;
CREATE POLICY "Company owners update own job postings or admin"
  ON public.job_postings FOR UPDATE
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

DROP POLICY IF EXISTS "Company owners delete own job postings or admin" ON public.job_postings;
CREATE POLICY "Company owners delete own job postings or admin"
  ON public.job_postings FOR DELETE
  TO authenticated
  USING (
    public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

-- 10C. JOB APPLICATIONS
DROP POLICY IF EXISTS "Applicants, owning company, or admin read applications" ON public.job_applications;
CREATE POLICY "Applicants, owning company, or admin read applications"
  ON public.job_applications FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can withdraw own active applications" ON public.job_applications;
CREATE POLICY "Users can withdraw own active applications"
  ON public.job_applications FOR UPDATE
  TO authenticated
  USING (
    user_id = (select auth.uid())
    AND status IN ('submitted', 'reviewed', 'shortlisted', 'interview')
  )
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'withdrawn'
  );

-- 10D. TALENT INVITATIONS
DROP POLICY IF EXISTS "Candidates, owning company, or admin read invitations" ON public.talent_invitations;
CREATE POLICY "Candidates, owning company, or admin read invitations"
  ON public.talent_invitations FOR SELECT
  TO authenticated
  USING (
    candidate_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

-- 10E. COMPANY REPORTS
DROP POLICY IF EXISTS "Users read own reports or admin reads all" ON public.company_reports;
CREATE POLICY "Users read own reports or admin reads all"
  ON public.company_reports FOR SELECT
  TO authenticated
  USING (
    reporter_user_id = (select auth.uid())
    OR public.is_admin((select auth.uid()))
  );

DROP POLICY IF EXISTS "Users submit company or job reports" ON public.company_reports;
CREATE POLICY "Users submit company or job reports"
  ON public.company_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    reporter_user_id = (select auth.uid())
    AND status = 'open'
    AND admin_notes IS NULL
    AND resolved_by IS NULL
  );

DROP POLICY IF EXISTS "Admins manage company reports" ON public.company_reports;
CREATE POLICY "Admins manage company reports"
  ON public.company_reports FOR UPDATE
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 10F. UPDATE PROJECTS POLICIES FOR COMPANY REAL-WORLD CHALLENGES
DROP POLICY IF EXISTS "Authenticated read published projects" ON public.projects;
CREATE POLICY "Authenticated read published projects"
  ON public.projects FOR SELECT
  TO authenticated
  USING (
    (is_published = TRUE AND approval_status = 'approved')
    OR public.is_admin((select auth.uid()))
    OR (
      company_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Verified companies propose real_world projects" ON public.projects;
CREATE POLICY "Verified companies propose real_world projects"
  ON public.projects FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin((select auth.uid()))
    OR (
      project_type = 'real_world'
      AND company_id IS NOT NULL
      AND public.is_verified_company_owner((select auth.uid()), company_id)
      AND approval_status = 'pending'
      AND is_published = FALSE
    )
  );

DROP POLICY IF EXISTS "Companies update own pending or rejected projects" ON public.projects;
CREATE POLICY "Companies update own pending or rejected projects"
  ON public.projects FOR UPDATE
  TO authenticated
  USING (
    company_id IS NOT NULL
    AND approval_status IN ('pending', 'rejected')
    AND EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    company_id IS NOT NULL
    AND project_type = 'real_world'
    AND approval_status = 'pending'
    AND is_published = FALSE
    AND EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = company_id AND c.owner_user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 11. STORAGE BUCKET FOR COMPANY LOGOS (company-assets)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('company-assets', 'company-assets', TRUE, 3145728, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read company assets" ON storage.objects;
CREATE POLICY "Public read company assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'company-assets');

DROP POLICY IF EXISTS "Company owners upload company assets" ON storage.objects;
CREATE POLICY "Company owners upload company assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'company-assets'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Company owners update company assets" ON storage.objects;
CREATE POLICY "Company owners update company assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'company-assets'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'company-assets'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Company owners delete company assets" ON storage.objects;
CREATE POLICY "Company owners delete company assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'company-assets'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- ============================================================================
-- 12. SECURE RPC FUNCTIONS (EXPLICIT auth.uid() & ROLE VERIFICATION)
-- ============================================================================

-- 12A. register_company_account: authenticated user registers their company (pending Admin review)
CREATE OR REPLACE FUNCTION public.register_company_account(
  _name TEXT,
  _industry TEXT DEFAULT 'technology',
  _company_size TEXT DEFAULT '1-10',
  _location TEXT DEFAULT '',
  _website_url TEXT DEFAULT NULL,
  _contact_email TEXT DEFAULT '',
  _description TEXT DEFAULT '',
  _tagline TEXT DEFAULT '',
  _verification_document_url TEXT DEFAULT NULL
)
RETURNS public.companies
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing public.companies;
  v_slug_base TEXT;
  v_slug TEXT;
  v_created public.companies;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF char_length(trim(COALESCE(_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Company name must be at least 2 characters.';
  END IF;

  SELECT * INTO v_existing FROM public.companies WHERE owner_user_id = v_uid;
  IF FOUND THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_uid, 'company')
    ON CONFLICT (user_id, role) DO NOTHING;
    RETURN v_existing;
  END IF;

  v_slug_base := regexp_replace(lower(trim(_name)), '[^a-z0-9]+', '-', 'g');
  v_slug_base := trim(both '-' FROM v_slug_base);
  IF char_length(v_slug_base) < 2 THEN
    v_slug_base := 'company';
  END IF;
  v_slug := left(v_slug_base, 36) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.companies (
    owner_user_id,
    name,
    slug,
    tagline,
    description,
    industry,
    company_size,
    location,
    website_url,
    contact_email,
    verification_document_url,
    verification_status
  )
  VALUES (
    v_uid,
    trim(_name),
    v_slug,
    trim(COALESCE(_tagline, '')),
    trim(COALESCE(_description, '')),
    COALESCE(NULLIF(trim(_industry), ''), 'technology'),
    CASE WHEN _company_size IN ('1-10', '11-50', '51-200', '201-500', '500+') THEN _company_size ELSE '1-10' END,
    trim(COALESCE(_location, '')),
    NULLIF(trim(COALESCE(_website_url, '')), ''),
    trim(COALESCE(_contact_email, '')),
    NULLIF(trim(COALESCE(_verification_document_url, '')), ''),
    'pending'
  )
  RETURNING * INTO v_created;

  -- Grant non-privileged 'company' role (cannot post public jobs until Admin verifies)
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'company')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Ensure profile exists and mark onboarding completed so company owners aren't stuck in learner wizard
  INSERT INTO public.profiles (id, full_name, onboarding_completed)
  VALUES (v_uid, trim(_name), TRUE)
  ON CONFLICT (id) DO UPDATE
  SET onboarding_completed = TRUE
  WHERE public.profiles.onboarding_completed = FALSE;

  RETURN v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.register_company_account(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_company_account(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 12B. admin_verify_company: Admin approves, rejects, or suspends a company + notifies owner
CREATE OR REPLACE FUNCTION public.admin_verify_company(
  _company_id UUID,
  _status TEXT,
  _notes TEXT DEFAULT NULL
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

  IF _status NOT IN ('pending', 'verified', 'rejected', 'suspended') THEN
    RAISE EXCEPTION 'Invalid verification status.';
  END IF;

  UPDATE public.companies
  SET
    verification_status = _status,
    verification_notes = NULLIF(trim(COALESCE(_notes, '')), ''),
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
    jsonb_build_object('company_name', v_updated.name, 'notes', COALESCE(_notes, ''))
  );

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_updated.owner_user_id,
    CASE _status
      WHEN 'verified' THEN 'Perusahaan Anda Telah Terverifikasi!'
      WHEN 'rejected' THEN 'Verifikasi Perusahaan Perlu Perbaikan'
      WHEN 'suspended' THEN 'Akun Perusahaan Dinonaktifkan Sementara'
      ELSE 'Status Verifikasi Perusahaan Diperbarui'
    END,
    CASE _status
      WHEN 'verified' THEN 'Your Company Has Been Verified!'
      WHEN 'rejected' THEN 'Company Verification Needs Updates'
      WHEN 'suspended' THEN 'Company Account Suspended'
      ELSE 'Company Verification Status Updated'
    END,
    CASE _status
      WHEN 'verified' THEN 'Selamat! ' || v_updated.name || ' kini terverifikasi. Anda dapat mempublikasikan lowongan, mencari talenta, dan mengajukan proyek nyata.'
      ELSE 'Status verifikasi ' || v_updated.name || ' diubah menjadi ' || _status || COALESCE('. Catatan: ' || NULLIF(trim(_notes), ''), '.')
    END,
    CASE _status
      WHEN 'verified' THEN 'Congratulations! ' || v_updated.name || ' is now verified. You can publish jobs, discover open talents, and propose real-world projects.'
      ELSE 'Verification status for ' || v_updated.name || ' is now ' || _status || COALESCE('. Notes: ' || NULLIF(trim(_notes), ''), '.')
    END,
    'career'
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_verify_company(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_verify_company(UUID, TEXT, TEXT) TO authenticated;

-- 12C. admin_moderate_job: Admin approves/rejects a job posting + notifies company owner
CREATE OR REPLACE FUNCTION public.admin_moderate_job(
  _job_id UUID,
  _moderation_status TEXT,
  _notes TEXT DEFAULT NULL
)
RETURNS public.job_postings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_job public.job_postings;
  v_owner UUID;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  IF _moderation_status NOT IN ('pending', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid moderation status.';
  END IF;

  UPDATE public.job_postings
  SET
    moderation_status = _moderation_status,
    moderation_notes = NULLIF(trim(COALESCE(_notes, '')), '')
  WHERE id = _job_id
  RETURNING * INTO v_job;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Job posting not found.';
  END IF;

  SELECT owner_user_id INTO v_owner FROM public.companies WHERE id = v_job.company_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_admin,
    'job_moderation_' || _moderation_status,
    'job_postings',
    _job_id,
    jsonb_build_object('title', v_job.title, 'notes', COALESCE(_notes, ''))
  );

  IF v_owner IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_owner,
      CASE _moderation_status
        WHEN 'approved' THEN 'Lowongan Disetujui & Tayang'
        WHEN 'rejected' THEN 'Lowongan Ditolak Moderasi'
        ELSE 'Status Moderasi Lowongan Diperbarui'
      END,
      CASE _moderation_status
        WHEN 'approved' THEN 'Job Posting Approved & Live'
        WHEN 'rejected' THEN 'Job Posting Rejected'
        ELSE 'Job Moderation Updated'
      END,
      'Lowongan "' || v_job.title || '" kini berstatus ' || _moderation_status || COALESCE('. Catatan: ' || NULLIF(trim(_notes), ''), '.'),
      'Job posting "' || v_job.title || '" is now ' || _moderation_status || COALESCE('. Notes: ' || NULLIF(trim(_notes), ''), '.'),
      'career'
    );
  END IF;

  RETURN v_job;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_moderate_job(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_moderate_job(UUID, TEXT, TEXT) TO authenticated;

-- 12D. admin_moderate_company_project: Admin approves/rejects company real-world project
CREATE OR REPLACE FUNCTION public.admin_moderate_company_project(
  _project_id UUID,
  _approval_status TEXT,
  _review_notes TEXT DEFAULT NULL
)
RETURNS public.projects
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_project public.projects;
  v_owner UUID;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  IF _approval_status NOT IN ('pending', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid approval status.';
  END IF;

  UPDATE public.projects
  SET
    approval_status = _approval_status,
    review_notes = NULLIF(trim(COALESCE(_review_notes, '')), ''),
    is_published = CASE WHEN _approval_status = 'approved' THEN TRUE ELSE FALSE END
  WHERE id = _project_id
  RETURNING * INTO v_project;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found.';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_admin,
    'project_approval_' || _approval_status,
    'projects',
    _project_id,
    jsonb_build_object('title_id', v_project.title_id, 'notes', COALESCE(_review_notes, ''))
  );

  IF v_project.company_id IS NOT NULL THEN
    SELECT owner_user_id INTO v_owner FROM public.companies WHERE id = v_project.company_id;
    IF v_owner IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
      VALUES (
        v_owner,
        CASE _approval_status
          WHEN 'approved' THEN 'Proyek Nyata Disetujui di Lab Praktik'
          ELSE 'Proyek Nyata Perlu Peninjauan Ulang'
        END,
        CASE _approval_status
          WHEN 'approved' THEN 'Real-World Project Approved'
          ELSE 'Real-World Project Needs Revision'
        END,
        'Proyek "' || v_project.title_id || '" kini berstatus ' || _approval_status || COALESCE('. Catatan: ' || NULLIF(trim(_review_notes), ''), '.'),
        'Project "' || v_project.title_en || '" is now ' || _approval_status || COALESCE('. Notes: ' || NULLIF(trim(_review_notes), ''), '.'),
        'career'
      );
    END IF;
  END IF;

  RETURN v_project;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_moderate_company_project(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_moderate_company_project(UUID, TEXT, TEXT) TO authenticated;

-- 12E. submit_job_application: User applies 1-click to an open, approved job from a verified company
CREATE OR REPLACE FUNCTION public.submit_job_application(
  _job_id UUID,
  _cover_note TEXT DEFAULT '',
  _resume_url TEXT DEFAULT NULL
)
RETURNS public.job_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_job public.job_postings;
  v_company public.companies;
  v_slug TEXT;
  v_user_name TEXT;
  v_app public.job_applications;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_job FROM public.job_postings WHERE id = _job_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Job posting not found.';
  END IF;

  SELECT * INTO v_company FROM public.companies WHERE id = v_job.company_id;
  IF NOT FOUND OR v_company.verification_status <> 'verified' THEN
    RAISE EXCEPTION 'This company is not currently verified.';
  END IF;

  IF v_company.owner_user_id = v_uid THEN
    RAISE EXCEPTION 'You cannot apply to your own company job posting.';
  END IF;

  IF v_job.status <> 'open' OR v_job.moderation_status <> 'approved' THEN
    RAISE EXCEPTION 'This job posting is not accepting applications.';
  END IF;

  IF v_job.expires_at IS NOT NULL AND v_job.expires_at <= NOW() THEN
    RAISE EXCEPTION 'This job posting has expired.';
  END IF;

  SELECT public_slug INTO v_slug
  FROM public.portfolio_profiles
  WHERE user_id = v_uid AND is_public = TRUE AND public_slug IS NOT NULL;

  SELECT COALESCE(NULLIF(trim(full_name), ''), 'Kandidat') INTO v_user_name
  FROM public.profiles
  WHERE id = v_uid;

  INSERT INTO public.job_applications (
    job_id,
    company_id,
    user_id,
    cover_note,
    portfolio_slug_snapshot,
    resume_url,
    status
  )
  VALUES (
    v_job.id,
    v_job.company_id,
    v_uid,
    trim(COALESCE(_cover_note, '')),
    v_slug,
    NULLIF(trim(COALESCE(_resume_url, '')), ''),
    'submitted'
  )
  RETURNING * INTO v_app;

  -- Notify company owner
  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_company.owner_user_id,
    'Pelamar Baru untuk ' || v_job.title,
    'New Applicant for ' || v_job.title,
    v_user_name || ' baru saja melamar pada lowongan "' || v_job.title || '". Tinjau portofolionya di Portal Perusahaan.',
    v_user_name || ' just applied to "' || v_job.title || '". Review their verified portfolio in the Company Portal.',
    'career'
  );

  RETURN v_app;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_job_application(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_job_application(UUID, TEXT, TEXT) TO authenticated;

-- 12F. company_update_application_status: Verified company updates applicant status + notifies applicant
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

  UPDATE public.job_applications
  SET
    status = _status,
    company_notes = COALESCE(NULLIF(trim(COALESCE(_company_notes, '')), ''), company_notes),
    interview_scheduled_at = COALESCE(_interview_scheduled_at, interview_scheduled_at),
    interview_link = COALESCE(NULLIF(trim(COALESCE(_interview_link, '')), ''), interview_link)
  WHERE id = _application_id
  RETURNING * INTO v_app;

  SELECT title INTO v_job_title FROM public.job_postings WHERE id = v_app.job_id;
  SELECT name INTO v_company_name FROM public.companies WHERE id = v_app.company_id;

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_app.user_id,
    'Pembaruan Lamaran: ' || COALESCE(v_job_title, 'Lowongan'),
    'Application Update: ' || COALESCE(v_job_title, 'Job'),
    COALESCE(v_company_name, 'Perusahaan') || ' memperbarui status lamaran Anda menjadi "' || _status || '". Cek tab Lamaran Saya di Pusat Karier.',
    COALESCE(v_company_name, 'The company') || ' updated your application status to "' || _status || '". Check My Applications in Career Center.',
    'career'
  );

  RETURN v_app;
END;
$$;

REVOKE ALL ON FUNCTION public.company_update_application_status(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_update_application_status(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO authenticated;

-- 12G. company_get_applicant_verified_summary: Privacy-safe applicant summary for owning company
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

  SELECT full_name, username, avatar_url, location, occupation, experience_level
  INTO v_profile
  FROM public.profiles
  WHERE id = v_app.user_id;

  SELECT public_slug, headline, professional_summary, contact_email, social_links, is_public, open_to_work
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

  -- Strictly omit private assessment results, login emails, XP/reward balances, and private files
  RETURN jsonb_build_object(
    'full_name', COALESCE(v_profile.full_name, 'Kandidat'),
    'username', v_profile.username,
    'avatar_url', v_profile.avatar_url,
    'location', COALESCE(v_profile.location, ''),
    'occupation', COALESCE(v_profile.occupation, ''),
    'experience_level', COALESCE(v_profile.experience_level, 'beginner'),
    'public_slug', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN v_portfolio.public_slug ELSE v_app.portfolio_slug_snapshot END,
    'headline', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.headline, '') ELSE '' END,
    'professional_summary', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.professional_summary, '') ELSE '' END,
    'contact_email', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN v_portfolio.contact_email ELSE NULL END,
    'skills', CASE WHEN COALESCE(v_portfolio.is_public, FALSE) THEN COALESCE(v_portfolio.social_links -> 'skills', '[]'::jsonb) ELSE '[]'::jsonb END,
    'approved_projects_count', v_approved_projects,
    'certificates', v_certs
  );
END;
$$;

REVOKE ALL ON FUNCTION public.company_get_applicant_verified_summary(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_get_applicant_verified_summary(UUID) TO authenticated;

-- 12H. company_search_open_talents: Verified companies browse ONLY public + open_to_work talents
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
    p.experience_level,
    pp.public_slug,
    pp.headline,
    pp.professional_summary,
    COALESCE(pp.social_links -> 'skills', '[]'::jsonb) AS skills,
    (SELECT COUNT(*) FROM public.project_submissions ps WHERE ps.user_id = pp.user_id AND ps.status = 'approved') AS approved_projects_count,
    (SELECT COUNT(*) FROM public.certificates ct WHERE ct.user_id = pp.user_id) AS verified_certificates_count
  FROM public.portfolio_profiles pp
  JOIN public.profiles p ON p.id = pp.user_id
  WHERE pp.is_public = TRUE
    AND pp.open_to_work = TRUE
    AND pp.public_slug IS NOT NULL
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
      OR lower(COALESCE(pp.social_links -> 'skills', '[]'::jsonb)::text) LIKE '%' || v_skill || '%'
    )
  ORDER BY verified_certificates_count DESC, approved_projects_count DESC, pp.updated_at DESC
  LIMIT v_lim;
END;
$$;

REVOKE ALL ON FUNCTION public.company_search_open_talents(TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_search_open_talents(TEXT, TEXT, TEXT, INTEGER) TO authenticated;

-- 12I. company_send_talent_invitation: Verified company invites open-to-work talent + notifies
CREATE OR REPLACE FUNCTION public.company_send_talent_invitation(
  _candidate_user_id UUID,
  _message TEXT,
  _job_id UUID DEFAULT NULL
)
RETURNS public.talent_invitations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_company public.companies;
  v_inv public.talent_invitations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_company
  FROM public.companies
  WHERE owner_user_id = v_uid AND verification_status = 'verified';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only verified companies can send talent invitations.';
  END IF;

  IF _candidate_user_id = v_uid THEN
    RAISE EXCEPTION 'Cannot invite yourself.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.portfolio_profiles
    WHERE user_id = _candidate_user_id AND is_public = TRUE AND open_to_work = TRUE
  ) THEN
    RAISE EXCEPTION 'This user is not currently open to recruiter invitations.';
  END IF;

  IF _job_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.job_postings WHERE id = _job_id AND company_id = v_company.id
  ) THEN
    RAISE EXCEPTION 'Invalid job reference.';
  END IF;

  INSERT INTO public.talent_invitations (company_id, candidate_user_id, job_id, message, status)
  VALUES (v_company.id, _candidate_user_id, _job_id, trim(_message), 'pending')
  RETURNING * INTO v_inv;

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    _candidate_user_id,
    'Undangan Peluang dari ' || v_company.name,
    'Opportunity Invitation from ' || v_company.name,
    v_company.name || ' tertarik dengan portofolio Anda dan mengirimkan undangan peluang. Lihat di Pusat Karier.',
    v_company.name || ' is interested in your portfolio and sent an invitation. View it in Career Center.',
    'career'
  );

  RETURN v_inv;
END;
$$;

REVOKE ALL ON FUNCTION public.company_send_talent_invitation(UUID, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_send_talent_invitation(UUID, TEXT, UUID) TO authenticated;

-- 12J. user_respond_talent_invitation: Candidate accepts or declines invitation + notifies company
CREATE OR REPLACE FUNCTION public.user_respond_talent_invitation(
  _invitation_id UUID,
  _status TEXT
)
RETURNS public.talent_invitations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_inv public.talent_invitations;
  v_company_owner UUID;
  v_candidate_name TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF _status NOT IN ('accepted', 'declined') THEN
    RAISE EXCEPTION 'Invalid response status.';
  END IF;

  UPDATE public.talent_invitations
  SET status = _status
  WHERE id = _invitation_id
    AND candidate_user_id = v_uid
    AND status = 'pending'
  RETURNING * INTO v_inv;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending invitation not found.';
  END IF;

  SELECT owner_user_id INTO v_company_owner FROM public.companies WHERE id = v_inv.company_id;
  SELECT COALESCE(NULLIF(trim(full_name), ''), 'Kandidat') INTO v_candidate_name FROM public.profiles WHERE id = v_uid;

  IF v_company_owner IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_company_owner,
      CASE _status
        WHEN 'accepted' THEN v_candidate_name || ' Menerima Undangan Anda'
        ELSE v_candidate_name || ' Menolak Undangan'
      END,
      CASE _status
        WHEN 'accepted' THEN v_candidate_name || ' Accepted Your Invitation'
        ELSE v_candidate_name || ' Declined Your Invitation'
      END,
      v_candidate_name || ' telah merespons undangan talenta dengan status: ' || _status || '.',
      v_candidate_name || ' responded to your talent invitation with status: ' || _status || '.',
      'career'
    );
  END IF;

  RETURN v_inv;
END;
$$;

REVOKE ALL ON FUNCTION public.user_respond_talent_invitation(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.user_respond_talent_invitation(UUID, TEXT) TO authenticated;

-- 12K. verify_certificate_code: Verify certificate authenticity safely by verification_code
CREATE OR REPLACE FUNCTION public.verify_certificate_code(_verification_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rec RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT
    c.certificate_number,
    c.verification_code,
    c.issued_at,
    p.full_name AS holder_name,
    crs.title_id AS course_title_id,
    crs.title_en AS course_title_en
  INTO v_rec
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN public.courses crs ON crs.id = c.course_id
  WHERE lower(c.verification_code) = lower(trim(COALESCE(_verification_code, '')))
     OR lower(c.certificate_number) = lower(trim(COALESCE(_verification_code, '')))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', FALSE);
  END IF;

  RETURN jsonb_build_object(
    'valid', TRUE,
    'certificate_number', v_rec.certificate_number,
    'verification_code', v_rec.verification_code,
    'issued_at', v_rec.issued_at,
    'holder_name', v_rec.holder_name,
    'course_title_id', v_rec.course_title_id,
    'course_title_en', v_rec.course_title_en
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_certificate_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_certificate_code(TEXT) TO authenticated;
