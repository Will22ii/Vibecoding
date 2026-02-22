-- Populate detail_images for ALL demo products (long vertical marketing images).
-- Run after: 20250222200000_products_detail_images.sql (column exists).
-- Use when products already exist but detail_images are empty/null.

-- 1) Ensure column exists (idempotent)
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS detail_images text[] DEFAULT ARRAY[]::text[];

-- 2) Update each product by title (match seed_demo_data titles)
UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=11',
  'https://picsum.photos/800/1600?random=12',
  'https://picsum.photos/800/1600?random=13'
]::text[] WHERE title = '2026 서울 뮤직 페스티벌' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=21',
  'https://picsum.photos/800/1600?random=22',
  'https://picsum.photos/800/1600?random=23'
]::text[] WHERE title = 'BTS 월드투어 서울 콘서트' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=31',
  'https://picsum.photos/800/1600?random=32'
]::text[] WHERE title = 'K리그 클래식 결승전' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=41',
  'https://picsum.photos/800/1600?random=42',
  'https://picsum.photos/800/1600?random=43'
]::text[] WHERE title = '워터밤 서울 2026' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=51',
  'https://picsum.photos/800/1600?random=52'
]::text[] WHERE title = 'IU 콘서트 - The Golden Hour' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=61',
  'https://picsum.photos/800/1600?random=62',
  'https://picsum.photos/800/1600?random=63'
]::text[] WHERE title = 'KBO 한국시리즈 3차전' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=71',
  'https://picsum.photos/800/1600?random=72'
]::text[] WHERE title = '서울 재즈 페스티벌 2026' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

UPDATE public.products SET detail_images = ARRAY[
  'https://picsum.photos/800/1600?random=81',
  'https://picsum.photos/800/1600?random=82',
  'https://picsum.photos/800/1600?random=83'
]::text[] WHERE title = '세븐틴 월드투어 인천' AND (detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0);

-- 3) Fallback: any product with empty detail_images get 2 generic images
UPDATE public.products
SET detail_images = ARRAY['https://picsum.photos/800/1600?random=1', 'https://picsum.photos/800/1600?random=2']::text[]
WHERE detail_images IS NULL OR array_length(detail_images, 1) IS NULL OR array_length(detail_images, 1) = 0;

-- Verification query (run after): ensure ALL products have 2+ detail images
-- SELECT id, title, array_length(detail_images, 1) AS detail_images_count FROM public.products ORDER BY title;
-- Expected: each row has detail_images_count >= 2.
