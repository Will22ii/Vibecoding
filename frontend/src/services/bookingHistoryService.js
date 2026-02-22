/**
 * Booking History Service — facade for UI.
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, always uses
 * bookingService (Supabase). Production must never use mockDB or localStorage.
 *
 * Legacy (localStorage) fallback is DEV-only when Supabase is not configured.
 * Seat changes: ONLY via bookingService RPC when Supabase is configured.
 */

import { supabase } from '../supabaseClient';
import * as bookingService from './bookingService';

const STORAGE_KEY = 'shuttlebus_bookings';

export const BOOKING_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
};

export function normalizeBookingId(id) {
  return String(id || '').trim().toUpperCase();
}

/** Production always uses Supabase. Legacy fallback only in DEV when supabase is null. */
function useSupabase() {
  return Boolean(supabase);
}

function ensureNotProductionFallback() {
  if (import.meta.env.PROD && !supabase) {
    throw new Error('Supabase must be configured in production (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).');
  }
}

// ─── Legacy (localStorage) — DEV only when Supabase not configured ───

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const bookings = JSON.parse(raw);
    let migrated = false;
    bookings.forEach((b) => {
      if (!b.status) { b.status = BOOKING_STATUS.CONFIRMED; migrated = true; }
    });
    if (migrated) save(bookings);
    return bookings;
  } catch {
    return [];
  }
}

function save(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch { /* silent */ }
}

function generateBookingId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SB-${ts}-${rand}`;
}

// ─── Public API (async when using Supabase, sync when legacy) ───

/**
 * Get all bookings. Returns Promise when using Supabase.
 */
export function getAll() {
  if (useSupabase()) return bookingService.getAll();
  ensureNotProductionFallback();
  return Promise.resolve(load().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
}

/**
 * Get bookings for a product. Returns Promise when using Supabase.
 */
export function getByProductId(productId) {
  if (useSupabase()) return bookingService.getByProductId(productId);
  ensureNotProductionFallback();
  const pid = Number(productId);
  return Promise.resolve(
    load()
      .filter((b) => Number(b.productId) === pid)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  );
}

/**
 * Get one booking by id. Returns Promise when using Supabase.
 */
export function getById(bookingId) {
  if (useSupabase()) return bookingService.getById(bookingId);
  ensureNotProductionFallback();
  const key = normalizeBookingId(bookingId);
  if (!key) return Promise.resolve(null);
  const b = load().find((x) => normalizeBookingId(x.id) === key) || null;
  return Promise.resolve(b);
}

/**
 * Search bookings (admin). Returns Promise when using Supabase.
 */
export function searchBookings(query) {
  if (useSupabase()) return bookingService.searchBookings(query);
  ensureNotProductionFallback();
  const q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  const key = q.toUpperCase();
  const phoneDigits = q.replace(/\D/g, '');
  const list = load().filter((b) => {
    if (normalizeBookingId(b.id) === key || (b.id && normalizeBookingId(b.id).includes(key))) return true;
    if (b.buyerName && b.buyerName.toUpperCase().includes(key)) return true;
    if (b.buyerPhone && (b.buyerPhone.replace(/\D/g, '').includes(phoneDigits) || b.buyerPhone.includes(q))) return true;
    return false;
  }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return Promise.resolve(list);
}

/**
 * Create booking and reserve seats (atomic via RPC when Supabase is used).
 * Returns Promise<booking>. Throws or returns { success: false } on failure.
 */
export function add(data) {
  if (useSupabase()) {
    return bookingService.createBooking({
      productId: data.productId,
      routeId: data.routeId,
      quantity: data.quantity,
      buyerName: data.buyerName ?? '',
      buyerPhone: data.buyerPhone ?? '',
      buyerEmail: data.buyerEmail ?? '',
      productDate: data.productDate ?? '',
      productTitle: data.productTitle ?? '',
      productVenue: data.productVenue ?? '',
      tripType: data.tripType ?? '',
      routeName: data.routeName ?? '',
      unitPrice: data.unitPrice ?? 0,
      totalPrice: data.totalPrice ?? 0,
      departureTime: data.departureTime ?? '',
      arrivalTime: data.arrivalTime ?? '',
      returnDepartureTime: data.returnDepartureTime ?? '',
      returnArrivalTime: data.returnArrivalTime ?? '',
      departureAddress: data.departureAddress ?? '',
    }).then((res) => {
      if (!res.success) throw new Error(res.message || '예약에 실패했습니다.');
      return res.booking;
    });
  }
  ensureNotProductionFallback();
  const bookings = load();
  const id = generateBookingId();
  const booking = {
    id,
    productId: data.productId,
    productTitle: data.productTitle,
    productDate: data.productDate,
    productVenue: data.productVenue,
    tripType: data.tripType,
    routeId: data.routeId,
    routeName: data.routeName,
    quantity: data.quantity,
    unitPrice: data.unitPrice,
    totalPrice: data.totalPrice,
    buyerName: data.buyerName || '',
    buyerPhone: data.buyerPhone || '',
    buyerEmail: data.buyerEmail || '',
    departureTime: data.departureTime || '',
    arrivalTime: data.arrivalTime || '',
    returnDepartureTime: data.returnDepartureTime || '',
    returnArrivalTime: data.returnArrivalTime || '',
    departureAddress: data.departureAddress || '',
    status: BOOKING_STATUS.CONFIRMED,
    checkedIn: false,
    checkedInAt: null,
    createdAt: Date.now(),
  };
  bookings.push(booking);
  if (!save(bookings)) throw new Error('저장에 실패했습니다. 저장 공간을 확인한 뒤 다시 시도해 주세요.');
  return Promise.resolve(booking);
}

/**
 * Check-in a booking. Returns Promise<{ success, message, booking? }>.
 */
export function checkIn(bookingId) {
  if (useSupabase()) return bookingService.updateCheckIn(bookingId);
  ensureNotProductionFallback();
  const bookings = load();
  const key = normalizeBookingId(bookingId);
  const booking = key ? bookings.find((b) => normalizeBookingId(b.id) === key) : null;
  if (!booking) return Promise.resolve({ success: false, message: '예약을 찾을 수 없습니다.' });
  if (booking.status === BOOKING_STATUS.CANCELLED)
    return Promise.resolve({ success: false, message: '취소된 예약입니다.' });
  if (booking.checkedIn)
    return Promise.resolve({ success: false, message: '이미 체크인된 예약입니다.', alreadyCheckedIn: true });
  booking.checkedIn = true;
  booking.checkedInAt = Date.now();
  if (!save(bookings)) return Promise.resolve({ success: false, message: '저장에 실패했습니다.' });
  return Promise.resolve({ success: true, booking: { ...booking } });
}

/**
 * Cancel booking and release seats (atomic via RPC when Supabase is used).
 * Returns Promise<{ success, message, booking?, routeRemaining?, routeStatus? }>.
 */
export function cancelBooking(bookingId) {
  if (useSupabase()) {
    return bookingService.cancelBooking(bookingId).then((res) => ({
      success: res.success,
      message: res.message,
      booking: res.booking ?? undefined,
    }));
  }
  ensureNotProductionFallback();
  const bookings = load();
  const key = normalizeBookingId(bookingId);
  const booking = key ? bookings.find((b) => normalizeBookingId(b.id) === key) : null;
  if (!booking) return Promise.resolve({ success: false, message: '예약을 찾을 수 없습니다.' });
  if (booking.status === BOOKING_STATUS.CANCELLED)
    return Promise.resolve({ success: false, message: '이미 취소된 예약입니다.' });
  if (booking.checkedIn)
    return Promise.resolve({ success: false, message: '체크인 완료된 예약은 취소할 수 없습니다.' });
  booking.status = BOOKING_STATUS.CANCELLED;
  booking.cancelledAt = Date.now();
  if (!save(bookings)) return Promise.resolve({ success: false, message: '저장에 실패했습니다.' });
  return Promise.resolve({ success: true, booking: { ...booking } });
}
