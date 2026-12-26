-- ============================================================================
-- MyCareer Journey — Migration 0003: Supabase Storage Buckets & Policies
-- Buckets: avatars, project-submissions (private), portfolio-assets, course-thumbnails, certificates (private)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('project-submissions', 'project-submissions', FALSE, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/zip']),
  ('portfolio-assets', 'portfolio-assets', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('course-thumbnails', 'course-thumbnails', TRUE, 3145728, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('certificates', 'certificates', FALSE, 5242880, ARRAY['application/pdf', 'image/png'])
ON CONFLICT (id) DO NOTHING;

-- Avatars: public read, owner-folder write ({user_id}/...)
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users manage own avatars"
  ON storage.objects FOR ALL
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Project Submissions (PRIVATE): owner upload/read + admin/mentor reviewer read
CREATE POLICY "Owners and reviewers read private project submissions"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'project-submissions' AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin(auth.uid())
      OR public.has_role(auth.uid(), 'mentor')
    )
  );

CREATE POLICY "Owners upload private project submissions"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'project-submissions'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Portfolio Assets: public read, owner write
CREATE POLICY "Public read portfolio assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-assets');

CREATE POLICY "Owners manage portfolio assets"
  ON storage.objects FOR ALL
  USING (bucket_id = 'portfolio-assets' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'portfolio-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Course Thumbnails: public read, admin/instructor write
CREATE POLICY "Public read course thumbnails"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'course-thumbnails');

CREATE POLICY "Admins and instructors manage course thumbnails"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'course-thumbnails'
    AND (public.is_admin(auth.uid()) OR public.has_role(auth.uid(), 'instructor'))
  )
  WITH CHECK (
    bucket_id = 'course-thumbnails'
    AND (public.is_admin(auth.uid()) OR public.has_role(auth.uid(), 'instructor'))
  );

-- Certificates (PRIVATE): owner read, admin write
CREATE POLICY "Owners and admins read certificates"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'certificates'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin(auth.uid()))
  );

CREATE POLICY "Admins manage certificates"
  ON storage.objects FOR ALL
  USING (bucket_id = 'certificates' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'certificates' AND public.is_admin(auth.uid()));
