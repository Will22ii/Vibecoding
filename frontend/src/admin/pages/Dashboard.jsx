import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const { BOOKING_STATUS } = bookingHistoryService;

export default function Dashboard() {
  const products = productService.getAll();
  const allBookings = bookingHistoryService.getAll();
  const activeBookings = allBookings.filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
  const cancelledBookings = allBookings.filter((b) => b.status === BOOKING_STATUS.CANCELLED);
  const checkedInBookings = activeBookings.filter((b) => b.checkedIn);
  const totalRevenue = activeBookings.reduce((s, b) => s + b.totalPrice, 0);

  const today = new Date().toISOString().slice(0, 10);
  const todayEnd = new Date();
  todayEnd.setDate(todayEnd.getDate() + 7);
  const weekEnd = todayEnd.toISOString().slice(0, 10);

  const upcomingEvents = products.filter((p) => {
    if (p.active === false) return false;
    return (p.dates || []).some((d) => d >= today && d <= weekEnd);
  });

  const kpiCards = [
    { label: '등록 상품', value: products.length, unit: '개', color: '#1a73e8', bg: '#eff6ff' },
    { label: '이번주 행사', value: upcomingEvents.length, unit: '건', color: '#d97706', bg: '#fffbeb' },
    { label: '총 예약', value: activeBookings.length, unit: '건', color: '#059669', bg: '#ecfdf5' },
    { label: '취소', value: cancelledBookings.length, unit: '건', color: '#dc2626', bg: '#fef2f2' },
    { label: '체크인', value: checkedInBookings.length, unit: '건', color: '#7c3aed', bg: '#f5f3ff' },
    { label: '총 매출', value: totalRevenue.toLocaleString(), unit: '원', color: '#1a73e8', bg: '#eff6ff' },
  ];

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">대시보드</h1>
        <p className="adm-page__desc">셔틀버스 운영 현황을 한눈에 확인하세요.</p>
      </div>

      {/* KPI */}
      <div className="adm-section">
        <div className="adm-kpi-grid">
          {kpiCards.map((k) => (
            <div key={k.label} className="adm-kpi" style={{ background: k.bg }}>
              <div className="adm-kpi__value" style={{ color: k.color }}>
                {k.value}<span className="adm-kpi__unit">{k.unit}</span>
              </div>
              <div className="adm-kpi__label">{k.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Product Summary Table */}
      <div className="adm-section">
        <div className="adm-section__header">
          <h2 className="adm-section__title">상품별 요약</h2>
          <Link to="/admin/products" className="adm-link">전체 보기 →</Link>
        </div>

        {products.length === 0 ? (
          <div className="adm-card adm-card--empty">
            <span className="adm-card--empty__text">등록된 상품이 없습니다. 상품을 등록하여 운영을 시작하세요.</span>
          </div>
        ) : (
          <div className="adm-card adm-card--table">
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>상품명</th>
                    <th>날짜</th>
                    <th style={{ textAlign: 'center' }}>상태</th>
                    <th style={{ textAlign: 'right' }}>예약</th>
                    <th style={{ textAlign: 'right' }}>매출</th>
                    <th style={{ textAlign: 'center' }}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const status = productService.getExposureStatusForAdmin(p);
                    const bookings = bookingHistoryService.getByProductId(p.id);
                    const active = bookings.filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
                    const revenue = active.reduce((s, b) => s + b.totalPrice, 0);
                    return (
                      <tr key={p.id}>
                        <td>
                          <Link to={`/admin/products/${p.id}`} style={{ color: '#1a73e8', fontWeight: 600 }}>{p.title}</Link>
                        </td>
                        <td style={{ fontSize: 13, color: '#4a5568', whiteSpace: 'nowrap' }}>{productService.getDateDisplay(p)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`adm-badge ${status.cls}`}>{status.text}</span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{active.length}건</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: '#1a73e8' }}>{revenue.toLocaleString()}원</td>
                        <td style={{ textAlign: 'center' }}>
                          <Link to={`/admin/products/${p.id}`} className="admin-btn admin-btn--sm" style={{ background: '#f0f4ff', color: '#1a73e8', border: '1px solid #d0dce8' }}>상세</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

