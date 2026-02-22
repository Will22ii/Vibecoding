/**
 * Product Service — Supabase only (no localStorage).
 */

import { supabase } from '../supabaseClient';

/** Safe number for seat math; avoids NaN. */
function safeNum(v) {
  const n = Number(v);
  return typeof n === 'number' && !Number.isNaN(n) ? n : 0;
}

/** Set remaining on a route from DB columns (seat_capacity/seatCapacity, reserved). Call after mapRow. */
function setRouteRemaining(route) {
  if (!route || typeof route !== 'object') return;
  const cap = safeNum(route.seatCapacity ?? route.seat_capacity);
  const res = safeNum(route.reserved);
  route.remaining = Math.max(0, cap - res);
}

/** Map snake_case keys to camelCase for UI compatibility. */
function mapRow(row) {
  if (!row || typeof row !== 'object') return row;
  const mapped = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    mapped[camel] = Array.isArray(v) ? v.map(mapRow) : (v && typeof v === 'object' && !(v instanceof Date) ? mapRow(v) : v);
  }
  return mapped;
}

/** CamelCase -> snake_case for Supabase payloads. */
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

/** Normalize product id for Supabase (UUID string). Do not use Number(id). */
function toProductId(id) {
  if (id === undefined || id === null) return null;
  const s = String(id).trim();
  return s || null;
}

/** Fetch all products from Supabase with nested routes. */
export async function getProducts() {
  ensureSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      routes(*)
    `);
  if (error) throw error;
  const list = (data ?? []).map(mapRow);
  list.forEach((p) => { (p.routes ?? []).forEach(setRouteRemaining); });
  return list;
}

export async function getAll() {
  return getProducts();
}

export async function getActive() {
  const list = await getProducts();
  return list.filter((p) => p.active !== false);
}

/** Fetch single product by id (with routes). Returns null if not found. Id must be string (UUID). */
export async function getById(id) {
  const productId = toProductId(id);
  if (!productId) return null;
  ensureSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(`*, routes(*)`)
    .eq('id', productId)
    .maybeSingle();
  if (import.meta.env.DEV) {
    console.debug('[productService.getById]', { id: productId, hasData: !!data, error: error?.message });
  }
  if (error) {
    if (import.meta.env.DEV) console.warn('[productService.getById] Supabase error', error);
    return null;
  }
  const mapped = data ? mapRow(data) : null;
  if (mapped && !Array.isArray(mapped.routes)) mapped.routes = [];
  if (mapped?.routes) mapped.routes.forEach(setRouteRemaining);
  return mapped;
}

/** Create product (Supabase). Returns created product or null. */
export async function create(productData) {
  ensureSupabase();
  const payload = toSnake({
    title: productData.title ?? '무제',
    category: productData.category ?? '콘서트',
    venue: productData.venue ?? '',
    dates: productData.dates ?? [],
    thumbnail: productData.thumbnail ?? '',
    detailImages: productData.detailImages ?? [],
    description: productData.description ?? '',
    active: true,
    exposeStartAt: productData.exposeStartAt ?? new Date().toISOString().slice(0, 10),
    exposeEndAt: productData.exposeEndAt ?? '2099-12-31',
  });
  const { data, error } = await supabase.from('products').insert(payload).select().single();
  if (error) throw error;
  return mapRow(data);
}

/**
 * Create product + routes in one step. Input: { meta, schedule, routeConfigs }.
 */
export async function createWithRoutes(input) {
  ensureSupabase();
  const { meta = {}, schedule = [], routeConfigs = [] } = input;
  if (!schedule?.length || !routeConfigs?.length) return null;
  const dates = schedule.map((s) => s.date).filter(Boolean);
  if (dates.length === 0) return null;

  const firstSchedule = schedule[0];
  const totalRounds = Math.min(3, Math.max(1, firstSchedule?.totalRounds || 1));
  const defaultRoundTimes = firstSchedule?.roundTimes || [];
  const venue = meta.venue || '';

  const productPayload = toSnake({
    title: meta.name || meta.title || '무제',
    category: meta.category || '콘서트',
    venue,
    dates,
    thumbnail: meta.thumbnail ?? '',
    detailImages: Array.isArray(meta.detailImages) ? meta.detailImages : [],
    description: meta.description ?? '',
    active: true,
    exposeStartAt: meta.exposeStartAt || dates[0] || new Date().toISOString().slice(0, 10),
    exposeEndAt: meta.exposeEndAt || dates[dates.length - 1] || '2099-12-31',
  });
  const { data: newProduct, error: productError } = await supabase.from('products').insert(productPayload).select().single();
  if (productError) throw productError;
  const productId = newProduct.id;

  for (const cfg of routeConfigs) {
    const perRound = cfg.perRoundTimes || [];
    for (let roundIndex = 0; roundIndex < totalRounds; roundIndex++) {
      const defaultTimes = defaultRoundTimes[roundIndex] || {};
      const override = perRound[roundIndex] || {};
      const departureTime = override.departureTime ?? defaultTimes.departureTime ?? '';
      const arrivalTime = override.arrivalTime ?? defaultTimes.arrivalTime ?? '';
      const returnDepartureTime = override.returnDepartureTime ?? defaultTimes.returnDepartureTime ?? (cfg.returnTimeOverride || '').split(/[~-]/)[0]?.trim() ?? '';
      const returnArrivalTime = override.returnArrivalTime ?? defaultTimes.returnArrivalTime ?? (cfg.returnTimeOverride || '').split(/[~-]/)[1]?.trim() ?? '';
      const roundSuffix = totalRounds > 1 ? ` (${roundIndex + 1}회)` : '';
      const routeName = venue ? `${cfg.name} → ${venue}${roundSuffix}` : `${cfg.name}${roundSuffix}`;
      const routePayload = toSnake({
        productId,
        tripType: cfg.tripType || '행사장행',
        name: routeName,
        price: cfg.price ?? 5000,
        seatCapacity: cfg.seatCapacity ?? 45,
        minCapacity: cfg.minCapacity ?? 15,
        reserved: 0,
        status: 'RECRUITING',
        departureTime,
        arrivalTime,
        departureAddress: cfg.departureAddress ?? '',
        returnDepartureTime: cfg.tripType === '왕복' ? returnDepartureTime : '',
        returnArrivalTime: cfg.tripType === '왕복' ? returnArrivalTime : '',
      });
      const { error: routeError } = await supabase.from('routes').insert(routePayload);
      if (routeError) throw routeError;
    }
  }
  return mapRow({ ...newProduct, routes: [] });
}

export async function activate(productId) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (!pid) return false;
  const { error } = await supabase.from('products').update({ active: true }).eq('id', pid);
  if (error) throw error;
  return true;
}

export async function deactivate(productId) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (!pid) return false;
  const { error } = await supabase.from('products').update({ active: false }).eq('id', pid);
  if (error) throw error;
  return true;
}

/** 상품 메타/노출/이미지 업데이트. 실패 시 null. */
export async function updateProduct(productId, updates) {
  ensureSupabase();
  const pid = toProductId(productId);
  if (!pid) return null;
  const allowed = ['title', 'exposeStartAt', 'exposeEndAt', 'thumbnail', 'detailImages', 'description', 'category', 'venue'];
  const filtered = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) filtered[key] = updates[key];
  });
  if (Object.keys(filtered).length === 0) return null;
  const payload = toSnake(filtered);
  const { data, error } = await supabase.from('products').update(payload).eq('id', pid).select().single();
  if (error) return null;
  return mapRow(data);
}

export function getLastDate(product) {
  if (!product?.dates?.length) return null;
  return product.dates[product.dates.length - 1];
}

export function getFirstDate(product) {
  if (!product?.dates?.length) return null;
  return product.dates[0];
}

export function isExpired(product) {
  const last = getLastDate(product);
  if (!last) return false;
  return new Date(last + 'T23:59:59') < new Date();
}

export function isExposed(product) {
  if (!product || product.active === false) return false;
  const now = new Date();
  if (product.exposeStartAt) {
    const start = new Date(product.exposeStartAt + 'T00:00:00');
    if (now < start) return false;
  }
  if (product.exposeEndAt) {
    const end = new Date(product.exposeEndAt + 'T23:59:59');
    if (now > end) return false;
  }
  return true;
}

/** Returns exposed products (async). */
export async function getExposed() {
  const active = await getActive();
  return active.filter(isExposed);
}

export function getDateDisplay(product) {
  if (!product?.dates?.length) return '-';
  if (product.dates.length === 1) return product.dates[0];
  return `${product.dates[0]} ~ ${product.dates[product.dates.length - 1]}`;
}

/** 노출 상태 텍스트 (고객/어드민 공통) */
export function getExposureStatusText(product) {
  if (!product) return '종료';
  if (product.active === false) return '비활성';
  if (isExpired(product)) return '종료';
  if (isExposed(product)) return '노출중';
  return '노출 예정';
}

/** 어드민용: 노출 상태 텍스트 + 뱃지 CSS 클래스 */
export function getExposureStatusForAdmin(product) {
  const text = getExposureStatusText(product);
  const cls =
    text === '노출중' ? 'adm-badge--live' :
    text === '노출 예정' ? 'adm-badge--soon' :
    'adm-badge--off';
  return { text, cls };
}
