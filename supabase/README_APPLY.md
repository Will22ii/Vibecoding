# Supabase 적용 순서 (결제 오류 / 상세 이미지 해결)

## 1. 결제 시 "Could not find the function create_booking_and_reserve_seats" 오류

**원인**: DB에 RPC 함수가 없거나 스키마 캐시에 반영되지 않음.

**해결**: Supabase 대시보드 → **SQL Editor**에서 아래 파일 **전체**를 복사해 실행하세요.

- **`apply_create_booking_rpc.sql`**

실행 후 자동으로 `NOTIFY pgrst, 'reload schema'`가 호출되어 API가 새 함수를 인식합니다.  
(테이블 `products.id`, `routes.id`가 **UUID** 타입이어야 합니다. bigint면 오류가 나므로 알려주세요.)

---

## 2. 상품 상세 페이지에 상세 이미지가 안 나올 때

**원인**: `products.detail_images` 컬럼이 없거나, 데이터가 비어 있음.

**해결** (순서대로):

1. **컬럼 추가**  
   SQL Editor에서 **`migrations/20250222200000_products_detail_images.sql`** 내용 실행.

2. **데이터 채우기**  
   SQL Editor에서 **`update_detail_images_demo.sql`** 전체 실행.  
   - 제목이 맞는 상품은 2~3장씩 지정되고,  
   - 나머지 상품은 빈 배열일 때 기본 2장이 들어갑니다.

3. **확인**  
   ```sql
   SELECT id, title, array_length(detail_images, 1) AS cnt FROM public.products;
   ```  
   모든 행에서 `cnt`가 2 이상이면 정상입니다.

이후 상품 상세 페이지를 새로고침하면 날짜/장소 카드 아래에 상세 이미지가 표시됩니다.
