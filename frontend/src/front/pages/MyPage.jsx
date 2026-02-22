import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as wishlistService from '../../services/wishlistService';
import * as bookingHistoryService from '../../services/bookingHistoryService';
import { ImageWithFallback } from '../../components/ImageWithFallback';

const { BOOKING_STATUS } = bookingHistoryService;

const BOOKING_STATUS_MAP = {
  [BOOKING_STATUS.CONFIRMED]: { text: '예약완료', cssClass: 'badge--confirmed' },
  [BOOKING_STATUS.CANCELLED]: { text: '취소됨', cssClass: 'badge--sold-out' },
};

function BookingTab() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingHistoryService.getAll().then(setBookings).catch(() => setBookings([])).finally(() => setLoading(false));
  }, []);

  const refresh = () => {
    bookingHistoryService.getAll().then(setBookings).catch(() => setBookings([]));
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div>로딩 중...</div>
      </div>
    );
  }
  if (bookings.length === 0) {
    return (
      <div className="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#cbd5e0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <div>예약 내역이 없습니다.</div>
      </div>
    );
  }

  const handleCancel = async (bookingId) => {
    if (!window.confirm('예약을 취소하시겠습니까?\n취소 후에는 되돌릴 수 없습니다.')) return;
    const result = await bookingHistoryService.cancelBooking(bookingId);
    if (!result.success) {
      alert(result.message);
      return;
    }
    refresh();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {bookings.map((b) => {
        const statusInfo = BOOKING_STATUS_MAP[b.status] || BOOKING_STATUS_MAP[BOOKING_STATUS.CONFIRMED];
        const isCancelled = b.status === BOOKING_STATUS.CANCELLED;
        return (
          <div
            key={b.id}
            className={`mypage-card mypage-card--booking ${isCancelled ? 'mypage-card--cancelled' : ''}`}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 11, color: '#a0aec0', fontFamily: 'monospace' }}>{b.id}</span>
              <span className={`badge ${statusInfo.cssClass}`}>{statusInfo.text}</span>
            </div>

            {/* Body */}
            <Link to={`/mypage/booking/${b.id}`} style={{ display: 'block', marginBottom: 12 }}>
              <div className="mypage-card__title" style={{ marginBottom: 4 }}>{b.productTitle}</div>
              <div className="mypage-card__meta">{b.productDate} · {b.productVenue}</div>
            </Link>

            {/* Detail grid */}
            <div className="booking-grid">
              <div>
                <div className="booking-grid__label">노선</div>
                <div className="booking-grid__value">{b.routeName}</div>
              </div>
              <div>
                <div className="booking-grid__label">이동유형</div>
                <div className="booking-grid__value">{b.tripType}</div>
              </div>
              <div>
                <div className="booking-grid__label">수량</div>
                <div className="booking-grid__value">{b.quantity}매</div>
              </div>
              <div>
                <div className="booking-grid__label">결제금액</div>
                <div className="booking-grid__value booking-grid__value--accent">
                  {(b.totalPrice ?? 0).toLocaleString()}원
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="booking-footer">
              <span className="booking-footer__date">
                {isCancelled && b.cancelledAt
                  ? `${new Date(b.cancelledAt).toLocaleDateString('ko-KR')} 취소`
                  : new Date(b.createdAt).toLocaleDateString('ko-KR') + ' 예약'
                }
              </span>
              {!isCancelled && !b.checkedIn && (
                <button className="booking-cancel-btn" onClick={() => handleCancel(b.id)}>
                  예약 취소
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WishlistTab() {
  const [, refresh] = useState(0);
  const ids = wishlistService.getAll();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (ids.length === 0) {
      setProducts([]);
      return;
    }
    Promise.all(ids.map((id) => productService.getById(id))).then((list) => setProducts(list.filter(Boolean)));
  }, [ids.join(',')]);

  if (products.length === 0) {
    return (
      <div className="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#cbd5e0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <div>찜한 상품이 없습니다.</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {products.map((p) => (
        <div key={p.id} className="mypage-card">
          <Link to={`/product/${p.id}`} style={{ display: 'flex', gap: 14, flex: 1, minWidth: 0 }}>
            <ImageWithFallback
              src={p.thumbnail}
              alt={p.title}
              style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
              placeholderNode={
                <div style={{ width: 72, height: 72, borderRadius: 10, background: '#f0f0f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#cbd5e0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
                  </svg>
                </div>
              }
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="mypage-card__title">{p.title}</div>
              <div className="mypage-card__meta">{p.dates?.join(', ') || '-'} · {p.venue}</div>
              <span
                className="badge"
                style={{
                  background: p.active === false ? '#a0aec0' : '#1a73e8',
                  marginTop: 4,
                }}
              >
                {p.active === false ? '판매종료' : p.category}
              </span>
            </div>
          </Link>
          <button
            className="heart-btn heart-btn--inline"
            onClick={() => { wishlistService.remove(p.id); refresh((n) => n + 1); }}
            aria-label="찜 해제"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#ff4757" stroke="#ff4757" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}

export default function MyPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'wishlist' ? 'wishlist' : 'booking');
  const [bookingCount, setBookingCount] = useState(0);

  useEffect(() => {
    bookingHistoryService.getAll().then((list) => setBookingCount(list.filter((b) => b.status === BOOKING_STATUS.CONFIRMED).length)).catch(() => setBookingCount(0));
  }, [tab]);

  const wishlistCount = wishlistService.getAll().length;

  return (
    <div className="page">
      <h1 style={{ fontSize: 22, fontWeight: 800, color: '#1a1a2e', marginBottom: 24 }}>
        마이페이지
      </h1>

      <div className="mypage-tabs">
        <button
          className={`mypage-tab ${tab === 'booking' ? 'mypage-tab--active' : ''}`}
          onClick={() => setTab('booking')}
        >
          예약 내역
          {bookingCount > 0 && <span className="mypage-tab__count">{bookingCount}</span>}
        </button>
        <button
          className={`mypage-tab ${tab === 'wishlist' ? 'mypage-tab--active' : ''}`}
          onClick={() => setTab('wishlist')}
        >
          찜 목록
          {wishlistCount > 0 && <span className="mypage-tab__count">{wishlistCount}</span>}
        </button>
      </div>

      <div style={{ marginTop: 24 }}>
        {tab === 'booking' ? <BookingTab /> : <WishlistTab />}
      </div>
    </div>
  );
}
