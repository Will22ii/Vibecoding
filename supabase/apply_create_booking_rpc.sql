-- ═══════════════════════════════════════════════════════════════════════════
-- 결제 시 "Could not find the function create_booking_and_reserve_seats" 
-- 오류 해결: Supabase SQL Editor에서 이 파일 전체를 실행하세요.
-- ═══════════════════════════════════════════════════════════════════════════
-- 전제: products.id, routes.id, routes.product_id, bookings.product_id, 
--       bookings.route_id 가 UUID 타입이어야 합니다. (bigint면 아래 주석 참고.)
-- 실행 후: API 스키마 캐시가 자동 리로드됩니다 (NOTIFY pgrst).
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.create_booking_and_reserve_seats(
  p_product_id uuid,
  p_route_id uuid,
  p_quantity bigint,
  p_buyer_name text,
  p_buyer_phone text,
  p_buyer_email text,
  p_product_date text,
  p_product_title text,
  p_product_venue text,
  p_trip_type text,
  p_route_name text,
  p_unit_price numeric,
  p_total_price numeric,
  p_departure_time text,
  p_arrival_time text,
  p_return_departure_time text,
  p_return_arrival_time text,
  p_departure_address text
)
RETURNS SETOF public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cap bigint;
  v_res bigint;
  v_remaining bigint;
  v_new_booking public.bookings%ROWTYPE;
BEGIN
  SELECT seat_capacity, reserved
  INTO v_cap, v_res
  FROM public.routes
  WHERE id = p_route_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'route_not_found' USING errcode = 'P0001';
  END IF;

  v_remaining := GREATEST(0, v_cap - v_res);
  IF v_remaining < p_quantity THEN
    RAISE EXCEPTION 'insufficient_seats 잔여 좌석 부족 (남은 좌석: %s)', v_remaining USING errcode = 'P0002';
  END IF;

  INSERT INTO public.bookings (
    product_id, route_id, quantity,
    buyer_name, buyer_phone, buyer_email,
    product_date, product_title, product_venue, trip_type, route_name,
    unit_price, total_price,
    departure_time, arrival_time, return_departure_time, return_arrival_time, departure_address,
    status,
    user_id
  ) VALUES (
    p_product_id, p_route_id, p_quantity,
    COALESCE(p_buyer_name, ''), COALESCE(p_buyer_phone, ''), COALESCE(p_buyer_email, ''),
    COALESCE(p_product_date, ''), COALESCE(p_product_title, ''), COALESCE(p_product_venue, ''),
    COALESCE(p_trip_type, ''), COALESCE(p_route_name, ''),
    COALESCE(p_unit_price, 0), COALESCE(p_total_price, 0),
    COALESCE(p_departure_time, ''), COALESCE(p_arrival_time, ''),
    COALESCE(p_return_departure_time, ''), COALESCE(p_return_arrival_time, ''),
    COALESCE(p_departure_address, ''),
    'PENDING',
    auth.uid()
  )
  RETURNING * INTO v_new_booking;

  UPDATE public.routes
  SET reserved = reserved + p_quantity
  WHERE id = p_route_id;

  RETURN QUERY SELECT * FROM public.bookings WHERE id = v_new_booking.id;
END;
$$;

-- PostgREST 스키마 캐시 리로드 (함수 인식 반영)
NOTIFY pgrst, 'reload schema';
