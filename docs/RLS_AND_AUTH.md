# RLS and Supabase Auth

이 문서는 Supabase RLS(Row Level Security) 및 인증 연동 요약입니다.

---

## 0. 실제로 로그인하려면 (요약)

1. **Supabase 설정**  
   - `frontend/.env`에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 설정 후 앱 실행.

2. **첫 계정 만들기**  
   - 로그인 화면에서 **「계정이 없으신가요? 회원가입」** 클릭 → 이메일·비밀번호(6자 이상) 입력 후 **회원가입** 버튼.  
   - 가입하면 자동으로 로그인되고, 기본 역할은 **고객**입니다.

3. **이후 로그인**  
   - 같은 화면에서 이메일·비밀번호 입력 후 **로그인** 버튼.

4. **관리자로 쓰려면**  
   - Supabase 대시보드 → **Authentication → Users**에서 해당 사용자 **UUID** 복사.  
   - **SQL Editor**에서 아래 실행 (UUID만 바꿔서):
     ```sql
     INSERT INTO public.profiles (id, role)
     VALUES ('여기에-사용자-UUID', 'admin')
     ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = now();
     ```
   - 다시 로그인하면 관리자 메뉴(/admin) 접근 가능.

5. **Supabase를 쓰지 않는 로컬 개발**  
   - `.env`에 Supabase 값을 넣지 않으면 로그인 화면에 **고객으로 시작하기 / 관리자로 시작하기** 버튼만 나옵니다.  
   - 버튼으로 역할만 선택해 사용하면 됩니다 (보안 미적용).

---

## 1. 마이그레이션 적용

Supabase 대시보드 **SQL Editor**에서 다음 파일 내용을 실행하거나, Supabase CLI로 적용합니다.

- `supabase/migrations/20250222000000_enable_rls_and_profiles.sql`

적용 내용:

- **profiles** 테이블 생성 (id = auth.users.id, role: admin | customer)
- **bookings.user_id** 컬럼 추가 (없을 경우)
- **트리거**: booking INSERT 시 `user_id`가 없으면 `auth.uid()`로 설정
- **RLS** 활성화: products, routes, bookings, profiles
- **정책**: 아래 2절 참고

---

## 2. RLS 정책 요약

| 테이블   | SELECT              | INSERT              | UPDATE              | DELETE              |
|----------|---------------------|---------------------|---------------------|---------------------|
| products | 모든 사용자         | admin만             | admin만             | admin만             |
| routes   | 모든 사용자         | admin만             | admin만             | admin만             |
| bookings | 본인 또는 admin     | 인증된 사용자       | 본인 또는 admin     | 본인 또는 admin     |
| profiles | 본인만              | 본인만 (자기 id)    | 본인만              | (미정의)            |

- **admin 판별**: `public.is_admin()` — `profiles.role = 'admin'` 인지 여부.
- **예약 소유**: `bookings.user_id = auth.uid()` (INSERT 시 트리거로 설정).

---

## 3. 관리자 권한 부여

특정 사용자를 관리자로 만들려면 SQL Editor에서 실행:

```sql
INSERT INTO public.profiles (id, role)
VALUES ('사용자-UUID', 'admin')
ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = now();
```

사용자 UUID는 Supabase **Authentication → Users**에서 확인할 수 있습니다.

---

## 4. 프론트엔드 동작

- **로그인**: Supabase 설정 시 이메일/비밀번호 로그인 (`authService.signIn`).  
  미설정 시 개발용 역할 버튼(고객/관리자)만 표시.
- **인증 상태**: `useAuth()` 훅으로 `user`, `role`, `loading` 사용.  
  보안은 RLS로만 보장하며, 클라이언트 역할은 UI/라우트 가드용.
- **예약 소유**: 예약 생성 시 서버(트리거)에서 `user_id = auth.uid()` 설정.  
  고객은 `bookings` SELECT 시 본인 행만, 관리자는 전체가 RLS로 필터링됨.

---

## 5. RPC와 RLS

- **create_booking_and_reserve_seats**: `bookings`에 INSERT 시 트리거가 `user_id`를 설정하므로, RPC는 기존대로 INSERT만 하면 됨.
- **cancel_booking_and_release_seats**: 호출자는 본인 예약 또는 admin만 취소 가능하도록 RLS UPDATE/DELETE 정책으로 제한됨.

데이터 보안은 **DB RLS**로만 보장하며, 클라이언트 역할은 참고용입니다.

---

## 6. 문제 해결: profiles 조회 500 에러

admin 페이지 접근 시 콘솔에 `profiles?select=role&id=eq.<uuid>` 요청이 **500 (Internal Server Error)** 로 반복될 수 있습니다.

**가능한 원인**

1. **마이그레이션 미적용**  
   `profiles` 테이블이 없거나 구조가 다름. Supabase 대시보드 **SQL Editor**에서 `supabase/migrations/20250222000000_enable_rls_and_profiles.sql` 내용을 실행했는지 확인하세요.

2. **테이블/컬럼 확인**  
   **Table Editor** → `public.profiles` 존재 여부, `id`(uuid), `role`(text) 컬럼 존재 여부를 확인하세요.

3. **RLS/함수 오류**  
   **Logs** → **Postgres** 또는 **API** 로그에서 해당 요청 시점의 실제 PostgreSQL 에러 메시지를 확인하세요. `is_admin()` 또는 RLS 정책에서 예외가 나면 500으로 떨어질 수 있습니다.

4. **해당 사용자 프로필 없음**  
   테이블은 있지만 해당 `id`의 행이 없을 때는 보통 500이 아니라 빈 결과(200)로 옵니다. 500이면 서버 측 예외가 난 것이므로 위 1~3을 우선 확인하세요.

**프론트엔드 동작**

- `profiles` 요청이 500이면 일정 시간(약 8초) 동안 같은 사용자에 대해 재요청을 하지 않아, 콘솔/네트워크 스팸이 줄어듭니다.
- admin 경로 진입 시 역할 refetch는 쓰로틀(약 3초)이 적용되어 중복 요청이 감소합니다.
