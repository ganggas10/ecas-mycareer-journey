-- ============================================================================
-- Automated PostgreSQL Verification Suite: Profile Photo Management & RLS
-- Verifies:
--   1. profiles.avatar_path column exists and base64 avatar_url is rejected
--   2. profile-photos bucket exists with 5 MB limit & JPG/PNG/WEBP MIME allowlist
--   3. Owner can upload/update/delete inside profile-photos/{user_id}/...
--   4. User B CANNOT upload, update, or delete User A's folder or profile row
--   5. Owner can clear avatar_url & avatar_path back to NULL cleanly
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := 'aaaa0000-0000-4000-8000-000000000011';
  v_user_b UUID := 'bbbb0000-0000-4000-8000-000000000022';
  v_bucket RECORD;
  v_blocked BOOLEAN := FALSE;
  v_count INTEGER;
  v_updated_path TEXT;
BEGIN
  -- Seed test users
  INSERT INTO auth.users (id, email)
  VALUES (v_user_a, 'photo_a@test.local'), (v_user_b, 'photo_b@test.local')
  ON CONFLICT (id) DO NOTHING;

  -- [1/5] Verify bucket configuration (5 MB + allowed MIME types)
  SELECT * INTO v_bucket FROM storage.buckets WHERE id = 'profile-photos';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FAIL [1/5]: Bucket profile-photos does not exist.';
  END IF;
  IF v_bucket.file_size_limit <> 5242880 THEN
    RAISE EXCEPTION 'FAIL [1/5]: Expected 5242880 bytes limit, got %.', v_bucket.file_size_limit;
  END IF;
  IF NOT ('image/webp' = ANY(v_bucket.allowed_mime_types) AND 'image/jpeg' = ANY(v_bucket.allowed_mime_types) AND 'image/png' = ANY(v_bucket.allowed_mime_types)) THEN
    RAISE EXCEPTION 'FAIL [1/5]: Missing required MIME types on profile-photos bucket.';
  END IF;

  -- [2/5] Verify Base64 avatar_url rejection constraint
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, TRUE);

  v_blocked := FALSE;
  BEGIN
    UPDATE public.profiles
    SET avatar_url = 'data:image/png;base64,iVBORw0KGgo='
    WHERE id = v_user_a;
  EXCEPTION WHEN check_violation THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [2/5]: Base64 data URI was accepted in profiles.avatar_url!';
  END IF;

  -- [3/5] User A uploads to own folder & updates own profile avatar_url + avatar_path
  INSERT INTO storage.objects (bucket_id, name, owner)
  VALUES ('profile-photos', v_user_a::text || '/profile-1111.webp', v_user_a);

  UPDATE public.profiles
  SET
    avatar_url = 'https://example.supabase.co/storage/v1/object/public/profile-photos/' || v_user_a::text || '/profile-1111.webp',
    avatar_path = v_user_a::text || '/profile-1111.webp'
  WHERE id = v_user_a;

  SELECT avatar_path INTO v_updated_path FROM public.profiles WHERE id = v_user_a;
  IF v_updated_path <> v_user_a::text || '/profile-1111.webp' THEN
    RAISE EXCEPTION 'FAIL [3/5]: User A failed to persist avatar_path.';
  END IF;

  -- [4/5] User B CANNOT upload into User A's folder, CANNOT delete User A's photo, CANNOT update User A's profile
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, TRUE);

  v_blocked := FALSE;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name, owner)
    VALUES ('profile-photos', v_user_a::text || '/hijack.webp', v_user_b);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := TRUE;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL [4/5]: User B was able to upload into User A folder!';
  END IF;

  DELETE FROM storage.objects
  WHERE bucket_id = 'profile-photos' AND name = v_user_a::text || '/profile-1111.webp';

  UPDATE public.profiles
  SET avatar_url = NULL, avatar_path = NULL
  WHERE id = v_user_a;

  -- Verify as User A that photo & profile row are completely untouched
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, TRUE);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, TRUE);

  SELECT COUNT(*) INTO v_count
  FROM storage.objects
  WHERE bucket_id = 'profile-photos' AND name = v_user_a::text || '/profile-1111.webp';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [4/5]: User B deleted User A profile photo!';
  END IF;

  SELECT avatar_path INTO v_updated_path FROM public.profiles WHERE id = v_user_a;
  IF v_updated_path IS NULL THEN
    RAISE EXCEPTION 'FAIL [4/5]: User B wiped User A profile avatar_path!';
  END IF;

  -- [5/5] User A removes own photo & clears profile columns back to NULL
  DELETE FROM storage.objects
  WHERE bucket_id = 'profile-photos' AND name = v_user_a::text || '/profile-1111.webp';

  UPDATE public.profiles
  SET avatar_url = NULL, avatar_path = NULL
  WHERE id = v_user_a;

  SELECT COUNT(*) INTO v_count
  FROM storage.objects
  WHERE bucket_id = 'profile-photos' AND name = v_user_a::text || '/profile-1111.webp';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5/5]: Owner could not delete own profile photo!';
  END IF;

  SELECT avatar_path INTO v_updated_path FROM public.profiles WHERE id = v_user_a;
  IF v_updated_path IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL [5/5]: Owner could not clear avatar_path to NULL!';
  END IF;

  RESET ROLE;
  RAISE NOTICE 'PASS [5/5]: Profile photo management schema, bucket limits, base64 guard, and owner-only RLS verified!';
END;
$$;

ROLLBACK;
