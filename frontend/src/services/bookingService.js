/**
 * Booking Service — Single source of truth for booking creation and cancellation.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ATOMICITY REQUIREMENT — Seat capacity changes ONLY in DB RPC
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * All changes to routes.reserved (seat capacity / reservation count) MUST
 * happen inside the database via RPC. The frontend must NEVER:
 *   - Manually update routes.reserved (no .update({ reserved: ... }) from client)
 *   - Calculate seat change and write to DB directly (no "read remaining, then
 *     insert booking + update route" in two steps)
 *
 * Why: Two users can read the same "remaining" at the same time and both book,
 * causing overbooking. Only a single DB transaction (RPC) that (1) checks
 * capacity, (2) inserts the booking, and (3) increments routes.reserved under
 * a lock is safe.
 *
 * All booking creation MUST go through createBooking() → RPC create_booking_and_reserve_seats.
 * All cancellation (with seat release) MUST go through cancelBooking() → RPC cancel_booking_and_release_seats.
 * There must be no duplicate reservation logic elsewhere (no reserve-then-insert pattern).
 */

import { supabase } from '../supabaseClient';

/** Map snake_case from DB to camelCase for UI. */
function mapRow(row) {
  if (!row || typeof row !== 'object') return row;
  const mapped = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    mapped[camel] = Array.isArray(v) ? v.map(mapRow) : (v && typeof v === 'object' && !(v instanceof Date) ? mapRow(v) : v);
  }
  return mapped;
}

function ensureSupabase() {
  if (!supabase) throw new Error('Supabase client not configured');
}

/**
 * Create a booking and reserve seats in one atomic operation (RPC).
 * RPC is required so that (1) booking row insert and (2) routes.reserved update
 * run in one transaction with proper locking—otherwise two users can read the
 * same remaining seats and both book, causing overbooking.
 * Params (p_*) must match the DB function create_booking_and_reserve_seats.
 * Returns { success, booking, message } — booking is mapped to camelCase.
 */
export async function createBooking(params) {
  ensureSupabase();
  const mappedParams = {
    p_product_id: params.productId,
    p_route_id: params.routeId,
    p_quantity: params.quantity,
    p_buyer_name: params.buyerName ?? '',
    p_buyer_phone: params.buyerPhone ?? '',
    p_buyer_email: params.buyerEmail ?? '',
    p_product_date: params.productDate ?? '',
    p_product_title: params.productTitle ?? '',
    p_product_venue: params.productVenue ?? '',
    p_trip_type: params.tripType ?? '',
    p_route_name: params.routeName ?? '',
    p_unit_price: params.unitPrice ?? 0,
    p_total_price: params.totalPrice ?? 0,
    p_departure_time: params.departureTime ?? '',
    p_arrival_time: params.arrivalTime ?? '',
    p_return_departure_time: params.returnDepartureTime ?? '',
    p_return_arrival_time: params.returnArrivalTime ?? '',
    p_departure_address: params.departureAddress ?? '',
  };
  if (import.meta.env.DEV) console.log('[bookingService] createBooking RPC', mappedParams);

  const { data, error } = await supabase.rpc('create_booking_and_reserve_seats', mappedParams);
  if (error) {
    if (import.meta.env.DEV) console.warn('[bookingService] create_booking_and_reserve_seats error', error);
    return { success: false, message: error.message || '예약에 실패했습니다.', booking: null };
  }
  const raw = Array.isArray(data) ? (data.length > 0 ? data[0] : null) : data;
  const booking = raw ? mapRow(raw) : null;
  if (import.meta.env.DEV) console.log('[bookingService] createBooking result', { booking, rawId: raw?.id });
  return { success: true, booking, message: null };
}

/**
 * Cancel a booking and release seats in one atomic operation (RPC).
 * RPC ensures the booking status update and routes.reserved decrement are
 * atomic; direct updates could leave seats out of sync.
 * Returns { success, message }.
 */
export async function cancelBooking(bookingId) {
  ensureSupabase();
  const p_booking_id = bookingId;
  if (import.meta.env.DEV) console.log('[bookingService] cancelBooking RPC', { p_booking_id });

  const { error } = await supabase.rpc('cancel_booking_and_release_seats', { p_booking_id });
  if (error) {
    if (import.meta.env.DEV) console.warn('[bookingService] cancel_booking_and_release_seats error', error);
    return { success: false, message: error.message || '취소에 실패했습니다.' };
  }
  if (import.meta.env.DEV) console.log('[bookingService] cancelBooking ok');
  return { success: true, message: null };
}

/**
 * List all bookings (admin). Returns array of bookings in camelCase.
 */
export async function listBookings() {
  ensureSupabase();
  if (import.meta.env.DEV) console.log('[bookingService] listBookings');
  const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = (data ?? []).map(mapRow);
  if (import.meta.env.DEV) console.log('[bookingService] listBookings result count', list.length);
  return list;
}

/**
 * Update booking status only (no seat change). Use for CONFIRMED / PENDING.
 * For cancellation use cancelBooking() RPC so seats are released.
 * Returns { success, message, booking? }.
 */
export async function updateBookingStatus(bookingId, status) {
  ensureSupabase();
  const id = String(bookingId).trim();
  if (!id) return { success: false, message: '예약을 찾을 수 없습니다.' };
  const allowed = ['PENDING', 'CONFIRMED'];
  if (!allowed.includes(status)) {
    return { success: false, message: '허용된 상태만 변경할 수 있습니다. 취소는 취소 버튼을 사용하세요.' };
  }
  if (import.meta.env.DEV) console.log('[bookingService] updateBookingStatus', { id, status });
  const { data, error } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[bookingService] updateBookingStatus error', error);
    return { success: false, message: error.message || '상태 변경에 실패했습니다.' };
  }
  if (import.meta.env.DEV) console.log('[bookingService] updateBookingStatus ok', data?.id);
  return { success: true, booking: data ? mapRow(data) : null, message: null };
}

/**
 * Get a single booking by id. Returns null if not found.
 */
export async function getById(bookingId) {
  if (bookingId === undefined || bookingId === null || bookingId === '') return null;
  ensureSupabase();
  const key = String(bookingId).trim();
  const { data, error } = await supabase.from('bookings').select('*').eq('id', key).maybeSingle();
  if (error) {
    if (import.meta.env.DEV) console.warn('[bookingService.getById]', key, error);
    return null;
  }
  return data ? mapRow(data) : null;
}

/**
 * Get all bookings (client list). Sorted by created_at desc.
 */
export async function getAll() {
  ensureSupabase();
  const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRow);
}

/**
 * Get bookings for a product (admin). productId: string (UUID) or number.
 */
export async function getByProductId(productId) {
  if (productId === undefined || productId === null) return [];
  ensureSupabase();
  const pid = String(productId).trim();
  if (!pid) return [];
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('product_id', pid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRow);
}

/**
 * Get bookings for a route (admin). routeId: string (UUID) or number.
 */
export async function getByRouteId(routeId) {
  if (routeId === undefined || routeId === null) return [];
  ensureSupabase();
  const rid = String(routeId).trim();
  if (!rid) return [];
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('route_id', rid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRow);
}

/**
 * Update booking check-in status (no RPC; only updates bookings row).
 */
export async function updateCheckIn(bookingId) {
  ensureSupabase();
  const id = String(bookingId).trim();
  if (!id) return { success: false, message: '예약을 찾을 수 없습니다.' };
  const { data, error } = await supabase
    .from('bookings')
    .update({ checked_in: true, checked_in_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[bookingService] updateCheckIn error', error);
    return { success: false, message: error.message || '체크인에 실패했습니다.' };
  }
  if (import.meta.env.DEV) console.log('[bookingService] updateCheckIn ok', data?.id);
  return { success: true, booking: data ? mapRow(data) : null };
}

/**
 * Search bookings by id, buyer name, or phone (admin).
 */
export async function searchBookings(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  ensureSupabase();
  const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = (data ?? []).map(mapRow);
  const key = q.toUpperCase();
  const phoneDigits = q.replace(/\D/g, '');
  return list.filter((b) => {
    if (b.id && String(b.id).toUpperCase().includes(key)) return true;
    if (b.buyerName && b.buyerName.toUpperCase().includes(key)) return true;
    if (b.buyerPhone && (b.buyerPhone.replace(/\D/g, '').includes(phoneDigits) || b.buyerPhone.includes(q))) return true;
    return false;
  });
}
