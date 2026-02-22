import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const { BOOKING_STATUS } = bookingHistoryService;
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

function formatDateKR(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}.${dd}(${DAYS[d.getDay()]})`;
}

function parseRoute(routeName = '', tripType) {
  const sep = tripType === '왕복' ? ' ↔ ' : ' → ';
  const parts = routeName.split(sep);
  return { departure: parts[0]?.trim() || '출발지', arrival: parts[1]?.trim() || '도착지' };
}

function TicketCard({ label, departure, arrival, dateStr, departureTime, arrivalTime, quantity }) {
  return (
    <div className="tk__card">
      <div className="tk__badge-row">
        <span className="tk__badge">{label}</span>
      </div>

      <div className="tk__stop">
        <span className="tk__marker tk__marker--dep" />
        <div className="tk__stop-info">
          <div className="tk__station">{departure}</div>
          <div className="tk__time">{dateStr} {departureTime ? `| ${departureTime} 탑승` : '| 탑승'}</div>
        </div>
      </div>

      <div className="tk__line" />

      <div className="tk__stop">
        <span className="tk__marker tk__marker--arr" />
        <div className="tk__stop-info">
          <div className="tk__station">{arrival}</div>
          <div className="tk__time">{dateStr} {arrivalTime ? `| ${arrivalTime} 하차 예정` : '| 하차 예정'}</div>
        </div>
      </div>

      <div className="tk__footer">
        <div className="tk__pax">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
          </svg>
          <span>탑승인원</span>
        </div>
        <div className="tk__pax-count">{quantity}명</div>
      </div>
    </div>
  );
}

function BoardingPass({ booking }) {
  const isRoundTrip = booking.tripType === '왕복';
  const { departure, arrival } = parseRoute(booking.routeName, booking.tripType);
  const dateStr = formatDateKR(booking.productDate);

  if (isRoundTrip) {
    return (
      <div className="tk">
        <TicketCard
          label="왕복 · 가는편"
          departure={departure}
          arrival={arrival}
          dateStr={dateStr}
          departureTime={booking.departureTime}
          arrivalTime={booking.arrivalTime}
          quantity={booking.quantity}
        />
        <div className="tk__separator"><div className="tk__separator-line" /></div>
        <TicketCard
          label="왕복 · 오는편"
          departure={arrival}
          arrival={departure}
          dateStr={dateStr}
          departureTime={booking.returnDepartureTime}
          arrivalTime={booking.returnArrivalTime}
          quantity={booking.quantity}
        />
      </div>
    );
  }

  return (
    <div className="tk">
      <TicketCard
        label={booking.tripType === '행사장행' ? '가는편' : '오는편'}
        departure={departure}
        arrival={arrival}
        dateStr={dateStr}
        departureTime={booking.departureTime}
        arrivalTime={booking.arrivalTime}
        quantity={booking.quantity}
      />
    </div>
  );
}

function QRSection({ bookingId }) {
  const [qrUrl, setQrUrl] = useState(null);
  useEffect(() => {
    QRCode.toDataURL(bookingId, { width: 160, margin: 2, color: { dark: '#1a1a2e', light: '#ffffff' } })
      .then(setQrUrl).catch(() => {});
  }, [bookingId]);

  return (
    <div className="tk__qr">
      <div className="tk__qr-inner">
        {qrUrl ? <img src={qrUrl} alt="QR" width="120" height="120" /> : <div style={{ width: 120, height: 120, background: '#f5f6f8', borderRadius: 8 }} />}
        <div className="tk__qr-id">{bookingId}</div>
        <div className="tk__qr-hint">탑승 시 QR코드를 제시해주세요</div>
      </div>
    </div>
  );
}

function naverMapUrl(address) {
  return `https://map.naver.com/v5/search/${encodeURIComponent(address)}`;
}

export default function BookingDetail() {
  const { bookingId } = useParams();
  const { state } = useLocation();
  const justBooked = state?.justBooked === true;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingHistoryService.getById(bookingId).then(setBooking).catch(() => setBooking(null)).finally(() => setLoading(false));
  }, [bookingId]);

  if (loading) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ color: '#666' }}>로딩 중...</p>
      </div>
    );
  }
  if (!booking) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>예약을 찾을 수 없습니다.</p>
        <Link to="/reservations" style={{ color: '#1a73e8', fontWeight: 600 }}>마이페이지로 돌아가기</Link>
      </div>
    );
  }

  const isCancelled = booking.status === BOOKING_STATUS.CANCELLED;

  const handleCancel = async () => {
    if (!window.confirm('예약을 취소하시겠습니까?\n취소 후에는 되돌릴 수 없습니다.')) return;
    const result = await bookingHistoryService.cancelBooking(booking.id);
    if (!result.success) { alert(result.message); return; }
    setBooking({ ...booking, status: BOOKING_STATUS.CANCELLED, cancelledAt: new Date().toISOString() });
  };

  const rowStyle = { display: 'flex', justifyContent: 'space-between', padding: '11px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14 };
  const labelStyle = { color: '#a0aec0', flexShrink: 0, width: 80 };
  const valueStyle = { fontWeight: 600, color: '#2d3748', textAlign: 'right', flex: 1, minWidth: 0, wordBreak: 'break-all' };

  return (
    <div className="tk-page">
      <div className="tk-header">
        <Link to="/reservations" className="tk-header__back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <span className="tk-header__title">탑승권</span>
        <span style={{ width: 20 }} />
      </div>

      <div className="tk-marquee">
        <div className="tk-marquee__inner">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="tk-marquee__text">셔틀버스&nbsp;&nbsp;&nbsp;{booking.productDate}&nbsp;&nbsp;&nbsp;셔틀버스&nbsp;&nbsp;&nbsp;{booking.productDate}&nbsp;&nbsp;&nbsp;</span>
          ))}
        </div>
      </div>

      <div className="tk-body">
        {justBooked && (
          <div style={{ background: '#f0fff4', border: '1px solid #c6f6d5', borderRadius: 12, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18, color: '#38a169' }}>&#10003;</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#276749' }}>예약이 완료되었습니다</div>
              <div style={{ fontSize: 12, color: '#38a169', marginTop: 1 }}>탑승권을 확인하세요.</div>
            </div>
          </div>
        )}

        {isCancelled && (
          <div style={{ background: '#fff5f5', border: '1px solid #fed7d7', borderRadius: 12, padding: '12px 16px', marginBottom: 20, textAlign: 'center', fontSize: 14, fontWeight: 600, color: '#c53030' }}>
            이 예약은 취소되었습니다
          </div>
        )}

        {booking.checkedIn && (
          <div style={{ background: '#f0fff4', border: '1px solid #c6f6d5', borderRadius: 12, padding: '12px 16px', marginBottom: 20, textAlign: 'center', fontSize: 14, fontWeight: 600, color: '#276749' }}>
            &#10003; 체크인 완료 ({new Date(booking.checkedInAt).toLocaleString('ko-KR')})
          </div>
        )}

        <div style={{ opacity: isCancelled ? 0.45 : 1, transition: 'opacity 0.3s' }}>
          <BoardingPass booking={booking} />
        </div>

        {/* 출발지 안내 */}
        {booking.departureAddress && !isCancelled && (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16, marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 6 }}>출발지 안내</div>
            <div style={{ fontSize: 13, color: '#718096', marginBottom: 10 }}>{booking.departureAddress}</div>
            <a
              href={naverMapUrl(booking.departureAddress)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '8px 14px', background: '#f0f4ff', borderRadius: 8,
                fontSize: 13, fontWeight: 600, color: '#1a73e8',
              }}
            >
              네이버 지도 길찾기 →
            </a>
          </div>
        )}

        {!isCancelled && <QRSection bookingId={booking.id} />}

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '4px 20px', marginBottom: 20 }}>
          <div style={rowStyle}><span style={labelStyle}>예약번호</span><span style={{ ...valueStyle, fontFamily: 'monospace', fontSize: 13 }}>{booking.id}</span></div>
          <div style={rowStyle}><span style={labelStyle}>상품</span><span style={valueStyle}>{booking.productTitle}</span></div>
          <div style={rowStyle}><span style={labelStyle}>장소</span><span style={valueStyle}>{booking.productVenue}</span></div>
          <div style={rowStyle}><span style={labelStyle}>수량</span><span style={valueStyle}>{booking.quantity}매</span></div>
          <div style={{ ...rowStyle, borderBottom: 'none' }}><span style={labelStyle}>결제금액</span><span style={{ ...valueStyle, color: '#1a73e8', fontSize: 16, fontWeight: 700 }}>{booking.totalPrice?.toLocaleString()}원</span></div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '4px 20px', marginBottom: 20 }}>
          <div style={{ padding: '14px 0 4px', fontSize: 15, fontWeight: 700, color: '#1a1a2e' }}>예약자 정보</div>
          <div style={rowStyle}><span style={labelStyle}>이름</span><span style={valueStyle}>{booking.buyerName || '-'}</span></div>
          <div style={{ ...rowStyle, borderBottom: booking.buyerEmail ? undefined : 'none' }}><span style={labelStyle}>연락처</span><span style={valueStyle}>{booking.buyerPhone || '-'}</span></div>
          {booking.buyerEmail && (<div style={{ ...rowStyle, borderBottom: 'none' }}><span style={labelStyle}>이메일</span><span style={valueStyle}>{booking.buyerEmail}</span></div>)}
        </div>

        <div style={{ fontSize: 12, color: '#a0aec0', marginBottom: 20, padding: '0 4px' }}>
          <div>예약일: {new Date(booking.createdAt).toLocaleString('ko-KR')}</div>
          {isCancelled && booking.cancelledAt && (<div style={{ color: '#e53e3e', marginTop: 4 }}>취소일: {new Date(booking.cancelledAt).toLocaleString('ko-KR')}</div>)}
        </div>

        <div style={{ display: 'flex', gap: 10, paddingBottom: 20 }}>
          <Link to="/reservations" style={{ flex: 1 }}>
            <button className="btn btn--primary" style={{ background: '#e2e8f0', color: '#4a5568' }}>마이페이지</button>
          </Link>
          {!isCancelled && !booking.checkedIn && (
            <button className="btn btn--primary" onClick={handleCancel} style={{ flex: 1, background: '#fff5f5', color: '#c53030', border: '1px solid #feb2b2' }}>
              예약 취소
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
