
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('channel-images', 'channel-images', true, 2097152, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 2097152, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif'];

CREATE POLICY "channel_images_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'channel-images');
CREATE POLICY "channel_images_auth_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'channel-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "channel_images_auth_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'channel-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "channel_images_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'channel-images' AND (storage.foldername(name))[1] = auth.uid()::text);
