# Seat Error Root-Cause Report & Fixes

## Issue
"잔여 좌석이 부족합니다..." appeared incorrectly (e.g. for auth/network errors).

## Root-Cause Analysis (A–E)

### A) Route seatCapacity / reserved mapping failure → undefined/NaN
- **Mechanism**: If `route.seatCapacity` or `route.reserved` were missing or non-numeric, `getRemainingFromRoute` could yield 0 or NaN, and client-side checks (e.g. `quantityNum > remainingNum`) could block valid bookings.
- **Check**: In CheckoutConfirm we use only `route.remaining` (set by `setRouteRemaining` after fetch). No frontend `capacity - reserved` math. `getRemainingFromRoute` returns 0 when `route.remaining` is not a number.
- **Status**: **Eliminated** – we do not use capacity/reserved for validation; we rely on `route.remaining` and strict number checks. DEV log `(A) route loaded` prints `seatCapacity`, `reserved`, `remaining`, `derivedRemaining`.

### B) Validation runs before route data is loaded
- **Mechanism**: If `bookable` or remaining was computed before `liveRoute` was set, we could show "insufficient seats" or disable the button incorrectly.
- **Check**: We early-return when `!liveRoute` (and when `liveProduct === null`), so the main form and button are not rendered until the route is loaded.
- **Status**: **Eliminated** – validation only runs when `liveRoute != null`. DEV log `(B/C) no liveRoute yet` confirms when route is missing.

### C) RLS/network fetch failures → empty route object and wrong fallback
- **Mechanism**: Fetch failure or RLS could return empty product/routes; `liveRoute` would be undefined and we show "해당 노선을 찾을 수 없습니다", not the seat message.
- **Status**: **Eliminated** – we do not map fetch/RLS errors to the seat message. We now classify auth/RLS/network separately in `getBookingErrorMessage`.

### D) Dummy route reserved values make remaining actually insufficient
- **Mechanism**: Demo data could have `reserved` close to or equal to `seat_capacity`, so remaining is 0 or low and the RPC correctly rejects booking.
- **Status**: **Data** – not a bug. If this happens, the message is correct. Adjust demo data (e.g. lower `reserved`) if needed.

### E) Booking/RPC/auth/profile failures incorrectly mapped to "insufficient seats"
- **Mechanism**: `getBookingErrorMessage` used broad keywords (`insufficient`, `seat`). Errors like "Insufficient permissions" or other auth/network errors were mapped to the seat message.
- **Status**: **Confirmed and fixed** – we now:
  - Map to seat message only when the error is clearly seat-related (e.g. "not enough" + "seat", "insufficient seat", "잔여" + "좌석/부족").
  - Map auth/permission/RLS/network errors to dedicated messages (권한, 로그인 세션, 접근 제한, 네트워크 오류).

## Implemented Fixes

1. **getBookingErrorMessage (CheckoutConfirm.jsx)**
   - Auth/permission/RLS/network checks first; return specific messages.
   - Seat message only for clearly seat-related text.
   - DEV log of raw error for debugging.

2. **DEV logs**
   - When `liveRoute` is missing: `(B/C) no liveRoute yet`.
   - When `liveRoute` is present: `(A) route loaded` with route fields and derived remaining/quantity/bookableCheck.

## Validation Checklist

- [ ] Run booking flow with valid route and quantity → no seat error.
- [ ] Force RPC to fail (e.g. disconnect) → error message should be network/auth, not seat.
- [ ] Open CheckoutConfirm and check console for `(A) route loaded` with sensible `remaining`/`quantity`.
- [ ] If "insufficient" appears, capture `[CheckoutConfirm] booking error` and confirm whether message is seat-related or auth/network.
