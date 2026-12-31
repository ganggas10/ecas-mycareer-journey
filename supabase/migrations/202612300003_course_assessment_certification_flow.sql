-- ============================================================================
-- MyCareer Journey — Migration 202612300003:
-- Pusat Belajar -> Asesmen Materi -> Sertifikat & Pemisahan Asesmen Dasar
--
-- Rules enforced at BOTH database and application layers:
-- 1. assessments.assessment_type IN ('basic', 'course')
--    - 'basic': open anytime for profile/career mapping; NEVER issues certificates.
--    - 'course': linked to courses(id) with passing_score (default 75); requires
--      completed course enrollment BEFORE attempting; issues 1 certificate per
--      (user_id, course_id) ONLY when course is completed, all required questions
--      answered, and total_score >= passing_score.
-- 2. Strict RLS preserved per account; SECURITY DEFINER RPCs validate ownership.
-- ============================================================================

-- 1. Extend public.assessments
ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS assessment_type TEXT NOT NULL DEFAULT 'basic'
    CHECK (assessment_type IN ('basic', 'course')),
  ADD COLUMN IF NOT EXISTS course_id UUID NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS passing_score INTEGER NOT NULL DEFAULT 75
    CHECK (passing_score BETWEEN 1 AND 100);

-- Ensure existing assessments without course_id are explicitly 'basic'
UPDATE public.assessments
SET assessment_type = 'basic'
WHERE course_id IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'assessments_type_course_consistency_check'
  ) THEN
    ALTER TABLE public.assessments
      ADD CONSTRAINT assessments_type_course_consistency_check
      CHECK (
        (assessment_type = 'basic' AND course_id IS NULL)
        OR (assessment_type = 'course' AND course_id IS NOT NULL)
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_assessments_course_id_unique
  ON public.assessments(course_id)
  WHERE assessment_type = 'course' AND course_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_assessments_type_published
  ON public.assessments(assessment_type, is_published);

-- 2. Ensure enrollments explicitly tracks is_completed & video_completed_at
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS video_completed_at TIMESTAMPTZ NULL;

UPDATE public.enrollments
SET is_completed = TRUE,
    video_completed_at = COALESCE(video_completed_at, completed_at, NOW())
WHERE status = 'completed' OR progress_percentage >= 100;

CREATE OR REPLACE FUNCTION public.sync_enrollment_completion_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' OR COALESCE(NEW.progress_percentage, 0) >= 100 THEN
    NEW.is_completed := TRUE;
    NEW.status := 'completed';
    NEW.completed_at := COALESCE(NEW.completed_at, NOW());
    NEW.video_completed_at := COALESCE(NEW.video_completed_at, NEW.completed_at, NOW());
  ELSE
    NEW.is_completed := FALSE;
    NEW.video_completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_enrollment_completion ON public.enrollments;
CREATE TRIGGER trg_sync_enrollment_completion
  BEFORE INSERT OR UPDATE ON public.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_enrollment_completion_flags();

-- 3. Track pass/fail status on assessment_attempts
ALTER TABLE public.assessment_attempts
  ADD COLUMN IF NOT EXISTS is_passed BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. Database-level GATING trigger: block starting a 'course' assessment
--    if the user has NOT completed the linked course in Pusat Belajar!
CREATE OR REPLACE FUNCTION public.enforce_course_assessment_prerequisite()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_asm RECORD;
  v_done BOOLEAN := FALSE;
BEGIN
  SELECT assessment_type, course_id
  INTO v_asm
  FROM public.assessments
  WHERE id = NEW.assessment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment not found.';
  END IF;

  IF v_asm.assessment_type = 'course' THEN
    IF v_asm.course_id IS NULL THEN
      RAISE EXCEPTION 'COURSE_ASSESSMENT_UNLINKED: Asesmen materi tidak terhubung ke kursus.';
    END IF;

    SELECT EXISTS (
      SELECT 1
      FROM public.enrollments e
      WHERE e.user_id = NEW.user_id
        AND e.course_id = v_asm.course_id
        AND (e.is_completed = TRUE OR e.status = 'completed' OR e.progress_percentage >= 100)
    ) INTO v_done;

    IF NOT v_done THEN
      RAISE EXCEPTION 'COURSE_NOT_COMPLETED: Selesaikan materi/video di Pusat Belajar terlebih dahulu sebelum mengerjakan asesmen materi ini.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_course_assessment_prereq ON public.assessment_attempts;
CREATE TRIGGER trg_enforce_course_assessment_prereq
  BEFORE INSERT ON public.assessment_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_course_assessment_prerequisite();

-- 5. Ensure 1 certificate per (user_id, course_id) on public.certificates
CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_user_course_unique
  ON public.certificates(user_id, course_id)
  WHERE course_id IS NOT NULL;

-- 6. Strict server-side Certificate Issuance RPC for Course Assessments ONLY
DROP FUNCTION IF EXISTS public.issue_course_assessment_certificate(UUID);
CREATE OR REPLACE FUNCTION public.issue_course_assessment_certificate(_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_att RECORD;
  v_asm RECORD;
  v_course RECORD;
  v_course_done BOOLEAN := FALSE;
  v_required_count INTEGER := 0;
  v_answered_count INTEGER := 0;
  v_existing RECORD;
  v_cert RECORD;
  v_cert_num TEXT;
  v_verify_code TEXT;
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

  SELECT id, title_id, title_en, category, assessment_type, course_id, passing_score
  INTO v_asm
  FROM public.assessments
  WHERE id = v_att.assessment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment not found.';
  END IF;

  -- Rule 1: Basic assessments NEVER issue certificates
  IF v_asm.assessment_type <> 'course' OR v_asm.course_id IS NULL THEN
    RAISE EXCEPTION 'BASIC_ASSESSMENT_NO_CERTIFICATE: Asesmen Dasar digunakan untuk pemetaan profil dan tidak menerbitkan sertifikat.';
  END IF;

  -- Rule 2: Attempt must be completed
  IF v_att.status <> 'completed' THEN
    RAISE EXCEPTION 'ASSESSMENT_NOT_COMPLETED: Selesaikan seluruh soal asesmen terlebih dahulu.';
  END IF;

  -- Rule 3: Linked course in Pusat Belajar must be completed
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.user_id = v_uid
      AND e.course_id = v_asm.course_id
      AND (e.is_completed = TRUE OR e.status = 'completed' OR e.progress_percentage >= 100)
  ) INTO v_course_done;

  IF NOT v_course_done THEN
    RAISE EXCEPTION 'COURSE_NOT_COMPLETED: Anda wajib menyelesaikan seluruh materi/video kursus di Pusat Belajar sebelum memperoleh sertifikat.';
  END IF;

  -- Rule 4: All required questions must have answers
  SELECT COUNT(*)::INTEGER INTO v_required_count
  FROM public.assessment_questions
  WHERE assessment_id = v_asm.id AND is_required = TRUE;

  SELECT COUNT(DISTINCT ans.question_id)::INTEGER INTO v_answered_count
  FROM public.assessment_answers ans
  JOIN public.assessment_questions q ON q.id = ans.question_id
  WHERE ans.attempt_id = v_att.id
    AND q.assessment_id = v_asm.id
    AND q.is_required = TRUE
    AND ans.selected_option_id IS NOT NULL;

  IF v_required_count > 0 AND v_answered_count < v_required_count THEN
    RAISE EXCEPTION 'INCOMPLETE_ANSWERS: Seluruh pertanyaan wajib harus dijawab untuk menerbitkan sertifikat.';
  END IF;

  -- Rule 5: Must meet or exceed passing_score
  IF v_att.total_score < v_asm.passing_score THEN
    UPDATE public.assessment_attempts SET is_passed = FALSE WHERE id = v_att.id;
    RAISE EXCEPTION 'SCORE_BELOW_PASSING_GRADE: Nilai Anda (%s%%) belum memenuhi batas kelulusan minimum (%s%%).', ROUND(v_att.total_score), v_asm.passing_score;
  END IF;

  -- Mark attempt passed
  UPDATE public.assessment_attempts SET is_passed = TRUE WHERE id = v_att.id;

  SELECT id, title_id, title_en INTO v_course FROM public.courses WHERE id = v_asm.course_id;

  -- Idempotent per (user_id, course_id): 1 certificate per course per user
  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_uid AND course_id = v_asm.course_id
  LIMIT 1;

  IF FOUND THEN
    IF v_att.total_score >= COALESCE(v_existing.score_percentage, 0) THEN
      UPDATE public.certificates
      SET assessment_id = v_asm.id,
          attempt_id = v_att.id,
          source_type = 'course',
          score_percentage = v_att.total_score,
          status = 'active',
          revoked_reason = NULL,
          revoked_at = NULL
      WHERE id = v_existing.id
      RETURNING * INTO v_existing;
    END IF;

    RETURN jsonb_build_object(
      'id', v_existing.id,
      'user_id', v_existing.user_id,
      'course_id', v_existing.course_id,
      'assessment_id', v_existing.assessment_id,
      'attempt_id', v_existing.attempt_id,
      'source_type', v_existing.source_type,
      'score_percentage', v_existing.score_percentage,
      'certificate_number', v_existing.certificate_number,
      'verification_code', v_existing.verification_code,
      'issued_at', v_existing.issued_at,
      'status', v_existing.status,
      'issued_by', v_existing.issued_by,
      'title_id', COALESCE(v_course.title_id, v_asm.title_id),
      'title_en', COALESCE(v_course.title_en, v_asm.title_en),
      'already_existed', TRUE
    );
  END IF;

  v_cert_num := 'MCJ-CERT-' || to_char(NOW(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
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
    v_asm.course_id,
    v_asm.id,
    v_att.id,
    'course',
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
    'Selamat! Sertifikat Kelulusan Terbit',
    'Congratulations! Course Certificate Issued',
    'Anda lulus Asesmen Materi "' || COALESCE(v_course.title_id, v_asm.title_id) || '" dengan skor ' || ROUND(v_att.total_score) || '%. Sertifikat ' || v_cert.certificate_number || ' siap diunduh.',
    'You passed the Course Assessment "' || COALESCE(v_course.title_en, v_asm.title_en) || '" with a score of ' || ROUND(v_att.total_score) || '%. Certificate ' || v_cert.certificate_number || ' is ready.',
    'certificate'
  );

  RETURN jsonb_build_object(
    'id', v_cert.id,
    'user_id', v_cert.user_id,
    'course_id', v_cert.course_id,
    'assessment_id', v_cert.assessment_id,
    'attempt_id', v_cert.attempt_id,
    'source_type', v_cert.source_type,
    'score_percentage', v_cert.score_percentage,
    'certificate_number', v_cert.certificate_number,
    'verification_code', v_cert.verification_code,
    'issued_at', v_cert.issued_at,
    'status', v_cert.status,
    'issued_by', v_cert.issued_by,
    'title_id', COALESCE(v_course.title_id, v_asm.title_id),
    'title_en', COALESCE(v_course.title_en, v_asm.title_en),
    'already_existed', FALSE
  );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_course_assessment_certificate(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_course_assessment_certificate(UUID) TO authenticated;

-- Align legacy claim_assessment_certificate to enforce the exact same strict course-only rules
CREATE OR REPLACE FUNCTION public.claim_assessment_certificate(_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.issue_course_assessment_certificate(_attempt_id);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_assessment_certificate(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_assessment_certificate(UUID) TO authenticated;

-- Lock down claim_course_certificate so watching videos alone without passing the course assessment cannot bypass certification rules
CREATE OR REPLACE FUNCTION public.claim_course_certificate(_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_passing_attempt_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT att.id INTO v_passing_attempt_id
  FROM public.assessment_attempts att
  JOIN public.assessments asm ON asm.id = att.assessment_id
  WHERE att.user_id = v_uid
    AND asm.assessment_type = 'course'
    AND asm.course_id = _course_id
    AND att.status = 'completed'
    AND att.total_score >= asm.passing_score
  ORDER BY att.total_score DESC, att.completed_at DESC
  LIMIT 1;

  IF v_passing_attempt_id IS NULL THEN
    RAISE EXCEPTION 'COURSE_ASSESSMENT_REQUIRED: Anda harus menyelesaikan materi dan lulus Asesmen Materi dengan nilai minimum sebelum memperoleh sertifikat.';
  END IF;

  RETURN public.issue_course_assessment_certificate(v_passing_attempt_id);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_course_certificate(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_course_certificate(UUID) TO authenticated;

-- Prefer Course title on public verification & admin registry for course-linked certificates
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
    COALESCE(crs.title_id, asm.title_id, 'Sertifikat MyCareer Journey') AS title_id,
    COALESCE(crs.title_en, asm.title_en, 'MyCareer Journey Certificate') AS title_en,
    COALESCE(crs.category, asm.category, 'general') AS category,
    COALESCE(crs.difficulty, 'assessment') AS difficulty,
    CASE WHEN pp.is_public = TRUE THEN pp.public_slug ELSE NULL END AS public_portfolio_slug
  INTO v_rec
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  LEFT JOIN public.courses crs ON crs.id = c.course_id
  LEFT JOIN public.assessments asm ON asm.id = c.assessment_id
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

-- 7. Auto-seed published Course Assessments ('course') with scored evaluation questions
--    for every published course in Pusat Belajar that does not yet have one.
DO $$
DECLARE
  v_course RECORD;
  v_asm_id UUID;
  v_q1 UUID;
  v_q2 UUID;
  v_q3 UUID;
  v_q4 UUID;
  v_cat TEXT;
BEGIN
  FOR v_course IN
    SELECT c.id, c.title_id, c.title_en, c.category
    FROM public.courses c
    WHERE c.is_published = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM public.assessments a
        WHERE a.assessment_type = 'course' AND a.course_id = c.id
      )
  LOOP
    v_cat := CASE
      WHEN v_course.category IN ('technology', 'data', 'digital_literacy') THEN 'digital_literacy'
      WHEN v_course.category IN ('business', 'marketing', 'finance') THEN 'entrepreneurship'
      WHEN v_course.category IN ('design') THEN 'talent'
      ELSE 'basic_skills'
    END;

    INSERT INTO public.assessments (
      title_id,
      title_en,
      description_id,
      description_en,
      category,
      assessment_type,
      course_id,
      passing_score,
      is_published
    )
    VALUES (
      'Asesmen Materi: ' || v_course.title_id,
      'Course Assessment: ' || v_course.title_en,
      'Ujian evaluasi resmi setelah menyelesaikan seluruh materi/video "' || v_course.title_id || '". Raih skor minimal 75% untuk memperoleh Sertifikat Digital terverifikasi QR.',
      'Official evaluation exam after completing all lessons of "' || v_course.title_en || '". Score at least 75% to earn a QR-verified Digital Certificate.',
      v_cat,
      'course',
      v_course.id,
      75,
      TRUE
    )
    RETURNING id INTO v_asm_id;

    -- Question 1: Core concept mastery
    INSERT INTO public.assessment_questions (assessment_id, question_id, question_en, question_type, display_order, is_required)
    VALUES (
      v_asm_id,
      'Setelah mempelajari materi "' || v_course.title_id || '", pendekatan manakah yang paling tepat untuk menerapkan konsep inti secara efektif di proyek nyata?',
      'After completing "' || v_course.title_en || '", which approach best applies the core concepts effectively in a real project?',
      'single_choice',
      1,
      TRUE
    ) RETURNING id INTO v_q1;

    INSERT INTO public.assessment_options (question_id, option_id, option_en, score_value, category, display_order) VALUES
      (v_q1, 'Menyusun tujuan terukur, mengikuti prinsip dasar materi secara sistematis, lalu mengevaluasi hasil secara berkala.', 'Define measurable goals, apply foundational principles systematically, and review outcomes iteratively.', 100, 'mastery', 1),
      (v_q1, 'Langsung meniru hasil akhir tanpa memahami alur kerja atau kebutuhan pengguna.', 'Copy finished outputs directly without understanding the workflow or user needs.', 0, 'mastery', 2),
      (v_q1, 'Menghafal istilah teori saja tanpa pernah mempraktikkannya pada studi kasus.', 'Memorize terminology without ever practicing on real use cases.', 25, 'mastery', 3),
      (v_q1, 'Melewatkan tahap perencanaan dan langsung mengerjakan bagian yang paling sulit.', 'Skip planning entirely and jump straight into random advanced parts.', 0, 'mastery', 4);

    -- Question 2: Quality & verification workflow
    INSERT INTO public.assessment_questions (assessment_id, question_id, question_en, question_type, display_order, is_required)
    VALUES (
      v_asm_id,
      'Langkah evaluasi manakah yang wajib dilakukan sebelum menyerahkan hasil pekerjaan dari bidang "' || v_course.title_id || '" kepada tim atau klien?',
      'Which verification step should always be performed before delivering work from "' || v_course.title_en || '" to a team or client?',
      'single_choice',
      2,
      TRUE
    ) RETURNING id INTO v_q2;

    INSERT INTO public.assessment_options (question_id, option_id, option_en, score_value, category, display_order) VALUES
      (v_q2, 'Melakukan pemeriksaan ulang kesesuaian brief, kejelasan struktur, serta menguji hasil dari sudut pandang pengguna akhir.', 'Double-check alignment with the brief, structural clarity, and test the output from the end-user perspective.', 100, 'quality', 1),
      (v_q2, 'Mengirimkan draf pertama secepat mungkin tanpa pengecekan agar terlihat cepat.', 'Send the very first draft without review just to appear fast.', 0, 'quality', 2),
      (v_q2, 'Hanya memeriksa tampilan luar tanpa memvalidasi fungsi atau akurasi isi.', 'Check surface appearance only without validating accuracy or functionality.', 25, 'quality', 3),
      (v_q2, 'Menunggu klien menemukan kesalahan terlebih dahulu baru melakukan perbaikan.', 'Wait for clients to find mistakes before doing any quality check.', 0, 'quality', 4);

    -- Question 3: Problem solving & troubleshooting
    INSERT INTO public.assessment_questions (assessment_id, question_id, question_en, question_type, display_order, is_required)
    VALUES (
      v_asm_id,
      'Ketika menemukan hambatan teknis atau hasil yang tidak sesuai target saat mempraktikkan materi ini, tindakan terbaik adalah...',
      'When encountering a blocker or unexpected output while practicing this topic, the best professional response is...',
      'single_choice',
      3,
      TRUE
    ) RETURNING id INTO v_q3;

    INSERT INTO public.assessment_options (question_id, option_id, option_en, score_value, category, display_order) VALUES
      (v_q3, 'Mengidentifikasi akar masalah secara bertahap, merujuk kembali modul/dokumentasi, menguji solusi kecil, dan mencatat pembelajaran.', 'Isolate the root cause step-by-step, consult course modules/docs, test small fixes, and document the lesson.', 100, 'problem_solving', 1),
      (v_q3, 'Menghentikan seluruh pekerjaan dan mengganti topik tanpa mencari tahu penyebabnya.', 'Abandon the entire task and switch topics without investigating.', 0, 'problem_solving', 2),
      (v_q3, 'Mengubah banyak bagian sekaligus secara acak hingga berharap masalah hilang.', 'Change many parts randomly at once hoping the issue disappears.', 25, 'problem_solving', 3),
      (v_q3, 'Menyembunyikan masalah tersebut dari tim agar tidak perlu diperbaiki.', 'Hide the issue from the team to avoid fixing it.', 0, 'problem_solving', 4);

    -- Question 4: Portfolio & career application
    INSERT INTO public.assessment_questions (assessment_id, question_id, question_en, question_type, display_order, is_required)
    VALUES (
      v_asm_id,
      'Bagaimana cara terbaik mendokumentasikan keterampilan dari "' || v_course.title_id || '" agar bernilai tinggi di portofolio profesional?',
      'What is the strongest way to document skills from "' || v_course.title_en || '" inside a professional portfolio?',
      'single_choice',
      4,
      TRUE
    ) RETURNING id INTO v_q4;

    INSERT INTO public.assessment_options (question_id, option_id, option_en, score_value, category, display_order) VALUES
      (v_q4, 'Menyajikan studi kasus terstruktur berisi masalah, proses pengerjaan, hasil akhir yang terukur, serta sertifikat terverifikasi.', 'Present a structured case study detailing the problem, process, measurable outcome, and verified certificate.', 100, 'application', 1),
      (v_q4, 'Hanya menulis judul kursus di CV tanpa bukti karya atau penjelasan proses.', 'List only the course title on a resume with zero work samples or explanation.', 25, 'application', 2),
      (v_q4, 'Mengunggah file mentah tanpa deskripsi konteks maupun peran Anda.', 'Upload raw files without any context or explanation of your contribution.', 0, 'application', 3),
      (v_q4, 'Mengklaim proyek orang lain sebagai karya pribadi agar portofolio terlihat penuh.', 'Claim someone else’s project as your own to make the portfolio look full.', 0, 'application', 4);
  END LOOP;
END $$;
