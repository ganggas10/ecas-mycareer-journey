-- ============================================================================
-- MyCareer Journey — Migration 0006: Supabase Security & Performance Hardening
-- Non-destructive incremental migration preserving all existing tables & data:
--   1. Replaces deprecated auth.role() = 'authenticated' with explicit TO authenticated
--   2. Uses (select auth.uid()) initPlan caching for faster RLS policy evaluation
--   3. Revokes PUBLIC/anon EXECUTE on SECURITY DEFINER helper & trigger functions
--   4. Revokes remaining anon table grants on private base tables
-- ============================================================================

-- 1. Replace deprecated auth.role() checks with explicit TO authenticated + (select auth.uid())
DROP POLICY IF EXISTS "Authenticated read published assessments" ON public.assessments;
CREATE POLICY "Authenticated read published assessments"
  ON public.assessments FOR SELECT
  TO authenticated
  USING (is_published = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read published assessment questions" ON public.assessment_questions;
CREATE POLICY "Authenticated read published assessment questions"
  ON public.assessment_questions FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid())) OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_id AND a.is_published = TRUE
    )
  );

DROP POLICY IF EXISTS "Authenticated read published assessment options" ON public.assessment_options;
CREATE POLICY "Authenticated read published assessment options"
  ON public.assessment_options FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid())) OR EXISTS (
      SELECT 1
      FROM public.assessment_questions q
      JOIN public.assessments a ON a.id = q.assessment_id
      WHERE q.id = public.assessment_options.question_id AND a.is_published = TRUE
    )
  );

DROP POLICY IF EXISTS "Authenticated read published career paths" ON public.career_paths;
CREATE POLICY "Authenticated read published career paths"
  ON public.career_paths FOR SELECT
  TO authenticated
  USING (is_published = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Authenticated read published courses" ON public.courses;
CREATE POLICY "Authenticated read published courses"
  ON public.courses FOR SELECT
  TO authenticated
  USING (
    is_published = TRUE
    OR public.is_admin((select auth.uid()))
    OR (public.has_role((select auth.uid()), 'instructor') AND instructor_id = (select auth.uid()))
  );

DROP POLICY IF EXISTS "Authenticated read modules of published courses" ON public.course_modules;
CREATE POLICY "Authenticated read modules of published courses"
  ON public.course_modules FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid())) OR EXISTS (
      SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.is_published = TRUE
    )
  );

DROP POLICY IF EXISTS "Authenticated read lessons of published courses" ON public.lessons;
CREATE POLICY "Authenticated read lessons of published courses"
  ON public.lessons FOR SELECT
  TO authenticated
  USING (
    public.is_admin((select auth.uid())) OR EXISTS (
      SELECT 1
      FROM public.course_modules m
      JOIN public.courses c ON c.id = m.course_id
      WHERE m.id = module_id AND c.is_published = TRUE
    )
  );

DROP POLICY IF EXISTS "Authenticated read published projects" ON public.projects;
CREATE POLICY "Authenticated read published projects"
  ON public.projects FOR SELECT
  TO authenticated
  USING (is_published = TRUE OR public.is_admin((select auth.uid())));

-- 2. Restrict EXECUTE on SECURITY DEFINER functions in public schema (never callable by anon/PUBLIC)
REVOKE ALL ON FUNCTION public.has_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_assessment_result_tampering() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_submission_review_fields() FROM PUBLIC, anon, authenticated;

-- 3. Complete anon lockdown across all remaining private base tables
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.user_interests FROM anon;
REVOKE ALL ON public.user_roadmaps FROM anon;
REVOKE ALL ON public.roadmap_milestones FROM anon;
REVOKE ALL ON public.enrollments FROM anon;
REVOKE ALL ON public.lesson_progress FROM anon;
REVOKE ALL ON public.user_subscriptions FROM anon;
REVOKE ALL ON public.payments FROM anon;
REVOKE ALL ON public.assessments FROM anon;
REVOKE ALL ON public.assessment_questions FROM anon;
REVOKE ALL ON public.assessment_options FROM anon;
REVOKE ALL ON public.career_paths FROM anon;
REVOKE ALL ON public.courses FROM anon;
REVOKE ALL ON public.course_modules FROM anon;
REVOKE ALL ON public.lessons FROM anon;
REVOKE ALL ON public.projects FROM anon;

-- Ensure safe public views & public pricing catalog stay accessible to anon & authenticated
GRANT SELECT ON public.public_portfolios TO anon, authenticated;
GRANT SELECT ON public.public_portfolio_items TO anon, authenticated;
GRANT SELECT ON public.subscription_plans TO anon, authenticated;
