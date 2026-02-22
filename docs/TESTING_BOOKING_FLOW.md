# Booking Flow — End-to-End Validation

This document describes how to validate the end-to-end booking flow and confirm that **no overbooking is possible**. Seat capacity changes occur only in the database via RPC.

---

## Prerequisites

- **Supabase** configured (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in `frontend/.env`).
- Database has:
  - Tables: `products`, `routes`, `bookings`.
  - RPC: `create_booking_and_reserve_seats`, `cancel_booking_and_release_seats`.
- At least one **product** with a **route** that has **≥ 5 remaining seats** (e.g. `seat_capacity - reserved >= 5`).

---

## Quick Run (DEV only)

1. Start the app in development:
   ```bash
   cd frontend && npm run dev
   ```
2. Open the app in the browser and open **Developer Tools → Console**.
3. Run:
   ```js
   window.__runBookingFlowValidation()
   ```
4. Optional: use a specific product and route:
   ```js
   window.__runBookingFlowValidation({ productId: 1, routeId: 'your-route-uuid' })
   ```

All validation logs are prefixed with `[BookingFlowValidation]` and only run when `import.meta.env.DEV` is true.

---

## What Is Validated

### 1) Customer booking (reserved increases)

- Picks a route with **≥ 5 remaining seats** (or uses provided `productId` / `routeId`).
- Creates a booking for **3 seats** via `bookingService.createBooking()` (RPC).
- Refetches the product and route.
- **Pass:** `reserved` increased by 3 and **remaining = previous_remaining - 3** (e.g. 5 → 2).

### 2) Overbooking attempt (must fail)

- With **2 remaining** (after step 1), attempts to create a booking for **3 seats**.
- **Pass:** RPC returns failure (e.g. “not enough seats” or similar). No overbooking.

### 3) Cancellation (reserved decreases)

- Cancels the booking created in step 1 via `bookingService.cancelBooking()` (RPC).
- Refetches the product and route.
- **Pass:** `reserved` decreased by 3 (seats released correctly).

### 4) Concurrent simulation (only one succeeds)

- Ensures the route has **1 remaining seat** (books 4 seats first if needed).
- Fires **two** `createBooking(quantity: 1)` calls **in parallel** (same route).
- **Pass:** Exactly **one** succeeds, **one** fails; after refetch, **remaining = 0**. No double-booking of the last seat.

---

## Confirmation: No Overbooking Possible

- **Seat capacity** is updated only inside the DB (RPC). The frontend never writes `routes.reserved` directly.
- **Create:** All booking creation goes through `bookingService.createBooking()` → `create_booking_and_reserve_seats` (single transaction: check capacity + insert booking + update `reserved`).
- **Cancel:** All cancellation goes through `bookingService.cancelBooking()` → `cancel_booking_and_release_seats` (single transaction: update booking + decrement `reserved`).
- **Overbooking attempt** (scenario 2) must fail; **concurrent last-seat** (scenario 4) allows only one success. Console output and the returned `results` object confirm this.

---

## Manual UI Testing (optional)

1. **Create booking:** Product detail → 예약하기 → choose route with free seats → quantity ≤ remaining → 결제 → complete. Check that remaining seats decreases.
2. **Overbooking:** Try quantity &gt; remaining; submit should be rejected or show an error.
3. **Cancel:** My Page or Admin → cancel a booking; remaining seats should increase again.
4. **Concurrent:** Open two tabs, same product/route with 1 seat left; submit in both at once; only one should succeed.

---

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| “No product with a route that has ≥5 remaining seats” | Create a product and route in Supabase; set `seat_capacity` and keep `reserved` so that `seat_capacity - reserved >= 5`. |
| `window.__runBookingFlowValidation is not a function` | Run in **DEV** (e.g. `npm run dev`); the helper is only attached when `import.meta.env.DEV` is true. |
| RPC errors | Ensure Supabase has the two RPCs and that parameters (e.g. `p_product_id`, `p_route_id`, `p_quantity`, etc.) match your DB function signatures. |
| Scenario 4 fails (both succeed or both fail) | RPC must enforce capacity in a single transaction (e.g. `SELECT ... FOR UPDATE` and then update). Only one of two concurrent calls should succeed when there is 1 seat left. |
