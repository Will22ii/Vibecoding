/**
 * Reservation Service — deprecated; do not use for booking flow.
 *
 * All booking creation must go through bookingHistoryService.add()
 * → bookingService.createBooking() (RPC). All cancellation must go through
 * bookingHistoryService.cancelBooking() → bookingService.cancelBooking() (RPC).
 * Seat capacity changes MUST occur only in DB RPC; there is no duplicate
 * reservation logic here (reserve/cancel are no-ops that return failure).
 */

/**
 * @deprecated Use bookingHistoryService.add() with full booking payload for atomic
 * create + seat reserve (RPC create_booking_and_reserve_seats).
 * This no longer performs seat reservation to avoid unsafe direct updates.
 */
export function reserve(productId, routeId, quantity) {
  if (import.meta.env.DEV) {
    console.log('[reservationService] reserve() is deprecated; use bookingHistoryService.add() for atomic booking.');
  }
  return Promise.resolve({
    success: false,
    message: '예약은 결제 화면에서 진행해 주세요. (bookingHistoryService.add 사용)',
  });
}

/**
 * @deprecated Use bookingHistoryService.cancelBooking(bookingId) for atomic
 * cancel + seat release (RPC cancel_booking_and_release_seats).
 * This no longer releases seats directly.
 */
export function cancel(productId, routeId, quantity) {
  if (import.meta.env.DEV) {
    console.log('[reservationService] cancel() is deprecated; use bookingHistoryService.cancelBooking(bookingId).');
  }
  return Promise.resolve({
    success: false,
    message: '취소는 예약 상세에서 진행해 주세요. (bookingHistoryService.cancelBooking 사용)',
  });
}
