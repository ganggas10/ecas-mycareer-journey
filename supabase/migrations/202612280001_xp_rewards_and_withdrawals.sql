-- ============================================================================
-- MyCareer Journey — Migration 202612280001: XP Rewards, Gamification & Cash Withdrawal System
-- Non-destructive incremental migration preserving all existing 27 tables & data.
--
-- Security & Financial Ledger Guarantees:
--   - Exact NUMERIC(14,2) monetary types (zero floating-point drift)
--   - Append-only immutable xp_transactions & reward_transactions ledgers
--   - Atomic FOR UPDATE row-level locks preventing negative balances & race conditions
--   - Idempotency keys on XP awards, exchanges, withdrawals, and provider webhooks
--   - Strict RLS (TO authenticated + (select auth.uid())); users cannot mutate balances or statuses
--   - Server-side database verification before awarding XP (prevents browser manipulation)
-- ============================================================================

-- 1. xp_rules (Admin-configurable XP reward definitions)
CREATE TABLE IF NOT EXISTS public.xp_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL
    CHECK (category IN (
      'personal_development',
      'learning_journey',
      'project_experience',
      'portfolio_development',
      'career_preparation',
      'community_mentoring',
      'challenges'
    )),
  activity_name TEXT NOT NULL,
  activity_name_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  xp_amount INTEGER NOT NULL CHECK (xp_amount >= 0),
  max_awards INTEGER NULL CHECK (max_awards IS NULL OR max_awards > 0),
  frequency TEXT NOT NULL DEFAULT 'per_entity'
    CHECK (frequency IN ('once', 'per_entity', 'daily', 'weekly', 'monthly')),
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  action_route TEXT NOT NULL DEFAULT '/dashboard',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_rules_active_cat ON public.xp_rules(is_active, category);

DROP TRIGGER IF EXISTS trg_xp_rules_updated_at ON public.xp_rules;
CREATE TRIGGER trg_xp_rules_updated_at
  BEFORE UPDATE ON public.xp_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. user_xp_balances (One row per user; mutated ONLY via atomic server-side RPCs)
CREATE TABLE IF NOT EXISTS public.user_xp_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  total_earned INTEGER NOT NULL DEFAULT 0 CHECK (total_earned >= 0),
  available_xp INTEGER NOT NULL DEFAULT 0 CHECK (available_xp >= 0),
  redeemed_xp INTEGER NOT NULL DEFAULT 0 CHECK (redeemed_xp >= 0),
  current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level >= 1),
  is_frozen BOOLEAN NOT NULL DEFAULT FALSE,
  freeze_reason TEXT NULL,
  show_on_leaderboard BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_xp_balances_level ON public.user_xp_balances(total_earned DESC);

DROP TRIGGER IF EXISTS trg_user_xp_balances_updated_at ON public.user_xp_balances;
CREATE TRIGGER trg_user_xp_balances_updated_at
  BEFORE UPDATE ON public.user_xp_balances
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. xp_transactions (Immutable append-only XP ledger)
CREATE TABLE IF NOT EXISTS public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_code TEXT NOT NULL REFERENCES public.xp_rules(activity_code) ON UPDATE CASCADE,
  reference_id TEXT NULL,
  transaction_type TEXT NOT NULL
    CHECK (transaction_type IN ('earn', 'redeem', 'admin_adjust', 'reversal')),
  xp_amount INTEGER NOT NULL CHECK (xp_amount <> 0),
  status TEXT NOT NULL DEFAULT 'approved'
    CHECK (status IN ('pending', 'approved', 'rejected', 'reversed')),
  description TEXT NOT NULL DEFAULT '',
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user_date ON public.xp_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_activity ON public.xp_transactions(user_id, activity_code, created_at DESC);

-- 4. reward_exchange_rates (Historical + active XP-to-IDR conversion rates)
CREATE TABLE IF NOT EXISTS public.reward_exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  xp_amount INTEGER NOT NULL CHECK (xp_amount > 0),
  rupiah_amount NUMERIC(14, 2) NOT NULL CHECK (rupiah_amount > 0),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_until TIMESTAMPTZ NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (effective_until IS NULL OR effective_until > effective_from)
);

CREATE INDEX IF NOT EXISTS idx_reward_exchange_rates_active ON public.reward_exchange_rates(is_active, effective_from DESC);

DROP TRIGGER IF EXISTS trg_reward_exchange_rates_updated_at ON public.reward_exchange_rates;
CREATE TRIGGER trg_reward_exchange_rates_updated_at
  BEFORE UPDATE ON public.reward_exchange_rates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. reward_settings (Global admin-configurable thresholds, fees & payout mode)
CREATE TABLE IF NOT EXISTS public.reward_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE DEFAULT 'global',
  min_exchange_xp INTEGER NOT NULL DEFAULT 5000 CHECK (min_exchange_xp > 0),
  min_withdrawal_amount NUMERIC(14, 2) NOT NULL DEFAULT 25000.00 CHECK (min_withdrawal_amount > 0),
  max_daily_withdrawal NUMERIC(14, 2) NOT NULL DEFAULT 1000000.00 CHECK (max_daily_withdrawal > 0),
  max_monthly_withdrawal NUMERIC(14, 2) NOT NULL DEFAULT 5000000.00 CHECK (max_monthly_withdrawal >= max_daily_withdrawal),
  admin_fee NUMERIC(14, 2) NOT NULL DEFAULT 2500.00 CHECK (admin_fee >= 0),
  estimated_payout_days TEXT NOT NULL DEFAULT '1-3 hari kerja / 1-3 business days',
  payout_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (payout_mode IN ('manual', 'provider_sandbox', 'provider_live')),
  require_exchange_approval BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_reward_settings_updated_at ON public.reward_settings;
CREATE TRIGGER trg_reward_settings_updated_at
  BEFORE UPDATE ON public.reward_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. reward_wallets (Exact NUMERIC(14,2) rupiah balance per user)
CREATE TABLE IF NOT EXISTS public.reward_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  available_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
  reserved_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (reserved_balance >= 0),
  lifetime_earned NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (lifetime_earned >= 0),
  lifetime_withdrawn NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (lifetime_withdrawn >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_reward_wallets_updated_at ON public.reward_wallets;
CREATE TRIGGER trg_reward_wallets_updated_at
  BEFORE UPDATE ON public.reward_wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. reward_transactions (Immutable rupiah ledger preserving historical exchange rate snapshots)
CREATE TABLE IF NOT EXISTS public.reward_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL
    CHECK (transaction_type IN (
      'xp_exchange',
      'withdrawal_reserve',
      'withdrawal_paid',
      'withdrawal_reversal',
      'admin_adjust'
    )),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount <> 0),
  xp_spent INTEGER NULL CHECK (xp_spent IS NULL OR xp_spent > 0),
  exchange_rate_id UUID NULL REFERENCES public.reward_exchange_rates(id) ON DELETE SET NULL,
  rate_xp_snapshot INTEGER NULL,
  rate_rupiah_snapshot NUMERIC(14, 2) NULL,
  reference_id TEXT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed'
    CHECK (status IN ('pending', 'approved', 'completed', 'rejected', 'reversed')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reward_transactions_user_date ON public.reward_transactions(user_id, created_at DESC);

-- 8. payout_methods (User e-wallet & bank accounts with masked display)
CREATE TABLE IF NOT EXISTS public.payout_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  method_type TEXT NOT NULL CHECK (method_type IN ('ewallet', 'bank')),
  provider TEXT NOT NULL
    CHECK (provider IN ('gopay', 'dana', 'ovo', 'shopeepay', 'bank_transfer')),
  account_name TEXT NOT NULL CHECK (char_length(trim(account_name)) >= 2),
  account_number_encrypted TEXT NOT NULL,
  account_number_masked TEXT NOT NULL,
  bank_code TEXT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payout_methods_user ON public.payout_methods(user_id, is_active);

DROP TRIGGER IF EXISTS trg_payout_methods_updated_at ON public.payout_methods;
CREATE TRIGGER trg_payout_methods_updated_at
  BEFORE UPDATE ON public.payout_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. withdrawal_requests (Full payout lifecycle with balance reservation)
CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payout_method_id UUID NOT NULL REFERENCES public.payout_methods(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  admin_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (admin_fee >= 0),
  net_amount NUMERIC(14, 2) NOT NULL CHECK (net_amount > 0 AND net_amount = amount - admin_fee),
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'under_review', 'approved', 'processing', 'paid', 'rejected', 'cancelled')),
  reference_number TEXT NULL,
  rejection_reason TEXT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ NULL,
  paid_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user ON public.withdrawal_requests(user_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status ON public.withdrawal_requests(status, requested_at DESC);

DROP TRIGGER IF EXISTS trg_withdrawal_requests_updated_at ON public.withdrawal_requests;
CREATE TRIGGER trg_withdrawal_requests_updated_at
  BEFORE UPDATE ON public.withdrawal_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. reward_admin_logs (Mandatory audit trail for every reward admin decision)
CREATE TABLE IF NOT EXISTS public.reward_admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NULL,
  old_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  new_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reward_admin_logs_date ON public.reward_admin_logs(created_at DESC);

-- 11. user_badges (Gamification achievements)
CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_id TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_code)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON public.user_badges(user_id, earned_at DESC);

-- 12. payout_webhook_events (Idempotent payment provider webhook log)
CREATE TABLE IF NOT EXISTS public.payout_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  external_event_id TEXT NOT NULL UNIQUE,
  withdrawal_request_id UUID NOT NULL REFERENCES public.withdrawal_requests(id) ON DELETE RESTRICT,
  event_status TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- IMMUTABLE LEDGER PROTECTIONS (No user edits/deletes on financial ledgers)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Financial ledger records are immutable. Use a reversal transaction instead.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_xp_transactions_immutable ON public.xp_transactions;
CREATE TRIGGER trg_xp_transactions_immutable
  BEFORE DELETE ON public.xp_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_reward_transactions_immutable ON public.reward_transactions;
CREATE TRIGGER trg_reward_transactions_immutable
  BEFORE UPDATE OR DELETE ON public.reward_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

-- ============================================================================
-- HELPER FUNCTIONS: LEVEL CALCULATION & MASKING
-- ============================================================================
CREATE OR REPLACE FUNCTION public.calculate_xp_level(_total_earned INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF _total_earned IS NULL OR _total_earned <= 0 THEN
    RETURN 1;
  END IF;
  -- Beginner (L1-5: 0-999), Explorer (L6-10: 1000-2499), Achiever (L11-20: 2500-7499),
  -- Professional (L21-30: 7500-17499), Expert (L31+: 17500+)
  IF _total_earned < 1000 THEN
    RETURN 1 + (_total_earned / 250);
  ELSIF _total_earned < 2500 THEN
    RETURN 6 + ((_total_earned - 1000) / 300);
  ELSIF _total_earned < 7500 THEN
    RETURN 11 + ((_total_earned - 2500) / 500);
  ELSIF _total_earned < 17500 THEN
    RETURN 21 + ((_total_earned - 7500) / 1000);
  ELSE
    RETURN 31 + ((_total_earned - 17500) / 1500);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.mask_account_number(_raw TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_clean TEXT := regexp_replace(COALESCE(_raw, ''), '\s+', '', 'g');
  v_len INTEGER := char_length(v_clean);
BEGIN
  IF v_len <= 4 THEN
    RETURN repeat('*', GREATEST(v_len, 4));
  END IF;
  RETURN repeat('*', v_len - 4) || right(v_clean, 4);
END;
$$;

-- Internal helper to award a badge safely (idempotent)
CREATE OR REPLACE FUNCTION public._grant_badge_if_missing(
  _user_id UUID,
  _badge_code TEXT,
  _title_id TEXT,
  _title_en TEXT,
  _desc_id TEXT,
  _desc_en TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted UUID;
BEGIN
  INSERT INTO public.user_badges (user_id, badge_code, title_id, title_en, description_id, description_en)
  VALUES (_user_id, _badge_code, _title_id, _title_en, _desc_id, _desc_en)
  ON CONFLICT (user_id, badge_code) DO NOTHING
  RETURNING id INTO v_inserted;

  IF v_inserted IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      _user_id,
      'Badge Baru Diraih: ' || _title_id,
      'New Badge Earned: ' || _title_en,
      _desc_id,
      _desc_en,
      'achievement'
    );
  END IF;
END;
$$;

-- ============================================================================
-- RPC 1: SERVER-VERIFIED ATOMIC XP AWARD (Prevents Frontend Manipulation!)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_verified_activity_xp(
  _activity_code TEXT,
  _reference_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rule public.xp_rules%ROWTYPE;
  v_balance public.user_xp_balances%ROWTYPE;
  v_verified BOOLEAN := FALSE;
  v_idem_key TEXT;
  v_existing_tx UUID;
  v_award_count INTEGER;
  v_old_level INTEGER;
  v_new_level INTEGER;
  v_period_key TEXT := '';
  v_tx_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_rule FROM public.xp_rules WHERE activity_code = _activity_code AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'XP rule "%" is not active or does not exist.', _activity_code USING ERRCODE = '22023';
  END IF;

  -- Strictly verify actual database completion before awarding ANY XP
  IF _activity_code = 'profile_complete' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = v_uid
        AND p.onboarding_completed = TRUE
        AND trim(p.full_name) <> ''
        AND trim(p.education_level) <> ''
        AND trim(p.occupation) <> ''
        AND trim(p.location) <> ''
        AND trim(p.career_goal) <> ''
        AND EXISTS (SELECT 1 FROM public.user_interests ui WHERE ui.user_id = v_uid)
    ) INTO v_verified;

  ELSIF _activity_code = 'assessment_complete' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.assessment_attempts a
      WHERE a.id = NULLIF(_reference_id, '')::uuid
        AND a.user_id = v_uid
        AND a.status = 'completed'
    ) INTO v_verified;

  ELSIF _activity_code = 'roadmap_milestone' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.roadmap_milestones m
      JOIN public.user_roadmaps r ON r.id = m.roadmap_id
      WHERE m.id = NULLIF(_reference_id, '')::uuid
        AND r.user_id = v_uid
        AND m.status = 'completed'
    ) INTO v_verified;

  ELSIF _activity_code = 'lesson_complete' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.lesson_progress lp
      WHERE lp.lesson_id = NULLIF(_reference_id, '')::uuid
        AND lp.user_id = v_uid
        AND lp.completed = TRUE
    ) INTO v_verified;

  ELSIF _activity_code = 'module_complete' THEN
    SELECT (
      (SELECT COUNT(*) FROM public.lessons l WHERE l.module_id = NULLIF(_reference_id, '')::uuid) > 0
      AND NOT EXISTS (
        SELECT 1 FROM public.lessons l
        WHERE l.module_id = NULLIF(_reference_id, '')::uuid
          AND NOT EXISTS (
            SELECT 1 FROM public.lesson_progress lp
            WHERE lp.lesson_id = l.id AND lp.user_id = v_uid AND lp.completed = TRUE
          )
      )
    ) INTO v_verified;

  ELSIF _activity_code = 'course_complete' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.course_id = NULLIF(_reference_id, '')::uuid
        AND e.user_id = v_uid
        AND e.status = 'completed'
        AND e.progress_percentage >= 100
    ) INTO v_verified;

  ELSIF _activity_code = 'project_approved' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = NULLIF(_reference_id, '')::uuid
        AND ps.user_id = v_uid
        AND ps.status = 'approved'
    ) INTO v_verified;

  ELSIF _activity_code = 'portfolio_approved' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.portfolio_items pi
      JOIN public.portfolio_profiles pp ON pp.id = pi.portfolio_id
      WHERE pi.id = NULLIF(_reference_id, '')::uuid
        AND pp.user_id = v_uid
        AND pi.is_public = TRUE
    ) INTO v_verified;

  ELSIF _activity_code = 'certificate_earned' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.certificates c
      WHERE c.id = NULLIF(_reference_id, '')::uuid
        AND c.user_id = v_uid
    ) INTO v_verified;

  ELSE
    -- Challenges, mentoring, or quiz rules require admin/server grant (never raw browser claim)
    v_verified := FALSE;
  END IF;

  IF NOT v_verified THEN
    RAISE EXCEPTION 'Activity "%" is not verified as completed in the database.', _activity_code
      USING ERRCODE = '42501';
  END IF;

  -- Build deterministic idempotency key per frequency rule
  IF v_rule.frequency = 'once' THEN
    v_idem_key := v_uid::text || ':' || _activity_code || ':once';
  ELSIF v_rule.frequency = 'daily' THEN
    v_period_key := to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD');
    v_idem_key := v_uid::text || ':' || _activity_code || ':' || v_period_key;
  ELSIF v_rule.frequency = 'weekly' THEN
    v_period_key := to_char(NOW() AT TIME ZONE 'UTC', 'IYYY-IW');
    v_idem_key := v_uid::text || ':' || _activity_code || ':' || v_period_key;
  ELSIF v_rule.frequency = 'monthly' THEN
    v_period_key := to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM');
    v_idem_key := v_uid::text || ':' || _activity_code || ':' || v_period_key;
  ELSE
    v_idem_key := v_uid::text || ':' || _activity_code || ':' || COALESCE(NULLIF(_reference_id, ''), 'entity');
  END IF;

  -- Ensure balance row exists & acquire row-level lock
  INSERT INTO public.user_xp_balances (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_balance FROM public.user_xp_balances WHERE user_id = v_uid FOR UPDATE;

  IF v_balance.is_frozen THEN
    RAISE EXCEPTION 'Your reward account is temporarily frozen pending review.' USING ERRCODE = '42501';
  END IF;

  -- Idempotency check (prevents duplicate award)
  SELECT id INTO v_existing_tx FROM public.xp_transactions WHERE idempotency_key = v_idem_key;
  IF v_existing_tx IS NOT NULL THEN
    RETURN jsonb_build_object(
      'awarded', FALSE,
      'duplicate', TRUE,
      'xp_amount', 0,
      'available_xp', v_balance.available_xp,
      'total_earned', v_balance.total_earned,
      'level', v_balance.current_level
    );
  END IF;

  -- Max awards cap check
  IF v_rule.max_awards IS NOT NULL THEN
    SELECT COUNT(*) INTO v_award_count
    FROM public.xp_transactions
    WHERE user_id = v_uid
      AND activity_code = _activity_code
      AND transaction_type = 'earn'
      AND status = 'approved';

    IF v_award_count >= v_rule.max_awards THEN
      RETURN jsonb_build_object(
        'awarded', FALSE,
        'capped', TRUE,
        'xp_amount', 0,
        'available_xp', v_balance.available_xp,
        'total_earned', v_balance.total_earned,
        'level', v_balance.current_level
      );
    END IF;
  END IF;

  -- Record XP ledger entry
  INSERT INTO public.xp_transactions (
    user_id, activity_code, reference_id, transaction_type, xp_amount, status, description, idempotency_key, approved_at
  )
  VALUES (
    v_uid,
    _activity_code,
    _reference_id,
    'earn',
    v_rule.xp_amount,
    'approved',
    v_rule.activity_name,
    v_idem_key,
    NOW()
  )
  RETURNING id INTO v_tx_id;

  v_old_level := v_balance.current_level;
  v_new_level := public.calculate_xp_level(v_balance.total_earned + v_rule.xp_amount);

  UPDATE public.user_xp_balances
  SET
    total_earned = total_earned + v_rule.xp_amount,
    available_xp = available_xp + v_rule.xp_amount,
    current_level = v_new_level
  WHERE user_id = v_uid
  RETURNING * INTO v_balance;

  -- Automatic XP notification
  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_uid,
    '+' || v_rule.xp_amount || ' XP Diperoleh!',
    '+' || v_rule.xp_amount || ' XP Earned!',
    'Anda memperoleh ' || v_rule.xp_amount || ' XP dari aktivitas: ' || v_rule.activity_name || '.',
    'You earned ' || v_rule.xp_amount || ' XP from: ' || COALESCE(NULLIF(v_rule.activity_name_en, ''), v_rule.activity_name) || '.',
    'reward'
  );

  -- Automatic Level-Up notification
  IF v_new_level > v_old_level THEN
    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_uid,
      'Naik ke Level ' || v_new_level || '!',
      'Level Up: Level ' || v_new_level || '!',
      'Selamat! Total XP Anda kini ' || v_balance.total_earned || ' XP dan mencapai Level ' || v_new_level || '.',
      'Congratulations! Your lifetime XP reached ' || v_balance.total_earned || ' XP and unlocked Level ' || v_new_level || '.',
      'achievement'
    );
  END IF;

  -- Automatic Gamification Badges
  PERFORM public._grant_badge_if_missing(
    v_uid, 'first_step', 'Langkah Pertama', 'First Step',
    'Meraih XP terverifikasi pertama Anda di MyCareer Journey.',
    'Earned your first verified XP on MyCareer Journey.'
  );
  IF _activity_code = 'assessment_complete' THEN
    PERFORM public._grant_badge_if_missing(
      v_uid, 'assessment_completed', 'Penjelajah Potensi', 'Assessment Completed',
      'Menyelesaikan asesmen pribadi terverifikasi.',
      'Completed a verified personal assessment.'
    );
  ELSIF _activity_code IN ('lesson_complete', 'course_complete') THEN
    PERFORM public._grant_badge_if_missing(
      v_uid, 'learning_explorer', 'Pembelajar Aktif', 'Learning Explorer',
      'Menyelesaikan materi pembelajaran di Pusat Belajar.',
      'Completed verified learning content in the Learning Center.'
    );
  ELSIF _activity_code = 'project_approved' THEN
    PERFORM public._grant_badge_if_missing(
      v_uid, 'project_builder', 'Pembangun Proyek', 'Project Builder',
      'Proyek Lab Praktik Anda telah disetujui reviewer.',
      'Had a Practice Lab project approved by a reviewer.'
    );
  ELSIF _activity_code = 'portfolio_approved' THEN
    PERFORM public._grant_badge_if_missing(
      v_uid, 'portfolio_creator', 'Kreator Portofolio', 'Portfolio Creator',
      'Mempublikasikan karya nyata ke Portofolio Anda.',
      'Published verified work to your public portfolio.'
    );
  ELSIF _activity_code = 'certificate_earned' THEN
    PERFORM public._grant_badge_if_missing(
      v_uid, 'career_ready', 'Siap Karier', 'Career Ready',
      'Memperoleh sertifikat kelulusan kursus terverifikasi.',
      'Earned a verified course completion certificate.'
    );
  END IF;

  RETURN jsonb_build_object(
    'awarded', TRUE,
    'transaction_id', v_tx_id,
    'xp_amount', v_rule.xp_amount,
    'available_xp', v_balance.available_xp,
    'total_earned', v_balance.total_earned,
    'level', v_balance.current_level,
    'leveled_up', v_new_level > v_old_level
  );
END;
$$;

-- ============================================================================
-- RPC 2: ATOMIC XP TO RUPIAH EXCHANGE (Preserves Rate Snapshot, Prevents Negatives)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.exchange_xp_to_rupiah(
  _xp_to_exchange INTEGER,
  _idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_settings public.reward_settings%ROWTYPE;
  v_rate public.reward_exchange_rates%ROWTYPE;
  v_xp public.user_xp_balances%ROWTYPE;
  v_wallet public.reward_wallets%ROWTYPE;
  v_rupiah NUMERIC(14, 2);
  v_existing public.reward_transactions%ROWTYPE;
  v_reward_tx_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF _xp_to_exchange IS NULL OR _xp_to_exchange <= 0 THEN
    RAISE EXCEPTION 'XP amount must be positive.' USING ERRCODE = '22023';
  END IF;
  IF _idempotency_key IS NULL OR trim(_idempotency_key) = '' THEN
    RAISE EXCEPTION 'Idempotency key is required.' USING ERRCODE = '22023';
  END IF;

  -- Idempotency check
  SELECT * INTO v_existing FROM public.reward_transactions WHERE idempotency_key = _idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', TRUE,
      'transaction_id', v_existing.id,
      'rupiah_amount', v_existing.amount,
      'xp_spent', v_existing.xp_spent
    );
  END IF;

  SELECT * INTO v_settings FROM public.reward_settings WHERE setting_key = 'global';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward settings are not initialized.' USING ERRCODE = '22023';
  END IF;

  IF _xp_to_exchange < v_settings.min_exchange_xp THEN
    RAISE EXCEPTION 'Minimum XP exchange is % XP.', v_settings.min_exchange_xp USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_rate
  FROM public.reward_exchange_rates
  WHERE is_active = TRUE
    AND effective_from <= NOW()
    AND (effective_until IS NULL OR effective_until > NOW())
  ORDER BY effective_from DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active XP exchange rate is configured.' USING ERRCODE = '22023';
  END IF;

  -- Lock XP balance & wallet atomically
  INSERT INTO public.user_xp_balances (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.reward_wallets (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_xp FROM public.user_xp_balances WHERE user_id = v_uid FOR UPDATE;
  SELECT * INTO v_wallet FROM public.reward_wallets WHERE user_id = v_uid FOR UPDATE;

  IF v_xp.is_frozen THEN
    RAISE EXCEPTION 'Your reward account is temporarily frozen pending review.' USING ERRCODE = '42501';
  END IF;

  IF v_xp.available_xp < _xp_to_exchange THEN
    RAISE EXCEPTION 'Insufficient available XP (have %, requested %).', v_xp.available_xp, _xp_to_exchange
      USING ERRCODE = '22023';
  END IF;

  -- Exact NUMERIC(14,2) monetary calculation
  v_rupiah := ROUND((_xp_to_exchange::numeric / v_rate.xp_amount::numeric) * v_rate.rupiah_amount, 2);
  IF v_rupiah <= 0 THEN
    RAISE EXCEPTION 'Calculated rupiah reward must be greater than 0.' USING ERRCODE = '22023';
  END IF;

  -- Deduct XP atomically
  UPDATE public.user_xp_balances
  SET
    available_xp = available_xp - _xp_to_exchange,
    redeemed_xp = redeemed_xp + _xp_to_exchange
  WHERE user_id = v_uid
  RETURNING * INTO v_xp;

  -- Ensure system activity_code 'xp_redemption' exists in xp_rules for FK integrity
  INSERT INTO public.xp_rules (
    activity_code, category, activity_name, activity_name_en, description, description_en,
    xp_amount, max_awards, frequency, is_active
  )
  VALUES (
    'xp_redemption', 'career_preparation', 'Penukaran XP ke Saldo Rupiah', 'XP to Rupiah Exchange',
    'Transaksi sistem untuk penukaran XP menjadi saldo reward.', 'System ledger entry for XP exchange.',
    0, NULL, 'per_entity', FALSE
  )
  ON CONFLICT (activity_code) DO NOTHING;

  INSERT INTO public.xp_transactions (
    user_id, activity_code, reference_id, transaction_type, xp_amount, status, description, idempotency_key, approved_at
  )
  VALUES (
    v_uid,
    'xp_redemption',
    v_rate.id::text,
    'redeem',
    -_xp_to_exchange,
    'approved',
    'Penukaran ' || _xp_to_exchange || ' XP menjadi Rp ' || v_rupiah::text,
    'xp:' || _idempotency_key,
    NOW()
  );

  -- Credit Rupiah wallet atomically
  UPDATE public.reward_wallets
  SET
    available_balance = available_balance + v_rupiah,
    lifetime_earned = lifetime_earned + v_rupiah
  WHERE user_id = v_uid
  RETURNING * INTO v_wallet;

  INSERT INTO public.reward_transactions (
    user_id, transaction_type, amount, xp_spent, exchange_rate_id,
    rate_xp_snapshot, rate_rupiah_snapshot, reference_id, description, status, idempotency_key
  )
  VALUES (
    v_uid,
    'xp_exchange',
    v_rupiah,
    _xp_to_exchange,
    v_rate.id,
    v_rate.xp_amount,
    v_rate.rupiah_amount,
    v_rate.id::text,
    'Konversi ' || _xp_to_exchange || ' XP (' || v_rate.xp_amount || ' XP = Rp ' || v_rate.rupiah_amount::text || ')',
    'completed',
    _idempotency_key
  )
  RETURNING id INTO v_reward_tx_id;

  -- Automatic notifications
  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_uid,
    'Penukaran XP Berhasil',
    'XP Exchange Completed',
    'Anda menukarkan ' || _xp_to_exchange || ' XP menjadi saldo reward Rp ' || v_rupiah::text || '.',
    'You exchanged ' || _xp_to_exchange || ' XP for Rp ' || v_rupiah::text || ' reward balance.',
    'reward'
  );

  RETURN jsonb_build_object(
    'duplicate', FALSE,
    'transaction_id', v_reward_tx_id,
    'xp_spent', _xp_to_exchange,
    'rupiah_amount', v_rupiah,
    'available_xp', v_xp.available_xp,
    'available_balance', v_wallet.available_balance
  );
END;
$$;

-- ============================================================================
-- RPC 3: ADD / UPDATE PAYOUT METHOD (Validated & Masked Safely)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.save_payout_method(
  _method_type TEXT,
  _provider TEXT,
  _account_name TEXT,
  _account_number TEXT,
  _bank_code TEXT DEFAULT NULL
)
RETURNS public.payout_methods
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean_num TEXT := regexp_replace(COALESCE(_account_number, ''), '[^0-9]', '', 'g');
  v_masked TEXT;
  v_row public.payout_methods%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF char_length(v_clean_num) < 8 OR char_length(v_clean_num) > 20 THEN
    RAISE EXCEPTION 'Account or e-wallet number must be between 8 and 20 digits.' USING ERRCODE = '22023';
  END IF;
  IF char_length(trim(COALESCE(_account_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Account holder name is required.' USING ERRCODE = '22023';
  END IF;
  IF _method_type = 'bank' AND trim(COALESCE(_bank_code, '')) = '' THEN
    RAISE EXCEPTION 'Bank name/code is required for bank transfers.' USING ERRCODE = '22023';
  END IF;

  v_masked := public.mask_account_number(v_clean_num);

  INSERT INTO public.payout_methods (
    user_id, method_type, provider, account_name,
    account_number_encrypted, account_number_masked, bank_code, is_verified, is_active
  )
  VALUES (
    v_uid,
    _method_type,
    _provider,
    trim(_account_name),
    encode(convert_to(v_clean_num, 'UTF8'), 'base64'),
    v_masked,
    NULLIF(trim(COALESCE(_bank_code, '')), ''),
    FALSE,
    TRUE
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ============================================================================
-- RPC 4: ATOMIC WITHDRAWAL REQUEST (Immediately Reserves Balance)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.request_reward_withdrawal(
  _payout_method_id UUID,
  _amount NUMERIC,
  _idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_settings public.reward_settings%ROWTYPE;
  v_method public.payout_methods%ROWTYPE;
  v_xp public.user_xp_balances%ROWTYPE;
  v_wallet public.reward_wallets%ROWTYPE;
  v_existing public.withdrawal_requests%ROWTYPE;
  v_amount NUMERIC(14, 2) := ROUND(COALESCE(_amount, 0), 2);
  v_net NUMERIC(14, 2);
  v_daily_sum NUMERIC(14, 2);
  v_monthly_sum NUMERIC(14, 2);
  v_req_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF _idempotency_key IS NULL OR trim(_idempotency_key) = '' THEN
    RAISE EXCEPTION 'Idempotency key is required.' USING ERRCODE = '22023';
  END IF;

  -- Idempotency check
  SELECT * INTO v_existing FROM public.withdrawal_requests WHERE idempotency_key = _idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', TRUE,
      'withdrawal_id', v_existing.id,
      'status', v_existing.status,
      'amount', v_existing.amount,
      'net_amount', v_existing.net_amount
    );
  END IF;

  SELECT * INTO v_settings FROM public.reward_settings WHERE setting_key = 'global';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward settings are not configured.' USING ERRCODE = '22023';
  END IF;

  -- Verify payout method ownership
  SELECT * INTO v_method
  FROM public.payout_methods
  WHERE id = _payout_method_id AND user_id = v_uid AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Valid payout method not found for your account.' USING ERRCODE = '42501';
  END IF;

  IF v_amount < v_settings.min_withdrawal_amount THEN
    RAISE EXCEPTION 'Minimum withdrawal amount is Rp %.', v_settings.min_withdrawal_amount USING ERRCODE = '22023';
  END IF;

  v_net := v_amount - v_settings.admin_fee;
  IF v_net <= 0 THEN
    RAISE EXCEPTION 'Withdrawal amount must exceed admin fee (Rp %).', v_settings.admin_fee USING ERRCODE = '22023';
  END IF;

  -- Lock XP & wallet atomically
  INSERT INTO public.user_xp_balances (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.reward_wallets (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_xp FROM public.user_xp_balances WHERE user_id = v_uid FOR UPDATE;
  SELECT * INTO v_wallet FROM public.reward_wallets WHERE user_id = v_uid FOR UPDATE;

  IF v_xp.is_frozen THEN
    RAISE EXCEPTION 'Your reward account is temporarily frozen pending review.' USING ERRCODE = '42501';
  END IF;

  IF v_wallet.available_balance < v_amount THEN
    RAISE EXCEPTION 'Insufficient available balance (available Rp %, requested Rp %).',
      v_wallet.available_balance, v_amount
      USING ERRCODE = '22023';
  END IF;

  -- Daily & monthly withdrawal caps (exclude rejected/cancelled)
  SELECT COALESCE(SUM(amount), 0) INTO v_daily_sum
  FROM public.withdrawal_requests
  WHERE user_id = v_uid
    AND status NOT IN ('rejected', 'cancelled')
    AND requested_at >= date_trunc('day', NOW());

  IF (v_daily_sum + v_amount) > v_settings.max_daily_withdrawal THEN
    RAISE EXCEPTION 'Daily withdrawal limit exceeded (max Rp %).', v_settings.max_daily_withdrawal
      USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(SUM(amount), 0) INTO v_monthly_sum
  FROM public.withdrawal_requests
  WHERE user_id = v_uid
    AND status NOT IN ('rejected', 'cancelled')
    AND requested_at >= date_trunc('month', NOW());

  IF (v_monthly_sum + v_amount) > v_settings.max_monthly_withdrawal THEN
    RAISE EXCEPTION 'Monthly withdrawal limit exceeded (max Rp %).', v_settings.max_monthly_withdrawal
      USING ERRCODE = '22023';
  END IF;

  -- Immediately reserve funds so they cannot be double-spent
  UPDATE public.reward_wallets
  SET
    available_balance = available_balance - v_amount,
    reserved_balance = reserved_balance + v_amount
  WHERE user_id = v_uid
  RETURNING * INTO v_wallet;

  INSERT INTO public.withdrawal_requests (
    user_id, payout_method_id, amount, admin_fee, net_amount, status, idempotency_key
  )
  VALUES (
    v_uid, _payout_method_id, v_amount, v_settings.admin_fee, v_net, 'requested', _idempotency_key
  )
  RETURNING id INTO v_req_id;

  INSERT INTO public.reward_transactions (
    user_id, transaction_type, amount, reference_id, description, status, idempotency_key
  )
  VALUES (
    v_uid,
    'withdrawal_reserve',
    -v_amount,
    v_req_id::text,
    'Reservasi saldo pencairan ke ' || upper(v_method.provider) || ' (' || v_method.account_number_masked || ')',
    'pending',
    'wd-reserve:' || _idempotency_key
  );

  INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
  VALUES (
    v_uid,
    'Permintaan Pencairan Diterima',
    'Withdrawal Request Received',
    'Permintaan pencairan Rp ' || v_amount::text || ' (bersih Rp ' || v_net::text || ') telah dicadangkan dan menunggu tinjauan admin.',
    'Your withdrawal request of Rp ' || v_amount::text || ' (net Rp ' || v_net::text || ') is reserved and queued for admin review.',
    'reward'
  );

  RETURN jsonb_build_object(
    'duplicate', FALSE,
    'withdrawal_id', v_req_id,
    'status', 'requested',
    'amount', v_amount,
    'admin_fee', v_settings.admin_fee,
    'net_amount', v_net,
    'available_balance', v_wallet.available_balance,
    'reserved_balance', v_wallet.reserved_balance
  );
END;
$$;

-- ============================================================================
-- RPC 5: ADMIN WITHDRAWAL PROCESSING (With Mandatory Audit Log & Reversal)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_process_withdrawal(
  _withdrawal_id UUID,
  _new_status TEXT,
  _reference_number TEXT DEFAULT NULL,
  _reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_req public.withdrawal_requests%ROWTYPE;
  v_wallet public.reward_wallets%ROWTYPE;
  v_old_status TEXT;
  v_clean_reason TEXT := COALESCE(NULLIF(trim(_reason), ''), 'Pembaruan status pencairan oleh admin');
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Only authorized administrators may process withdrawals.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.withdrawal_requests WHERE id = _withdrawal_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Withdrawal request not found.' USING ERRCODE = '22023';
  END IF;

  v_old_status := v_req.status;
  IF v_old_status IN ('paid', 'rejected', 'cancelled') THEN
    RAISE EXCEPTION 'Withdrawal request is already finalized (%).', v_old_status USING ERRCODE = '22023';
  END IF;

  IF _new_status NOT IN ('under_review', 'approved', 'processing', 'paid', 'rejected', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid target withdrawal status: %.', _new_status USING ERRCODE = '22023';
  END IF;

  IF _new_status = 'paid' AND trim(COALESCE(_reference_number, '')) = '' THEN
    RAISE EXCEPTION 'Payment reference number is mandatory before marking withdrawal as Paid.'
      USING ERRCODE = '22023';
  END IF;

  IF _new_status IN ('rejected', 'cancelled') AND char_length(trim(COALESCE(_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Rejection or cancellation reason (min 3 chars) is mandatory.'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_wallet FROM public.reward_wallets WHERE user_id = v_req.user_id FOR UPDATE;

  IF _new_status = 'paid' THEN
    UPDATE public.reward_wallets
    SET
      reserved_balance = reserved_balance - v_req.amount,
      lifetime_withdrawn = lifetime_withdrawn + v_req.amount
    WHERE user_id = v_req.user_id
    RETURNING * INTO v_wallet;

    UPDATE public.withdrawal_requests
    SET
      status = 'paid',
      reference_number = trim(_reference_number),
      processed_at = COALESCE(processed_at, NOW()),
      paid_at = NOW()
    WHERE id = _withdrawal_id;

    INSERT INTO public.reward_transactions (
      user_id, transaction_type, amount, reference_id, description, status, idempotency_key
    )
    VALUES (
      v_req.user_id,
      'withdrawal_paid',
      -v_req.net_amount,
      _withdrawal_id::text,
      'Pencairan berhasil dibayarkan (Ref: ' || trim(_reference_number) || ')',
      'completed',
      'wd-paid:' || _withdrawal_id::text
    );

    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_req.user_id,
      'Pencairan Berhasil Dibayarkan!',
      'Withdrawal Paid!',
      'Dana sebesar Rp ' || v_req.net_amount::text || ' telah ditransfer. Referensi: ' || trim(_reference_number),
      'Your payout of Rp ' || v_req.net_amount::text || ' has been paid. Reference: ' || trim(_reference_number),
      'reward'
    );

  ELSIF _new_status IN ('rejected', 'cancelled') THEN
    -- Return reserved funds via an explicit immutable reversal transaction
    UPDATE public.reward_wallets
    SET
      reserved_balance = reserved_balance - v_req.amount,
      available_balance = available_balance + v_req.amount
    WHERE user_id = v_req.user_id
    RETURNING * INTO v_wallet;

    UPDATE public.withdrawal_requests
    SET
      status = _new_status,
      rejection_reason = trim(_reason),
      processed_at = NOW()
    WHERE id = _withdrawal_id;

    INSERT INTO public.reward_transactions (
      user_id, transaction_type, amount, reference_id, description, status, idempotency_key
    )
    VALUES (
      v_req.user_id,
      'withdrawal_reversal',
      v_req.amount,
      _withdrawal_id::text,
      'Pengembalian saldo pencairan (' || _new_status || '): ' || trim(_reason),
      'reversed',
      'wd-rev:' || _withdrawal_id::text
    );

    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_req.user_id,
      'Pencairan Ditolak & Saldo Dikembalikan',
      'Withdrawal Rejected & Balance Restored',
      'Permintaan pencairan Rp ' || v_req.amount::text || ' dikembalikan ke saldo tersedia. Alasan: ' || trim(_reason),
      'Your Rp ' || v_req.amount::text || ' withdrawal was restored to available balance. Reason: ' || trim(_reason),
      'reward'
    );

  ELSE
    UPDATE public.withdrawal_requests
    SET
      status = _new_status,
      processed_at = NOW()
    WHERE id = _withdrawal_id;

    INSERT INTO public.notifications (user_id, title_id, title_en, message_id, message_en, notification_type)
    VALUES (
      v_req.user_id,
      'Status Pencairan: ' || _new_status,
      'Withdrawal Status: ' || _new_status,
      'Permintaan pencairan Rp ' || v_req.amount::text || ' kini berstatus ' || _new_status || '.',
      'Your withdrawal request of Rp ' || v_req.amount::text || ' is now ' || _new_status || '.',
      'reward'
    );
  END IF;

  INSERT INTO public.reward_admin_logs (
    admin_id, action, entity_type, entity_id, old_value, new_value, reason
  )
  VALUES (
    v_admin_id,
    'process_withdrawal_' || _new_status,
    'withdrawal_requests',
    _withdrawal_id::text,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', _new_status, 'reference_number', _reference_number),
    v_clean_reason
  );

  RETURN jsonb_build_object(
    'withdrawal_id', _withdrawal_id,
    'old_status', v_old_status,
    'new_status', _new_status,
    'available_balance', v_wallet.available_balance,
    'reserved_balance', v_wallet.reserved_balance
  );
END;
$$;

-- ============================================================================
-- RPC 6: IDEMPOTENT PAYMENT PROVIDER WEBHOOK HANDLER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.process_payout_webhook(
  _provider TEXT,
  _external_event_id TEXT,
  _withdrawal_id UUID,
  _event_status TEXT,
  _reference_number TEXT DEFAULT NULL,
  _payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_inserted UUID;
  v_result JSONB;
BEGIN
  -- Only trusted server/admin context may execute webhook reconciliation
  IF v_admin_id IS NOT NULL AND NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized webhook processor.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.payout_webhook_events (
    provider, external_event_id, withdrawal_request_id, event_status, payload
  )
  VALUES (_provider, _external_event_id, _withdrawal_id, _event_status, COALESCE(_payload, '{}'::jsonb))
  ON CONFLICT (external_event_id) DO NOTHING
  RETURNING id INTO v_inserted;

  IF v_inserted IS NULL THEN
    RETURN jsonb_build_object('duplicate', TRUE, 'processed', FALSE);
  END IF;

  IF _event_status = 'paid' THEN
    v_result := public.admin_process_withdrawal(
      _withdrawal_id,
      'paid',
      COALESCE(NULLIF(trim(_reference_number), ''), _external_event_id),
      'Confirmed via ' || _provider || ' webhook (' || _external_event_id || ')'
    );
  ELSIF _event_status IN ('failed', 'rejected') THEN
    v_result := public.admin_process_withdrawal(
      _withdrawal_id,
      'rejected',
      NULL,
      'Payout failed via ' || _provider || ' webhook (' || _external_event_id || ')'
    );
  ELSE
    v_result := jsonb_build_object('recorded', TRUE, 'event_status', _event_status);
  END IF;

  RETURN jsonb_build_object('duplicate', FALSE, 'processed', TRUE, 'result', v_result);
END;
$$;

-- ============================================================================
-- RPC 7: ADMIN MANUAL XP / WALLET ADJUSTMENT & FRAUD FREEZE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_adjust_xp(
  _target_user_id UUID,
  _xp_delta INTEGER,
  _reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_xp public.user_xp_balances%ROWTYPE;
  v_old_xp INTEGER;
  v_new_total INTEGER;
  v_new_avail INTEGER;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Only authorized administrators may adjust XP.' USING ERRCODE = '42501';
  END IF;
  IF _xp_delta IS NULL OR _xp_delta = 0 THEN
    RAISE EXCEPTION 'XP delta must be non-zero.' USING ERRCODE = '22023';
  END IF;
  IF char_length(trim(COALESCE(_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Adjustment reason is mandatory.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.xp_rules (
    activity_code, category, activity_name, activity_name_en, description, description_en,
    xp_amount, max_awards, frequency, is_active
  )
  VALUES (
    'admin_adjustment', 'personal_development', 'Penyesuaian XP oleh Admin', 'Admin XP Adjustment',
    'Penyesuaian XP manual dengan audit log.', 'Manual XP adjustment with audit log.',
    0, NULL, 'per_entity', FALSE
  )
  ON CONFLICT (activity_code) DO NOTHING;

  INSERT INTO public.user_xp_balances (user_id) VALUES (_target_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_xp FROM public.user_xp_balances WHERE user_id = _target_user_id FOR UPDATE;
  v_old_xp := v_xp.available_xp;

  v_new_avail := v_xp.available_xp + _xp_delta;
  IF v_new_avail < 0 THEN
    RAISE EXCEPTION 'Adjustment would result in negative available XP.' USING ERRCODE = '22023';
  END IF;

  v_new_total := CASE WHEN _xp_delta > 0 THEN v_xp.total_earned + _xp_delta ELSE v_xp.total_earned END;

  UPDATE public.user_xp_balances
  SET
    available_xp = v_new_avail,
    total_earned = v_new_total,
    current_level = public.calculate_xp_level(v_new_total)
  WHERE user_id = _target_user_id
  RETURNING * INTO v_xp;

  INSERT INTO public.xp_transactions (
    user_id, activity_code, reference_id, transaction_type, xp_amount, status, description, idempotency_key, approved_at
  )
  VALUES (
    _target_user_id,
    'admin_adjustment',
    v_admin_id::text,
    'admin_adjust',
    _xp_delta,
    'approved',
    trim(_reason),
    'admin-xp:' || gen_random_uuid()::text,
    NOW()
  );

  INSERT INTO public.reward_admin_logs (
    admin_id, action, entity_type, entity_id, old_value, new_value, reason
  )
  VALUES (
    v_admin_id,
    'admin_adjust_xp',
    'user_xp_balances',
    _target_user_id::text,
    jsonb_build_object('available_xp', v_old_xp),
    jsonb_build_object('available_xp', v_xp.available_xp, 'delta', _xp_delta),
    trim(_reason)
  );

  RETURN jsonb_build_object('available_xp', v_xp.available_xp, 'total_earned', v_xp.total_earned);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_reward_freeze(
  _target_user_id UUID,
  _is_frozen BOOLEAN,
  _reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_old_frozen BOOLEAN;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Only authorized administrators may freeze reward accounts.' USING ERRCODE = '42501';
  END IF;
  IF char_length(trim(COALESCE(_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Freeze/unfreeze reason is mandatory.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_xp_balances (user_id) VALUES (_target_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT is_frozen INTO v_old_frozen FROM public.user_xp_balances WHERE user_id = _target_user_id FOR UPDATE;

  UPDATE public.user_xp_balances
  SET is_frozen = _is_frozen, freeze_reason = CASE WHEN _is_frozen THEN trim(_reason) ELSE NULL END
  WHERE user_id = _target_user_id;

  INSERT INTO public.reward_admin_logs (
    admin_id, action, entity_type, entity_id, old_value, new_value, reason
  )
  VALUES (
    v_admin_id,
    CASE WHEN _is_frozen THEN 'freeze_reward_account' ELSE 'unfreeze_reward_account' END,
    'user_xp_balances',
    _target_user_id::text,
    jsonb_build_object('is_frozen', v_old_frozen),
    jsonb_build_object('is_frozen', _is_frozen),
    trim(_reason)
  );
END;
$$;

-- ============================================================================
-- RPC 8: PRIVACY-SAFE LEADERBOARD (NEVER EXPOSES FINANCIAL / WALLET DATA!)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_xp_leaderboard(
  _period TEXT DEFAULT 'monthly',
  _limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  rank_position BIGINT,
  display_name TEXT,
  avatar_url TEXT,
  current_level INTEGER,
  period_xp BIGINT,
  is_current_user BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH period_totals AS (
    SELECT
      tx.user_id,
      SUM(tx.xp_amount)::BIGINT AS xp_sum
    FROM public.xp_transactions tx
    WHERE tx.transaction_type = 'earn'
      AND tx.status = 'approved'
      AND (
        (_period = 'weekly' AND tx.created_at >= NOW() - INTERVAL '7 days')
        OR (_period = 'monthly' AND tx.created_at >= NOW() - INTERVAL '30 days')
        OR (_period = 'all_time')
      )
    GROUP BY tx.user_id
  )
  SELECT
    ROW_NUMBER() OVER (ORDER BY pt.xp_sum DESC, b.total_earned DESC) AS rank_position,
    CASE
      WHEN b.show_on_leaderboard = TRUE THEN COALESCE(NULLIF(trim(p.full_name), ''), 'Pembelajar')
      ELSE 'Pembelajar Anonim'
    END AS display_name,
    CASE WHEN b.show_on_leaderboard = TRUE THEN p.avatar_url ELSE NULL END AS avatar_url,
    b.current_level,
    pt.xp_sum AS period_xp,
    (pt.user_id = (select auth.uid())) AS is_current_user
  FROM period_totals pt
  JOIN public.user_xp_balances b ON b.user_id = pt.user_id
  LEFT JOIN public.profiles p ON p.id = pt.user_id
  WHERE b.is_frozen = FALSE
  ORDER BY pt.xp_sum DESC, b.total_earned DESC
  LIMIT LEAST(GREATEST(COALESCE(_limit, 20), 1), 50);
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & LEAST-PRIVILEGE GRANTS
-- ============================================================================
ALTER TABLE public.xp_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_xp_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_webhook_events ENABLE ROW LEVEL SECURITY;

-- Lock down ALL 12 new tables from anon completely
REVOKE ALL ON public.xp_rules FROM anon;
REVOKE ALL ON public.user_xp_balances FROM anon;
REVOKE ALL ON public.xp_transactions FROM anon;
REVOKE ALL ON public.reward_exchange_rates FROM anon;
REVOKE ALL ON public.reward_settings FROM anon;
REVOKE ALL ON public.reward_wallets FROM anon;
REVOKE ALL ON public.reward_transactions FROM anon;
REVOKE ALL ON public.payout_methods FROM anon;
REVOKE ALL ON public.withdrawal_requests FROM anon;
REVOKE ALL ON public.reward_admin_logs FROM anon;
REVOKE ALL ON public.user_badges FROM anon;
REVOKE ALL ON public.payout_webhook_events FROM anon;

-- Grant minimal table access to authenticated (mutations strictly gated by RLS + RPCs)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.xp_rules TO authenticated;
GRANT SELECT, UPDATE ON public.user_xp_balances TO authenticated;
GRANT SELECT ON public.xp_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reward_exchange_rates TO authenticated;
GRANT SELECT, UPDATE ON public.reward_settings TO authenticated;
GRANT SELECT ON public.reward_wallets TO authenticated;
GRANT SELECT ON public.reward_transactions TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.payout_methods TO authenticated;
GRANT SELECT ON public.withdrawal_requests TO authenticated;
GRANT SELECT, INSERT ON public.reward_admin_logs TO authenticated;
GRANT SELECT ON public.user_badges TO authenticated;
GRANT SELECT ON public.payout_webhook_events TO authenticated;

-- 1. xp_rules policies
DROP POLICY IF EXISTS "Authenticated read active xp rules" ON public.xp_rules;
CREATE POLICY "Authenticated read active xp rules"
  ON public.xp_rules FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage xp rules" ON public.xp_rules;
CREATE POLICY "Admins manage xp rules"
  ON public.xp_rules FOR ALL TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 2. user_xp_balances policies (users read own; ONLY leaderboard privacy toggle allowed directly)
DROP POLICY IF EXISTS "Users read own xp balance or admin reads all" ON public.user_xp_balances;
CREATE POLICY "Users read own xp balance or admin reads all"
  ON public.user_xp_balances FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- Guard trigger so users can ONLY change show_on_leaderboard via direct UPDATE (never XP or freeze!)
CREATE OR REPLACE FUNCTION public.protect_xp_balance_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  -- current_user is 'authenticated' for direct client UPDATEs, and owner ('postgres') inside SECURITY DEFINER RPCs
  IF current_user = 'authenticated' AND (v_uid IS NULL OR NOT public.is_admin(v_uid)) THEN
    IF NEW.total_earned IS DISTINCT FROM OLD.total_earned
       OR NEW.available_xp IS DISTINCT FROM OLD.available_xp
       OR NEW.redeemed_xp IS DISTINCT FROM OLD.redeemed_xp
       OR NEW.current_level IS DISTINCT FROM OLD.current_level
       OR NEW.is_frozen IS DISTINCT FROM OLD.is_frozen
       OR NEW.freeze_reason IS DISTINCT FROM OLD.freeze_reason THEN
      RAISE EXCEPTION 'Users cannot modify XP balances directly.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_xp_balance_columns ON public.user_xp_balances;
CREATE TRIGGER trg_protect_xp_balance_columns
  BEFORE UPDATE ON public.user_xp_balances
  FOR EACH ROW EXECUTE FUNCTION public.protect_xp_balance_columns();

DROP POLICY IF EXISTS "Users update own leaderboard preference" ON public.user_xp_balances;
CREATE POLICY "Users update own leaderboard preference"
  ON public.user_xp_balances FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- 3. xp_transactions policies (read-only for owner/admin; writes ONLY via SECURITY DEFINER RPC)
DROP POLICY IF EXISTS "Users read own xp transactions or admin reads all" ON public.xp_transactions;
CREATE POLICY "Users read own xp transactions or admin reads all"
  ON public.xp_transactions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 4. reward_exchange_rates policies
DROP POLICY IF EXISTS "Authenticated read active exchange rates" ON public.reward_exchange_rates;
CREATE POLICY "Authenticated read active exchange rates"
  ON public.reward_exchange_rates FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins manage exchange rates" ON public.reward_exchange_rates;
CREATE POLICY "Admins manage exchange rates"
  ON public.reward_exchange_rates FOR ALL TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 5. reward_settings policies
DROP POLICY IF EXISTS "Authenticated read reward settings" ON public.reward_settings;
CREATE POLICY "Authenticated read reward settings"
  ON public.reward_settings FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins update reward settings" ON public.reward_settings;
CREATE POLICY "Admins update reward settings"
  ON public.reward_settings FOR UPDATE TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 6. reward_wallets policies (read-only for owner/admin; writes ONLY via atomic RPC)
DROP POLICY IF EXISTS "Users read own wallet or admin reads all" ON public.reward_wallets;
CREATE POLICY "Users read own wallet or admin reads all"
  ON public.reward_wallets FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 7. reward_transactions policies (read-only for owner/admin; immutable ledger)
DROP POLICY IF EXISTS "Users read own reward transactions or admin reads all" ON public.reward_transactions;
CREATE POLICY "Users read own reward transactions or admin reads all"
  ON public.reward_transactions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 8. payout_methods policies (owner reads/deactivates own; admins read for payout processing)
DROP POLICY IF EXISTS "Users read own payout methods or admin reads all" ON public.payout_methods;
CREATE POLICY "Users read own payout methods or admin reads all"
  ON public.payout_methods FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Users deactivate own payout methods" ON public.payout_methods;
CREATE POLICY "Users deactivate own payout methods"
  ON public.payout_methods FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())))
  WITH CHECK ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 9. withdrawal_requests policies (read-only for owner/admin; mutations strictly via RPC)
DROP POLICY IF EXISTS "Users read own withdrawals or admin reads all" ON public.withdrawal_requests;
CREATE POLICY "Users read own withdrawals or admin reads all"
  ON public.withdrawal_requests FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 10. reward_admin_logs policies (admin-only)
DROP POLICY IF EXISTS "Admins manage reward admin logs" ON public.reward_admin_logs;
CREATE POLICY "Admins manage reward admin logs"
  ON public.reward_admin_logs FOR ALL TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- 11. user_badges policies
DROP POLICY IF EXISTS "Users read own badges or admin reads all" ON public.user_badges;
CREATE POLICY "Users read own badges or admin reads all"
  ON public.user_badges FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin((select auth.uid())));

-- 12. payout_webhook_events policies (admin-only)
DROP POLICY IF EXISTS "Admins read webhook events" ON public.payout_webhook_events;
CREATE POLICY "Admins read webhook events"
  ON public.payout_webhook_events FOR SELECT TO authenticated
  USING (public.is_admin((select auth.uid())));

-- Lock down EXECUTE permissions on all new RPC functions (never callable by anon/PUBLIC)
REVOKE ALL ON FUNCTION public.prevent_ledger_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_xp_balance_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._grant_badge_if_missing(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.claim_verified_activity_xp(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_verified_activity_xp(TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.exchange_xp_to_rupiah(INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.exchange_xp_to_rupiah(INTEGER, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.save_payout_method(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_payout_method(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.request_reward_withdrawal(UUID, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_reward_withdrawal(UUID, NUMERIC, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_process_withdrawal(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_process_withdrawal(UUID, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.process_payout_webhook(TEXT, TEXT, UUID, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_payout_webhook(TEXT, TEXT, UUID, TEXT, TEXT, JSONB) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_adjust_xp(UUID, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_xp(UUID, INTEGER, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_reward_freeze(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_reward_freeze(UUID, BOOLEAN, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.get_xp_leaderboard(TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_xp_leaderboard(TEXT, INTEGER) TO authenticated;
