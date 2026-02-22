/**
 * 상품 예약 현황: 행사 날짜 기준 구분, 날짜별 노선 표시 (노선명, 타입, 총/예약/잔여 좌석)
 * 노선 클릭 시 해당 노선의 예약자 리스트로 이동.
 */
import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import * as productService from '../../services/productService';
import { getRemaining } from '../../services/routeService';

function formatDates(dates) {
  if (!Array.isArray(dates) || dates.length === 0) return [];
  return dates;
}

export default function ProductBookingStatus() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productId) return;
    productService
      .getById(productId)
      .then((p) => {
        if (p && p.routes) p.routes.forEach((r) => { r.remaining = getRemaining(r) || Math.max(0, (r.seatCapacity ?? r.seat_capacity ?? 0) - (r.reserved ?? 0)); });
        return p;
      })
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [productId]);

  if (loading) {
    return (
      <div className="adm-page">
        <p style={{ color: '#64748b' }}>로딩 중...</p>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="adm-page">
        <p style={{ color: '#64748b', marginBottom: 12 }}>상품을 찾을 수 없습니다.</p>
        <button type="button" className="admin-btn" onClick={() => navigate('/admin/bookings')}>예약관리 목록</button>
      </div>
    );
  }

  const dates = formatDates(product.dates);
  const routes = Array.isArray(product.routes) ? product.routes : [];

  return (
    <div className="adm-page">
      <div className="adm-page__header" style={{ marginBottom: 8 }}>
        <button type="button" className="admin-btn admin-btn--sm" style={{ marginBottom: 12 }} onClick={() => navigate('/admin/bookings')}>
          ← 예약관리
        </button>
        <h1 className="adm-page__title">{product.title}</h1>
        <p className="adm-page__desc">장소: {product.venue || '-'} · 행사 일자: {dates.length ? dates.join(', ') : '-'}</p>
      </div>

      {/* 행사 날짜 영역 */}
      {dates.length > 0 && (
        <div className="adm-section">
          <h2 className="adm-section__title">행사 일정</h2>
          <div className="adm-card" style={{ padding: 16 }}>
            {dates.map((d) => (
              <div key={d} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 14, color: '#475569' }}>
                {d}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 노선별 예약 현황: 노선명, 타입, 총/예약/잔여 좌석. 클릭 시 해당 노선 예약자 리스트 */}
      <div className="adm-section">
        <h2 className="adm-section__title">노선별 예약 현황</h2>
        {routes.length === 0 ? (
          <div className="adm-card adm-card--empty"><span className="adm-card--empty__text">등록된 노선이 없습니다.</span></div>
        ) : (
          <div className="adm-card" style={{ padding: 16 }}>
            {routes.map((r) => {
              const cap = r.seatCapacity ?? r.seat_capacity ?? 0;
              const res = r.reserved ?? 0;
              const remaining = typeof r.remaining === 'number' ? r.remaining : Math.max(0, cap - res);
              return (
                <Link
                  key={r.id}
                  to={`/admin/bookings/product/${productId}/route/${r.id}`}
                  style={{
                    display: 'block',
                    padding: '12px 14px',
                    marginBottom: 8,
                    background: '#f8fafc',
                    borderRadius: 10,
                    color: 'inherit',
                    textDecoration: 'none',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{r.name}</div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#64748b', flexWrap: 'wrap' }}>
                    <span>노선 타입: {r.tripType ?? r.trip_type ?? '-'}</span>
                    <span>총 좌석: {cap}</span>
                    <span>예약 완료: {res}</span>
                    <span style={{ fontWeight: 600, color: '#1a73e8' }}>잔여: {remaining}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
