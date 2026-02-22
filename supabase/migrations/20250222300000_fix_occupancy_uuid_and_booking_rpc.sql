-- Fix dashboard RPCs for UUID-based products.id / routes.product_id.
-- Create create_booking_and_reserve_seats (seat changes only inside RPC).
-- Run after: 20250222100000_dashboard_aggregates.sql, 20250222000000_enable_rls_and_profiles.sql

-- ─── 1. get_route_occupancy: product_id as uuid so JOIN with products.id returns product_title ───
CREATE OR REPLACE FUNCTION public.get_route_occupancy()
RETURNS TABLE (
  route_id text,
  route_name text,
  product_id uuid,
  product_title text,
  seat_capacity bigint,
  reserved bigint,
  remaining bigint,
  fill_rate_pct numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id::text AS route_id,
    r.name AS route_name,
    r.product_id,
    p.title AS product_title,
    r.seat_capacity,
    r.reserved,
    GREATEST(0, r.seat_capacity - r.reserved) AS remaining,
    ROUND((r.reserved::numeric / NULLIF(r.seat_capacity, 0)) * 100, 1) AS fill_rate_pct
  FROM routes r
  LEFT JOIN products p ON p.id = r.product_id
  ORDER BY r.reserved DESC, r.seat_capacity DESC;
$$;

-- ─── 2. get_product_summary: product_id as uuid ───
CREATE OR REPLACE FUNCTION public.get_product_summary()
RETURNS TABLE (
  product_id uuid,
  product_title text,
  date_display text,
  active boolean,
  expose_start_at text,
  expose_end_at text,
  booking_count bigint,
  revenue numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id AS product_id,
    p.title AS product_title,
    (
      SELECT string_agg(value, ', ' ORDER BY value)
      FROM jsonb_array_elements_text(COALESCE(p.dates::jsonb, '[]'::jsonb)) AS value
    ) AS date_display,
    COALESCE(p.active, true) AS active,
    p.expose_start_at::text AS expose_start_at,
    p.expose_end_at::text AS expose_end_at,
    COUNT(b.id) FILTER (WHERE b.status = 'CONFIRMED') AS booking_count,
    COALESCE(SUM(b.total_price) FILTER (WHERE b.status = 'CONFIRMED'), 0) AS revenue
  FROM products p
  LEFT JOIN bookings b ON b.product_id = p.id
  GROUP BY p.id, p.title, p.dates, p.active, p.expose_start_at, p.expose_end_at
  ORDER BY p.id;
$$;

-- ─── 3. create_booking_and_reserve_seats: atomic insert + reserve (seat change only here) ───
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
  -- Lock route and read capacity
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

  -- Insert booking (user_id = auth.uid() so RLS allows same user to read)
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

  -- Reserve seats (only place where routes.reserved is updated)
  UPDATE public.routes
  SET reserved = reserved + p_quantity
  WHERE id = p_route_id;

  RETURN QUERY SELECT * FROM public.bookings WHERE id = v_new_booking.id;
END;
$$;

COMMENT ON FUNCTION public.get_route_occupancy() IS 'Per-route occupancy; product_id uuid for UUID-based products.';
COMMENT ON FUNCTION public.get_product_summary() IS 'Per-product summary; product_id uuid.';
COMMENT ON FUNCTION public.create_booking_and_reserve_seats(uuid,uuid,bigint,text,text,text,text,text,text,text,text,numeric,numeric,text,text,text,text,text) IS 'Atomic booking insert + route reserved increment. Seat changes only here.';
