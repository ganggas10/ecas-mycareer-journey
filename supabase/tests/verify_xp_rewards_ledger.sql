-- ============================================================================
-- MyCareer Journey — Automated 15-Scenario XP Rewards & Withdrawal Ledger Test Suite
-- Runs inside a clean rolled-back transaction (BEGIN ... ROLLBACK).
-- Verifies ALL 15 Acceptance Criteria from Section 14 using User A, User B, Admin, Anon.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := '1111aaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_user_b UUID := '2222bbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_admin  UUID := '3333cccc-cccc-4ccc-8ccc-ccccccccccc3';
  v_project_id UUID := '77777777-7777-4777-8777-777777777701';
  v_submission_id UUID;
  v_method_id UUID;
  v_wd1_id UUID;
  v_wd2_id UUID;
  v_res JSONB;
  v_blocked BOOLEAN;
  v_count INTEGER;
  v_old_rate_snap NUMERIC(14,2);
  v_avail_bal NUMERIC(14,2);
  v_res_bal NUMERIC(14,2);
  v_withdrawn NUMERIC(14,2);
  v_tx_id UUID;
BEGIN
  -- Setup 3 accounts (User A, User B, Admin)
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES
    (v_user_a, 'xp-user-a@test.local', '{"full_name":"Andi XP","preferred_language":"id"}'::jsonb),
    (v_user_b, 'xp-user-b@test.local', '{"full_name":"Bunga XP","preferred_language":"en"}'::jsonb),
    (v_admin,  'xp-admin@test.local',  '{"full_name":"Admin XP","preferred_language":"id"}'::jsonb);

  INSERT INTO public.user_roles (user_id, role) VALUES (v_admin, 'admin') ON CONFLICT DO NOTHING;

  -- Complete User A profile + interest so profile_complete is genuinely verified
  UPDATE public.profiles
  SET full_name = 'Andi XP', education_level = 'S1', occupation = 'Student',
      location = 'Yogyakarta', career_goal = 'Frontend Developer', onboarding_completed = TRUE
  WHERE id = v_user_a;
  INSERT INTO public.user_interests (user_id, interest_name) VALUES (v_user_a, 'technology');

  -- --------------------------------------------------------------------------
  -- TEST 1 & TEST 2: User completes verified activity -> earns XP; one-time duplicate blocked
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);
  SET LOCAL ROLE authenticated;

  v_res := public.claim_verified_activity_xp('profile_complete', NULL);
  IF (v_res ->> 'awarded')::boolean IS NOT TRUE OR (v_res ->> 'xp_amount')::int <> 100 THEN
    RAISE EXCEPTION 'FAIL [TEST 1]: Expected 100 XP awarded for profile_complete, got %', v_res;
  END IF;

  v_res := public.claim_verified_activity_xp('profile_complete', NULL);
  IF (v_res ->> 'duplicate')::boolean IS NOT TRUE OR (v_res ->> 'xp_amount')::int <> 0 THEN
    RAISE EXCEPTION 'FAIL [TEST 2]: Duplicate one-time XP award was not blocked: %', v_res;
  END IF;
  RAISE NOTICE 'PASS [1 & 2/15]: Verified XP award & one-time idempotency verified.';

  -- --------------------------------------------------------------------------
  -- TEST 3: XP only granted AFTER activity is verified/approved in DB
  -- --------------------------------------------------------------------------
  INSERT INTO public.project_submissions (project_id, user_id, submission_text, status)
  VALUES (v_project_id, v_user_a, 'Responsive UMKM website project submission', 'submitted')
  RETURNING id INTO v_submission_id;

  v_blocked := FALSE;
  BEGIN
    PERFORM public.claim_verified_activity_xp('project_approved', v_submission_id::text);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 3]: Unapproved project submission granted XP!';
  END IF;

  -- Admin approves submission -> now claiming project_approved MUST succeed with 200 XP
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;
  UPDATE public.project_submissions SET status = 'approved', score = 95, reviewed_at = NOW() WHERE id = v_submission_id;

  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  SET LOCAL ROLE authenticated;
  v_res := public.claim_verified_activity_xp('project_approved', v_submission_id::text);
  IF (v_res ->> 'awarded')::boolean IS NOT TRUE OR (v_res ->> 'xp_amount')::int <> 200 THEN
    RAISE EXCEPTION 'FAIL [TEST 3]: Approved project did not award 200 XP: %', v_res;
  END IF;
  RAISE NOTICE 'PASS [3/15]: Verification-gated XP approval verified.';

  -- --------------------------------------------------------------------------
  -- TEST 4: User CANNOT manipulate XP balance or insert xp_transactions from browser
  -- --------------------------------------------------------------------------
  v_blocked := FALSE;
  BEGIN
    UPDATE public.user_xp_balances SET available_xp = 999999 WHERE user_id = v_user_a;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 4]: User A directly inflated user_xp_balances!';
  END IF;

  v_blocked := FALSE;
  BEGIN
    INSERT INTO public.xp_transactions (user_id, activity_code, transaction_type, xp_amount, idempotency_key)
    VALUES (v_user_a, 'profile_complete', 'earn', 50000, 'hack-tx');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 4]: User A forged xp_transactions row!';
  END IF;
  RAISE NOTICE 'PASS [4/15]: Frontend XP manipulation blocked.';

  -- Admin grants 6,000 bonus XP (verified & logged) so User A has 6,300 XP for exchange tests
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;
  PERFORM public.admin_adjust_xp(v_user_a, 6000, 'QA test bonus XP for exchange verification');

  -- --------------------------------------------------------------------------
  -- TEST 5, 6, 7 & 15: Exchange XP -> Rupiah, historical rate snapshot, over-exchange block, precision
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- TEST 7: Cannot exchange more than available_xp (6,300)
  v_blocked := FALSE;
  BEGIN
    PERFORM public.exchange_xp_to_rupiah(10000, 'idem-over-xp');
  EXCEPTION WHEN invalid_parameter_value THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 7]: User A exchanged more XP than available!';
  END IF;

  -- TEST 5 & 15: Exchange 5,000 XP @ 1,000 XP = Rp 10,000.00 -> exact Rp 50,000.00
  v_res := public.exchange_xp_to_rupiah(5000, 'idem-exch-1');
  v_tx_id := (v_res ->> 'transaction_id')::uuid;
  IF (v_res ->> 'rupiah_amount')::numeric(14,2) <> 50000.00 OR (v_res ->> 'available_xp')::int <> 1300 THEN
    RAISE EXCEPTION 'FAIL [TEST 5/15]: Unexpected exchange result: %', v_res;
  END IF;

  -- TEST 6: Admin changes exchange rate to 1,000 XP = Rp 20,000 -> old transaction MUST keep Rp 10,000 snapshot
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;
  UPDATE public.reward_exchange_rates SET is_active = FALSE, effective_until = NOW() WHERE is_active = TRUE;
  INSERT INTO public.reward_exchange_rates (xp_amount, rupiah_amount, effective_from, is_active)
  VALUES (1000, 20000.00, NOW(), TRUE);

  SELECT rate_rupiah_snapshot INTO v_old_rate_snap FROM public.reward_transactions WHERE id = v_tx_id;
  IF v_old_rate_snap <> 10000.00 THEN
    RAISE EXCEPTION 'FAIL [TEST 6]: Historical transaction rate snapshot mutated to %!', v_old_rate_snap;
  END IF;
  RAISE NOTICE 'PASS [5, 6, 7, 15/15]: Atomic XP exchange, immutable historical rate snapshot, over-exchange block & NUMERIC precision verified.';

  -- --------------------------------------------------------------------------
  -- TEST 8, 9 & 10: Payout method, over-withdrawal block, reserve double-spend block, rejection reversal
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  SET LOCAL ROLE authenticated;

  SELECT id INTO v_method_id FROM public.save_payout_method('ewallet', 'gopay', 'Andi XP', '081234567890', NULL);

  -- TEST 8: Cannot withdraw Rp 60,000 when available is Rp 50,000
  v_blocked := FALSE;
  BEGIN
    PERFORM public.request_reward_withdrawal(v_method_id, 60000.00, 'idem-wd-over');
  EXCEPTION WHEN invalid_parameter_value THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 8]: Allowed withdrawal exceeding available balance!';
  END IF;

  -- Request withdrawal #1 of Rp 30,000 (fee Rp 2,500 -> net Rp 27,500; available becomes Rp 20,000, reserved Rp 30,000)
  v_res := public.request_reward_withdrawal(v_method_id, 30000.00, 'idem-wd-1');
  v_wd1_id := (v_res ->> 'withdrawal_id')::uuid;
  IF (v_res ->> 'net_amount')::numeric(14,2) <> 27500.00
     OR (v_res ->> 'available_balance')::numeric(14,2) <> 20000.00
     OR (v_res ->> 'reserved_balance')::numeric(14,2) <> 30000.00 THEN
    RAISE EXCEPTION 'FAIL [TEST 9/15]: Incorrect reservation math: %', v_res;
  END IF;

  -- TEST 9: Cannot spend reserved Rp 30,000 again (trying Rp 25,000 when only Rp 20,000 available MUST fail!)
  v_blocked := FALSE;
  BEGIN
    PERFORM public.request_reward_withdrawal(v_method_id, 25000.00, 'idem-wd-double');
  EXCEPTION WHEN invalid_parameter_value THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 9]: Reserved balance was double-spent!';
  END IF;

  -- TEST 12: User A CANNOT directly change withdrawal status to 'paid'
  v_blocked := FALSE;
  BEGIN
    UPDATE public.withdrawal_requests SET status = 'paid' WHERE id = v_wd1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [TEST 12]: User A directly modified withdrawal payment status!';
  END IF;

  -- TEST 10: Admin rejects withdrawal #1 -> reserved Rp 30,000 returns to Rp 50,000 via reversal ledger row
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  PERFORM public.admin_process_withdrawal(v_wd1_id, 'rejected', NULL, 'Nama pemilik e-wallet belum sesuai');
  SELECT available_balance, reserved_balance INTO v_avail_bal, v_res_bal
  FROM public.reward_wallets WHERE user_id = v_user_a;

  IF v_avail_bal <> 50000.00 OR v_res_bal <> 0.00 THEN
    RAISE EXCEPTION 'FAIL [TEST 10]: Rejected withdrawal did not restore balance (avail=%, res=%)', v_avail_bal, v_res_bal;
  END IF;

  SELECT COUNT(*) INTO v_count FROM public.reward_transactions
  WHERE user_id = v_user_a AND transaction_type = 'withdrawal_reversal' AND reference_id = v_wd1_id::text;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [TEST 10]: Missing reversal ledger entry!';
  END IF;
  RAISE NOTICE 'PASS [8, 9, 10, 12/15]: Withdrawal bounds, reserve lock, status lock & rejection reversal verified.';

  -- --------------------------------------------------------------------------
  -- TEST 11: User B CANNOT read User A's financial records (RLS Isolation)
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, TRUE);
  SET LOCAL ROLE authenticated;

  SELECT COUNT(*) INTO v_count FROM public.reward_wallets WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [TEST 11]: User B read User A wallet!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.payout_methods WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [TEST 11]: User B read User A payout methods!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.withdrawal_requests WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [TEST 11]: User B read User A withdrawal requests!'; END IF;

  SELECT COUNT(*) INTO v_count FROM public.xp_transactions WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [TEST 11]: User B read User A XP transactions!'; END IF;
  RAISE NOTICE 'PASS [11/15]: Cross-user financial RLS isolation verified.';

  -- --------------------------------------------------------------------------
  -- TEST 13 & TEST 14: Webhook idempotency (no double payment) + Admin audit log check
  -- --------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  SET LOCAL ROLE authenticated;

  v_res := public.request_reward_withdrawal(v_method_id, 30000.00, 'idem-wd-2');
  v_wd2_id := (v_res ->> 'withdrawal_id')::uuid;

  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- First webhook marks withdrawal paid
  v_res := public.process_payout_webhook('xendit', 'evt-payout-001', v_wd2_id, 'paid', 'XND-REF-001', '{"mock":true}'::jsonb);
  IF (v_res ->> 'duplicate')::boolean IS TRUE OR (v_res ->> 'processed')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL [TEST 14]: First webhook failed: %', v_res;
  END IF;

  -- Duplicate webhook with SAME external_event_id MUST be ignored cleanly
  v_res := public.process_payout_webhook('xendit', 'evt-payout-001', v_wd2_id, 'paid', 'XND-REF-001', '{"mock":true}'::jsonb);
  IF (v_res ->> 'duplicate')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL [TEST 14]: Duplicate webhook was not blocked: %', v_res;
  END IF;

  SELECT available_balance, reserved_balance, lifetime_withdrawn
  INTO v_avail_bal, v_res_bal, v_withdrawn
  FROM public.reward_wallets WHERE user_id = v_user_a;

  IF v_avail_bal <> 20000.00 OR v_res_bal <> 0.00 OR v_withdrawn <> 30000.00 THEN
    RAISE EXCEPTION 'FAIL [TEST 14]: Wallet mismatch after duplicate webhook (avail=%, res=%, withdrawn=%)',
      v_avail_bal, v_res_bal, v_withdrawn;
  END IF;

  -- TEST 13: Confirm admin actions recorded in reward_admin_logs
  SELECT COUNT(*) INTO v_count FROM public.reward_admin_logs WHERE admin_id = v_admin;
  IF v_count < 3 THEN
    RAISE EXCEPTION 'FAIL [TEST 13]: Expected >= 3 reward_admin_logs entries, found %.', v_count;
  END IF;

  RAISE NOTICE 'PASS [13 & 14/15]: Admin audit logs & idempotent webhook reconciliation verified! ALL 15/15 TESTS PASSED!';
END;
$$;

ROLLBACK;
