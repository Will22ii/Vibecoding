import { useState, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as reservationService from '../../services/reservationService';
import * as bookingHistoryService from '../../services/bookingHistoryService';
import {
  getByProductId,
  isBookable,
  getRemaining,
} from '../../services/routeService';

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
  const paymentLock = useRef(false);

  if (!state || !state.product || !state.buyer) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12 }}>잘못된 접근입니다.</p>
        <Link to="/" style={{ color: '#1a73e8' }}>홈으로</Link>
      </div>
    );
  }

  const { product: stateProduct, tripType, selectedDate, route: stateRoute, quantity, buyer } = state;
  const liveProduct = productService.getById(stateProduct.id);
  const liveRoutes = liveProduct ? getByProductId(liveProduct.id) : [];
  const liveRoute = liveRoutes.find((r) => r.id === stateRoute.id);
  const expired = liveProduct ? productService.isExpired(liveProduct) : false;
  const exposed = liveProduct ? productService.isExposed(liveProduct) : false;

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

  const remaining = getRemaining(liveRoute);
  const bookable = isBookable(liveRoute) && remaining >= quantity;
  const total = liveRoute.price * quantity;
  const isRoundTrip = tripType === '왕복';
  const { departure, arrival } = parseRoute(liveRoute.name, tripType);

  const handlePayment = () => {
    if (paymentLock.current) return;
    paymentLock.current = true;
    setSubmitting(true);
    setTimeout(() => {
      const result = reservationService.reserve(liveProduct.id, liveRoute.id, quantity);
      if (!result.success) {
        alert(result.message);
        setSubmitting(false);
        paymentLock.current = false;
        return;
      }
      try {
        const booking = bookingHistoryService.add({
          productId: liveProduct.id,
          productTitle: liveProduct.title,
          productDate: selectedDate || (liveProduct.dates?.[0] ?? ''),
          productVenue: liveProduct.venue,
          tripType,
          routeId: liveRoute.id,
          routeName: liveRoute.name,
          quantity,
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
        navigate(`/mypage/booking/${booking.id}`, { state: { justBooked: true } });
      } catch (err) {
        reservationService.cancel(liveProduct.id, liveRoute.id, quantity);
        alert('예약 저장에 실패했습니다. 좌석은 다시 확보되었습니다. 다시 시도해 주세요.');
      } finally {
        setSubmitting(false);
        paymentLock.current = false;
      }
    }, 1000);
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', background: '#f5f6f8', minHeight: '100vh', paddingBottom: 90 }}>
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
            <span style={{ fontSize: 14, color: '#718096' }}>인원 {quantity}명</span>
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

      <div className="sticky-bottom">
        <button
          className="btn btn--blue"
          onClick={handlePayment}
          disabled={!bookable || submitting}
        >
          {submitting ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="spinner" />결제 처리 중...
            </span>
          ) : bookable ? `${total.toLocaleString()}원 결제하기` : '예약 불가'}
        </button>
      </div>
    </div>
  );
}
