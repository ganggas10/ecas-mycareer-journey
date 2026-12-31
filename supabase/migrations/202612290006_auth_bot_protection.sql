-- ============================================================================
-- MyCareer Journey — Migration 202612290006: Auth Anti-Bot Protection & Rate-Limit Guard
-- Server-side bot detection logging and automatic lockout for login, register,
-- and password reset endpoints. Works alongside native Cloudflare Turnstile / hCaptcha.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.auth_security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fingerprint TEXT NOT NULL CHECK (char_length(fingerprint) BETWEEN 6 AND 128),
  email_hash TEXT NULL CHECK (email_hash IS NULL OR char_length(email_hash) <= 128),
  action TEXT NOT NULL CHECK (action IN ('login', 'register', 'forgot_password')),
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 2 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_sec_events_fp ON public.auth_security_events(fingerprint, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_sec_events_email ON public.auth_security_events(email_hash, created_at DESC);

ALTER TABLE public.auth_security_events ENABLE ROW LEVEL SECURITY;

-- Strict lockdown: anon and normal users can NEVER directly read/write this table
REVOKE ALL ON public.auth_security_events FROM anon, authenticated;
GRANT SELECT ON public.auth_security_events TO authenticated;

DROP POLICY IF EXISTS "Admins read auth security events" ON public.auth_security_events;
CREATE POLICY "Admins read auth security events"
  ON public.auth_security_events FOR SELECT
  TO authenticated
  USING (public.is_admin((select auth.uid())));

-- RPC 1: Check whether a client fingerprint or email hash is currently blocked as a bot
CREATE OR REPLACE FUNCTION public.check_auth_bot_guard(
  _fingerprint TEXT,
  _email_hash TEXT DEFAULT NULL,
  _action TEXT DEFAULT 'login'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fp TEXT := left(trim(COALESCE(_fingerprint, '')), 128);
  v_eh TEXT := NULLIF(left(trim(COALESCE(_email_hash, '')), 128), '');
  v_count INTEGER := 0;
  v_latest TIMESTAMPTZ;
BEGIN
  IF char_length(v_fp) < 6 THEN
    RETURN jsonb_build_object('allowed', FALSE, 'reason', 'INVALID_CLIENT_SIGNATURE', 'retry_after_seconds', 60);
  END IF;

  SELECT COUNT(*)::INTEGER, MAX(created_at)
  INTO v_count, v_latest
  FROM public.auth_security_events
  WHERE created_at >= NOW() - INTERVAL '15 minutes'
    AND (
      fingerprint = v_fp
      OR (v_eh IS NOT NULL AND email_hash = v_eh)
    );

  IF v_count >= 4 THEN
    RETURN jsonb_build_object(
      'allowed', FALSE,
      'reason', 'BOT_LOCKOUT_ACTIVE',
      'recent_blocks', v_count,
      'retry_after_seconds', GREATEST(30, EXTRACT(EPOCH FROM ((v_latest + INTERVAL '15 minutes') - NOW()))::INTEGER)
    );
  END IF;

  RETURN jsonb_build_object(
    'allowed', TRUE,
    'recent_blocks', v_count,
    'retry_after_seconds', 0
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_auth_bot_guard(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_auth_bot_guard(TEXT, TEXT, TEXT) TO anon, authenticated;

-- RPC 2: Record a detected bot attempt (honeypot, inhuman timing, failed challenge)
CREATE OR REPLACE FUNCTION public.report_auth_bot_block(
  _fingerprint TEXT,
  _email_hash TEXT DEFAULT NULL,
  _action TEXT DEFAULT 'login',
  _reason TEXT DEFAULT 'bot_detected'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fp TEXT := left(trim(COALESCE(_fingerprint, '')), 128);
  v_eh TEXT := NULLIF(left(trim(COALESCE(_email_hash, '')), 128), '');
  v_act TEXT := CASE WHEN _action IN ('login', 'register', 'forgot_password') THEN _action ELSE 'login' END;
  v_rsn TEXT := left(COALESCE(NULLIF(trim(_reason), ''), 'bot_detected'), 120);
  v_count INTEGER := 0;
BEGIN
  IF char_length(v_fp) < 6 THEN
    v_fp := 'unknown-client';
  END IF;

  -- Prevent unbounded log spam from a single fingerprint within 1 minute
  SELECT COUNT(*)::INTEGER INTO v_count
  FROM public.auth_security_events
  WHERE fingerprint = v_fp
    AND created_at >= NOW() - INTERVAL '1 minute';

  IF v_count < 10 THEN
    INSERT INTO public.auth_security_events (fingerprint, email_hash, action, reason)
    VALUES (v_fp, v_eh, v_act, v_rsn);
  END IF;

  RETURN public.check_auth_bot_guard(v_fp, v_eh, v_act);
END;
$$;

REVOKE ALL ON FUNCTION public.report_auth_bot_block(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.report_auth_bot_block(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
