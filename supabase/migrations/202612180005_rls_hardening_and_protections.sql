-- ============================================================================
-- MyCareer Journey — Migration 0005: RLS Hardening, Field Guards & Privacy Locks
-- Non-destructive incremental security hardening.
-- ============================================================================

-- 1. Allow users to update their own assessment answers ONLY while attempt is still in_progress
DROP POLICY IF EXISTS "Users update answers for own in-progress attempts" ON public.assessment_answers;
CREATE POLICY "Users update answers for own in-progress attempts"
  ON public.assessment_answers FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts att
      WHERE att.id = attempt_id AND att.user_id = auth.uid() AND att.status = 'in_progress'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts att
      WHERE att.id = attempt_id AND att.user_id = auth.uid() AND att.status = 'in_progress'
    )
  );

-- 2. Strictly enforce immutability of completed assessment_results for non-admin users
REVOKE UPDATE, DELETE ON public.assessment_results FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.prevent_assessment_result_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Completed assessment results cannot be modified or deleted by users.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assessment_results_immutable ON public.assessment_results;
CREATE TRIGGER trg_assessment_results_immutable
  BEFORE UPDATE OR DELETE ON public.assessment_results
  FOR EACH ROW EXECUTE FUNCTION public.prevent_assessment_result_tampering();

-- 3. Protect project_submissions review fields (score, feedback, reviewed_at, approved status)
--    Allow owners to resubmit ONLY when status is 'submitted' or 'revision_required',
--    while strictly forbidding any modification to reviewer-only columns.
DROP POLICY IF EXISTS "Owners update own editable submissions" ON public.project_submissions;
CREATE POLICY "Owners update own editable submissions"
  ON public.project_submissions FOR UPDATE
  USING (
    auth.uid() = user_id
    AND status IN ('submitted', 'revision_required')
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'submitted'
    AND score IS NULL
  );

CREATE OR REPLACE FUNCTION public.protect_submission_review_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_reviewer BOOLEAN := FALSE;
BEGIN
  IF v_uid IS NOT NULL THEN
    v_is_reviewer :=
      public.is_admin(v_uid)
      OR public.has_role(v_uid, 'mentor')
      OR public.has_role(v_uid, 'instructor');

    IF NOT v_is_reviewer THEN
      IF NEW.score IS DISTINCT FROM OLD.score
         OR NEW.feedback IS DISTINCT FROM OLD.feedback
         OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
         OR NEW.status IN ('under_review', 'approved') THEN
        RAISE EXCEPTION 'Only authorized reviewers may modify submission scores, feedback, or approval status.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_submission_review_fields ON public.project_submissions;
CREATE TRIGGER trg_protect_submission_review_fields
  BEFORE UPDATE ON public.project_submissions
  FOR EACH ROW EXECUTE FUNCTION public.protect_submission_review_fields();

-- 4. Lock down payments & user_subscriptions write privileges from normal client roles
REVOKE INSERT, UPDATE, DELETE ON public.payments FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_subscriptions FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon;

-- 5. Lock down anon direct access to sensitive base tables while keeping controlled public views readable
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.portfolio_profiles FROM anon;
REVOKE ALL ON public.portfolio_items FROM anon;
REVOKE ALL ON public.assessment_attempts FROM anon;
REVOKE ALL ON public.assessment_answers FROM anon;
REVOKE ALL ON public.assessment_results FROM anon;
REVOKE ALL ON public.project_submissions FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.certificates FROM anon;
REVOKE ALL ON public.admin_audit_logs FROM anon;

-- Public portfolio views remain readable by anon and authenticated (ONLY public columns exposed)
GRANT SELECT ON public.public_portfolios TO anon, authenticated;
GRANT SELECT ON public.public_portfolio_items TO anon, authenticated;
GRANT SELECT ON public.subscription_plans TO anon, authenticated;

-- 6. Storage hardening: ensure project-submissions and certificates remain private
UPDATE storage.buckets
SET public = FALSE
WHERE id IN ('project-submissions', 'certificates');
