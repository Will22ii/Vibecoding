/**
 * Reservation Service
 *
 * 예약/취소 처리 전담 서비스.
 * FastAPI 전환 시 POST/DELETE fetch()로 교체.
 *
 * 예시 (FastAPI 전환 후):
 *   export async function reserve(productId, routeId, quantity) {
 *     const res = await fetch(`${API_BASE}/reservations`, {
 *       method: 'POST',
 *       headers: { 'Content-Type': 'application/json' },
 *       body: JSON.stringify({ productId, routeId, quantity }),
 *     });
 *     return res.json();
 *   }
 */

import {
  reserveSeats,
  cancelReservation,
} from '../data/mockDB';

export function reserve(productId, routeId, quantity) {
  return reserveSeats(productId, routeId, quantity);
}

export function cancel(productId, routeId, quantity) {
  return cancelReservation(productId, routeId, quantity);
}
