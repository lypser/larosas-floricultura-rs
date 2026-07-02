-- Allow public access to the product-images bucket
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- Allow anyone to upload to product-images (since admin uses simple password)
-- In a real production app, you'd restrict this to authenticated users
CREATE POLICY "Public Upload"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Public Update"
ON storage.objects FOR UPDATE
USING (bucket_id = 'product-images');

CREATE POLICY "Public Delete"
ON storage.objects FOR DELETE
USING (bucket_id = 'product-images');