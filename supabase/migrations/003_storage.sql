-- WeaveGen AI - Phase 3: Supabase Storage Buckets & Access Policies
-- Buckets:
--   profile-images    (public read; user writes inside <uid>/ folder)
--   reference-images  (private; signed URLs; owner-only inside <uid>/ folder)
--   generated-designs (private; signed URLs; owner-only inside <uid>/ folder)
--   community-designs (public read; user writes inside <uid>/ folder)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('profile-images',    'profile-images',    TRUE,  5242880,  ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('reference-images',  'reference-images',  FALSE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('generated-designs', 'generated-designs', FALSE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('community-designs', 'community-designs', TRUE,  10485760, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read for profile-images and community-designs
DROP POLICY IF EXISTS "storage_public_read_profile_community" ON storage.objects;
CREATE POLICY "storage_public_read_profile_community" ON storage.objects
  FOR SELECT USING (bucket_id IN ('profile-images', 'community-designs'));

-- Private read for reference-images and generated-designs (owner folder or admin)
DROP POLICY IF EXISTS "storage_private_read_owner" ON storage.objects;
CREATE POLICY "storage_private_read_owner" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('reference-images', 'generated-designs')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- Authenticated upload only inside user's own <uid>/ folder
DROP POLICY IF EXISTS "storage_insert_own_folder" ON storage.objects;
CREATE POLICY "storage_insert_own_folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('profile-images', 'reference-images', 'generated-designs', 'community-designs')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner update/delete inside own <uid>/ folder (or admin)
DROP POLICY IF EXISTS "storage_update_own_folder" ON storage.objects;
CREATE POLICY "storage_update_own_folder" ON storage.objects
  FOR UPDATE USING (
    bucket_id IN ('profile-images', 'reference-images', 'generated-designs', 'community-designs')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "storage_delete_own_folder" ON storage.objects;
CREATE POLICY "storage_delete_own_folder" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('profile-images', 'reference-images', 'generated-designs', 'community-designs')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
