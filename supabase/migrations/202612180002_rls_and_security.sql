-- ============================================================================
-- MyCareer Journey — Migration 0002: Row Level Security (RLS) & Safe Public Views
-- Strictly enforces non-recursive role checks and privacy boundaries.
-- ============================================================================

-- Non-recursive SECURITY DEFINER helper with fixed search_path
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin');
$$;

-- Enable RLS across every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES
CREATE POLICY "Users read own profile or admin reads all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users update own profile or admin updates"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- 2. USER ROLES (Users read own roles only; NEVER allow self-promotion)
CREATE POLICY "Users read own roles or admin reads all"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admins manage roles"
  ON public.user_roles FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 3. USER INTERESTS
CREATE POLICY "Users manage own interests"
  ON public.user_interests FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- 4-6. ASSESSMENTS, QUESTIONS, OPTIONS
CREATE POLICY "Authenticated read published assessments"
  ON public.assessments FOR SELECT
  USING ((auth.role() = 'authenticated' AND is_published = TRUE) OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage assessments"
  ON public.assessments FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated read published assessment questions"
  ON public.assessment_questions FOR SELECT
  USING (
    public.is_admin(auth.uid()) OR (
      auth.role() = 'authenticated' AND EXISTS (
        SELECT 1 FROM public.assessments a
        WHERE a.id = assessment_id AND a.is_published = TRUE
      )
    )
  );

CREATE POLICY "Admins manage assessment questions"
  ON public.assessment_questions FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated read published assessment options"
  ON public.assessment_options FOR SELECT
  USING (
    public.is_admin(auth.uid()) OR (
      auth.role() = 'authenticated' AND EXISTS (
        SELECT 1
        FROM public.assessment_questions q
        JOIN public.assessments a ON a.id = q.assessment_id
        WHERE q.id = public.assessment_options.question_id AND a.is_published = TRUE
      )
    )
  );

CREATE POLICY "Admins manage assessment options"
  ON public.assessment_options FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 7-9. ATTEMPTS, ANSWERS, RESULTS (Cannot modify completed results)
CREATE POLICY "Users read own attempts or admin"
  ON public.assessment_attempts FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users create own attempts"
  ON public.assessment_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own in-progress attempts"
  ON public.assessment_attempts FOR UPDATE
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own answers"
  ON public.assessment_answers FOR SELECT
  USING (
    public.is_admin(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.assessment_attempts att
      WHERE att.id = attempt_id AND att.user_id = auth.uid()
    )
  );

CREATE POLICY "Users insert/update answers for own in-progress attempts"
  ON public.assessment_answers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts att
      WHERE att.id = attempt_id AND att.user_id = auth.uid() AND att.status = 'in_progress'
    )
  );

CREATE POLICY "Users read own assessment results"
  ON public.assessment_results FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users insert own assessment results once"
  ON public.assessment_results FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM public.assessment_attempts att
      WHERE att.id = attempt_id AND att.user_id = auth.uid()
    )
  );

-- Note: No UPDATE/DELETE policy on assessment_results for normal users -> completed results are immutable.

-- 10-12. CAREER PATHS & ROADMAPS
CREATE POLICY "Authenticated read published career paths"
  ON public.career_paths FOR SELECT
  USING ((auth.role() = 'authenticated' AND is_published = TRUE) OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage career paths"
  ON public.career_paths FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Users manage own roadmaps"
  ON public.user_roadmaps FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users manage own roadmap milestones"
  ON public.roadmap_milestones FOR ALL
  USING (
    public.is_admin(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.user_roadmaps r
      WHERE r.id = roadmap_id AND r.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.user_roadmaps r
      WHERE r.id = roadmap_id AND r.user_id = auth.uid()
    )
  );

-- 13-17. COURSES, MODULES, LESSONS, ENROLLMENTS, LESSON PROGRESS
CREATE POLICY "Authenticated read published courses"
  ON public.courses FOR SELECT
  USING (
    (auth.role() = 'authenticated' AND is_published = TRUE)
    OR public.is_admin(auth.uid())
    OR (public.has_role(auth.uid(), 'instructor') AND instructor_id = auth.uid())
  );

CREATE POLICY "Admins and authorized instructors manage courses"
  ON public.courses FOR ALL
  USING (
    public.is_admin(auth.uid())
    OR (public.has_role(auth.uid(), 'instructor') AND instructor_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (public.has_role(auth.uid(), 'instructor') AND instructor_id = auth.uid())
  );

CREATE POLICY "Authenticated read modules of published courses"
  ON public.course_modules FOR SELECT
  USING (
    public.is_admin(auth.uid()) OR (
      auth.role() = 'authenticated' AND EXISTS (
        SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.is_published = TRUE
      )
    )
  );

CREATE POLICY "Admins manage course modules"
  ON public.course_modules FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated read lessons of published courses"
  ON public.lessons FOR SELECT
  USING (
    public.is_admin(auth.uid()) OR (
      auth.role() = 'authenticated' AND EXISTS (
        SELECT 1
        FROM public.course_modules m
        JOIN public.courses c ON c.id = m.course_id
        WHERE m.id = module_id AND c.is_published = TRUE
      )
    )
  );

CREATE POLICY "Admins manage lessons"
  ON public.lessons FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Users manage own enrollments"
  ON public.enrollments FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users manage own lesson progress"
  ON public.lesson_progress FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- 18-19. PROJECTS & PROJECT SUBMISSIONS
CREATE POLICY "Authenticated read published projects"
  ON public.projects FOR SELECT
  USING ((auth.role() = 'authenticated' AND is_published = TRUE) OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage projects"
  ON public.projects FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Users read own submissions or reviewers read all"
  ON public.project_submissions FOR SELECT
  USING (
    auth.uid() = user_id
    OR public.is_admin(auth.uid())
    OR public.has_role(auth.uid(), 'mentor')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "Users submit own projects"
  ON public.project_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'submitted' AND score IS NULL);

CREATE POLICY "Authorized reviewers update submissions and scores"
  ON public.project_submissions FOR UPDATE
  USING (
    public.is_admin(auth.uid())
    OR public.has_role(auth.uid(), 'mentor')
    OR public.has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR public.has_role(auth.uid(), 'mentor')
    OR public.has_role(auth.uid(), 'instructor')
  );

-- 20-21. PORTFOLIOS (Strict public privacy boundary)
CREATE POLICY "Users manage own portfolio profile"
  ON public.portfolio_profiles FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users manage own portfolio items"
  ON public.portfolio_items FOR ALL
  USING (
    public.is_admin(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.portfolio_profiles p
      WHERE p.id = portfolio_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.portfolio_profiles p
      WHERE p.id = portfolio_id AND p.user_id = auth.uid()
    )
  );

-- Controlled Public Portfolio Views (NEVER expose user_id or private personal profile fields)
CREATE OR REPLACE VIEW public.public_portfolios AS
SELECT
  pp.id AS portfolio_id,
  pp.public_slug,
  p.full_name,
  p.avatar_url,
  p.location,
  pp.headline,
  pp.professional_summary,
  pp.contact_email,
  pp.social_links,
  pp.updated_at
FROM public.portfolio_profiles pp
JOIN public.profiles p ON p.id = pp.user_id
WHERE pp.is_public = TRUE AND pp.public_slug IS NOT NULL;

CREATE OR REPLACE VIEW public.public_portfolio_items AS
SELECT
  pi.id,
  pi.portfolio_id,
  pi.title,
  pi.description,
  pi.category,
  pi.image_url,
  pi.external_url,
  pi.skills,
  pi.display_order
FROM public.portfolio_items pi
JOIN public.portfolio_profiles pp ON pp.id = pi.portfolio_id
WHERE pp.is_public = TRUE AND pi.is_public = TRUE;

GRANT SELECT ON public.public_portfolios TO anon, authenticated;
GRANT SELECT ON public.public_portfolio_items TO anon, authenticated;

-- 22. CERTIFICATES
CREATE POLICY "Users read own certificates or admin"
  ON public.certificates FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admins or server issue certificates"
  ON public.certificates FOR INSERT
  WITH CHECK (public.is_admin(auth.uid()));

-- 23. NOTIFICATIONS
CREATE POLICY "Users read and update own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin(auth.uid()));

-- 24-26. SUBSCRIPTION PLANS, USER SUBSCRIPTIONS & PAYMENTS
CREATE POLICY "Anyone can view active subscription plans"
  ON public.subscription_plans FOR SELECT
  USING (is_active = TRUE OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage subscription plans"
  ON public.subscription_plans FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Users read own subscriptions only"
  ON public.user_subscriptions FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admins/server mutate subscriptions"
  ON public.user_subscriptions FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Users read own payments only"
  ON public.payments FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admins/server mutate payment status"
  ON public.payments FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 27. ADMIN AUDIT LOGS
CREATE POLICY "Admins read and insert audit logs"
  ON public.admin_audit_logs FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
