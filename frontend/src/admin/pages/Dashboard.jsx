import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as routeService from '../../services/routeService';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const { BOOKING_STATUS } = bookingHistoryService;

function getProductExposureStatus(product) {
  if (product.active === false) return { text: '비활성', cls: 'adm-badge--off' };
  if (productService.isExpired(product)) return { text: '종료', cls: 'adm-badge--off' };
  if (productService.isExposed(product)) return { text: '노출중', cls: 'adm-badge--live' };
  return { text: '노출 예정', cls: 'adm-badge--soon' };
}

export default function Dashboard() {
  const products = productService.getAll();
  const allBookings = bookingHistoryService.getAll();
  const activeBookings = allBookings.filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
  const cancelledBookings = allBookings.filter((b) => b.status === BOOKING_STATUS.CANCELLED);
  const checkedInBookings = activeBookings.filter((b) => b.checkedIn);
  const totalRevenue = activeBookings.reduce((s, b) => s + b.totalPrice, 0);

  const allRoutes = products.flatMap((p) => routeService.getByProductId(p.id));
  const hasProduct = products.length > 0;
  const hasRoute = allRoutes.length > 0;
  const hasBooking = allBookings.length > 0;
  const hasCheckin = checkedInBookings.length > 0;

  const today = new Date().toISOString().slice(0, 10);
  const todayEnd = new Date();
  todayEnd.setDate(todayEnd.getDate() + 7);
  const weekEnd = todayEnd.toISOString().slice(0, 10);

  const upcomingEvents = products.filter((p) => {
    if (p.active === false) return false;
    return (p.dates || []).some((d) => d >= today && d <= weekEnd);
  });

  const onboarding = [
    { done: hasProduct, label: '상품 1개 등록하기', to: '/admin/products', desc: '셔틀 상품을 등록하세요' },
    { done: hasRoute, label: '노선 1개 등록하기', to: hasProduct ? `/admin/products/${products[0]?.id}` : '/admin/products', desc: '상품에 셔틀 노선을 추가하세요' },
    { done: hasBooking, label: '테스트 예약 1건 생성하기', to: '/', desc: '사용자 페이지에서 예약을 테스트하세요' },
    { done: hasCheckin, label: '체크인 1건 처리하기', to: '/admin/checkin', desc: '예약번호로 체크인을 확인하세요' },
  ];
  const onboardingDone = onboarding.filter((o) => o.done).length;
  const showOnboarding = onboardingDone < 4;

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

      {/* Onboarding */}
      {showOnboarding && (
        <div className="adm-section">
          <div className="adm-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h2 className="adm-card__title" style={{ marginBottom: 4 }}>시작하기</h2>
                <p style={{ fontSize: 13, color: '#718096', margin: 0 }}>운영을 시작하려면 아래 항목을 완료하세요.</p>
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1a73e8' }}>{onboardingDone}/4</span>
            </div>
            <div className="adm-progress">
              <div className="adm-progress__fill" style={{ width: `${(onboardingDone / 4) * 100}%` }} />
            </div>
            <div className="adm-checklist">
              {onboarding.map((item) => (
                <Link to={item.to} key={item.label} className={`adm-checklist__item ${item.done ? 'adm-checklist__item--done' : ''}`}>
                  <span className="adm-checklist__check">
                    {item.done ? '✓' : ''}
                  </span>
                  <div className="adm-checklist__body">
                    <div className="adm-checklist__label">{item.label}</div>
                    <div className="adm-checklist__desc">{item.desc}</div>
                  </div>
                  {!item.done && <span className="adm-checklist__arrow">→</span>}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 className="adm-section__title">상품별 요약</h2>
          <Link to="/admin/products" className="adm-link">전체 보기 →</Link>
        </div>

        {products.length === 0 ? (
          <div className="adm-card" style={{ textAlign: 'center', padding: '40px 20px', color: '#a0aec0' }}>
            등록된 상품이 없습니다. 상품을 등록하여 운영을 시작하세요.
          </div>
        ) : (
          <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table" style={{ marginBottom: 0 }}>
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
                    const status = getProductExposureStatus(p);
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
