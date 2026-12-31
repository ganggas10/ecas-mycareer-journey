-- ============================================================================
-- MyCareer Journey — Migration 202612290002: Strict Single Role Per Account
-- Enforces that every user account can hold AT MOST ONE role in public.user_roles.
--
-- Changes:
--   1. Deduplicates any existing multi-role users by keeping highest-priority role:
--      admin > company > instructor > mentor > user
--   2. Adds UNIQUE (user_id) constraint on public.user_roles
--   3. Updates handle_new_user() to use ON CONFLICT (user_id) DO NOTHING
--   4. Updates register_company_account() so it replaces 'user' -> 'company'
--      and blocks admins from converting their admin account to company
--   5. Adds admin_set_user_role() RPC to atomically switch a user's single role
-- ============================================================================

-- 1. Deduplicate any existing accounts that currently hold multiple roles
WITH ranked_roles AS (
  SELECT
    id,
    user_id,
    role,
    ROW_NUMBER() OVER (
      PARTITION BY user_id
      ORDER BY
        CASE role
          WHEN 'admin' THEN 1
          WHEN 'company' THEN 2
          WHEN 'instructor' THEN 3
          WHEN 'mentor' THEN 4
          ELSE 5
        END ASC,
        created_at ASC
    ) AS rn
  FROM public.user_roles
)
DELETE FROM public.user_roles ur
USING ranked_roles rr
WHERE ur.id = rr.id
  AND rr.rn > 1;

-- 2. Enforce strict 1-role-per-account uniqueness at PostgreSQL level
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.user_roles'::regclass
      AND conname = 'user_roles_one_role_per_user_unique'
  ) THEN
    ALTER TABLE public.user_roles
      ADD CONSTRAINT user_roles_one_role_per_user_unique UNIQUE (user_id);
  END IF;
END $$;

-- 3. Update handle_new_user() trigger for single-role unique constraint
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_lang TEXT;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', '');
  v_lang := COALESCE(NEW.raw_user_meta_data ->> 'preferred_language', 'id');
  IF v_lang NOT IN ('id', 'en') THEN
    v_lang := 'id';
  END IF;

  INSERT INTO public.profiles (id, full_name, preferred_language)
  VALUES (NEW.id, v_full_name, v_lang)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 4. Update register_company_account() so role is strictly replaced (user -> company), never duplicated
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
  v_current_role TEXT;
  v_existing public.companies;
  v_slug_base TEXT;
  v_slug TEXT;
  v_created public.companies;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT role INTO v_current_role FROM public.user_roles WHERE user_id = v_uid;
  IF v_current_role IN ('admin', 'mentor', 'instructor') THEN
    RAISE EXCEPTION 'Accounts with role "%" cannot be converted into a company account. Please register a separate account.', v_current_role;
  END IF;

  IF char_length(trim(COALESCE(_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Company name must be at least 2 characters.';
  END IF;

  SELECT * INTO v_existing FROM public.companies WHERE owner_user_id = v_uid;
  IF FOUND THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_uid, 'company')
    ON CONFLICT (user_id) DO UPDATE SET role = 'company';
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

  -- Strictly replace single role: user -> company (never multiple roles)
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'company')
  ON CONFLICT (user_id) DO UPDATE SET role = 'company';

  -- Mark profile onboarding completed so company owners stay inside /company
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

-- 5. Admin RPC: atomically set a user's single role (replacing previous role)
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  _target_user_id UUID,
  _new_role TEXT
)
RETURNS public.user_roles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_prev_role TEXT;
  v_result public.user_roles;
BEGIN
  IF v_admin IS NULL OR NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  IF _new_role NOT IN ('user', 'mentor', 'instructor', 'company', 'admin') THEN
    RAISE EXCEPTION 'Invalid role.';
  END IF;

  IF _target_user_id = v_admin AND _new_role <> 'admin' THEN
    RAISE EXCEPTION 'CANNOT_REMOVE_OWN_ADMIN';
  END IF;

  SELECT role INTO v_prev_role FROM public.user_roles WHERE user_id = _target_user_id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_target_user_id, _new_role)
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role
  RETURNING * INTO v_result;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_admin,
    'set_single_role',
    'user_roles',
    _target_user_id,
    jsonb_build_object('previous_role', COALESCE(v_prev_role, 'none'), 'new_role', _new_role)
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;
