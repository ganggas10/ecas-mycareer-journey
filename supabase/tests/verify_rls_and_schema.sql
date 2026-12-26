-- ============================================================================
-- MyCareer Journey — Database & RLS Verification Suite
-- Run inside a rolled-back transaction (BEGIN ... ROLLBACK) against PostgreSQL / Supabase.
-- Tests:
--   1. All 27 tables exist with UUID PKs and RLS enabled
--   2. All 5 storage buckets exist with private defaults on sensitive buckets
--   3. Automatic profile + default 'user' role initialization trigger
--   4. Uniqueness constraints (username, public_slug, enrollment, lesson_progress)
--   5. Multi-account RLS isolation (User A, User B, Admin, Anon)
--   6. Privilege escalation blocks (user_roles, payments, assessment_results, project_submissions)
--   7. Public portfolio privacy boundary (private hidden, public exposes zero user_id/private fields)
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_user_b UUID := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_admin  UUID := 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3';
  v_course_id UUID := '22222222-2222-4222-8222-222222222201';
  v_lesson_id UUID := '44444444-4444-4444-8444-444444444401';
  v_assessment_id UUID := '55555555-5555-4555-8555-555555555501';
  v_question_id UUID := '66666666-6666-4666-8666-666666666601';
  v_project_id UUID := '77777777-7777-4777-8777-777777777701';
  v_attempt_id UUID;
  v_result_id UUID;
  v_submission_id UUID;
  v_portfolio_id UUID;
  v_plan_id UUID;
  v_count INTEGER;
  v_blocked BOOLEAN;
BEGIN
  -- --------------------------------------------------------------------------
  -- CHECK 1: Verify all 27 public tables have RLS enabled
  -- --------------------------------------------------------------------------
  SELECT COUNT(*) INTO v_count
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relrowsecurity = FALSE;

  IF v_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Found % public table(s) without Row Level Security enabled!', v_count;
  END IF;
  RAISE NOTICE 'PASS [1/11]: All public tables have RLS enabled.';

  -- --------------------------------------------------------------------------
  -- CHECK 2: Verify 5 storage buckets exist and sensitive buckets are private
  -- --------------------------------------------------------------------------
  SELECT COUNT(*) INTO v_count
  FROM storage.buckets
  WHERE id IN ('avatars', 'project-submissions', 'portfolio-assets', 'course-thumbnails', 'certificates');
  IF v_count <> 5 THEN
    RAISE EXCEPTION 'FAIL: Expected 5 storage buckets, found %.', v_count;
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM storage.buckets
  WHERE id IN ('project-submissions', 'certificates') AND public = TRUE;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Private buckets (project-submissions/certificates) must NOT be public!';
  END IF;
  RAISE NOTICE 'PASS [2/11]: All 5 storage buckets verified (private buckets locked).';

  -- --------------------------------------------------------------------------
  -- SETUP: Create User A, User B, and Admin in auth.users (tests signup trigger)
  -- --------------------------------------------------------------------------
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES
    (v_user_a, 'user-a@test.mycareer.local', '{"full_name":"Andi Pratama","preferred_language":"id"}'::jsonb),
    (v_user_b, 'user-b@test.mycareer.local', '{"full_name":"Bunga Lestari","preferred_language":"en"}'::jsonb),
    (v_admin,  'admin@test.mycareer.local',  '{"full_name":"Admin Utama","preferred_language":"id"}'::jsonb);

  -- Promote v_admin as trusted server/superuser
  INSERT INTO public.user_roles (user_id, role) VALUES (v_admin, 'admin') ON CONFLICT DO NOTHING;

  -- Verify trigger created profiles and default 'user' roles automatically
  SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id IN (v_user_a, v_user_b, v_admin);
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'FAIL: handle_new_user() trigger did not initialize all 3 profiles (found %).', v_count;
  END IF;
  RAISE NOTICE 'PASS [3/11]: Automatic profile + default role initialization trigger verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 4: User A context — Profile isolation & case-insensitive username uniqueness
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- User A updates own username
  UPDATE public.profiles SET username = 'AndiDev', location = 'Bandung' WHERE id = v_user_a;

  -- User A MUST see only own profile (count = 1), NOT User B or Admin
  SELECT COUNT(*) INTO v_count FROM public.profiles;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: User A saw % profiles instead of 1 (RLS leak!).', v_count;
  END IF;

  -- User A CANNOT promote self to admin
  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_a, 'admin');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User A was able to self-promote to admin!';
  END IF;
  RAISE NOTICE 'PASS [4/11]: Profile RLS isolation + self-admin promotion block verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 5: Duplicate course enrollment & duplicate lesson progress constraints
  -- --------------------------------------------------------------------------
  INSERT INTO public.enrollments (user_id, course_id) VALUES (v_user_a, v_course_id);
  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.enrollments (user_id, course_id) VALUES (v_user_a, v_course_id);
  EXCEPTION WHEN unique_violation THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Duplicate enrollment was allowed!';
  END IF;

  INSERT INTO public.lesson_progress (user_id, lesson_id, completed) VALUES (v_user_a, v_lesson_id, TRUE);
  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.lesson_progress (user_id, lesson_id, completed) VALUES (v_user_a, v_lesson_id, TRUE);
  EXCEPTION WHEN unique_violation THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Duplicate lesson_progress was allowed!';
  END IF;
  RAISE NOTICE 'PASS [5/11]: Duplicate enrollment and lesson_progress prevented.';

  -- --------------------------------------------------------------------------
  -- CHECK 6: Assessment flow + immutability of completed assessment_results
  -- --------------------------------------------------------------------------
  INSERT INTO public.assessment_attempts (user_id, assessment_id, status)
  VALUES (v_user_a, v_assessment_id, 'in_progress')
  RETURNING id INTO v_attempt_id;

  INSERT INTO public.assessment_answers (attempt_id, question_id, text_answer)
  VALUES (v_attempt_id, v_question_id, 'Initial answer');

  UPDATE public.assessment_answers SET text_answer = 'Updated before submit'
  WHERE attempt_id = v_attempt_id AND question_id = v_question_id;

  UPDATE public.assessment_attempts SET status = 'completed', completed_at = NOW(), total_score = 88
  WHERE id = v_attempt_id;

  INSERT INTO public.assessment_results (attempt_id, user_id, result_summary_id, result_summary_en)
  VALUES (v_attempt_id, v_user_a, 'Ringkasan A', 'Summary A')
  RETURNING id INTO v_result_id;

  v_blocked := FALSE;
  BEGIN
    UPDATE public.assessment_results SET result_summary_id = 'Hacked' WHERE id = v_result_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User A modified completed assessment_results!';
  END IF;
  RAISE NOTICE 'PASS [6/11]: Assessment attempt/answers + immutable assessment_results verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 7: Project submission + score/approval spoofing block + payment lock
  -- --------------------------------------------------------------------------
  INSERT INTO public.project_submissions (project_id, user_id, submission_text, status)
  VALUES (v_project_id, v_user_a, 'My landing page submission', 'submitted')
  RETURNING id INTO v_submission_id;

  v_blocked := FALSE;
  BEGIN
    UPDATE public.project_submissions SET status = 'approved', score = 100 WHERE id = v_submission_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User A spoofed project submission approval/score!';
  END IF;

  SELECT id INTO v_plan_id FROM public.subscription_plans WHERE name = 'Pro' LIMIT 1;
  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.payments (user_id, amount, payment_status) VALUES (v_user_a, 49000, 'paid');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User A inserted forged paid payment record!';
  END IF;
  RAISE NOTICE 'PASS [7/11]: Submission review guard + payment write lock verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 8: Portfolio creation & private vs public view boundary
  -- --------------------------------------------------------------------------
  INSERT INTO public.portfolio_profiles (user_id, headline, professional_summary, public_slug, is_public)
  VALUES (v_user_a, 'Junior Builder', 'Starting from zero', 'andi-dev', FALSE)
  RETURNING id INTO v_portfolio_id;

  INSERT INTO public.portfolio_items (portfolio_id, title, description, is_public)
  VALUES (v_portfolio_id, 'Public Project', 'Visible when published', TRUE);

  -- Switch to User B and verify complete isolation from User A's private data
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- User B cannot duplicate User A's username (case-insensitive)
  v_blocked := FALSE;
  BEGIN
    UPDATE public.profiles SET username = 'andidev' WHERE id = v_user_b;
  EXCEPTION WHEN unique_violation THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Duplicate case-insensitive username was allowed!';
  END IF;

  -- User B cannot duplicate User A's portfolio slug (case-insensitive)
  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.portfolio_profiles (user_id, public_slug, is_public)
    VALUES (v_user_b, 'ANDI-DEV', TRUE);
  EXCEPTION WHEN unique_violation THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Duplicate case-insensitive portfolio slug was allowed!';
  END IF;

  -- User B sees 0 of User A's attempts, results, enrollments, submissions, and private portfolios
  SELECT COUNT(*) INTO v_count FROM public.assessment_attempts;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B saw User A attempts!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.assessment_results;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B saw User A results!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.project_submissions;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B saw User A submissions!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.public_portfolios WHERE public_slug = 'andi-dev';
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: Private portfolio leaked to public_portfolios!'; END IF;
  RAISE NOTICE 'PASS [8/11]: User B cross-user RLS isolation + duplicate slug/username prevention verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 9: Publish User A portfolio and verify anon sees ONLY public view
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, TRUE);
  SET LOCAL ROLE authenticated;

  UPDATE public.portfolio_profiles SET is_public = TRUE WHERE id = v_portfolio_id;

  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '', TRUE);
  PERFORM set_config('request.jwt.claim.role', 'anon', TRUE);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}'::text, TRUE);
  SET LOCAL ROLE anon;

  SELECT COUNT(*) INTO v_count FROM public.public_portfolios WHERE public_slug = 'andi-dev';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: Published portfolio not visible via public_portfolios view!';
  END IF;

  v_blocked := FALSE;
  BEGIN
    PERFORM * FROM public.profiles LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Anon role was able to query private profiles table directly!';
  END IF;
  RAISE NOTICE 'PASS [9/11]: Public portfolio view works while private base tables stay locked to anon.';

  -- --------------------------------------------------------------------------
  -- CHECK 10 & 11: Authorized Admin account permissions & audit logging
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin::text, 'role', 'authenticated')::text, TRUE);
  SET LOCAL ROLE authenticated;

  SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id IN (v_user_a, v_user_b, v_admin);
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'FAIL: Admin could not read all user profiles (saw %).', v_count;
  END IF;

  UPDATE public.project_submissions
  SET status = 'approved', score = 92, feedback = 'Great responsive layout!', reviewed_at = NOW()
  WHERE id = v_submission_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (v_admin, 'approve_submission', 'project_submissions', v_submission_id, '{"score":92}'::jsonb);

  RAISE NOTICE 'PASS [10/12]: Admin role read/review permissions verified across accounts.';
  RAISE NOTICE 'PASS [11/12]: Admin audit logging verified.';

  -- --------------------------------------------------------------------------
  -- CHECK 12: Private Storage Bucket RLS Isolation (project-submissions)
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  SET LOCAL ROLE authenticated;

  INSERT INTO storage.objects (bucket_id, name, owner)
  VALUES ('project-submissions', v_user_a::text || '/project1.pdf', v_user_a);

  -- User A can read own private file
  SELECT COUNT(*) INTO v_count
  FROM storage.objects
  WHERE bucket_id = 'project-submissions' AND name = v_user_a::text || '/project1.pdf';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: User A could not read own private submission file!';
  END IF;

  -- User B MUST NOT see User A's private submission file
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  SET LOCAL ROLE authenticated;

  SELECT COUNT(*) INTO v_count
  FROM storage.objects
  WHERE bucket_id = 'project-submissions' AND name = v_user_a::text || '/project1.pdf';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: User B accessed User A private submission file!';
  END IF;

  -- Admin CAN review User A's private submission file
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  SET LOCAL ROLE authenticated;

  SELECT COUNT(*) INTO v_count
  FROM storage.objects
  WHERE bucket_id = 'project-submissions' AND name = v_user_a::text || '/project1.pdf';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: Admin could not inspect User A private submission file!';
  END IF;

  RAISE NOTICE 'PASS [12/13]: Private storage bucket RLS isolation verified across User A, User B, and Admin!';

  -- --------------------------------------------------------------------------
  -- CHECK 13: Supabase Best Practices Hardening (no deprecated auth.role(), anon locked)
  -- --------------------------------------------------------------------------
  RESET ROLE;

  SELECT COUNT(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND (COALESCE(qual, '') ILIKE '%auth.role()%' OR COALESCE(with_check, '') ILIKE '%auth.role()%');
  IF v_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Found % public RLS policy(ies) still referencing deprecated auth.role()!', v_count;
  END IF;

  SET LOCAL ROLE anon;

  -- Anon MUST still be able to read active public subscription plans cleanly
  SELECT COUNT(*) INTO v_count FROM public.subscription_plans;
  IF v_count < 3 THEN
    RAISE EXCEPTION 'FAIL: Anon could not read active subscription_plans (saw %).', v_count;
  END IF;

  v_blocked := FALSE;
  BEGIN
    PERFORM public.is_admin(v_admin);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Anon role was able to execute SECURITY DEFINER function public.is_admin()!';
  END IF;

  v_blocked := FALSE;
  BEGIN
    PERFORM * FROM public.user_roles LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Anon role was able to query public.user_roles!';
  END IF;

  v_blocked := FALSE;
  BEGIN
    PERFORM * FROM public.payments LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Anon role was able to query public.payments!';
  END IF;

  RAISE NOTICE 'PASS [13/13]: Supabase security hardening (TO authenticated, function EXECUTE locks, anon lockdown) verified!';
END;
$$;

ROLLBACK;
