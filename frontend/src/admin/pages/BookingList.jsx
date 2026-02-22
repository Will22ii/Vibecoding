import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as bookingService from '../../services/bookingService';

const STATUS_FILTERS = [
  { value: 'ALL', label: '전체' },
  { value: 'PENDING', label: '대기' },
  { value: 'CONFIRMED', label: '확정' },
  { value: 'CANCELLED', label: '취소' },
];

const STATUS_BADGE = {
  PENDING: 'badge--soon',
  CONFIRMED: 'badge--confirmed',
  CANCELLED: 'badge--sold-out',
};

export default function BookingList() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionMessage, setActionMessage] = useState(null);

  const loadBookings = () => {
    setLoading(true);
    bookingService
      .listBookings()
      .then(setBookings)
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('[BookingList] listBookings error', err);
        setBookings([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const filtered =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => (b.status || '').toUpperCase() === statusFilter);

  const handleCancel = async (bookingId, currentStatus) => {
    if (currentStatus === 'CANCELLED') {
      setActionMessage({ type: 'info', text: '이미 취소된 예약입니다.' });
      return;
    }
    if (!window.confirm('이 예약을 취소하시겠습니까? 좌석이 반환됩니다.')) return;
    setActionMessage(null);
    if (import.meta.env.DEV) console.log('[BookingList] cancelBooking', bookingId);
    try {
      const res = await bookingService.cancelBooking(bookingId);
      if (res.success) {
        setActionMessage({ type: 'success', text: '예약이 취소되었고 좌석이 반환되었습니다.' });
        loadBookings();
      } else {
        setActionMessage({ type: 'error', text: res.message || '취소에 실패했습니다.' });
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[BookingList] cancelBooking error', err);
      setActionMessage({ type: 'error', text: err?.message || '취소에 실패했습니다.' });
    }
  };

  const handleSetConfirmed = async (bookingId, currentStatus) => {
    if (currentStatus === 'CONFIRMED') {
      setActionMessage({ type: 'info', text: '이미 확정 상태입니다.' });
      return;
    }
    setActionMessage(null);
    if (import.meta.env.DEV) console.log('[BookingList] updateBookingStatus CONFIRMED', bookingId);
    try {
      const res = await bookingService.updateBookingStatus(bookingId, 'CONFIRMED');
      if (res.success) {
        setActionMessage({ type: 'success', text: '확정으로 변경되었습니다.' });
        loadBookings();
      } else {
        setActionMessage({ type: 'error', text: res.message || '상태 변경에 실패했습니다.' });
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[BookingList] updateBookingStatus error', err);
      setActionMessage({ type: 'error', text: err?.message || '상태 변경에 실패했습니다.' });
    }
  };

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">예약 관리</h1>
        <p className="adm-page__desc">예약 목록을 보고 취소·확정 처리합니다. 취소 시 RPC로 좌석이 안전하게 반환됩니다.</p>
      </div>

      {/* Status filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            className={`admin-btn admin-btn--sm ${statusFilter === f.value ? 'admin-btn--primary' : ''}`}
            onClick={() => setStatusFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {actionMessage && (
        <div
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 8,
            background: actionMessage.type === 'error' ? '#fef2f2' : actionMessage.type === 'success' ? '#f0fff4' : '#eff6ff',
            color: actionMessage.type === 'error' ? '#dc2626' : actionMessage.type === 'success' ? '#059669' : '#1a73e8',
            fontSize: 14,
          }}
        >
          {actionMessage.text}
        </div>
      )}

      {loading ? (
        <div className="adm-card" style={{ textAlign: 'center', padding: 40 }}>
          로딩 중...
        </div>
      ) : filtered.length === 0 ? (
        <div className="adm-card" style={{ textAlign: 'center', padding: 40, color: '#a0aec0' }}>
          {statusFilter === 'ALL' ? '예약 내역이 없습니다.' : `해당 상태의 예약이 없습니다.`}
        </div>
      ) : (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>예약번호</th>
                <th>상품</th>
                <th>예약자</th>
                <th>노선</th>
                <th style={{ textAlign: 'center' }}>수량</th>
                <th style={{ textAlign: 'right' }}>금액</th>
                <th style={{ textAlign: 'center' }}>상태</th>
                <th>일시</th>
                <th style={{ textAlign: 'center' }}>관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const status = (b.status || '').toUpperCase();
                const isCancelled = status === 'CANCELLED';
                return (
                  <tr key={b.id} style={{ opacity: isCancelled ? 0.7 : 1 }}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{b.id}</td>
                    <td>
                      <Link to={`/admin/products/${b.productId}`} style={{ color: '#1a73e8', fontWeight: 600 }}>
                        {b.productTitle || '-'}
                      </Link>
                    </td>
                    <td>{b.buyerName || '-'}</td>
                    <td style={{ fontSize: 12 }}>{b.routeName || '-'}</td>
                    <td style={{ textAlign: 'center' }}>{b.quantity ?? 0}매</td>
                    <td style={{ textAlign: 'right' }}>{(b.totalPrice ?? 0).toLocaleString()}원</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`badge ${STATUS_BADGE[status] || 'badge--soon'}`}>
                        {status === 'CONFIRMED' ? '확정' : status === 'CANCELLED' ? '취소' : '대기'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#718096' }}>
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString('ko-KR') : '-'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {!isCancelled && (
                        <>
                          <button
                            type="button"
                            className="admin-btn admin-btn--sm"
                            style={{ marginRight: 6 }}
                            onClick={() => handleSetConfirmed(b.id, status)}
                          >
                            확정
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--sm admin-btn--off"
                            onClick={() => handleCancel(b.id, status)}
                          >
                            취소
                          </button>
                        </>
                      )}
                      {isCancelled && <span style={{ fontSize: 12, color: '#a0aec0' }}>취소됨</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
