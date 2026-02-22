# Vibecoding 셔틀버스 — 프로젝트·기능·DB 문서

이 문서는 프론트엔드 전체 기능, 파일 구조, DB(Supabase) 스키마·RPC, 그리고 검증·엣지 케이스를 정리한 것입니다.

---

## 1. 기능 요약

### 1.1 고객 앱 (Customer)

- **레이아웃**: 모바일 퍼스트, 최대 너비 420px, 하단 네비게이션.
- **인증**: 로그인 페이지에서 역할 선택(관리자/고객) 후 `localStorage`에 역할 저장. 모든 고객 라우트는 `RequireAuth`로 보호.
- **홈(/)**: 상품 목록. `productService.getActive()`로 노출 기간 내 활성 상품만 표시.
- **상품 상세(/product/:id)**: 상품 정보 + 노선 목록. 노선별 잔여 좌석·가격·출발지·시간 표시. 예약 가능 노선만 "예약하기" 가능.
- **구매자 정보(/product/:id/buyer-info)**: 노선·수량·날짜 선택 후 이름·연락처·이메일 입력.
- **결제 확인(/product/:id/confirm)**: 요약 확인 후 `bookingService.createBooking()` RPC로 예약 생성 및 좌석 선점. 성공 시 마이페이지로 이동.
- **마이페이지(/mypage)**: `bookingHistoryService.getAll()`로 본인 예약 목록(역할 기준으로는 동일 저장소 사용).
- **예약 상세(/mypage/booking/:bookingId)**: 예약 상세 보기, 취소 시 `bookingService.cancelBooking()` RPC로 취소 및 좌석 반환.

### 1.2 관리자 앱 (Admin)

- **레이아웃**: 데스크톱, 상단 네비(대시보드/상품/예약/체크인). `RequireAdmin`으로 관리자만 접근.
- **대시보드(/admin)**: 상품·예약 요약.
- **상품 목록(/admin/products)**: 상품 리스트, 신규 생성 링크.
- **상품 생성(/admin/products/new)**: 제목·카테고리·장소·날짜·노출 기간·노선 템플릿 등으로 상품 + 노선 일괄 생성. `productService.createProductWithRoutes()` (Supabase).
- **상품 상세(/admin/products/:id)**: 탭 — 기본정보 / 노선 / 예약 / 설정.
  - **노선 탭**: 노선 추가·수정·삭제·마감·비활성. 노선 삭제 시 해당 노선에 CONFIRMED 예약이 있으면 거부. **데이터 소스**: `routeService.getByProductId(id)` → **Supabase** `routes` 테이블.
  - **예약 탭**: 해당 상품 예약 목록, 상태 변경(PENDING/CONFIRMED), 취소는 취소 버튼 → RPC.
  - **설정 탭**: 활성/비활성, 노출 기간, 썸네일·상세 이미지.
- **예약 목록(/admin/bookings)**: 전체 예약, 검색(예약번호·이름·연락처).
- **체크인(/admin/checkin)**: 예약번호/QR로 조회 후 체크인 처리. `bookingService.updateCheckIn(bookingId)`.

---

## 2. 파일·폴더 구조

```
frontend/src/
├── main.jsx                 # 진입점, React Router Provider
├── App.jsx                  # 라우팅, ErrorBoundary, RequireAuth/RequireAdmin, 고객/관리자 레이아웃 분기
├── index.css                # 전역 스타일
├── supabaseClient.js        # Supabase 클라이언트 (env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
├── components/
│   └── ImageWithFallback.jsx # 이미지 로드 실패 시 폴백 (picsum 등)
├── config/
│   └── routeConstants.js    # 노선 템플릿(수도권/지방), PREDEFINED_ROUTES
├── data/
│   └── mockDB.js            # DEV fallback 전용 (Supabase 미설정 시); 프로덕션 경로에서 미사용
├── hooks/
│   └── useAuth.js           # 인증 상태 (session + profiles role)
├── services/
│   ├── authService.js       # Supabase Auth + profiles(role), getRole/setRole/logout
│   ├── productService.js    # 상품 CRUD — Supabase 전용
│   ├── routeService.js      # 노선 조회/CRUD — Supabase 전용
│   ├── bookingService.js    # 예약 생성/취소 RPC + 목록/단건/체크인/검색 — Supabase
│   ├── bookingHistoryService.js # UI 파사드: Supabase 있으면 bookingService 위임, 없으면 localStorage(DEV만)
│   ├── dashboardService.js  # 대시보드 RPC (get_dashboard_metrics 등)
│   ├── reservationService.js    # (deprecated) 예약 로직은 bookingService 사용
│   └── wishlistService.js   # 위시리스트 (localStorage)
├── front/
│   ├── components/
│   │   ├── BottomNav.jsx
│   │   └── ProductCard.jsx
│   └── pages/
│       ├── Home.jsx         # getExposed()
│       ├── Explore.jsx      # getActive()
│       ├── Detail.jsx
│       ├── BuyerInfo.jsx
│       ├── CheckoutConfirm.jsx
│       ├── Reservations.jsx
│       ├── BookingDetail.jsx
│       ├── Profile.jsx
│       ├── MyPage.jsx
│       └── Login.jsx
├── admin/
│   └── pages/
│       ├── Dashboard.jsx
│       ├── ProductList.jsx
│       ├── ProductCreate.jsx
│       ├── ProductDetail.jsx
│       ├── BookingList.jsx
│       ├── CheckinVerify.jsx
│       └── Routes.jsx       # 노선 목록 (전체)
└── dev/
    ├── bookingFlowValidation.js
    └── seedDemoData.js      # (선택) 클라이언트 시드 유틸
```

데모 데이터는 **Supabase SQL**로만 삽입합니다. `supabase/seed_demo_data.sql`을 SQL Editor에서 실행하면 Admin·User 양쪽에 동일하게 반영됩니다. 자세한 검증 절차는 **docs/DEMO_DATA_AND_VERIFICATION.md** 참고.

---

## 3. 데이터베이스 (Supabase)

### 3.1 환경 변수

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`가 모두 있어야 `supabase` 클라이언트 생성. 하나라도 없으면 `supabase === null`.

### 3.2 테이블 (스키마 가정)

- **products**  
  - 컬럼: `id` (숫자형 가정), `title`, `category`, `venue`, `dates` (배열), `thumbnail`, `detail_images`, `description`, `active`, `expose_start_at`, `expose_end_at`, `created_at` 등.  
  - 프론트는 `productService`에서 `Number(id)`로 조회하므로 **products.id는 숫자형**을 가정.

- **routes**  
  - 컬럼: `id`, `product_id` (FK), `trip_type`, `name`, `price`, `seat_capacity`, `min_capacity`, `reserved`, `status`, `departure_time`, `arrival_time`, `departure_address`, `return_departure_time`, `return_arrival_time` 등.  
  - **좌석 수 변경(`reserved`)은 반드시 RPC 내부에서만** 수행. 클라이언트에서 직접 `routes.reserved`를 업데이트하지 않음.

- **bookings**  
  - 컬럼: `id` (문자열 UUID 등), `product_id`, `route_id`, `quantity`, `buyer_name`, `buyer_phone`, `buyer_email`, `status` (PENDING/CONFIRMED/CANCELLED 등), `product_date`, `product_title`, `product_venue`, `trip_type`, `route_name`, `unit_price`, `total_price`, `departure_time`, `arrival_time`, `return_departure_time`, `return_arrival_time`, `departure_address`, `created_at`, `checked_in`, `checked_in_at` 등.  
  - 프론트는 `booking.id`를 문자열로 다룸 (`String(bookingId).trim()`).

### 3.3 RPC (필수)

1. **create_booking_and_reserve_seats**  
   - 파라미터: `p_product_id`, `p_route_id`, `p_quantity`, `p_buyer_name`, `p_buyer_phone`, `p_buyer_email`, `p_product_date`, `p_product_title`, `p_product_venue`, `p_trip_type`, `p_route_name`, `p_unit_price`, `p_total_price`, `p_departure_time`, `p_arrival_time`, `p_return_departure_time`, `p_return_arrival_time`, `p_departure_address`.  
   - 동작: 예약 행 삽입 + 해당 노선의 `reserved` 증가를 **한 트랜잭션**에서 수행. 잔여 좌석 부족 시 실패 반환.

2. **cancel_booking_and_release_seats**  
   - 파라미터: `p_booking_id`.  
   - 동작: 해당 예약 취소 + 해당 노선의 `reserved` 감소를 **한 트랜잭션**에서 수행.

### 3.4 네이밍

- DB 컬럼: **snake_case**.  
- 프론트 서비스에서 조회 결과를 **camelCase**로 매핑하여 UI에 전달 (`mapRow`).

---

## 4. 데이터 소스 정리

| 구분 | Supabase 사용 시 | 비고 |
|------|------------------|------|
| **productService** | 항상 Supabase | getProducts, getById, create, updateProduct, createProductWithRoutes, activate/deactivate. |
| **bookingService** | 항상 Supabase | createBooking/cancelBooking → RPC. listBookings, getById, getByProductId, updateBookingStatus, updateCheckIn, searchBookings. |
| **bookingHistoryService** | Supabase 있으면 항상 bookingService 위임 | `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` 설정 시 production/DEV 모두 Supabase. **Production에서는 절대 mockDB/localStorage fallback 미사용** (`ensureNotProductionFallback`). |
| **routeService** | 항상 Supabase | getByProductId, getByProductIdAndType, create, update, remove, setInactive, close, reopen 모두 Supabase `routes` 테이블. |

- **mockDB**: `frontend/src/data/mockDB.js`는 **Development fallback only. Not for production.** 프로덕션 코드 경로에서는 이 모듈을 import하거나 사용하지 않음. 노선/예약은 모두 Supabase 기준으로 통일.

---

## 5. 검증 및 수정 사항

### 5.1 수정 완료

- **routeService.remove**  
  - `bookingHistoryService.getByProductId(productId)`가 Supabase 사용 시 **Promise**를 반환하는데, 기존에는 반환값에 동기적으로 `.some()`을 호출해 런타임 오류 가능성이 있었음.  
  - **조치**: `remove`를 `async`로 바꾸고 `await bookingHistoryService.getByProductId(productId)` 후 배열인지 검사한 뒤 `hasConfirmed` 판단. 호출부 `ProductDetail`의 `handleDelete`에서 `await routeService.remove(...)` 사용.

- **getRemaining(route)**  
  - `route`가 `null`/`undefined`이거나 `seatCapacity`/`reserved`가 없을 때 NaN 또는 음수 가능성.  
  - **조치**: `mockDB.js`의 `getRemaining`에서 `route` 없으면 0, `seatCapacity`/`reserved`는 nullish coalescing 후 `Math.max(0, cap - res)` 반환.

### 5.2 ID 타입 정리

- **products.id**: `productService`에서 `Number(id)` 사용. Supabase에서 숫자형 PK를 쓰는 경우에 맞춤. UUID라면 서버/클라이언트 모두 문자열로 통일하고 `Number(id)` 제거 필요.
- **bookings.id**: 문자열로 처리 (`String(bookingId).trim()`). RPC/테이블이 UUID 문자열이면 그대로 사용.

### 5.3 엣지 케이스 요약

| 상황 | 동작 |
|------|------|
| 수량 0 또는 음수 | `bookingService.createBooking` 전에 UI/서버에서 검증. RPC에서도 거부 권장. |
| 잔여 좌석 부족 예약 | RPC `create_booking_and_reserve_seats`가 실패하고, 프론트는 `success: false` + 메시지로 처리. |
| 이미 취소된 예약 취소 | RPC `cancel_booking_and_release_seats`에서 중복 취소 처리 방식에 따름(멱등 또는 에러). |
| 존재하지 않는 product id로 getById | `productService.getById`는 `null` 반환. 상세 페이지에서 null이면 "상품을 찾을 수 없습니다" 등 처리 권장. |
| 존재하지 않는 booking id로 getById | `bookingService.getById`는 `null`. 마이페이지/예약 상세에서 null 처리 필요. |
| Supabase 미설정 (url/anonKey 없음) | `supabase === null`. productService/bookingService 호출 시 `ensureSupabase()`에서 throw. bookingHistoryService는 localStorage + mockDB로 동작. |
| 노선 삭제 시 해당 노선에 CONFIRMED 예약 있음 | `routeService.remove`에서 `hasConfirmed`일 때 `{ success: false, message: '...' }` 반환, 삭제 불가. |

---

## 6. 참고 문서

- **데모 데이터 반영·검증**: `docs/DEMO_DATA_AND_VERIFICATION.md` — seed_demo_data.sql 실행 방법, Admin/User 양쪽 반영 경로, DB 정책·파일 구조 검증 체크리스트.
- **RLS·인증**: `docs/RLS_AND_AUTH.md` — profiles, RLS 정책, 관리자 권한 부여.
- **예약 플로우 검증**: `docs/TESTING_BOOKING_FLOW.md` — RPC 기반 예약·취소·과다 예약 방지 검증 방법 및 `window.__runBookingFlowValidation()` 사용법.
