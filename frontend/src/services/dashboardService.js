/**
 * Dashboard service — server-side aggregates only.
 * Uses Supabase RPCs; no full-table fetch to client.
 */

import { supabase } from '../supabaseClient';

function ensureSupabase() {
  if (!supabase) throw new Error('Supabase client not configured');
}

function safeNum(v) {
  const n = Number(v);
  return typeof n === 'number' && !Number.isNaN(n) ? n : 0;
}

/**
 * Get global dashboard metrics (total seats, reserved, remaining, fill rate %, revenue).
 * Returns { totalSeats, reservedSeats, remainingSeats, fillRatePct, revenue } or null.
 */
export async function getDashboardMetrics() {
  ensureSupabase();
  const { data, error } = await supabase.rpc('get_dashboard_metrics');
  if (error) throw error;
  if (!data) return null;
  const totalSeats = safeNum(data.total_seats);
  const reservedSeats = safeNum(data.reserved_seats);
  return {
    totalSeats,
    reservedSeats,
    remainingSeats: Math.max(0, totalSeats - reservedSeats),
    fillRatePct: totalSeats > 0 ? Math.min(100, (reservedSeats / totalSeats) * 100) : 0,
    revenue: safeNum(data.revenue),
    productCount: safeNum(data.product_count),
    upcomingCount: safeNum(data.upcoming_count),
  };
}

/**
 * Get route-level occupancy for chart. Server-side aggregation.
 * Returns array of { routeId, routeName, productId, productTitle, seatCapacity, reserved, remaining, fillRatePct }.
 */
export async function getRouteOccupancy() {
  ensureSupabase();
  const { data, error } = await supabase.rpc('get_route_occupancy');
  if (error) throw error;
  const rows = Array.isArray(data) ? data : [];
  return rows.map((r) => {
    const seatCapacity = safeNum(r.seat_capacity);
    const reserved = safeNum(r.reserved);
    const occupancy = seatCapacity > 0 ? (reserved / seatCapacity) * 100 : 0;
    const fillFromRpc = typeof r.fill_rate_pct === 'number' && !Number.isNaN(r.fill_rate_pct) ? r.fill_rate_pct : null;
    return {
      routeId: r.route_id,
      routeName: r.route_name ?? '-',
      productId: r.product_id,
      productTitle: r.product_title ?? '-',
      seatCapacity,
      reserved,
      remaining: Math.max(0, seatCapacity - reserved),
      fillRatePct: fillFromRpc !== null ? Math.min(100, fillFromRpc) : Math.min(100, Number(occupancy.toFixed(1))),
    };
  });
}

/**
 * Get product summary for dashboard table (booking count, revenue per product). Server-side aggregation.
 * Returns array of { productId, productTitle, dateDisplay, active, bookingCount, revenue }.
 */
export async function getProductSummary() {
  ensureSupabase();
  const { data, error } = await supabase.rpc('get_product_summary');
  if (error) throw error;
  const rows = Array.isArray(data) ? data : [];
  return rows.map((r) => ({
    productId: r.product_id,
    productTitle: r.product_title ?? '-',
    dateDisplay: r.date_display ?? '-',
    active: r.active !== false,
    exposeStartAt: r.expose_start_at ?? '',
    exposeEndAt: r.expose_end_at ?? '',
    bookingCount: safeNum(r.booking_count),
    revenue: safeNum(r.revenue),
  }));
}
