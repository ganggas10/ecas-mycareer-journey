-- ============================================================================
-- MyCareer Journey — Migration 202612300002: Assessment-Based Digital Certificates
-- Moves digital certificate issuance to scored Assessments (with score & QR code)
-- while staying 100% backward-compatible with any existing course certificates.
-- ============================================================================

-- 1. Extend public.certificates to support Assessment certificates cleanly
ALTER TABLE public.certificates
  ALTER COLUMN course_id DROP NOT NULL;

ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS assessment_id UUID NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS attempt_id UUID NULL REFERENCES public.assessment_attempts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS score_percentage NUMERIC(5, 2) NULL,
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'assessment'
    CHECK (source_type IN ('assessment', 'course'));

-- Backfill legacy course-based rows
UPDATE public.certificates
SET source_type = 'course'
WHERE course_id IS NOT NULL AND assessment_id IS NULL;

-- Ensure each row links to at least a course or an assessment
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'certificates_source_target_check'
  ) THEN
    ALTER TABLE public.certificates
      ADD CONSTRAINT certificates_source_target_check
      CHECK (course_id IS NOT NULL OR assessment_id IS NOT NULL);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_user_assessment_unique
  ON public.certificates(user_id, assessment_id)
  WHERE assessment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_certificates_assessment_id
  ON public.certificates(assessment_id);

-- 2. RPC: Claim verified digital certificate from a completed assessment attempt
DROP FUNCTION IF EXISTS public.claim_assessment_certificate(UUID);
CREATE OR REPLACE FUNCTION public.claim_assessment_certificate(_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_att RECORD;
  v_asm RECORD;
  v_existing RECORD;
  v_cert_num TEXT;
  v_verify_code TEXT;
  v_cert RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id, user_id, assessment_id, status, total_score, completed_at
  INTO v_att
  FROM public.assessment_attempts
  WHERE id = _attempt_id AND user_id = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment attempt not found.';
  END IF;

  IF v_att.status <> 'completed' THEN
    RAISE EXCEPTION 'ASSESSMENT_NOT_COMPLETED: Selesaikan tes asesmen terlebih dahulu sebelum mengklaim sertifikat digital.';
  END IF;

  SELECT id, title_id, title_en, category
  INTO v_asm
  FROM public.assessments
  WHERE id = v_att.assessment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment not found.';
  END IF;

  -- Idempotent per (user_id, assessment_id): if already issued, keep highest score
  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_uid AND assessment_id = v_att.assessment_id
  LIMIT 1;

  IF FOUND THEN
    IF v_att.total_score > COALESCE(v_existing.score_percentage, 0) THEN
      UPDATE public.certificates
      SET attempt_id = v_att.id,
          score_percentage = v_att.total_score,
          issued_at = NOW()
      WHERE id = v_existing.id
      RETURNING * INTO v_existing;
    END IF;

    RETURN jsonb_build_object(
      'id', v_existing.id,
      'user_id', v_existing.user_id,
      'assessment_id', v_existing.assessment_id,
      'attempt_id', v_existing.attempt_id,
      'source_type', v_existing.source_type,
      'score_percentage', v_existing.score_percentage,
      'certificate_number', v_existing.certificate_number,
      'verification_code', v_existing.verification_code,
      'issued_at', v_existing.issued_at,
      'status', v_existing.status,
      'issued_by', v_existing.issued_by,
      'title_id', v_asm.title_id,
      'title_en', v_asm.title_en,
      'already_existed', TRUE
    );
  END IF;

  v_cert_num := 'MCJ-ASM-' || to_char(NOW(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
  v_verify_code := 'VER-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 12));

  INSERT INTO public.certificates (
    user_id,
    course_id,
    assessment_id,
    attempt_id,
    source_type,
    score_percentage,
    certificate_number,
    verification_code,
    issued_at,
    status,
    issued_by
  )
  VALUES (
    v_uid,
    NULL,
    v_att.assessment_id,
    v_att.id,
    'assessment',
    v_att.total_score,
    v_cert_num,
    v_verify_code,
    NOW(),
    'active',
    'MyCareer Journey'
  )
  RETURNING * INTO v_cert;

  INSERT INTO public.notifications (
    user_id,
    title_id,
    title_en,
    message_id,
    message_en,
    notification_type
  )
  VALUES (
    v_uid,
    'Sertifikat Asesmen Terbit!',
    'Assessment Certificate Issued!',
    'Sertifikat digital resmi untuk asesmen "' || v_asm.title_id || '" (Skor ' || ROUND(v_att.total_score) || '%, No. ' || v_cert.certificate_number || ') siap diunduh dan diverifikasi.',
    'Your verified assessment certificate for "' || v_asm.title_en || '" (Score ' || ROUND(v_att.total_score) || '%, No. ' || v_cert.certificate_number || ') is ready to download and verify.',
    'certificate'
  );

  RETURN jsonb_build_object(
    'id', v_cert.id,
    'user_id', v_cert.user_id,
    'assessment_id', v_cert.assessment_id,
    'attempt_id', v_cert.attempt_id,
    'source_type', v_cert.source_type,
    'score_percentage', v_cert.score_percentage,
    'certificate_number', v_cert.certificate_number,
    'verification_code', v_cert.verification_code,
    'issued_at', v_cert.issued_at,
    'status', v_cert.status,
    'issued_by', v_cert.issued_by,
    'title_id', v_asm.title_id,
    'title_en', v_asm.title_en,
    'already_existed', FALSE
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_assessment_certificate(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_assessment_certificate(UUID) TO authenticated;

-- 3. Update public QR verification RPC to support BOTH Assessment & Course certificates
DROP FUNCTION IF EXISTS public.public_verify_certificate(TEXT);
CREATE OR REPLACE FUNCTION public.public_verify_certificate(_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := lower(trim(COALESCE(_code, '')));
  v_rec RECORD;
BEGIN
  IF char_length(v_clean) < 4 THEN
    RETURN jsonb_build_object('found', FALSE, 'valid', FALSE);
  END IF;

  SELECT
    c.id,
    c.source_type,
    c.score_percentage,
    c.certificate_number,
    c.verification_code,
    c.issued_at,
    c.status,
    c.revoked_reason,
    c.revoked_at,
    c.issued_by,
    c.distinction_label,
    p.full_name AS holder_name,
    p.avatar_url AS holder_avatar_url,
    COALESCE(asm.title_id, crs.title_id, 'Asesmen MyCareer Journey') AS title_id,
    COALESCE(asm.title_en, crs.title_en, 'MyCareer Journey Assessment') AS title_en,
    COALESCE(asm.category, crs.category, 'general') AS category,
    COALESCE(crs.difficulty, 'assessment') AS difficulty,
    CASE WHEN pp.is_public = TRUE THEN pp.public_slug ELSE NULL END AS public_portfolio_slug
  INTO v_rec
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  LEFT JOIN public.assessments asm ON asm.id = c.assessment_id
  LEFT JOIN public.courses crs ON crs.id = c.course_id
  LEFT JOIN public.portfolio_profiles pp ON pp.user_id = c.user_id
  WHERE lower(c.verification_code) = v_clean
     OR lower(c.certificate_number) = v_clean
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', FALSE, 'valid', FALSE);
  END IF;

  RETURN jsonb_build_object(
    'found', TRUE,
    'valid', (v_rec.status = 'active'),
    'status', v_rec.status,
    'source_type', v_rec.source_type,
    'score_percentage', v_rec.score_percentage,
    'revoked_reason', v_rec.revoked_reason,
    'revoked_at', v_rec.revoked_at,
    'certificate_number', v_rec.certificate_number,
    'verification_code', v_rec.verification_code,
    'issued_at', v_rec.issued_at,
    'issued_by', v_rec.issued_by,
    'distinction_label', v_rec.distinction_label,
    'holder_name', v_rec.holder_name,
    'holder_avatar_url', v_rec.holder_avatar_url,
    'course_title_id', v_rec.title_id,
    'course_title_en', v_rec.title_en,
    'course_category', v_rec.category,
    'course_difficulty', v_rec.difficulty,
    'public_portfolio_slug', v_rec.public_portfolio_slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.public_verify_certificate(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_verify_certificate(TEXT) TO anon, authenticated;

-- 4. Update admin_list_certificates to support Assessment & Course certificates
DROP FUNCTION IF EXISTS public.admin_list_certificates();
CREATE OR REPLACE FUNCTION public.admin_list_certificates()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  holder_name TEXT,
  source_type TEXT,
  course_id UUID,
  assessment_id UUID,
  score_percentage NUMERIC,
  course_title_id TEXT,
  course_title_en TEXT,
  certificate_number TEXT,
  verification_code TEXT,
  issued_at TIMESTAMPTZ,
  status TEXT,
  revoked_reason TEXT,
  issued_by TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.user_id,
    p.full_name AS holder_name,
    c.source_type,
    c.course_id,
    c.assessment_id,
    c.score_percentage,
    COALESCE(asm.title_id, crs.title_id, 'Asesmen MyCareer Journey') AS course_title_id,
    COALESCE(asm.title_en, crs.title_en, 'MyCareer Journey Assessment') AS course_title_en,
    c.certificate_number,
    c.verification_code,
    c.issued_at,
    c.status,
    c.revoked_reason,
    c.issued_by
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  LEFT JOIN public.assessments asm ON asm.id = c.assessment_id
  LEFT JOIN public.courses crs ON crs.id = c.course_id
  ORDER BY c.issued_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_certificates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_certificates() TO authenticated;

-- 5. Update company_get_applicant_verified_summary so assessment certificates show for HR
CREATE OR REPLACE FUNCTION public.company_get_applicant_verified_summary(_application_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app RECORD;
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
      'source_type', cert.source_type,
      'score_percentage', cert.score_percentage,
      'course_title_id', COALESCE(asm.title_id, crs.title_id, 'Asesmen MyCareer Journey'),
      'course_title_en', COALESCE(asm.title_en, crs.title_en, 'MyCareer Journey Assessment')
    ) ORDER BY cert.issued_at DESC
  ), '[]'::jsonb)
  INTO v_certs
  FROM public.certificates cert
  LEFT JOIN public.assessments asm ON asm.id = cert.assessment_id
  LEFT JOIN public.courses crs ON crs.id = cert.course_id
  WHERE cert.user_id = v_app.user_id
    AND cert.status = 'active';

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

-- 6. Update admin_get_user_full_detail so assessment certificates show in Admin User Inspector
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
      'verification_code', cert.verification_code,
      'source_type', cert.source_type,
      'score_percentage', cert.score_percentage,
      'course_title_id', COALESCE(asm.title_id, c.title_id, 'Asesmen MyCareer Journey'),
      'issued_at', cert.issued_at
    ) ORDER BY cert.issued_at DESC
  ), '[]'::jsonb)
  INTO v_certificates
  FROM public.certificates cert
  LEFT JOIN public.assessments asm ON asm.id = cert.assessment_id
  LEFT JOIN public.courses c ON c.id = cert.course_id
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

