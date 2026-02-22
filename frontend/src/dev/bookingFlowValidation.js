/**
 * End-to-end booking flow validation (DEV only).
 * Run from browser console: window.__runBookingFlowValidation()
 * Or with product/route: window.__runBookingFlowValidation({ productId: 1, routeId: '...' })
 *
 * Confirms: no overbooking possible; seat changes only via RPC; overbook attempt fails; cancel releases seats; concurrent bookings — only one wins.
 */

import * as productService from '../services/productService';
import * as bookingService from '../services/bookingService';
import { getRemaining } from '../services/routeService';

const DEV = typeof import.meta !== 'undefined' && import.meta.env?.DEV;

function log(...args) {
  if (DEV) console.log('[BookingFlowValidation]', ...args);
}

function logOk(msg) {
  if (DEV) console.log('[BookingFlowValidation] ✅', msg);
}

function logFail(msg) {
  if (DEV) console.warn('[BookingFlowValidation] ❌', msg);
}

/** Find a product and route with at least minRemaining seats. */
async function findProductAndRoute(minRemaining = 5) {
  const products = await productService.getProducts();
  for (const p of products || []) {
    const routes = Array.isArray(p.routes) ? p.routes : [];
    for (const r of routes) {
      const rem = getRemaining(r);
      if (rem >= minRemaining) {
        return { product: p, route: r };
      }
    }
  }
  return null;
}

/** Refetch product and get route by id. */
async function getRouteState(productId, routeId) {
  const product = await productService.getById(productId);
  if (!product?.routes) return null;
  const route = product.routes.find((r) => r.id === routeId || r.id === String(routeId));
  return route ? { product, route } : null;
}

/** Build minimal booking payload for createBooking RPC. */
function buildBookingPayload(product, route, quantity, overrides = {}) {
  const productDate = (product.dates && product.dates[0]) || new Date().toISOString().slice(0, 10);
  return {
    productId: product.id,
    routeId: route.id,
    quantity,
    buyerName: overrides.buyerName ?? 'Validation Test',
    buyerPhone: overrides.buyerPhone ?? '01000000000',
    buyerEmail: overrides.buyerEmail ?? '',
    productDate,
    productTitle: product.title ?? 'Test Product',
    productVenue: product.venue ?? '',
    tripType: route.tripType ?? '행사장행',
    routeName: route.name ?? 'Test Route',
    unitPrice: route.price ?? 5000,
    totalPrice: (route.price ?? 5000) * quantity,
    departureTime: route.departureTime ?? '',
    arrivalTime: route.arrivalTime ?? '',
    returnDepartureTime: route.returnDepartureTime ?? '',
    returnArrivalTime: route.returnArrivalTime ?? '',
    departureAddress: route.departureAddress ?? '',
    ...overrides,
  };
}

/**
 * Run the four validation scenarios. Uses real Supabase RPC.
 * @param { { productId?: number, routeId?: string } } options - Optional. If not set, picks first product/route with ≥5 remaining.
 * @returns { Promise<{ ok: boolean, results: object }> }
 */
export async function runBookingFlowValidation(options = {}) {
  if (!DEV) {
    console.warn('[BookingFlowValidation] Run only in DEV (import.meta.env.DEV).');
    return { ok: false, results: {} };
  }

  log('Starting end-to-end booking flow validation (RPC only; no overbooking).');
  let productId = options.productId;
  let routeId = options.routeId;
  let product = options.product;
  let route = options.route;

  if (!product || !route) {
    if (productId && routeId) {
      const state = await getRouteState(productId, routeId);
      if (!state) {
        logFail('Product or route not found. Provide productId/routeId or leave unset to auto-pick.');
        return { ok: false, results: {} };
      }
      product = state.product;
      route = state.route;
      productId = product.id;
      routeId = route.id;
    } else {
      const found = await findProductAndRoute(5);
      if (!found) {
        logFail('No product with a route that has ≥5 remaining seats. Create one in Supabase or pass productId/routeId.');
        return { ok: false, results: {} };
      }
      product = found.product;
      route = found.route;
      productId = product.id;
      routeId = route.id;
      log('Using product', productId, 'route', routeId, '| remaining', getRemaining(route));
    }
  }

  const results = { scenario1: false, scenario2: false, scenario3: false, scenario4: false };
  let bookingIdToCancel = null;
  const createdBookingIds = [];

  try {
    // ─── 1) Customer booking: 5 seats left → book 3 → reserved +3, remaining 2 ───
    log('1) Customer booking: route has', getRemaining(route), 'seats left; booking 3...');
    const reservedBefore1 = route.reserved ?? 0;
    const remainingBefore1 = getRemaining(route);
    if (remainingBefore1 < 3) {
      logFail('Scenario 1 skipped: need at least 3 remaining (have ' + remainingBefore1 + ').');
    } else {
      const res1 = await bookingService.createBooking(buildBookingPayload(product, route, 3));
      if (!res1.success || !res1.booking) {
        logFail('Scenario 1: createBooking(3) failed:', res1.message);
      } else {
        bookingIdToCancel = res1.booking.id;
        createdBookingIds.push(res1.booking.id);
        const state1 = await getRouteState(productId, routeId);
        if (!state1) {
          logFail('Scenario 1: could not refetch route after booking.');
        } else {
          const reservedAfter1 = state1.route.reserved ?? 0;
          const remainingAfter1 = getRemaining(state1.route);
          const reservedDelta = reservedAfter1 - reservedBefore1;
          if (reservedDelta === 3 && remainingAfter1 === remainingBefore1 - 3) {
            logOk('Scenario 1: reserved increased by 3, remaining = ' + remainingAfter1);
            results.scenario1 = true;
          } else {
            logFail('Scenario 1: expected reserved +3 and remaining ' + (remainingBefore1 - 3) + ', got reserved +' + reservedDelta + ' remaining ' + remainingAfter1);
          }
        }
      }
    }

    // Refetch for scenario 2 (remaining should be 2 if scenario 1 passed)
    const stateBefore2 = await getRouteState(productId, routeId);
    const remainingBefore2 = stateBefore2 ? getRemaining(stateBefore2.route) : 0;

    // ─── 2) Overbooking: remaining 2 → attempt 3 → must fail ───
    log('2) Overbooking attempt: remaining', remainingBefore2, ', attempting quantity 3...');
    const res2 = await bookingService.createBooking(buildBookingPayload(product, route, 3));
    if (!res2.success) {
      logOk('Scenario 2: overbooking correctly rejected.');
      results.scenario2 = true;
    } else {
      logFail('Scenario 2: overbooking should have failed but succeeded. Booking id:', res2.booking?.id);
      if (res2.booking?.id) createdBookingIds.push(res2.booking.id);
    }

    // ─── 3) Cancellation: cancel first booking → reserved decreases ───
    log('3) Cancellation: cancelling first booking...');
    if (!bookingIdToCancel) {
      logFail('Scenario 3 skipped: no booking to cancel.');
    } else {
      const stateBefore3 = await getRouteState(productId, routeId);
      const reservedBefore3 = stateBefore3 ? (stateBefore3.route.reserved ?? 0) : 0;
      const res3 = await bookingService.cancelBooking(bookingIdToCancel);
      if (!res3.success) {
        logFail('Scenario 3: cancelBooking failed:', res3.message);
      } else {
        const stateAfter3 = await getRouteState(productId, routeId);
        const reservedAfter3 = stateAfter3 ? (stateAfter3.route.reserved ?? 0) : 0;
        if (reservedAfter3 === reservedBefore3 - 3) {
          logOk('Scenario 3: reserved decreased by 3 after cancel.');
          results.scenario3 = true;
        } else {
          logFail('Scenario 3: expected reserved -3, got reserved ' + reservedAfter3 + ' (was ' + reservedBefore3 + ').');
        }
      }
    }

    // ─── 4) Concurrent: two bookings for last seat → only one succeeds ───
    log('4) Concurrent: setting up 1 remaining seat then two simultaneous bookings...');
    const stateBefore4 = await getRouteState(productId, routeId);
    const remainingBefore4 = stateBefore4 ? getRemaining(stateBefore4.route) : 0;
    const prod4 = stateBefore4?.product ?? product;
    const route4 = stateBefore4?.route ?? route;
    if (remainingBefore4 < 1) {
      logFail('Scenario 4 skipped: need at least 1 remaining (have ' + remainingBefore4 + ').');
    } else {
      const bookFour = remainingBefore4 >= 4
        ? await bookingService.createBooking(buildBookingPayload(prod4, route4, 4))
        : null;
      if (bookFour?.success?.booking?.id) createdBookingIds.push(bookFour.booking.id);
      const stateMid = await getRouteState(productId, routeId);
      const prodMid = stateMid?.product ?? prod4;
      const routeMid = stateMid?.route ?? route4;
      if (stateMid && getRemaining(stateMid.route) < 1) {
        log('4) Route already has 0 remaining; running concurrent booking of 1 each.');
      }
      const payload1 = buildBookingPayload(prodMid, routeMid, 1, { buyerName: 'Concurrent A' });
      const payload2 = buildBookingPayload(prodMid, routeMid, 1, { buyerName: 'Concurrent B' });
      const [concurrent1, concurrent2] = await Promise.all([
        bookingService.createBooking(payload1),
        bookingService.createBooking(payload2),
      ]);
      const successCount = [concurrent1, concurrent2].filter((r) => r.success).length;
      const stateAfter4 = await getRouteState(productId, routeId);
      const remainingAfter4 = stateAfter4 ? getRemaining(stateAfter4.route) : -1;
      if (successCount === 1 && remainingAfter4 === 0) {
        logOk('Scenario 4: only one of two concurrent bookings succeeded; remaining = 0. No overbooking.');
        results.scenario4 = true;
      } else {
        logFail('Scenario 4: expected exactly 1 success and 0 remaining; got ' + successCount + ' success(es), remaining ' + remainingAfter4);
      }
      if (concurrent1.success?.booking?.id) createdBookingIds.push(concurrent1.booking.id);
      if (concurrent2.success?.booking?.id) createdBookingIds.push(concurrent2.booking.id);
      if (bookFour?.success?.booking?.id) {
        await bookingService.cancelBooking(bookFour.booking.id).catch(() => {});
      }
      for (const id of createdBookingIds) {
        if (id && id !== bookingIdToCancel) await bookingService.cancelBooking(id).catch(() => {});
      }
    }
  } catch (err) {
    if (DEV) console.warn('[BookingFlowValidation] Error:', err);
    logFail('Validation threw: ' + (err?.message || err));
  }

  const ok = results.scenario1 && results.scenario2 && results.scenario3 && results.scenario4;
  if (DEV) {
    console.log('[BookingFlowValidation] Results:', results);
    if (ok) console.log('[BookingFlowValidation] ✅ All scenarios passed. No overbooking possible.');
    else console.warn('[BookingFlowValidation] Some scenarios failed.');
  }
  return { ok, results };
}
