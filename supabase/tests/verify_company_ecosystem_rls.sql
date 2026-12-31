-- ============================================================================
-- Verification Script: Company Role, Career Ecosystem & RLS Security Boundaries
-- Run in Supabase SQL Editor after applying 202612290001_company_role_and_career_ecosystem.sql
-- ============================================================================

-- 1. Verify all new tables exist with RLS enabled
SELECT
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'companies',
    'job_postings',
    'job_applications',
    'talent_invitations',
    'company_reports'
  )
ORDER BY tablename;

-- 2. Verify 'company' role is permitted in user_roles constraint
SELECT conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.user_roles'::regclass
  AND contype = 'c';

-- 3. Verify anon has ZERO table privileges on new company/career tables
SELECT table_name, privilege_type
FROM information_schema.role_table_grants
WHERE grantee = 'anon'
  AND table_schema = 'public'
  AND table_name IN (
    'companies',
    'job_postings',
    'job_applications',
    'talent_invitations',
    'company_reports'
  );
-- Expected: 0 rows

-- 4. Verify SECURITY DEFINER RPCs are NOT executable by anon or PUBLIC
SELECT
  routine_name,
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND grantee IN ('anon', 'PUBLIC')
  AND routine_name IN (
    'is_company',
    'is_verified_company_owner',
    'register_company_account',
    'admin_verify_company',
    'admin_moderate_job',
    'admin_moderate_company_project',
    'submit_job_application',
    'company_update_application_status',
    'company_get_applicant_verified_summary',
    'company_search_open_talents',
    'company_send_talent_invitation',
    'user_respond_talent_invitation',
    'verify_certificate_code'
  );
-- Expected: 0 rows

-- 5. Verify portfolio_profiles.open_to_work defaults to FALSE
SELECT column_name, column_default, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'portfolio_profiles'
  AND column_name = 'open_to_work';
