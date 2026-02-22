-- Demo data: 8 products, each with 2 routes.
-- Run in Supabase SQL Editor after migrations (products, routes tables exist).
-- Thumbnails use picsum.photos. detail_images = long vertical (800x1600) for product detail page.
-- Does not modify RLS or booking RPC.
-- Requires: products.detail_images text[] (migration 20250222200000_products_detail_images.sql).

-- 1) Insert 8 products (thumbnail = single, detail_images = 2–3 long vertical URLs)
INSERT INTO public.products (title, category, venue, dates, thumbnail, detail_images, description, active, expose_start_at, expose_end_at)
VALUES
  ('2026 서울 뮤직 페스티벌', '페스티벌', '올림픽공원', '["2026-05-15","2026-05-16"]'::jsonb, 'https://picsum.photos/400/300', ARRAY['https://picsum.photos/800/1600?random=11', 'https://picsum.photos/800/1600?random=12', 'https://picsum.photos/800/1600?random=13']::text[], '서울 최대 음악 페스티벌.', true, '2026-01-01', '2026-05-16'),
  ('BTS 월드투어 서울 콘서트', '콘서트', '잠실종합운동장', '["2026-06-20","2026-06-21"]'::jsonb, 'https://picsum.photos/400/301', ARRAY['https://picsum.photos/800/1600?random=21', 'https://picsum.photos/800/1600?random=22', 'https://picsum.photos/800/1600?random=23']::text[], 'BTS 월드투어 서울 공연 셔틀버스.', true, '2026-01-01', '2026-06-21'),
  ('K리그 클래식 결승전', '스포츠', '서울월드컵경기장', '["2026-11-10"]'::jsonb, 'https://picsum.photos/400/302', ARRAY['https://picsum.photos/800/1600?random=31', 'https://picsum.photos/800/1600?random=32']::text[], 'K리그 결승전 관람 셔틀.', true, '2026-01-01', '2026-11-10'),
  ('워터밤 서울 2026', '페스티벌', '잠실 종합운동장 보조경기장', '["2026-07-05","2026-07-06"]'::jsonb, 'https://picsum.photos/400/303', ARRAY['https://picsum.photos/800/1600?random=41', 'https://picsum.photos/800/1600?random=42', 'https://picsum.photos/800/1600?random=43']::text[], '워터밤 페스티벌 셔틀버스.', true, '2026-01-01', '2026-07-06'),
  ('IU 콘서트 - The Golden Hour', '콘서트', '고척스카이돔', '["2026-09-12","2026-09-13"]'::jsonb, 'https://picsum.photos/400/304', ARRAY['https://picsum.photos/800/1600?random=51', 'https://picsum.photos/800/1600?random=52']::text[], 'IU 콘서트 관람객 전용 셔틀.', true, '2026-01-01', '2026-09-13'),
  ('KBO 한국시리즈 3차전', '스포츠', '잠실야구장', '["2026-10-25"]'::jsonb, 'https://picsum.photos/400/305', ARRAY['https://picsum.photos/800/1600?random=61', 'https://picsum.photos/800/1600?random=62', 'https://picsum.photos/800/1600?random=63']::text[], '한국시리즈 잠실 경기 셔틀버스.', true, '2026-01-01', '2026-10-25'),
  ('서울 재즈 페스티벌 2026', '페스티벌', '올림픽공원', '["2026-05-22","2026-05-23"]'::jsonb, 'https://picsum.photos/400/306', ARRAY['https://picsum.photos/800/1600?random=71', 'https://picsum.photos/800/1600?random=72']::text[], '재즈 페스티벌 셔틀. 올림픽공원 왕복.', true, '2026-01-01', '2026-05-23'),
  ('세븐틴 월드투어 인천', '콘서트', '인천문학경기장', '["2026-08-15","2026-08-16"]'::jsonb, 'https://picsum.photos/400/307', ARRAY['https://picsum.photos/800/1600?random=81', 'https://picsum.photos/800/1600?random=82', 'https://picsum.photos/800/1600?random=83']::text[], '세븐틴 월드투어 인천 공연 셔틀.', true, '2026-01-01', '2026-08-16');

-- 2) Insert 2 routes per product (product_id from last 8 products)
DO $$
DECLARE
  p record;
  cap int;
  res int;
BEGIN
  FOR p IN SELECT id FROM public.products ORDER BY id DESC LIMIT 8
  LOOP
    cap := 30 + (p.id % 21);
    res := (p.id * 3) % (cap - 2);
    INSERT INTO public.routes (product_id, trip_type, name, price, seat_capacity, min_capacity, reserved, status, departure_time, arrival_time, departure_address)
    VALUES (p.id, '행사장행', '홍대입구역 → 행사장', 3500, cap, 10, res, 'RECRUITING', '17:00', '17:35', '서울 마포구 양화로 188 홍대입구역');
    cap := 35 + (p.id % 16);
    res := (p.id * 5) % (cap - 3);
    INSERT INTO public.routes (product_id, trip_type, name, price, seat_capacity, min_capacity, reserved, status, departure_time, arrival_time, departure_address)
    VALUES (p.id, '귀가행', '행사장 → 홍대입구역', 3500, cap, 10, res, 'RECRUITING', '22:00', '22:35', '행사장 정문');
  END LOOP;
END $$;
