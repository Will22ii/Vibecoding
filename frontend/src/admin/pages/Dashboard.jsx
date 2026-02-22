import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as dashboardService from '../../services/dashboardService';
import * as productService from '../../services/productService';

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [routeOccupancy, setRouteOccupancy] = useState([]);
  const [productSummary, setProductSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    Promise.all([
      dashboardService.getDashboardMetrics(),
      dashboardService.getRouteOccupancy(),
      dashboardService.getProductSummary(),
    ])
      .then(([m, routes, products]) => {
        if (!mounted) return;
        setMetrics(m ?? {
          totalSeats: 0,
          reservedSeats: 0,
          remainingSeats: 0,
          fillRatePct: 0,
          revenue: 0,
          productCount: 0,
          upcomingCount: 0,
        });
        setRouteOccupancy(routes ?? []);
        setProductSummary(products ?? []);
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message ?? '대시보드 데이터를 불러오지 못했습니다.');
          setMetrics({
            totalSeats: 0,
            reservedSeats: 0,
            remainingSeats: 0,
            fillRatePct: 0,
            revenue: 0,
            productCount: 0,
            upcomingCount: 0,
          });
          setRouteOccupancy([]);
          setProductSummary([]);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  const m = metrics || {};
  const fillRateNum = typeof m.fillRatePct === 'number' && !Number.isNaN(m.fillRatePct) ? m.fillRatePct : 0;
  const fillRatePct = Number(fillRateNum).toFixed(1);
  const revenue = typeof m.revenue === 'number' && !Number.isNaN(m.revenue) ? m.revenue : 0;
  const kpiCards = [
    { label: '총 좌석', value: (m.totalSeats ?? 0).toLocaleString(), unit: '석', color: '#1a73e8', bg: '#eff6ff' },
    { label: '예약 좌석', value: (m.reservedSeats ?? 0).toLocaleString(), unit: '석', color: '#059669', bg: '#ecfdf5' },
    { label: '잔여 좌석', value: (m.remainingSeats ?? 0).toLocaleString(), unit: '석', color: '#7c3aed', bg: '#f5f3ff' },
    { label: '탑승률', value: `${fillRatePct}%`, unit: '', color: '#d97706', bg: '#fffbeb' },
    { label: '총 매출', value: revenue.toLocaleString(), unit: '원', color: '#1a73e8', bg: '#eff6ff' },
    { label: '등록 상품', value: m.productCount ?? 0, unit: '개', color: '#4b5563', bg: '#f3f4f6' },
    { label: '이번주 행사', value: m.upcomingCount ?? 0, unit: '건', color: '#dc2626', bg: '#fef2f2' },
  ];

  const getStatusForSummary = (row) => {
    const fake = {
      active: row.active,
      exposeStartAt: row.exposeStartAt,
      exposeEndAt: row.exposeEndAt,
      dates: row.dateDisplay ? row.dateDisplay.split(',').map((s) => s.trim()).filter(Boolean) : [],
    };
    return productService.getExposureStatusForAdmin(fake);
  };

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">대시보드</h1>
        <p className="adm-page__desc">셔틀버스 운영 현황을 한눈에 확인하세요. (서버 집계)</p>
      </div>

      {error && (
        <div className="adm-card" style={{ marginBottom: 16, background: '#fef2f2', border: '1px solid #fecaca' }}>
          <p style={{ margin: 0, color: '#dc2626', fontSize: 14 }}>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="adm-section">
          <p style={{ color: '#64748b' }}>로딩 중...</p>
        </div>
      ) : (
        <>
          {/* KPI — server aggregates */}
          <div className="adm-section">
            <div className="adm-kpi-grid">
              {kpiCards.map((k) => (
                <div key={k.label} className="adm-kpi" style={{ background: k.bg }}>
                  <div className="adm-kpi__value" style={{ color: k.color }}>
                    {k.value}{k.unit && <span className="adm-kpi__unit">{k.unit}</span>}
                  </div>
                  <div className="adm-kpi__label">{k.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Route-level occupancy grouped by product */}
          <div className="adm-section">
            <h2 className="adm-section__title">노선별 탑승률 (상품별)</h2>
            {routeOccupancy.length === 0 ? (
              <div className="adm-card adm-card--empty">
                <span className="adm-card--empty__text">노선이 없습니다.</span>
              </div>
            ) : (
              <div className="adm-card" style={{ padding: 16 }}>
                {(() => {
                  const byProduct = {};
                  routeOccupancy.forEach((r) => {
                    const key = String(r.productId ?? r.productTitle ?? 'unknown');
                    if (!byProduct[key]) {
                      const title = (r.productTitle && r.productTitle.trim()) ? r.productTitle : (r.productId ? '상품명 없음' : '노선만 존재');
                      byProduct[key] = { productId: r.productId, productTitle: title, routes: [] };
                    }
                    byProduct[key].routes.push(r);
                  });
                  const groups = Object.values(byProduct);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      {groups.map((group) => (
                        <div key={group.productId ?? group.productTitle}>
                          <div style={{ marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid #e2e8f0' }}>
                            <Link to={group.productId ? `/admin/products/${group.productId}` : '/admin/products'} style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                              {group.productTitle}
                            </Link>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {group.routes.map((r) => (
                              <div key={r.routeId} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingLeft: 12 }}>
                                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.routeName}>
                                    {r.routeName}
                                  </div>
                                </div>
                                <div style={{ width: 120, flexShrink: 0 }}>
                                  {(() => {
                                    const cap = r.seatCapacity ?? 0;
                                    const res = r.reserved ?? 0;
                                    const pct = cap > 0 ? Math.min(100, (res / cap) * 100) : 0;
                                    const displayPct = (typeof r.fillRatePct === 'number' && !Number.isNaN(r.fillRatePct) ? r.fillRatePct : pct);
                                    const displayPctStr = Number(displayPct).toFixed(1); // 소수 1자리 통일
                                    return (
                                      <>
                                        <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                                          <div
                                            style={{
                                              width: `${pct}%`,
                                              height: '100%',
                                              background: pct >= 90 ? '#dc2626' : pct >= 50 ? '#f59e0b' : '#22c55e',
                                              borderRadius: 4,
                                              transition: 'width 0.2s',
                                            }}
                                          />
                                        </div>
                                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                                          {res}/{cap} · {displayPctStr}%
                                        </div>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Product Summary Table — server aggregate */}
          <div className="adm-section">
            <div className="adm-section__header">
              <h2 className="adm-section__title">상품별 요약</h2>
              <Link to="/admin/products" className="adm-link">전체 보기 →</Link>
            </div>

            {productSummary.length === 0 ? (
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
                      {productSummary.map((p) => {
                        const status = getStatusForSummary(p);
                        return (
                          <tr key={p.productId}>
                            <td>
                              <Link to={`/admin/products/${p.productId}`} style={{ color: '#1a73e8', fontWeight: 600 }}>{p.productTitle}</Link>
                            </td>
                            <td style={{ fontSize: 13, color: '#4a5568', whiteSpace: 'nowrap' }}>{p.dateDisplay}</td>
                            <td style={{ textAlign: 'center' }}>
                              <span className={`adm-badge ${status.cls}`}>{status.text}</span>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>{(p.bookingCount ?? 0)}건</td>
                            <td style={{ textAlign: 'right', fontWeight: 600, color: '#1a73e8' }}>{(p.revenue ?? 0).toLocaleString()}원</td>
                            <td style={{ textAlign: 'center' }}>
                              <Link to={`/admin/products/${p.productId}`} className="admin-btn admin-btn--sm" style={{ background: '#f0f4ff', color: '#1a73e8', border: '1px solid #d0dce8' }}>상세</Link>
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
        </>
      )}
    </div>
  );
}
