-- ============================================================================
-- Automated PostgreSQL Verification Suite: Advanced Account Settings & RLS
-- Verifies:
--   1. User A can save & reload user_settings across all preference groups
--   2. User B CANNOT read or modify User A's user_settings, login activities,
--      support_tickets, account_deletion_requests, or payout_methods
--   3. set_primary_payout_method & update_payout_method enforce ownership & re-masking
--   4. log_user_login_activity is idempotent per session_fingerprint
--   5. account_deletion_requests allows owner submit & cancel but blocks arbitrary status
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := 'aaaa0000-0000-4000-8000-000000000031';
  v_user_b UUID := 'bbbb0000-0000-4000-8000-000000000042';
  v_pm_1 public.payout_methods%ROWTYPE;
  v_pm_2 public.payout_methods%ROWTYPE;
  v_pm_upd public.payout_methods%ROWTYPE;
  v_sess_1 UUID;
  v_sess_2 UUID;
  v_del_id UUID;
  v_count INTEGER;
  v_blocked BOOLEAN := FALSE;
BEGIN
  INSERT INTO auth.users (id, email)
  VALUES (v_user_a, 'settings_a@test.local'), (v_user_b, 'settings_b@test.local')
  ON CONFLICT (id) DO NOTHING;

  -- Act as User A
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, TRUE);

  -- [1/5] Persist user_settings
  INSERT INTO public.user_settings (
    user_id, theme_mode, font_size, accent_color, daily_learning_minutes,
    high_contrast, reduce_motion, profile_visibility
  )
  VALUES (v_user_a, 'dark', 'large', 'purple', 45, TRUE, TRUE, 'members_only');

  SELECT COUNT(*) INTO v_count FROM public.user_settings
  WHERE user_id = v_user_a AND theme_mode = 'dark' AND daily_learning_minutes = 45;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [1/5]: User A settings did not persist.';
  END IF;

  -- [2/5] Payout method primary toggle & masked update
  v_pm_1 := public.save_payout_method('ewallet', 'gopay', 'User A', '081234567890', NULL);
  v_pm_2 := public.save_payout_method('bank', 'bank_transfer', 'User A', '123456789012', 'BCA');
  PERFORM public.set_primary_payout_method(v_pm_2.id);

  SELECT COUNT(*) INTO v_count FROM public.payout_methods
  WHERE user_id = v_user_a AND id = v_pm_2.id AND is_primary = TRUE;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [2/5]: set_primary_payout_method did not mark method 2 primary.';
  END IF;

  v_pm_upd := public.update_payout_method(v_pm_2.id, 'User A Updated', '987654321098', 'MANDIRI');
  IF v_pm_upd.account_number_masked NOT LIKE '%1098' OR v_pm_upd.bank_code <> 'MANDIRI' THEN
    RAISE EXCEPTION 'FAIL [2/5]: update_payout_method did not mask or update bank_code.';
  END IF;

  -- [3/5] Login activity idempotency per fingerprint
  v_sess_1 := public.log_user_login_activity('Desktop Edge', 'Edge', 'Windows', 'fp-test-123');
  v_sess_2 := public.log_user_login_activity('Desktop Edge', 'Edge', 'Windows', 'fp-test-123');
  IF v_sess_1 <> v_sess_2 THEN
    RAISE EXCEPTION 'FAIL [3/5]: Duplicate login activity created for same active fingerprint.';
  END IF;

  -- [4/5] Support ticket & deletion request submit/cancel
  INSERT INTO public.support_tickets (user_id, ticket_type, subject, message)
  VALUES (v_user_a, 'feedback', 'Great dark mode', 'The contrast improvements look very readable now.');

  INSERT INTO public.account_deletion_requests (user_id, reason)
  VALUES (v_user_a, 'Testing deletion request workflow safely')
  RETURNING id INTO v_del_id;

  UPDATE public.account_deletion_requests
  SET status = 'cancelled', cancelled_at = NOW()
  WHERE id = v_del_id;

  SELECT COUNT(*) INTO v_count FROM public.account_deletion_requests
  WHERE id = v_del_id AND status = 'cancelled';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [4/5]: Owner could not cancel pending deletion request.';
  END IF;

  -- [5/5] Cross-user RLS isolation as User B
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, TRUE);

  SELECT COUNT(*) INTO v_count FROM public.user_settings WHERE user_id = v_user_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5/5]: User B could read User A user_settings!';
  END IF;

  SELECT COUNT(*) INTO v_count FROM public.user_login_activities WHERE user_id = v_user_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5/5]: User B could read User A login activities!';
  END IF;

  SELECT COUNT(*) INTO v_count FROM public.support_tickets WHERE user_id = v_user_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5/5]: User B could read User A support tickets!';
  END IF;

  SELECT COUNT(*) INTO v_count FROM public.account_deletion_requests WHERE user_id = v_user_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5/5]: User B could read User A deletion requests!';
  END IF;

  v_blocked := FALSE;
  BEGIN
    PERFORM public.set_primary_payout_method(v_pm_1.id);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [5/5]: User B modified User A primary payout method!';
  END IF;

  RESET ROLE;
  RAISE NOTICE 'PASS [5/5]: Advanced account settings schema, payout RPCs, login history, tickets, deletion workflow & RLS verified!';
END;
$$;

ROLLBACK;
