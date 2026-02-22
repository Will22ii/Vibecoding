/**
 * 노선별 예약자 리스트: 예약자 이름, 연락처, 예약 수량, 결제 상태, 예약 상태
 * 검색 가능. 상태 변경: 확정 / 취소 (확정→취소 시 100% 환불 안내)
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as bookingService from '../../services/bookingService';
import * as productService from '../../services/productService';

const STATUS_LABEL = {
  PENDING: '대기',
  CONFIRMED: '확정',
  CANCELLED: '취소',
};

const STATUS_CLASS = {
  PENDING: 'badge--soon',
  CONFIRMED: 'badge--confirmed',
  CANCELLED: 'badge--sold-out',
};

export default function RouteBookingList() {
  const { productId, routeId } = useParams();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [product, setProduct] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState(null);

  const load = () => {
    if (!routeId) return;
    setLoading(true);
    Promise.all([
      bookingService.getByRouteId(routeId),
      productId ? productService.getById(productId) : Promise.resolve(null),
    ])
      .then(([list, prod]) => {
        setBookings(list || []);
        setProduct(prod || null);
        if (prod && prod.routes) {
          const r = prod.routes.find((x) => String(x.id) === String(routeId));
          setRoute(r || null);
        } else {
          setRoute(null);
        }
      })
      .catch(() => {
        setBookings([]);
        setProduct(null);
        setRoute(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [productId, routeId]);

  const filtered = search.trim()
    ? bookings.filter((b) => {
        const q = search.trim().toLowerCase();
        const name = (b.buyerName || '').toLowerCase();
        const phone = (b.buyerPhone || '').replace(/\D/g, '');
        const searchDigits = search.replace(/\D/g, '');
        const id = (b.id || '').toString().toLowerCase();
        return name.includes(q) || (searchDigits && phone.includes(searchDigits)) || id.includes(q);
      })
    : bookings;

  const handleConfirm = async (bookingId, currentStatus) => {
    if (currentStatus === 'CONFIRMED') {
      setMessage({ type: 'info', text: '이미 확정 상태입니다.' });
      return;
    }
    setMessage(null);
    try {
      const res = await bookingService.updateBookingStatus(bookingId, 'CONFIRMED');
      if (res.success) {
        setMessage({ type: 'success', text: '확정으로 변경되었습니다.' });
        load();
      } else {
        setMessage({ type: 'error', text: res.message || '변경에 실패했습니다.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || '변경에 실패했습니다.' });
    }
  };

  const handleCancel = async (bookingId, currentStatus) => {
    if (currentStatus === 'CANCELLED') {
      setMessage({ type: 'info', text: '이미 취소된 예약입니다.' });
      return;
    }
    if (!window.confirm('이 예약을 취소하시겠습니까? 확정 → 취소 시 고객에게 100% 환불해 주세요.')) return;
    setMessage(null);
    try {
      const res = await bookingService.cancelBooking(bookingId);
      if (res.success) {
        setMessage({ type: 'success', text: '취소되었고 좌석이 반환되었습니다. 고객에게 100% 환불해 주세요.' });
        load();
      } else {
        setMessage({ type: 'error', text: res.message || '취소에 실패했습니다.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || '취소에 실패했습니다.' });
    }
  };

  if (loading && bookings.length === 0) {
    return (
      <div className="adm-page">
        <p style={{ color: '#64748b' }}>로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-page__header" style={{ marginBottom: 8 }}>
        <button type="button" className="admin-btn admin-btn--sm" style={{ marginBottom: 12 }} onClick={() => navigate(`/admin/bookings/product/${productId}`)}>
          ← 예약 현황
        </button>
        <h1 className="adm-page__title">예약자 목록</h1>
        <p className="adm-page__desc">{product?.title} · {route?.name ?? '노선'}</p>
      </div>

      {message && (
        <div
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 8,
            background: message.type === 'error' ? '#fef2f2' : message.type === 'success' ? '#f0fff4' : '#eff6ff',
            color: message.type === 'error' ? '#dc2626' : message.type === 'success' ? '#059669' : '#1a73e8',
            fontSize: 14,
          }}
        >
          {message.text}
        </div>
      )}

      <div className="adm-section">
        <input
          type="text"
          placeholder="예약자 이름, 연락처, 예약번호로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="adm-filter-bar__search"
          style={{ marginBottom: 16, maxWidth: 320 }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="adm-card adm-card--empty">
          <span className="adm-card--empty__text">{search.trim() ? '검색 결과가 없습니다.' : '이 노선의 예약이 없습니다.'}</span>
        </div>
      ) : (
        <div className="adm-card" style={{ padding: 0, overflow: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>예약자</th>
                <th>연락처</th>
                <th>수량</th>
                <th>결제금액</th>
                <th>예약 상태</th>
                <th style={{ width: 140 }}>관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const status = (b.status || 'PENDING').toUpperCase();
                const isCancelled = status === 'CANCELLED';
                return (
                  <tr key={b.id}>
                    <td>{b.buyerName || '-'}</td>
                    <td style={{ fontSize: 13 }}>{b.buyerPhone || '-'}</td>
                    <td>{b.quantity ?? 0}매</td>
                    <td>{(b.totalPrice ?? 0).toLocaleString()}원</td>
                    <td>
                      <span className={`badge ${STATUS_CLASS[status] || STATUS_CLASS.PENDING}`}>
                        {STATUS_LABEL[status] || status}
                      </span>
                    </td>
                    <td>
                      {!isCancelled && (
                        <>
                          <button
                            type="button"
                            className="admin-btn admin-btn--sm"
                            style={{ marginRight: 6, background: '#ecfdf5', color: '#059669' }}
                            onClick={() => handleConfirm(b.id, status)}
                          >
                            확정
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--sm"
                            style={{ background: '#fef2f2', color: '#dc2626' }}
                            onClick={() => handleCancel(b.id, status)}
                          >
                            취소
                          </button>
                        </>
                      )}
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
