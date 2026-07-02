-- First, attempt to update bucket to public via SQL just in case, 
-- but I'll also use the dedicated tool after this if needed.
-- However, the tool is safer for metadata.
-- For RLS:
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Public Access to product-images'
    ) THEN
        CREATE POLICY "Public Access to product-images" ON storage.objects
        FOR SELECT TO public
        USING (bucket_id = 'product-images');
    END IF;
END $$;
