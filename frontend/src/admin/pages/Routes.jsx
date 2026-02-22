/**
 * Admin Routes — list all routes (from dashboard RPC or product routes).
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as dashboardService from '../../services/dashboardService';

export default function AdminRoutes() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getRouteOccupancy()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">노선</h1>
        <p className="adm-page__desc">전체 노선별 좌석·탑승률. 상품별 노선은 상품 상세에서 관리합니다.</p>
      </div>
      {loading ? (
        <div className="adm-card adm-card--empty"><span className="adm-card--empty__text">로딩 중...</span></div>
      ) : rows.length === 0 ? (
        <div className="adm-card adm-card--empty">
          <span className="adm-card--empty__text">노선이 없습니다.</span>
          <Link to="/admin/products" className="admin-btn admin-btn--primary" style={{ marginTop: 16 }}>상품 관리</Link>
        </div>
      ) : (
        <div className="adm-card" style={{ padding: 24 }}>
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>노선명</th>
                  <th>상품</th>
                  <th style={{ textAlign: 'right' }}>예약/좌석</th>
                  <th style={{ textAlign: 'right' }}>탑승률</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.routeId}>
                    <td>{r.routeName}</td>
                    <td><Link to={`/admin/products/${r.productId}`} style={{ color: '#1a73e8', fontWeight: 500 }}>{r.productTitle}</Link></td>
                    <td style={{ textAlign: 'right' }}>{r.reserved} / {r.seatCapacity}</td>
                    <td style={{ textAlign: 'right' }}>{r.fillRatePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
