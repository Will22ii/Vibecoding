/**
 * Route Service — Supabase only.
 *
 * 노선 CRUD + 상태 유틸리티. reserved는 프론트에서 절대 수정하지 않으며,
 * 좌석 변동은 booking RPC(create_booking_and_reserve_seats / cancel_booking_and_release_seats)에서만 수행.
 */

import { supabase } from '../supabaseClient';
import * as bookingService from './bookingService';

// ─── Constants (no mockDB) ───

export const ROUTE_STATUS = {
  RECRUITING: 'RECRUITING',
  CONFIRMED: 'CONFIRMED',
  SOLD_OUT: 'SOLD_OUT',
  CLOSED: 'CLOSED',
  INACTIVE: 'INACTIVE',
};

export const PUBLIC_STATUS = {
  AVAILABLE: 'AVAILABLE',
  CONFIRMED: 'CONFIRMED',
  SOLD_OUT: 'SOLD_OUT',
};

const STATUS_LABEL_MAP = {
  [ROUTE_STATUS.RECRUITING]: { text: '모집중', color: '#dd6b20' },
  [ROUTE_STATUS.CONFIRMED]: { text: '출발확정', color: '#38a169' },
  [ROUTE_STATUS.SOLD_OUT]: { text: '매진', color: '#e53e3e' },
  [ROUTE_STATUS.CLOSED]: { text: '마감', color: '#718096' },
  [ROUTE_STATUS.INACTIVE]: { text: '비활성', color: '#94a3b8' },
};

const PUBLIC_LABEL_MAP = {
  [PUBLIC_STATUS.AVAILABLE]: { text: '예약 가능', color: '#1a73e8' },
  [PUBLIC_STATUS.CONFIRMED]: { text: '출발 확정', color: '#38a169' },
  [PUBLIC_STATUS.SOLD_OUT]: { text: '매진', color: '#a0aec0' },
};

// ─── Mapping ───

function mapRow(row) {
  if (!row || typeof row !== 'object') return row;
  const mapped = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    mapped[camel] = Array.isArray(v) ? v.map(mapRow) : (v && typeof v === 'object' && !(v instanceof Date) ? mapRow(v) : v);
  }
  return mapped;
}

function toSnake(obj) {
  if (obj == null || typeof obj !== 'object') return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    const snake = k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    out[snake] = Array.isArray(v) ? v : (v && typeof v === 'object' && !(v instanceof Date) ? toSnake(v) : v);
  }
  return out;
}

function ensureSupabase() {
  if (!supabase) throw new Error('Supabase client not configured');
}

/** Normalize product id (UUID string). Matches productService.toProductId. */
function toProductId(productId) {
  if (productId === undefined || productId === null) return null;
  const s = String(productId).trim();
  return s || null;
}

// ─── Client-side status helpers (pure; no DB) ───

function computeStatus(route) {
  if (!route) return ROUTE_STATUS.RECRUITING;
  if (route.status === ROUTE_STATUS.CLOSED || route.status === ROUTE_STATUS.INACTIVE) return route.status;
  const cap = route.seatCapacity ?? 0;
  const res = route.reserved ?? 0;
  const min = route.minCapacity ?? 0;
  if (cap - res <= 0) return ROUTE_STATUS.SOLD_OUT;
  if (res >= min) return ROUTE_STATUS.CONFIRMED;
  return ROUTE_STATUS.RECRUITING;
}

/** Prefer DB-provided route.remaining; no frontend (capacity - reserved) calculation here. */
function safeNum(v) {
  const n = Number(v);
  return typeof n === 'number' && !Number.isNaN(n) ? n : 0;
}

/** Use only route.remaining (set when fetching). No frontend (capacity - reserved) math. */
export function getRemaining(route) {
  if (!route || typeof route !== 'object') return 0;
  if (typeof route.remaining === 'number' && !Number.isNaN(route.remaining)) return Math.max(0, route.remaining);
  return 0;
}

/** Set remaining on route from DB columns (for routes fetched directly, e.g. getByProductId). */
function setRouteRemaining(route) {
  if (!route || typeof route !== 'object') return;
  const cap = safeNum(route.seatCapacity ?? route.seat_capacity);
  const res = safeNum(route.reserved);
  route.remaining = Math.max(0, cap - res);
}

export function getStatus(route) {
  return route?.status ?? ROUTE_STATUS.RECRUITING;
}

export function getStatusLabel(route) {
  const status = route?.status ?? ROUTE_STATUS.RECRUITING;
  return STATUS_LABEL_MAP[status] || STATUS_LABEL_MAP[ROUTE_STATUS.RECRUITING];
}

export function isBookable(route) {
  const s = route?.status;
  return s === ROUTE_STATUS.RECRUITING || s === ROUTE_STATUS.CONFIRMED;
}

export function getPublicStatus(route) {
  if (!route) return PUBLIC_STATUS.AVAILABLE;
  const s = route.status;
  if (s === ROUTE_STATUS.SOLD_OUT || s === ROUTE_STATUS.CLOSED || s === ROUTE_STATUS.INACTIVE)
    return PUBLIC_STATUS.SOLD_OUT;
  if (s === ROUTE_STATUS.CONFIRMED) return PUBLIC_STATUS.CONFIRMED;
  return PUBLIC_STATUS.AVAILABLE;
}

export function getPublicStatusLabel(route) {
  const ps = getPublicStatus(route);
  return PUBLIC_LABEL_MAP[ps];
}

// ─── Data Access (Supabase) ───

/**
 * Get all routes for a product. Returns Promise<route[]> (camelCase).
 */
export async function getByProductId(productId) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (pid == null) {
    if (import.meta.env.DEV) console.log('[routeService] getByProductId: invalid productId', productId);
    return [];
  }
  if (import.meta.env.DEV) console.log('[routeService] getByProductId (Supabase)', pid);
  const { data, error } = await supabase
    .from('routes')
    .select('*')
    .eq('product_id', pid)
    .order('id');
  if (error) throw error;
  const list = (data ?? []).map(mapRow);
  list.forEach(setRouteRemaining);
  if (import.meta.env.DEV) console.log('[routeService] getByProductId result count', list.length);
  return list;
}

/**
 * Get routes for a product filtered by trip type. Returns Promise<route[]>.
 */
export async function getByProductIdAndType(productId, tripType) {
  const routes = await getByProductId(productId);
  if (!tripType) return routes;
  return routes.filter((r) => (r.tripType ?? r.trip_type) === tripType);
}

/**
 * Create a route. reserved is set to 0 in DB; never passed from frontend.
 * Returns Promise<route | null> (camelCase).
 */
export async function create(productId, routeData) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (pid == null) {
    if (import.meta.env.DEV) console.warn('[routeService] create: invalid productId', productId);
    return null;
  }
  const payload = toSnake({
    productId: pid,
    tripType: routeData.tripType ?? '행사장행',
    name: routeData.name ?? '',
    price: routeData.price ?? 5000,
    seatCapacity: routeData.seatCapacity ?? 45,
    minCapacity: routeData.minCapacity ?? 10,
    reserved: 0,
    status: ROUTE_STATUS.RECRUITING,
    departureTime: routeData.departureTime ?? '',
    arrivalTime: routeData.arrivalTime ?? '',
    departureAddress: routeData.departureAddress ?? '',
    returnDepartureTime: routeData.returnDepartureTime ?? '',
    returnArrivalTime: routeData.returnArrivalTime ?? '',
  });
  if (import.meta.env.DEV) console.log('[routeService] create (Supabase)', { productId: pid, name: payload.name });
  const { data, error } = await supabase.from('routes').insert(payload).select().single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[routeService] create error', error);
    throw error;
  }
  if (import.meta.env.DEV) console.log('[routeService] create result id', data?.id);
  return data ? mapRow(data) : null;
}

/**
 * Update route. reserved is NEVER sent; only capacity/schedule/name etc.
 * Returns Promise<route | null>.
 */
export async function update(productId, routeId, data) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (pid == null) return null;
  const routeIdStr = String(routeId ?? '').trim();
  if (!routeIdStr) return null;

  const payload = toSnake({
    tripType: data.tripType,
    name: data.name,
    price: data.price,
    seatCapacity: data.seatCapacity,
    minCapacity: data.minCapacity,
    departureTime: data.departureTime,
    arrivalTime: data.arrivalTime,
    departureAddress: data.departureAddress,
    returnDepartureTime: data.returnDepartureTime,
    returnArrivalTime: data.returnArrivalTime,
  });
  delete payload.reserved;

  if (import.meta.env.DEV) console.log('[routeService] update (Supabase)', { productId: pid, routeId: routeIdStr });
  const { data: updated, error } = await supabase
    .from('routes')
    .update(payload)
    .eq('id', routeIdStr)
    .eq('product_id', pid)
    .select()
    .single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[routeService] update error', error);
    throw error;
  }
  return updated ? mapRow(updated) : null;
}

/**
 * Remove route. Checks confirmed bookings via bookingService (Supabase); no mockDB.
 * Returns Promise<{ success: boolean, message?: string }>.
 */
export async function remove(productId, routeId) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (pid == null) return { success: false, message: '상품을 찾을 수 없습니다.' };
  const routeIdStr = String(routeId ?? '').trim();
  if (!routeIdStr) return { success: false, message: '노선을 찾을 수 없습니다.' };

  const bookings = await bookingService.getByProductId(pid);
  const hasConfirmed = Array.isArray(bookings) && bookings.some(
    (b) => String(b.routeId) === routeIdStr && b.status === 'CONFIRMED'
  );
  if (hasConfirmed) {
    return { success: false, message: '예약이 있는 노선은 삭제할 수 없습니다. 비활성(마감) 처리해 주세요.' };
  }

  if (import.meta.env.DEV) console.log('[routeService] remove (Supabase)', { productId: pid, routeId: routeIdStr });
  const { error } = await supabase
    .from('routes')
    .delete()
    .eq('id', routeIdStr)
    .eq('product_id', pid);
  if (error) {
    if (import.meta.env.DEV) console.warn('[routeService] remove error', error);
    return { success: false, message: error.message || '노선을 찾을 수 없습니다.' };
  }
  if (import.meta.env.DEV) console.log('[routeService] remove ok');
  return { success: true };
}

/**
 * Set route status to INACTIVE.
 */
export async function setInactive(productId, routeId) {
  return updateRouteStatus(productId, routeId, ROUTE_STATUS.INACTIVE);
}

/**
 * Set route status to CLOSED.
 */
export async function close(productId, routeId) {
  return updateRouteStatus(productId, routeId, ROUTE_STATUS.CLOSED);
}

/**
 * Set route status back to RECRUITING (reopen). DB reserved/seat_capacity unchanged.
 */
export async function reopen(productId, routeId) {
  return updateRouteStatus(productId, routeId, ROUTE_STATUS.RECRUITING);
}

async function updateRouteStatus(productId, routeId, status) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (pid == null) return null;
  const routeIdStr = String(routeId ?? '').trim();
  if (!routeIdStr) return null;

  if (import.meta.env.DEV) console.log('[routeService] updateRouteStatus (Supabase)', { routeId: routeIdStr, status });
  const { data, error } = await supabase
    .from('routes')
    .update({ status })
    .eq('id', routeIdStr)
    .eq('product_id', pid)
    .select()
    .single();
  if (error) {
    if (import.meta.env.DEV) console.warn('[routeService] updateRouteStatus error', error);
    throw error;
  }
  return data ? mapRow(data) : null;
}

// ─── Internal Status → CSS (어드민용) ───

const STATUS_CSS_MAP = {
  [ROUTE_STATUS.RECRUITING]: 'badge--recruiting',
  [ROUTE_STATUS.CONFIRMED]: 'badge--confirmed',
  [ROUTE_STATUS.SOLD_OUT]: 'badge--sold-out',
  [ROUTE_STATUS.CLOSED]: 'badge--closed',
  [ROUTE_STATUS.INACTIVE]: 'badge--closed',
};

export function statusToCssClass(status) {
  return STATUS_CSS_MAP[status] || '';
}

// ─── Public Status (고객 노출용) ───

const PUBLIC_CSS_MAP = {
  [PUBLIC_STATUS.AVAILABLE]: 'badge--available',
  [PUBLIC_STATUS.CONFIRMED]: 'badge--confirmed',
  [PUBLIC_STATUS.SOLD_OUT]: 'badge--sold-out',
};

export function publicStatusToCssClass(route) {
  const ps = getPublicStatus(route);
  return PUBLIC_CSS_MAP[ps] || '';
}

export function publicStatusValueToCssClass(ps) {
  return PUBLIC_CSS_MAP[ps] || '';
}

const PUBLIC_LABEL_TEXT = {
  [PUBLIC_STATUS.AVAILABLE]: '예약 가능',
  [PUBLIC_STATUS.CONFIRMED]: '출발 확정',
  [PUBLIC_STATUS.SOLD_OUT]: '매진',
};

export function publicStatusText(ps) {
  return PUBLIC_LABEL_TEXT[ps] || '';
}
