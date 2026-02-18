# Operational Safety Patches

보호 로직만 추가되었으며, Product/Route/Booking 구조와 핵심 아키텍처는 변경하지 않았습니다.

---

## 1. Route Deletion Protection

**추가된 가드**
- 예약이 있는 노선은 **삭제 불가**. `routeService.remove()` 호출 전에 `bookingHistoryService.getByProductId`로 CONFIRMED 예약 여부 확인.
- 삭제 대신 **비활성(INACTIVE)** 처리 가능. `ROUTE_STATUS.INACTIVE` 추가, `setRouteInactive(productId, routeId)` 제공.
- **cancelReservation**: CLOSED만 취소 불가. INACTIVE 노선은 기존 예약 취소 가능 (예약 보호).

**변경 위치**
- `mockDB.js`: `ROUTE_STATUS.INACTIVE`, `STATUS_LABEL_MAP`, `computePublicStatus`, `computeStatus`, `setRouteInactive`, `cancelReservation`(CLOSED만 차단).
- `routeService.js`: `remove()` → 예약 있으면 `{ success: false, message }` 반환; `setInactive()` 추가.
- `ProductDetail.jsx`: 삭제 시 `result.success` 확인 후 메시지 표시; 예약 있는 노선에 "비활성" 버튼 노출.

---

## 2. Reservation Code Normalization

**추가된 가드**
- 예약번호 **저장**: `generateBookingId()`는 이미 대문자 반환.
- **조회**: `getById(bookingId)` 내부에서 `normalizeBookingId(id)` 사용 → `String(id).trim().toUpperCase()`.
- **검색/체크인/취소**: `getById`, `checkIn`, `cancelBooking` 모두 정규화된 id로 비교.

**변경 위치**
- `bookingHistoryService.js`: `normalizeBookingId(bookingId)` export, `getById`/`checkIn`/`cancelBooking`에서 사용.

---

## 3. Seat Overbooking Recovery

**추가된 로직**
- `reserveSeats` 성공 후 `bookingHistoryService.add()` 실패 시 **롤백**: `reservationService.cancel(productId, routeId, quantity)` 호출 후 사용자 안내.

**변경 위치**
- `CheckoutConfirm.jsx`: `handlePayment` 내부에서 `add()`를 try/catch로 감싸고, catch 시 `reservationService.cancel(...)` 호출 및 메시지 표시, finally에서 `setSubmitting(false)`.

---

## 4. Empty Dates Protection

**추가된 가드**
- **상품 생성**: `createProductWithRoutes`에서 `dates.length === 0`이면 `null` 반환 (생성 불가).
- **예약**: `reserveSeats`에서 `!product.dates || product.dates.length === 0`이면 "일정이 없는 상품은 예약할 수 없습니다." 반환.
- **프론트**: BuyerInfo, CheckoutConfirm에서 `product.dates?.length === 0`이면 진입 차단 및 안내 메시지.

**변경 위치**
- `mockDB.js`: `createProductWithRoutes` 상단에 `if (dates.length === 0) return null;`, `reserveSeats`에 empty-dates 검사.
- `BuyerInfo.jsx`, `CheckoutConfirm.jsx`: 빈 dates일 때 별도 화면 + 링크.

---

## 5. Safe Product Update (예약 시 노선/일정 편집 제한)

**추가된 가드**
- 예약이 있는 상품(`activeBookings.length > 0`)일 때:
  - **노선 추가/수정/삭제** 제한: "예약이 있는 상품에는 노선을 추가할 수 없습니다." 등 알림, 버튼 비활성화.
  - 삭제는 `routeService.remove` 단계에서 이미 차단(예약 있는 노선 삭제 불가).
- **설정 탭**: 노출 기간만 편집 가능(기존과 동일). exposeStartAt ≤ exposeEndAt 검사 유지.

**변경 위치**
- `ProductDetail.jsx`: `RoutesSection`에 `hasBookings`, `routeIdsWithBookings` 전달; 노선 추가/수정 버튼 `disabled={hasBookings}`; 문구 표시.

---

## 6. Route Deletion with Existing Bookings

**동작**
- 예약이 있으면: 삭제 **차단**, "예약이 있는 노선은 삭제할 수 없습니다. 비활성(마감) 처리해 주세요." 메시지.
- 예약이 없으면: 기존처럼 삭제 허용.

**변경 위치**
- `routeService.remove()`: `getByProductId` + `routeId`/`CONFIRMED` 여부 확인 후, 있으면 `{ success: false, message }`, 없으면 `dbDeleteRoute` 호출 후 `{ success: true }`.
- `ProductDetail.jsx` `handleDelete`: `result.success`가 false면 `alert(result.message)`.

---

## 7. Payment Failure Recovery

**적용 내용**
- 실제 결제 API 없이 **시뮬레이션**: `reserveSeats` 성공 → `add(booking)` 시도. 실패 시 좌석 롤백(위 3번과 동일).
- PENDING/FAILED 상태는 `BOOKING_STATUS`에 상수만 추가. 저장된 예약은 기존처럼 CONFIRMED만 사용.

**변경 위치**
- `bookingHistoryService.js`: `BOOKING_STATUS.PENDING`, `BOOKING_STATUS.FAILED` 추가.
- 결제 실패 시 좌석 복구는 3번(CheckoutConfirm try/catch + cancel)으로 처리.

---

## 8. Reservation Search Improvement

**추가된 동작**
- **정규화**: 예약번호는 trim + 대문자로 비교(위 2번).
- **퍼지 검색**: `searchBookings(query)` — 예약 ID(포함), 예약자명(포함), 연락처(숫자/전체 포함). 대소문자 구분 없음.
- **체크인 화면**: 입력값으로 먼저 `getById` 시도 → 없으면 `searchBookings` 호출. 1건이면 해당 예약으로 체크인, 2건 이상이면 목록 표시 후 "선택하여 체크인".

**변경 위치**
- `bookingHistoryService.js`: `searchBookings(query)` 추가; `getById`에 정규화 적용.
- `CheckinVerify.jsx`: submit 시 getById 실패하면 searchBookings, 다중 결과 시 목록 + 선택 버튼.

---

## 9. Guard Conditions

| 위치 | 조건 | 동작 |
|------|------|------|
| **mockDB** `validateQuantity` | quantity 1 이상 정수 | 기존 유지. |
| **mockDB** `reserveSeats` | product.dates.length > 0 | 없으면 "일정이 없는 상품은 예약할 수 없습니다." |
| **mockDB** `reserveSeats` | 노출 기간 내 | `isProductExposed(product)` 실패 시 "현재 노출 기간이 아닙니다." |
| **mockDB** `reserveSeats` | route.reserved ≤ route.seatCapacity | 위반 시 "노선 데이터 오류(예약 수 초과)입니다." |
| **mockDB** `cancelReservation` | route.reserved ≤ route.seatCapacity | 위반 시 "노선 데이터 오류입니다." |
| **mockDB** `updateRoute` | new seatCapacity ≥ route.reserved | 미만이면 업데이트 거부(return null). |
| **ProductCreate** `validate` | exposeStartAt ≤ exposeEndAt | "노출 시작일이 종료일보다 늦을 수 없습니다." |
| **SettingsSection** (ProductDetail) | exposeStartAt ≤ exposeEndAt | 기존 검사 유지. |

---

## 요약

- **노선**: 예약 있으면 삭제 불가, 비활성만 가능. 취소는 INACTIVE에서도 가능.
- **예약번호**: 저장/조회 시 trim + 대문자, 검색은 ID/이름/연락처 퍼지.
- **좌석**: 예약 추가 실패 시 reserveSeats 롤백, updateRoute 시 reserved 초과 불가.
- **일정**: 빈 dates로 상품 생성·예약 불가, 프론트/백 모두 검사.
- **노출**: reserveSeats 전 노출 기간 검사, 상품/설정에서 시작일 ≤ 종료일 검사.
