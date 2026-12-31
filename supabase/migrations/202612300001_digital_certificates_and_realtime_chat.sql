-- ============================================================================
-- MyCareer Journey — Migration 202612300001:
-- 1. Digital Certificates (Claim RPC, Public QR Verification RPC, Admin Issue/Revoke)
-- 2. Real-Time Messaging (Company <-> Applicant Recruitment Chat & User <-> Mentor Chat)
-- Non-destructive, idempotent, strict RLS, and Supabase Realtime enabled.
-- ============================================================================

-- ============================================================================
-- PART 1: DIGITAL CERTIFICATES ENHANCEMENTS
-- ============================================================================
ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked')),
  ADD COLUMN IF NOT EXISTS revoked_reason TEXT NULL,
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS issued_by TEXT NOT NULL DEFAULT 'MyCareer Journey',
  ADD COLUMN IF NOT EXISTS distinction_label TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_certificates_verification_lower
  ON public.certificates (lower(verification_code));
CREATE INDEX IF NOT EXISTS idx_certificates_number_lower
  ON public.certificates (lower(certificate_number));

-- 1A. User claims a verified digital certificate after completing 100% of a course
DROP FUNCTION IF EXISTS public.claim_course_certificate(UUID);
CREATE OR REPLACE FUNCTION public.claim_course_certificate(_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_course RECORD;
  v_existing RECORD;
  v_progress NUMERIC := 0;
  v_total_lessons INTEGER := 0;
  v_done_lessons INTEGER := 0;
  v_cert_num TEXT;
  v_verify_code TEXT;
  v_inserted RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id, title_id, title_en, category, difficulty
  INTO v_course
  FROM public.courses
  WHERE id = _course_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found.';
  END IF;

  -- Idempotent: return existing certificate if already issued
  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_uid AND course_id = _course_id
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'id', v_existing.id,
      'user_id', v_existing.user_id,
      'course_id', v_existing.course_id,
      'certificate_number', v_existing.certificate_number,
      'verification_code', v_existing.verification_code,
      'issued_at', v_existing.issued_at,
      'status', v_existing.status,
      'issued_by', v_existing.issued_by,
      'already_existed', TRUE
    );
  END IF;

  -- Verify course completion (either enrollment progress >= 100 or all published lessons done)
  SELECT COALESCE(progress_percentage, 0)
  INTO v_progress
  FROM public.course_enrollments
  WHERE user_id = v_uid AND course_id = _course_id
  LIMIT 1;

  SELECT COUNT(*)::INTEGER INTO v_total_lessons
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  WHERE m.course_id = _course_id;

  IF v_total_lessons > 0 THEN
    SELECT COUNT(DISTINCT lp.lesson_id)::INTEGER INTO v_done_lessons
    FROM public.lesson_progress lp
    JOIN public.lessons l ON l.id = lp.lesson_id
    JOIN public.course_modules m ON m.id = l.module_id
    WHERE lp.user_id = v_uid
      AND m.course_id = _course_id
      AND lp.is_completed = TRUE;
  END IF;

  IF v_progress < 100 AND (v_total_lessons = 0 OR v_done_lessons < v_total_lessons) THEN
    RAISE EXCEPTION 'COURSE_NOT_COMPLETED: Selesaikan seluruh materi kursus terlebih dahulu sebelum mengklaim sertifikat.';
  END IF;

  v_cert_num := 'MCJ-' || to_char(NOW(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
  v_verify_code := 'VER-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 12));

  INSERT INTO public.certificates (
    user_id,
    course_id,
    certificate_number,
    verification_code,
    issued_at,
    status,
    issued_by
  )
  VALUES (
    v_uid,
    _course_id,
    v_cert_num,
    v_verify_code,
    NOW(),
    'active',
    'MyCareer Journey'
  )
  RETURNING * INTO v_inserted;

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
    'Sertifikat Digital Terbit!',
    'Digital Certificate Issued!',
    'Sertifikat resmi untuk kursus "' || v_course.title_id || '" (' || v_inserted.certificate_number || ') telah terbit dan siap diunduh.',
    'Your official certificate for "' || v_course.title_en || '" (' || v_inserted.certificate_number || ') is ready to download and verify.',
    'certificate'
  );

  RETURN jsonb_build_object(
    'id', v_inserted.id,
    'user_id', v_inserted.user_id,
    'course_id', v_inserted.course_id,
    'certificate_number', v_inserted.certificate_number,
    'verification_code', v_inserted.verification_code,
    'issued_at', v_inserted.issued_at,
    'status', v_inserted.status,
    'issued_by', v_inserted.issued_by,
    'already_existed', FALSE
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_course_certificate(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_course_certificate(UUID) TO authenticated;

-- 1B. Public QR / Link Certificate Verification (safe for anon & authenticated; zero PII leak)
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
    crs.title_id AS course_title_id,
    crs.title_en AS course_title_en,
    crs.category AS course_category,
    crs.difficulty AS course_difficulty,
    CASE WHEN pp.is_public = TRUE THEN pp.public_slug ELSE NULL END AS public_portfolio_slug
  INTO v_rec
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN public.courses crs ON crs.id = c.course_id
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
    'revoked_reason', v_rec.revoked_reason,
    'revoked_at', v_rec.revoked_at,
    'certificate_number', v_rec.certificate_number,
    'verification_code', v_rec.verification_code,
    'issued_at', v_rec.issued_at,
    'issued_by', v_rec.issued_by,
    'distinction_label', v_rec.distinction_label,
    'holder_name', v_rec.holder_name,
    'holder_avatar_url', v_rec.holder_avatar_url,
    'course_title_id', v_rec.course_title_id,
    'course_title_en', v_rec.course_title_en,
    'course_category', v_rec.course_category,
    'course_difficulty', v_rec.course_difficulty,
    'public_portfolio_slug', v_rec.public_portfolio_slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.public_verify_certificate(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_verify_certificate(TEXT) TO anon, authenticated;

-- Keep legacy authenticated verifier aligned with active/revoked status
CREATE OR REPLACE FUNCTION public.verify_certificate_code(_verification_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_pub JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  v_pub := public.public_verify_certificate(_verification_code);
  RETURN v_pub;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_certificate_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_certificate_code(TEXT) TO authenticated;

-- 1C. Admin Certificate Management RPC (list, issue, revoke, restore)
DROP FUNCTION IF EXISTS public.admin_list_certificates();
CREATE OR REPLACE FUNCTION public.admin_list_certificates()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  holder_name TEXT,
  course_id UUID,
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
    c.course_id,
    crs.title_id AS course_title_id,
    crs.title_en AS course_title_en,
    c.certificate_number,
    c.verification_code,
    c.issued_at,
    c.status,
    c.revoked_reason,
    c.issued_by
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN public.courses crs ON crs.id = c.course_id
  ORDER BY c.issued_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_certificates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_certificates() TO authenticated;

DROP FUNCTION IF EXISTS public.admin_manage_certificate(TEXT, UUID, UUID, UUID, TEXT);
CREATE OR REPLACE FUNCTION public.admin_manage_certificate(
  _action TEXT,
  _user_id UUID DEFAULT NULL,
  _course_id UUID DEFAULT NULL,
  _certificate_id UUID DEFAULT NULL,
  _reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_cert RECORD;
  v_course RECORD;
  v_cert_num TEXT;
  v_verify_code TEXT;
BEGIN
  IF NOT public.is_admin(v_admin) THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  IF _action = 'issue' THEN
    IF _user_id IS NULL OR _course_id IS NULL THEN
      RAISE EXCEPTION 'User and course are required to issue a certificate.';
    END IF;

    SELECT id, title_id, title_en INTO v_course FROM public.courses WHERE id = _course_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Course not found.';
    END IF;

    SELECT * INTO v_cert FROM public.certificates WHERE user_id = _user_id AND course_id = _course_id LIMIT 1;
    IF FOUND THEN
      UPDATE public.certificates
      SET status = 'active', revoked_reason = NULL, revoked_at = NULL
      WHERE id = v_cert.id
      RETURNING * INTO v_cert;
    ELSE
      v_cert_num := 'MCJ-' || to_char(NOW(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
      v_verify_code := 'VER-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 12));

      INSERT INTO public.certificates (user_id, course_id, certificate_number, verification_code, issued_at, status, issued_by)
      VALUES (_user_id, _course_id, v_cert_num, v_verify_code, NOW(), 'active', 'MyCareer Journey')
      RETURNING * INTO v_cert;
    END IF;

    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      _user_id,
      'Sertifikat Digital Diterbitkan Admin',
      'Digital Certificate Issued',
      'Admin telah menerbitkan sertifikat resmi untuk "' || v_course.title_id || '" (' || v_cert.certificate_number || ').',
      'An official certificate for "' || v_course.title_en || '" (' || v_cert.certificate_number || ') has been issued.',
      'certificate'
    );

    RETURN jsonb_build_object('ok', TRUE, 'certificate_id', v_cert.id, 'certificate_number', v_cert.certificate_number);

  ELSIF _action = 'revoke' THEN
    IF _certificate_id IS NULL THEN
      RAISE EXCEPTION 'Certificate ID is required.';
    END IF;

    UPDATE public.certificates
    SET status = 'revoked',
        revoked_reason = NULLIF(trim(COALESCE(_reason, '')), ''),
        revoked_at = NOW()
    WHERE id = _certificate_id
    RETURNING * INTO v_cert;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Certificate not found.';
    END IF;

    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_cert.user_id,
      'Status Sertifikat Diperbarui',
      'Certificate Status Updated',
      'Sertifikat ' || v_cert.certificate_number || ' telah dicabut oleh admin.' || CASE WHEN v_cert.revoked_reason IS NOT NULL THEN ' Alasan: ' || v_cert.revoked_reason ELSE '' END,
      'Certificate ' || v_cert.certificate_number || ' has been revoked by an administrator.',
      'certificate'
    );

    RETURN jsonb_build_object('ok', TRUE, 'certificate_id', v_cert.id, 'status', 'revoked');

  ELSIF _action = 'restore' THEN
    IF _certificate_id IS NULL THEN
      RAISE EXCEPTION 'Certificate ID is required.';
    END IF;

    UPDATE public.certificates
    SET status = 'active', revoked_reason = NULL, revoked_at = NULL
    WHERE id = _certificate_id
    RETURNING * INTO v_cert;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Certificate not found.';
    END IF;

    RETURN jsonb_build_object('ok', TRUE, 'certificate_id', v_cert.id, 'status', 'active');
  ELSE
    RAISE EXCEPTION 'Unsupported action: %', _action;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manage_certificate(TEXT, UUID, UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manage_certificate(TEXT, UUID, UUID, UUID, TEXT) TO authenticated;


-- ============================================================================
-- PART 2: REAL-TIME MESSAGING (RECRUITMENT CHAT & MENTORING CHAT)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_type TEXT NOT NULL CHECK (thread_type IN ('recruitment', 'mentoring')),
  application_id UUID NULL UNIQUE REFERENCES public.job_applications(id) ON DELETE CASCADE,
  company_id UUID NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  mentor_id UUID NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  counterpart_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT '',
  last_message_preview TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_chat_threads_mentoring_unique
  ON public.chat_threads(user_id, mentor_id)
  WHERE thread_type = 'mentoring' AND mentor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_chat_threads_user ON public.chat_threads(user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_threads_counterpart ON public.chat_threads(counterpart_user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_threads_company ON public.chat_threads(company_id, last_message_at DESC);

DROP TRIGGER IF EXISTS trg_chat_threads_updated_at ON public.chat_threads;
CREATE TRIGGER trg_chat_threads_updated_at
  BEFORE UPDATE ON public.chat_threads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'company', 'admin', 'mentor')),
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON public.chat_messages(thread_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_unread ON public.chat_messages(thread_id, is_read) WHERE is_read = FALSE;

-- Strict Row Level Security
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.chat_threads FROM anon;
REVOKE ALL ON public.chat_messages FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.chat_threads TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.chat_messages TO authenticated;

DROP POLICY IF EXISTS "Participants read own chat threads" ON public.chat_threads;
CREATE POLICY "Participants read own chat threads"
  ON public.chat_threads FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR counterpart_user_id = (select auth.uid())
    OR (thread_type = 'mentoring' AND public.is_admin((select auth.uid())))
  );

DROP POLICY IF EXISTS "Participants read own chat messages" ON public.chat_messages;
CREATE POLICY "Participants read own chat messages"
  ON public.chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = chat_messages.thread_id
        AND (
          t.user_id = (select auth.uid())
          OR t.counterpart_user_id = (select auth.uid())
          OR (t.thread_type = 'mentoring' AND public.is_admin((select auth.uid())))
        )
    )
  );

DROP POLICY IF EXISTS "Participants insert own chat messages" ON public.chat_messages;
CREATE POLICY "Participants insert own chat messages"
  ON public.chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = chat_messages.thread_id
        AND (
          t.user_id = (select auth.uid())
          OR t.counterpart_user_id = (select auth.uid())
          OR (t.thread_type = 'mentoring' AND public.is_admin((select auth.uid())))
        )
    )
  );

DROP POLICY IF EXISTS "Recipients mark chat messages read" ON public.chat_messages;
CREATE POLICY "Recipients mark chat messages read"
  ON public.chat_messages FOR UPDATE
  TO authenticated
  USING (
    sender_id <> (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = chat_messages.thread_id
        AND (
          t.user_id = (select auth.uid())
          OR t.counterpart_user_id = (select auth.uid())
          OR (t.thread_type = 'mentoring' AND public.is_admin((select auth.uid())))
        )
    )
  )
  WITH CHECK (sender_id <> (select auth.uid()));

-- 2A. Open or retrieve a recruitment chat thread tied to a job application
DROP FUNCTION IF EXISTS public.open_recruitment_chat(UUID);
CREATE OR REPLACE FUNCTION public.open_recruitment_chat(_application_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app RECORD;
  v_thread_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT
    a.id AS app_id,
    a.user_id AS applicant_id,
    j.title AS job_title,
    c.id AS company_id,
    c.company_name,
    c.owner_user_id AS company_owner_id
  INTO v_app
  FROM public.job_applications a
  JOIN public.job_listings j ON j.id = a.job_id
  JOIN public.companies c ON c.id = j.company_id
  WHERE a.id = _application_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF v_uid <> v_app.applicant_id AND v_uid <> v_app.company_owner_id THEN
    RAISE EXCEPTION 'Unauthorized to access this recruitment conversation.';
  END IF;

  SELECT id INTO v_thread_id
  FROM public.chat_threads
  WHERE application_id = _application_id
  LIMIT 1;

  IF v_thread_id IS NOT NULL THEN
    RETURN v_thread_id;
  END IF;

  INSERT INTO public.chat_threads (
    thread_type,
    application_id,
    company_id,
    user_id,
    counterpart_user_id,
    subject,
    last_message_preview,
    last_message_at
  )
  VALUES (
    'recruitment',
    v_app.app_id,
    v_app.company_id,
    v_app.applicant_id,
    v_app.company_owner_id,
    v_app.job_title || ' — ' || v_app.company_name,
    '',
    NOW()
  )
  RETURNING id INTO v_thread_id;

  RETURN v_thread_id;
END;
$$;

REVOKE ALL ON FUNCTION public.open_recruitment_chat(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_recruitment_chat(UUID) TO authenticated;

-- 2B. Open or retrieve a mentoring chat thread with a verified mentor
DROP FUNCTION IF EXISTS public.open_mentoring_chat(UUID);
CREATE OR REPLACE FUNCTION public.open_mentoring_chat(_mentor_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_mentor RECORD;
  v_counterpart UUID;
  v_thread_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id, user_id, full_name, title, company, is_active, is_verified
  INTO v_mentor
  FROM public.mentors
  WHERE id = _mentor_id;

  IF NOT FOUND OR NOT v_mentor.is_active OR NOT v_mentor.is_verified THEN
    RAISE EXCEPTION 'Verified mentor not found.';
  END IF;

  -- Route to mentor's linked user_id, or fallback to platform admin desk
  v_counterpart := v_mentor.user_id;
  IF v_counterpart IS NULL THEN
    SELECT ur.user_id INTO v_counterpart
    FROM public.user_roles ur
    WHERE ur.role = 'admin'
    ORDER BY ur.created_at ASC
    LIMIT 1;
  END IF;

  IF v_counterpart IS NULL THEN
    v_counterpart := v_uid;
  END IF;

  SELECT id INTO v_thread_id
  FROM public.chat_threads
  WHERE thread_type = 'mentoring'
    AND user_id = v_uid
    AND mentor_id = _mentor_id
  LIMIT 1;

  IF v_thread_id IS NOT NULL THEN
    RETURN v_thread_id;
  END IF;

  INSERT INTO public.chat_threads (
    thread_type,
    mentor_id,
    user_id,
    counterpart_user_id,
    subject,
    last_message_preview,
    last_message_at
  )
  VALUES (
    'mentoring',
    v_mentor.id,
    v_uid,
    v_counterpart,
    'Mentoring: ' || v_mentor.full_name || CASE WHEN v_mentor.title <> '' THEN ' (' || v_mentor.title || ')' ELSE '' END,
    '',
    NOW()
  )
  RETURNING id INTO v_thread_id;

  RETURN v_thread_id;
END;
$$;

REVOKE ALL ON FUNCTION public.open_mentoring_chat(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_mentoring_chat(UUID) TO authenticated;

-- 2C. Send a chat message + update thread summary + notify recipient
DROP FUNCTION IF EXISTS public.send_chat_message(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.send_chat_message(_thread_id UUID, _body TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean TEXT := trim(COALESCE(_body, ''));
  v_thread RECORD;
  v_sender_role TEXT := 'user';
  v_recipient_id UUID;
  v_sender_name TEXT;
  v_msg RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF char_length(v_clean) < 1 OR char_length(v_clean) > 2000 THEN
    RAISE EXCEPTION 'Message must be between 1 and 2000 characters.';
  END IF;

  SELECT * INTO v_thread FROM public.chat_threads WHERE id = _thread_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation not found.';
  END IF;

  IF v_uid <> v_thread.user_id
     AND v_uid <> v_thread.counterpart_user_id
     AND NOT (v_thread.thread_type = 'mentoring' AND public.is_admin(v_uid))
  THEN
    RAISE EXCEPTION 'Unauthorized to send messages in this conversation.';
  END IF;

  IF public.is_admin(v_uid) THEN
    v_sender_role := CASE WHEN v_thread.thread_type = 'mentoring' THEN 'mentor' ELSE 'admin' END;
  ELSIF v_thread.thread_type = 'recruitment' AND v_uid = v_thread.counterpart_user_id THEN
    v_sender_role := 'company';
  ELSIF v_thread.thread_type = 'mentoring' AND v_uid = v_thread.counterpart_user_id AND v_uid <> v_thread.user_id THEN
    v_sender_role := 'mentor';
  ELSE
    v_sender_role := 'user';
  END IF;

  INSERT INTO public.chat_messages (thread_id, sender_id, sender_role, body)
  VALUES (_thread_id, v_uid, v_sender_role, v_clean)
  RETURNING * INTO v_msg;

  UPDATE public.chat_threads
  SET last_message_preview = left(v_clean, 140),
      last_message_at = v_msg.created_at
  WHERE id = _thread_id;

  -- Determine recipient for notification
  IF v_uid = v_thread.user_id THEN
    v_recipient_id := v_thread.counterpart_user_id;
  ELSE
    v_recipient_id := v_thread.user_id;
  END IF;

  IF v_recipient_id IS NOT NULL AND v_recipient_id <> v_uid THEN
    SELECT COALESCE(full_name, 'Pengguna') INTO v_sender_name FROM public.profiles WHERE id = v_uid;
    INSERT INTO public.notifications (
      user_id,
      title_id,
      title_en,
      message_id,
      message_en,
      notification_type
    )
    VALUES (
      v_recipient_id,
      CASE WHEN v_thread.thread_type = 'recruitment' THEN 'Pesan Rekrutmen Baru' ELSE 'Pesan Mentoring Baru' END,
      CASE WHEN v_thread.thread_type = 'recruitment' THEN 'New Recruitment Message' ELSE 'New Mentoring Message' END,
      v_sender_name || ': "' || left(v_clean, 90) || '"',
      v_sender_name || ': "' || left(v_clean, 90) || '"',
      'chat'
    );
  END IF;

  RETURN jsonb_build_object(
    'id', v_msg.id,
    'thread_id', v_msg.thread_id,
    'sender_id', v_msg.sender_id,
    'sender_role', v_msg.sender_role,
    'body', v_msg.body,
    'is_read', v_msg.is_read,
    'read_at', v_msg.read_at,
    'created_at', v_msg.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.send_chat_message(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_chat_message(UUID, TEXT) TO authenticated;

-- 2D. Mark all incoming messages in a thread as read
DROP FUNCTION IF EXISTS public.mark_chat_thread_read(UUID);
CREATE OR REPLACE FUNCTION public.mark_chat_thread_read(_thread_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_thread RECORD;
  v_updated INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_thread FROM public.chat_threads WHERE id = _thread_id;
  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF v_uid <> v_thread.user_id
     AND v_uid <> v_thread.counterpart_user_id
     AND NOT (v_thread.thread_type = 'mentoring' AND public.is_admin(v_uid))
  THEN
    RAISE EXCEPTION 'Unauthorized.';
  END IF;

  UPDATE public.chat_messages
  SET is_read = TRUE, read_at = NOW()
  WHERE thread_id = _thread_id
    AND sender_id <> v_uid
    AND is_read = FALSE;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_chat_thread_read(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_chat_thread_read(UUID) TO authenticated;

-- 2E. List all chat threads for current user (with counterpart metadata & unread counts)
DROP FUNCTION IF EXISTS public.list_my_chat_threads();
CREATE OR REPLACE FUNCTION public.list_my_chat_threads()
RETURNS TABLE (
  id UUID,
  thread_type TEXT,
  application_id UUID,
  company_id UUID,
  mentor_id UUID,
  user_id UUID,
  counterpart_user_id UUID,
  subject TEXT,
  last_message_preview TEXT,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  counterpart_name TEXT,
  counterpart_subtitle TEXT,
  counterpart_avatar_url TEXT,
  application_status TEXT,
  unread_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_admin BOOLEAN := public.is_admin(v_uid);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  RETURN QUERY
  SELECT
    t.id,
    t.thread_type,
    t.application_id,
    t.company_id,
    t.mentor_id,
    t.user_id,
    t.counterpart_user_id,
    t.subject,
    t.last_message_preview,
    t.last_message_at,
    t.created_at,
    CASE
      WHEN t.thread_type = 'recruitment' AND v_uid = t.user_id THEN COALESCE(c.company_name, 'Perusahaan')
      WHEN t.thread_type = 'recruitment' THEN COALESCE(up.full_name, 'Kandidat')
      WHEN t.thread_type = 'mentoring' AND v_uid = t.user_id THEN COALESCE(m.full_name, 'Mentor')
      ELSE COALESCE(up.full_name, 'Pengguna')
    END AS counterpart_name,
    CASE
      WHEN t.thread_type = 'recruitment' AND v_uid = t.user_id THEN COALESCE(j.title, 'Lowongan')
      WHEN t.thread_type = 'recruitment' THEN COALESCE(j.title, 'Pelamar')
      WHEN t.thread_type = 'mentoring' AND v_uid = t.user_id THEN TRIM(COALESCE(m.title, '') || CASE WHEN COALESCE(m.company, '') <> '' THEN ' · ' || m.company ELSE '' END)
      ELSE 'Mentee · ' || COALESCE(m.full_name, 'Mentoring')
    END AS counterpart_subtitle,
    CASE
      WHEN t.thread_type = 'recruitment' AND v_uid = t.user_id THEN c.logo_url
      WHEN t.thread_type = 'recruitment' THEN up.avatar_url
      WHEN t.thread_type = 'mentoring' AND v_uid = t.user_id THEN NULL
      ELSE up.avatar_url
    END AS counterpart_avatar_url,
    a.status AS application_status,
    (
      SELECT COUNT(*)
      FROM public.chat_messages cm
      WHERE cm.thread_id = t.id
        AND cm.sender_id <> v_uid
        AND cm.is_read = FALSE
    ) AS unread_count
  FROM public.chat_threads t
  LEFT JOIN public.profiles up ON up.id = t.user_id
  LEFT JOIN public.companies c ON c.id = t.company_id
  LEFT JOIN public.job_applications a ON a.id = t.application_id
  LEFT JOIN public.job_listings j ON j.id = a.job_id
  LEFT JOIN public.mentors m ON m.id = t.mentor_id
  WHERE t.user_id = v_uid
     OR t.counterpart_user_id = v_uid
     OR (v_is_admin AND t.thread_type = 'mentoring')
  ORDER BY t.last_message_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_my_chat_threads() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_chat_threads() TO authenticated;

-- 2F. Enable Supabase Realtime on chat_messages and chat_threads safely
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'chat_messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'chat_threads'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_threads;
    END IF;
  END IF;
END $$;
