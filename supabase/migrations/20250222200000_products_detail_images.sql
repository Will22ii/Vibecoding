-- Add detail_images to products for long marketing images (text[]).
-- thumbnail = single image, detail_images = multiple long vertical images.
-- No JSONB; use text[].

ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS detail_images text[] DEFAULT ARRAY[]::text[];

COMMENT ON COLUMN public.products.detail_images IS 'URLs of long vertical detail/marketing images for product detail page.';
