-- Dashboard aggregate RPCs. Server-side only; no full-table fetch to client.
-- Run after RLS migration. Requires: products, routes, bookings tables.

-- ─── 1. Global metrics (one row) ───
CREATE OR REPLACE FUNCTION public.get_dashboard_metrics()
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total_seats bigint;
  reserved_seats bigint;
  revenue numeric;
  product_count bigint;
  upcoming_count bigint;
BEGIN
  SELECT COALESCE(SUM(seat_capacity), 0), COALESCE(SUM(reserved), 0)
  INTO total_seats, reserved_seats
  FROM routes;

  SELECT COALESCE(SUM(total_price), 0)
  INTO revenue
  FROM bookings
  WHERE status = 'CONFIRMED';

  SELECT COUNT(*) INTO product_count FROM products;

  SELECT COUNT(DISTINCT p.id) INTO upcoming_count
  FROM products p
  WHERE COALESCE(p.active, true) IS NOT FALSE
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(COALESCE(p.dates::jsonb, '[]'::jsonb)) AS d
      WHERE d::date >= current_date
        AND d::date <= current_date + interval '7 days'
    );

  RETURN json_build_object(
    'total_seats', total_seats,
    'reserved_seats', reserved_seats,
    'remaining_seats', GREATEST(0, total_seats - reserved_seats),
    'fill_rate_pct', ROUND((reserved_seats::numeric / NULLIF(total_seats, 0)) * 100, 1),
    'revenue', revenue,
    'product_count', product_count,
    'upcoming_count', upcoming_count
  );
END;
$$;

-- ─── 2. Route-level occupancy (for chart) ───
CREATE OR REPLACE FUNCTION public.get_route_occupancy()
RETURNS TABLE (
  route_id text,
  route_name text,
  product_id bigint,  -- matches products.id
  product_title text,
  seat_capacity bigint,
  reserved bigint,
  remaining bigint,   -- seat_capacity - reserved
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

-- ─── 3. Product summary (for table; no full bookings fetch) ───
CREATE OR REPLACE FUNCTION public.get_product_summary()
RETURNS TABLE (
  product_id bigint,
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

COMMENT ON FUNCTION public.get_dashboard_metrics() IS 'Aggregate metrics for admin dashboard: seats, fill rate, revenue.';
COMMENT ON FUNCTION public.get_route_occupancy() IS 'Per-route occupancy for dashboard chart.';
COMMENT ON FUNCTION public.get_product_summary() IS 'Per-product booking count and revenue for dashboard table.';
