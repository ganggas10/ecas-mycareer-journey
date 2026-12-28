-- ============================================================================
-- MyCareer Journey — Migration 0008: Profile Photo Management
-- Safe, non-destructive migration:
--   1. Adds avatar_path to existing public.profiles table
--   2. Prevents Base64 data URIs from being stored in profiles.avatar_url
--   3. Creates/configures Supabase Storage bucket `profile-photos` (max 5 MB, JPG/PNG/WEBP)
--   4. Applies strict owner-only storage RLS policies using (select auth.uid())
-- ============================================================================

-- 1. Add avatar_path column to public.profiles (preserving all existing data)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_path TEXT NULL;

-- 2. Enforce database-level guard against Base64 image blobs in avatar_url
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_avatar_url_no_base64'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_avatar_url_no_base64
      CHECK (avatar_url IS NULL OR avatar_url NOT ILIKE 'data:%');
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_profiles_avatar_path
  ON public.profiles(avatar_path)
  WHERE avatar_path IS NOT NULL;

-- 3. Create or update `profile-photos` bucket (idempotent, no duplicates)
--    Server-side limits: 5 MB (5242880 bytes) & JPG/JPEG/PNG/WEBP MIME types only
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profile-photos',
  'profile-photos',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 4. Strict Storage RLS Policies for `profile-photos`
--    Folder convention: profile-photos/{user_id}/profile-{unique_id}.webp
DROP POLICY IF EXISTS "Public read profile photos" ON storage.objects;
CREATE POLICY "Public read profile photos"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'profile-photos');

DROP POLICY IF EXISTS "Users upload own profile photos" ON storage.objects;
CREATE POLICY "Users upload own profile photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-photos'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users update own profile photos" ON storage.objects;
CREATE POLICY "Users update own profile photos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'profile-photos'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users delete own profile photos" ON storage.objects;
CREATE POLICY "Users delete own profile photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );
