import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as bookingHistoryService from '../../services/bookingHistoryService';
import { isBookable } from '../../services/routeService';

/**
 * Map RPC/service error messages to user-friendly Korean.
 * Only show seat message when error is clearly seat-related (avoid mapping auth/RLS/network to seat).
 */
function getBookingErrorMessage(err) {
  const raw = err?.message || String(err);
  const msg = raw.toLowerCase();
  if (import.meta.env.DEV) console.debug('[CheckoutConfirm] booking error', { raw, msg });

  /* (E) Auth/permission/network: do NOT map to seat */
  if (msg.includes('insufficient') && (msg.includes('permission') || msg.includes('role') || msg.includes('right'))) return '권한이 없습니다. 로그인 상태를 확인한 뒤 다시 시도해 주세요.';
  if (msg.includes('jwt') || msg.includes('session') || msg.includes('unauthorized') || msg.includes('auth')) return '로그인 세션이 만료되었을 수 있습니다. 다시 로그인해 주세요.';
  if (msg.includes('row level security') || msg.includes('rls') || msg.includes('policy')) return '접근이 제한되었습니다. 관리자에게 문의하세요.';
  if (msg.includes('fetch') || msg.includes('network') || msg.includes('failed to fetch')) return '네트워크 오류가 발생했습니다. 연결을 확인한 뒤 다시 시도해 주세요.';

  /* Seat-related only when clearly about seats/capacity (RPC insufficient_seats) */
  if (msg.includes('insufficient_seats') || msg.includes('insufficient seats')) return '잔여 좌석이 부족합니다. 수량을 확인한 뒤 다시 시도해 주세요.';
  if (msg.includes('not enough') && msg.includes('seat')) return '잔여 좌석이 부족합니다. 수량을 확인한 뒤 다시 시도해 주세요.';
  if (msg.includes('insufficient seat') || msg.includes('insufficient capacity')) return '잔여 좌석이 부족합니다. 수량을 확인한 뒤 다시 시도해 주세요.';
  if (msg.includes('잔여') && (msg.includes('좌석') || msg.includes('부족'))) return '잔여 좌석이 부족합니다. 수량을 확인한 뒤 다시 시도해 주세요.';
  if (msg.includes('not bookable') || msg.includes('bookable') || msg.includes('예약할 수 없')) return '현재 예약할 수 없는 노선입니다.';
  if (msg.includes('sold out') || msg.includes('매진')) return '해당 노선은 매진되었습니다.';
  if (msg.includes('closed') || msg.includes('마감')) return '예약이 마감된 노선입니다.';

  return raw || '예약에 실패했습니다. 다시 시도해 주세요.';
}

function StepIndicator({ current }) {
  const steps = ['상품 선택', '예약 정보 입력', '결제'];
  return (
    <div className="step-bar">
      {steps.map((s, i) => (
        <div key={s} className={`step-bar__item ${i <= current ? 'step-bar__item--active' : ''} ${i === current ? 'step-bar__item--current' : ''}`}>
          <div className="step-bar__num">{i + 1}</div>
          <div className="step-bar__text">{s}</div>
        </div>
      ))}
    </div>
  );
}

function parseRoute(routeName = '', tripType) {
  const sep = tripType === '왕복' ? ' ↔ ' : ' → ';
  const parts = routeName.split(sep);
  return { departure: parts[0]?.trim() || '출발지', arrival: parts[1]?.trim() || '도착지' };
}

function RouteCard({ label, departure, arrival, departureTime, arrivalTime, date }) {
  return (
    <div style={{ padding: '14px 0' }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#1a73e8', letterSpacing: 0.5, marginBottom: 10 }}>{label}</div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', border: '2.5px solid #1a1a2e', background: '#fff' }} />
          <div style={{ width: 1.5, height: 20, background: '#d0dce8' }} />
          <div style={{ width: 10, height: 10, borderRadius: '50%', border: '2.5px solid #e53e3e', background: '#e53e3e' }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1a1a2e', marginBottom: 2 }}>{departure}</div>
          <div style={{ fontSize: 12, color: '#a0aec0', marginBottom: 12 }}>{date} {departureTime && `| ${departureTime} 출발`}</div>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1a1a2e', marginBottom: 2 }}>{arrival}</div>
          <div style={{ fontSize: 12, color: '#a0aec0' }}>{date} {arrivalTime && `| ${arrivalTime} 도착 예정`}</div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutConfirm() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [liveProduct, setLiveProduct] = useState(null);
  const paymentLock = useRef(false);

  useEffect(() => {
    if (state?.product?.id) {
      productService.getById(state.product.id).then(setLiveProduct).catch(() => setLiveProduct(null));
    }
  }, [state?.product?.id]);

  if (!state || !state.product || !state.buyer) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12 }}>잘못된 접근입니다.</p>
        <Link to="/" style={{ color: '#1a73e8' }}>홈으로</Link>
      </div>
    );
  }

  const { product: stateProduct, tripType, selectedDate, route: stateRoute, quantity: stateQty, buyer } = state;
  const liveRoutes = liveProduct ? (Array.isArray(liveProduct.routes) ? liveProduct.routes : []) : [];
  const liveRoute = liveRoutes.find((r) => r.id === stateRoute.id || String(r.id) === String(stateRoute.id));

  /** Use route.remaining only (set by API/ setRouteRemaining). No frontend (capacity - reserved) math. */
  function getRemainingFromRoute(route) {
    if (route == null || typeof route !== 'object') return 0;
    if (typeof route.remaining === 'number' && !Number.isNaN(route.remaining)) return Math.max(0, route.remaining);
    return 0;
  }

  const quantity = Math.max(1, Math.floor(Number(stateQty) || 1));
  /* Do not validate until route is loaded: remaining only from loaded liveRoute. */
  const remaining = liveRoute != null ? getRemainingFromRoute(liveRoute) : 0;
  const expired = liveProduct ? productService.isExpired(liveProduct) : false;
  const exposed = liveProduct ? productService.isExposed(liveProduct) : false;

  if (import.meta.env.DEV) {
    if (!liveRoute) console.debug('[CheckoutConfirm] (B/C) no liveRoute yet', { liveProduct: !!liveProduct, stateRouteId: stateRoute?.id });
    else console.debug('[CheckoutConfirm] (A) route loaded', {
      routeId: liveRoute.id,
      seatCapacity: liveRoute.seatCapacity ?? liveRoute.seat_capacity,
      reserved: liveRoute.reserved,
      remaining: liveRoute.remaining,
      derivedRemaining: remaining,
      quantity,
      bookableCheck: remaining >= quantity,
    });
  }

  if (liveProduct === null) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ color: '#666' }}>로딩 중...</p>
      </div>
    );
  }
  if (!liveProduct || liveProduct.active === false || !exposed) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>현재 판매 중이 아닌 상품입니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>행사가 종료되어 예약할 수 없습니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  if (!liveRoute) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>해당 노선을 찾을 수 없습니다.</p>
        <Link to={`/product/${liveProduct.id}`} style={{ color: '#1a73e8', fontWeight: 600 }}>상품으로 돌아가기</Link>
      </div>
    );
  }

  if (!liveProduct.dates || liveProduct.dates.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>일정이 없는 상품은 예약할 수 없습니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  const remainingNum = typeof remaining === 'number' && !Number.isNaN(remaining) ? remaining : 0;
  const quantityNum = typeof quantity === 'number' && !Number.isNaN(quantity) ? quantity : 1;
  const bookable = liveRoute != null && isBookable(liveRoute) && remainingNum >= quantityNum && quantityNum >= 1;
  const total = (Number(liveRoute?.price) || 0) * quantityNum;
  const isRoundTrip = tripType === '왕복';
  const { departure, arrival } = parseRoute(liveRoute.name, tripType);

  const handlePayment = async () => {
    if (paymentLock.current) return;
    setSubmitError(null);
    if (quantityNum <= 0) {
      setSubmitError('수량은 1 이상이어야 합니다.');
      return;
    }
    if (quantityNum > remainingNum) {
      setSubmitError(`잔여 좌석은 ${remainingNum}석입니다. 수량을 확인해 주세요.`);
      return;
    }
    paymentLock.current = true;
    setSubmitting(true);
    setTimeout(async () => {
      try {
        const booking = await bookingHistoryService.add({
          productId: liveProduct.id,
          productTitle: liveProduct.title,
          productDate: selectedDate || (liveProduct.dates?.[0] ?? ''),
          productVenue: liveProduct.venue,
          tripType,
          routeId: liveRoute.id,
          routeName: liveRoute.name,
          quantity: quantityNum,
          unitPrice: liveRoute.price,
          totalPrice: total,
          buyerName: buyer.buyerName,
          buyerPhone: buyer.buyerPhone,
          buyerEmail: buyer.buyerEmail || '',
          departureTime: liveRoute.departureTime || '',
          arrivalTime: liveRoute.arrivalTime || '',
          returnDepartureTime: liveRoute.returnDepartureTime || '',
          returnArrivalTime: liveRoute.returnArrivalTime || '',
          departureAddress: liveRoute.departureAddress || '',
        });
        const bookingId = booking?.id ?? booking?.Id ?? (booking && typeof booking.id !== 'undefined' ? booking.id : null);
        if (bookingId) {
          const updated = await productService.getById(liveProduct.id).catch(() => null);
          if (updated) setLiveProduct(updated);
          navigate(`/reservations/booking/${String(bookingId).trim()}`, { state: { justBooked: true } });
          return;
        }
        const updated = await productService.getById(liveProduct.id).catch(() => null);
        if (updated) setLiveProduct(updated);
        navigate('/reservations/bookings', { state: { justBooked: true }, replace: true });
      } catch (err) {
        setSubmitError(getBookingErrorMessage(err));
      } finally {
        setSubmitting(false);
        paymentLock.current = false;
      }
    }, 1000);
  };

  return (
    <div className="checkout-page page-wrapper">
      <div className="checkout-page__content content-scroll">
        <div style={{ padding: '20px 16px 0' }}>
          <StepIndicator current={2} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '20px 0 24px' }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', display: 'flex' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a1a2e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0 }}>결제</h1>
        </div>

        {/* 탑승 정보 — 왕복일 경우 가는편/오는편 분리 */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '4px 20px', marginBottom: 20 }}>
          <div style={{ padding: '14px 0 0', fontSize: 16, fontWeight: 700, color: '#1a1a2e' }}>{liveProduct.title}</div>

          <RouteCard
            label={isRoundTrip ? '가는편' : tripType}
            departure={departure}
            arrival={arrival}
            departureTime={liveRoute.departureTime}
            arrivalTime={liveRoute.arrivalTime}
            date={selectedDate}
          />

          {isRoundTrip && (
            <>
              <div style={{ borderTop: '1px dashed #e2e8f0' }} />
              <RouteCard
                label="오는편"
                departure={arrival}
                arrival={departure}
                departureTime={liveRoute.returnDepartureTime}
                arrivalTime={liveRoute.returnArrivalTime}
                date={selectedDate}
              />
            </>
          )}

          {/* 인원 / 금액 */}
          <div style={{ borderTop: '1px solid #f0f0f0', padding: '14px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, color: '#718096' }}>인원 {quantityNum}명</span>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#1a73e8' }}>{total.toLocaleString()}원</span>
          </div>
        </div>

        {/* 예약자 정보 */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '4px 20px', marginBottom: 24 }}>
          <div style={{ padding: '14px 0 4px', fontSize: 15, fontWeight: 700, color: '#1a1a2e' }}>예약자 정보</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 }}>
            <span style={{ color: '#a0aec0' }}>이름</span>
            <span style={{ fontWeight: 600, color: '#2d3748' }}>{buyer.buyerName}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 0', borderBottom: buyer.buyerEmail ? '1px solid #f0f0f0' : 'none', fontSize: 14 }}>
            <span style={{ color: '#a0aec0' }}>연락처</span>
            <span style={{ fontWeight: 600, color: '#2d3748' }}>{buyer.buyerPhone}</span>
          </div>
          {buyer.buyerEmail && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 0', fontSize: 14 }}>
              <span style={{ color: '#a0aec0' }}>이메일</span>
              <span style={{ fontWeight: 600, color: '#2d3748' }}>{buyer.buyerEmail}</span>
            </div>
          )}
        </div>
        </div>

        {submitError && (
          <div className="checkout-page__error" style={{ padding: '12px 20px', margin: '0 16px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, fontSize: 14, color: '#dc2626' }}>
            {submitError}
          </div>
        )}
      </div>

      <div className="checkout-page__bottom bottom-action">
        <button
          className="btn btn--blue"
          onClick={handlePayment}
          disabled={!bookable || quantityNum > remainingNum || quantityNum <= 0 || submitting}
        >
          {submitting ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="spinner" />결제 처리 중...
            </span>
          ) : quantityNum > remainingNum ? `잔여 ${remainingNum}석 초과` : !bookable ? '예약 불가' : `${total.toLocaleString()}원 결제하기`}
        </button>
      </div>
    </div>
  );
}
