# 데모 데이터 반영 및 검증

이 문서는 데모 데이터가 **Admin**과 **User(고객)** 양쪽에 어떻게 반영되는지, 그리고 DB 정책·파일 구조 검증 요약을 담습니다.

---

## 1. 데모 데이터 반영 경로

### 1.1 데이터 소스 (단일)

| 구분 | 데이터 소스 | 비고 |
|------|-------------|------|
| **상품·노선** | Supabase `public.products`, `public.routes` | 프론트는 **항상** `productService` / `routeService`로 Supabase만 사용 |
| **예약** | Supabase `public.bookings` + RPC | `bookingHistoryService` → Supabase 설정 시 `bookingService` 위임 |

데모 데이터는 **DB에 넣어야** 화면에 나옵니다. 프론트에는 상품/노선이 하드코딩되어 있지 않습니다.

### 1.2 데모 데이터 적용 방법

1. **Supabase 대시보드** → **SQL Editor** 열기.
2. **`supabase/seed_demo_data.sql`** 파일 내용 전체 복사 후 실행.
3. 실행 결과:
   - `public.products`에 **8건** INSERT (제목·카테고리·장소·날짜·썸네일·노출기간 등).
   - `public.routes`에 **16건** INSERT (상품당 2노선: 행사장행/귀가행, 좌석·가격·시간 등).

한 번만 실행하면 됩니다. 같은 스크립트를 다시 실행하면 상품 8개·노선 16개가 **추가**로 들어갑니다.

### 1.3 Admin 쪽 반영

| 페이지 | 호출 | 데이터 |
|--------|------|--------|
| **대시보드** (`/admin`) | `dashboardService.getDashboardMetrics()`, `getRouteOccupancy()`, `getProductSummary()` | Supabase RPC → products/routes/bookings 집계 |
| **상품 목록** (`/admin/products`) | `productService.getProducts()` | Supabase `products` + `routes(*)` |
| **상품 상세** (`/admin/products/:id`) | `productService.getById(id)`, `routeService.getByProductId(id)` | Supabase 동일 테이블 |
| **상품 생성** | `productService.createWithRoutes()` | Supabase INSERT |

→ **seed 실행 후** Admin 모든 화면은 동일한 Supabase 데이터를 사용합니다.

### 1.4 User(고객) 쪽 반영

| 페이지 | 호출 | 데이터 |
|--------|------|--------|
| **홈** (`/`) | `productService.getExposed()` | `getActive()` → 노출 기간 필터 → Supabase |
| **탐색** (`/explore`) | `productService.getActive()` | Supabase 전체 활성 상품 |
| **상품 상세** (`/product/:id`) | `productService.getById(id)` | Supabase 동일 |
| **예약·마이페이지** | `bookingHistoryService.getAll()` 등 | Supabase `bookings` (설정 시) |

→ **seed 실행 후** 고객 앱도 동일한 Supabase 상품/노선을 사용합니다.

### 1.5 정리

- **데모 데이터 반영 = Supabase에 `seed_demo_data.sql` 실행.**
- Admin과 User는 **같은** `products` / `routes`를 읽습니다.
- 반영 여부 확인: Admin `/admin/products`에서 8개 상품, User 홈/탐색에서 동일 상품이 보이면 정상입니다.

---

## 2. DB 정책 재확인

### 2.1 마이그레이션 파일

| 파일 | 역할 |
|------|------|
| `supabase/migrations/20250222000000_enable_rls_and_profiles.sql` | profiles 테이블, RLS 활성화, products/routes/bookings 정책, `is_admin()`, booking `user_id` 트리거 |
| `supabase/migrations/20250222100000_dashboard_aggregates.sql` | RPC: `get_dashboard_metrics`, `get_route_occupancy`, `get_product_summary` |

RLS/정책은 위 마이그레이션으로 적용됩니다. **예약 원자성(create_booking_and_reserve_seats, cancel_booking_and_release_seats)은 이 문서/시드에서 변경하지 않습니다.**

### 2.2 RLS 요약 (RLS_AND_AUTH.md와 동일)

| 테이블 | SELECT | INSERT | UPDATE | DELETE |
|--------|--------|--------|--------|--------|
| products | 모두 | admin만 | admin만 | admin만 |
| routes | 모두 | admin만 | admin만 | admin만 |
| bookings | 본인 또는 admin | 인증된 사용자 | 본인 또는 admin | 본인 또는 admin |
| profiles | 본인만 | 본인만(자기 id) | 본인만 | (미정의) |

---

## 3. 파일 구조 검증 (현재 기준)

```
frontend/src/
├── main.jsx
├── App.jsx
├── index.css
├── supabaseClient.js
├── components/
│   └── ImageWithFallback.jsx    # 이미지 로드 실패 시 폴백
├── config/
│   └── routeConstants.js
├── data/
│   └── mockDB.js                # DEV fallback 전용 (프로덕션 경로에서 미사용)
├── hooks/
│   └── useAuth.js
├── services/
│   ├── authService.js
│   ├── productService.js        # Supabase 전용
│   ├── routeService.js          # Supabase 전용
│   ├── bookingService.js
│   ├── bookingHistoryService.js # Supabase 있으면 bookingService 위임
│   ├── dashboardService.js     # 대시보드 RPC
│   ├── reservationService.js   # (deprecated)
│   └── wishlistService.js
├── front/
│   ├── components/
│   │   ├── BottomNav.jsx
│   │   └── ProductCard.jsx
│   └── pages/
│       ├── Home.jsx
│       ├── Explore.jsx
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
│       ├── ProductDetail.jsx
│       ├── ProductCreate.jsx
│       ├── BookingList.jsx
│       ├── CheckinVerify.jsx
│       └── Routes.jsx           # 노선 목록
└── dev/
    ├── bookingFlowValidation.js
    └── seedDemoData.js          # (선택) 클라이언트 시드 유틸
```

```
supabase/
├── migrations/
│   ├── 20250222000000_enable_rls_and_profiles.sql
│   └── 20250222100000_dashboard_aggregates.sql
└── seed_demo_data.sql           # 데모 데이터 (SQL Editor에서 수동 실행)
```

---

## 4. 검증 체크리스트

- [ ] Supabase에 RLS 마이그레이션 2개 적용됨.
- [ ] `seed_demo_data.sql`을 SQL Editor에서 한 번 실행함.
- [ ] Admin `/admin` 대시보드에서 KPI·노선 탑승률·상품 요약이 빈 값이 아님.
- [ ] Admin `/admin/products`에서 8개 상품 노출.
- [ ] User 홈(`/`) 또는 탐색(`/explore`)에서 동일 상품 노출 (노출 기간 내).
- [ ] 상품 상세에서 노선 2개씩 노출.
- [ ] RLS/예약 RPC는 수정하지 않았음.

위가 모두 만족되면 데모 데이터가 Admin·User 양쪽에 정확히 반영된 상태입니다.
