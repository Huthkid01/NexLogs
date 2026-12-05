-- Limit image buckets to real raster formats (no SVG) and cap size.
-- Complements client-side magic-byte checks for polyglot / script-in-image uploads.

UPDATE storage.buckets
SET
  file_size_limit = 5242880, -- 5 MB
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id IN ('category-icons', 'product-images', 'avatars', 'blog-images');
