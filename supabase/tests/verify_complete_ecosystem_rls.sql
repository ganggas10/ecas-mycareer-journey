-- ============================================================================
-- Verification Script: Complete Ecosystem (Migration 202612290003)
-- Run in Supabase SQL Editor after running migrations 0001, 0002, and 0003.
-- ============================================================================

-- 1. Verify all 15 new tables exist and have RLS enabled
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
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
  )
ORDER BY tablename;
-- Expected: 15 rows, all rls_enabled = true

-- 2. Verify anon has ZERO table grants on all 15 new tables
SELECT table_name, privilege_type
FROM information_schema.role_table_grants
WHERE grantee = 'anon'
  AND table_schema = 'public'
  AND table_name IN (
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
  );
-- Expected: 0 rows

-- 3. Verify strict single-role-per-user constraint on public.user_roles
SELECT user_id, COUNT(*) AS role_count
FROM public.user_roles
GROUP BY user_id
HAVING COUNT(*) > 1;
-- Expected: 0 rows

-- 4. Verify SECURITY DEFINER RPCs are NOT callable by anon or PUBLIC
SELECT routine_name, grantee, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND grantee IN ('anon', 'PUBLIC')
  AND routine_name IN (
    'admin_get_dashboard_analytics',
    'admin_get_user_full_detail',
    'admin_set_account_status',
    'admin_set_user_role',
    'company_schedule_interview'
  );
-- Expected: 0 rows
