/**
 * 예약관리 진입: 등록된 상품 리스트 (상품 제목, 행사 장소, 행사 일자)
 * 상품 클릭 시 해당 상품의 예약 현황 화면으로 이동.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';

function formatDates(dates) {
  if (!Array.isArray(dates) || dates.length === 0) return '-';
  if (dates.length <= 2) return dates.join(', ');
  return `${dates[0]} ~ ${dates[dates.length - 1]} (${dates.length}일)`;
}

export default function BookingManagement() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productService
      .getProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">예약관리</h1>
        <p className="adm-page__desc">상품을 선택하면 해당 상품의 예약 현황을 볼 수 있습니다.</p>
      </div>

      {loading ? (
        <div className="adm-section"><p style={{ color: '#64748b' }}>로딩 중...</p></div>
      ) : products.length === 0 ? (
        <div className="adm-card adm-card--empty">
          <span className="adm-card--empty__text">등록된 상품이 없습니다.</span>
        </div>
      ) : (
        <div className="adm-section">
          <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {products.map((p) => (
                <li key={p.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <Link
                    to={`/admin/bookings/product/${p.id}`}
                    style={{
                      display: 'block',
                      padding: '16px 20px',
                      color: 'inherit',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b', marginBottom: 6 }}>{p.title}</div>
                    <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>장소: {p.venue || '-'}</div>
                    <div style={{ fontSize: 13, color: '#64748b' }}>일자: {formatDates(p.dates)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
