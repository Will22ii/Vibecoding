# Validation Checklist (Planner & Validator Fix)

## 0. DB RPC (create_booking_and_reserve_seats, get_route_occupancy)

- [ ] **Migration**: `supabase/migrations/20250222300000_fix_occupancy_uuid_and_booking_rpc.sql` 적용.
- [ ] **Schema**: `products.id`, `routes.id`, `routes.product_id`가 UUID 타입이어야 함. (bigint면 마이그레이션에서 타입 조정 필요.)
- [ ] **RPC 존재**: SQL Editor에서 `SELECT proname FROM pg_proc WHERE proname = 'create_booking_and_reserve_seats';` → 1 row.
- [ ] **RPC 호출**: 고객 예약 완료(결제 클릭) 시 404가 아닌 200 + booking 반환. 실패 시 에러 메시지가 권한/네트워크/좌석 중 하나로 구분되어 표시.

## 1. HeroSlider – image + title/category/venue + date rotate together

- [ ] Home: HeroSlider shows product thumbnail.
- [ ] Same slide shows overlay: category · venue, title, date (getDateDisplay).
- [ ] Every 5s the slide changes and the overlay content changes with it (no mismatch).
- [ ] Click slide → navigates to `/product/:id`. Dots switch slide.

## 2. Product detail_images – DB, demo data, mapping, render

- [ ] **DB**: Migration `20250222200000_products_detail_images.sql` applied; `products.detail_images` exists (type `text[]`).
- [ ] **Demo data**: Run `supabase/update_detail_images_demo.sql` then verification query:
  ```sql
  SELECT id, title, array_length(detail_images, 1) AS detail_images_count FROM public.products ORDER BY title;
  ```
  Expected: each row has `detail_images_count` >= 2.
- [ ] **Mapping**: Supabase returns `detail_images`; productService `mapRow` converts to `detailImages`. In browser console (DEV) on Product Detail page you should see `[Detail] detail_images` with `detailImages` array and `count` >= 2.
- [ ] **Render**: Below the date/venue card, a section shows 2–3 full-width images (no crop), 24px spacing, lazy load. No images → confirm DB has data and column is selected in API.

## 3. Seat error – root cause and message classification

- [ ] See `docs/SEAT_ERROR_ROOT_CAUSE_AND_FIXES.md` for A–E analysis.
- [ ] **Logs**: On CheckoutConfirm (DEV), open console. Before route loads: `(B/C) no liveRoute yet`. After load: `(A) route loaded` with `seatCapacity`, `reserved`, `remaining`, `derivedRemaining`, `quantity`, `bookableCheck`.
- [ ] **Message classification**: Trigger an auth error (e.g. expire session) and complete booking → error should be 권한/로그인 세션, not "잔여 좌석이 부족합니다". Trigger network error → "네트워크 오류" (or similar), not seat message.
- [ ] **Screenshot**: If "잔여 좌석이 부족합니다" appears, capture console `[CheckoutConfirm] booking error` (raw + msg) and `(A) route loaded` to verify whether it is a real seat rejection or misclassification.

## 4. Admin UI – sidebar, header, occupancy 1 decimal

- [ ] **Header**: Admin 상단 헤더는 전체 폭; 좌측 "Admin"과 우측 "사용자 앱 / 로그아웃"이 양끝 정렬. padding 24~32px. 모바일 max-width 없음 (웹 대시보드 레이아웃).
- [ ] **Sidebar collapsed**: Toggle sidebar to collapsed. Only icons are visible (dashboard, products, routes, bookings, checkin). No D, P, R, B, C letters.
- [ ] **Occupancy 1 decimal**: Dashboard KPI "탑승률" and route list show one decimal (e.g. 47.7%, not 47.67% or 48%).

## 5. Admin route occupancy – grouped by product

- [ ] Dashboard "노선별 탑승률 (상품별)" section shows groups: each group has a product title (link to product) and under it the list of routes for that product.
- [ ] Product title is not "-" when data exists: RPC `get_route_occupancy` returns `product_id` (uuid) and `product_title` (migration 20250222300000). If title is missing, UI shows "상품명 없음".
- [ ] Each route row shows route name and occupancy bar + `reserved/capacity · XX.X%`.

## 6. Product Detail – no ErrorBoundary for fetch, retry

- [ ] `/product/:id` 접근 시 "일시적인 오류가 발생했습니다." 대신 로딩 → 상품 없으면 "상품을 찾을 수 없습니다." + [다시 시도] + [홈으로].
- [ ] Fetch 실패 시 Home으로 자동 redirect 하지 않음; 재시도 버튼으로 재요청.

## Log/screenshot instructions

- **DEV console**: Enable "Preserve log" if needed. Reproduce booking flow or error, then copy `[CheckoutConfirm]` and `[Detail]` log lines.
- **Screenshots**: Admin sidebar (collapsed), Dashboard (KPI + 노선별 탑승률 by product), Product Detail (date/venue + detail images section).
