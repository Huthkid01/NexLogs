-- Do not allow regular users to upload files (blocks malicious image / script polyglots).
-- Avatars / product / blog writes become admin-only. Category icons were already admin-only.

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;

DROP POLICY IF EXISTS "Admins can upload avatars" ON storage.objects;
CREATE POLICY "Admins can upload avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND is_admin());

DROP POLICY IF EXISTS "Admins can update avatars" ON storage.objects;
CREATE POLICY "Admins can update avatars"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND is_admin())
  WITH CHECK (bucket_id = 'avatars' AND is_admin());

DROP POLICY IF EXISTS "Admins can delete avatars" ON storage.objects;
CREATE POLICY "Admins can delete avatars"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatars' AND is_admin());

COMMENT ON POLICY "Admins can upload avatars" ON storage.objects IS
  'Regular users cannot upload files. Prevents SVG/script polyglot abuse via the avatars bucket.';
