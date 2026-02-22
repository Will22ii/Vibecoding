import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const { BOOKING_STATUS } = bookingHistoryService;
const CATEGORIES = ['콘서트', '페스티벌', '스포츠'];
const STATUS_OPTIONS = ['전체', '노출중', '노출 예정', '종료', '비활성'];

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [allBookings, setAllBookings] = useState([]);

  useEffect(() => {
    productService.getProducts()
      .then(setProducts)
      .catch((err) => { console.error(err); setProducts([]); })
      .finally(() => setLoading(false));
  }, [refreshCount]);

  useEffect(() => {
    bookingHistoryService.getAll().then(setAllBookings).catch(() => setAllBookings([]));
  }, [refreshCount]);

  const refetch = () => setRefreshCount((c) => c + 1);

  const filtered = products.filter((p) => {
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (catFilter !== '전체' && p.category !== catFilter) return false;
    if (statusFilter !== '전체' && productService.getExposureStatusText(p) !== statusFilter) return false;
    return true;
  });

  const handleToggle = async (id, active) => {
    if (active) await productService.deactivate(id);
    else await productService.activate(id);
    refetch();
  };

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 className="adm-page__title">상품</h1>
            <p className="adm-page__desc">셔틀 상품을 관리합니다. 총 {products.length}개</p>
          </div>
          <Link to="/admin/products/new" className="admin-btn admin-btn--primary" style={{ padding: '10px 20px', fontSize: 14 }}>
            + 새 상품
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="adm-section">
        <div className="adm-filter-bar">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="상품명 검색..."
            className="adm-filter-bar__search"
          />
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="adm-filter-bar__select">
            <option value="전체">전체 카테고리</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-filter-bar__select">
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s === '전체' ? '전체 상태' : s}</option>)}
          </select>
        </div>
      </div>

      {/* Product grid (2 columns) */}
      <div className="adm-section">
        {loading ? (
          <div className="adm-card adm-card--empty">
            <div className="adm-card--empty__text">Loading...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="adm-card adm-card--empty">
            {products.length === 0 ? (
              <div>
                <div className="adm-card--empty__text">No products</div>
                <Link to="/admin/products/new" className="admin-btn admin-btn--primary">첫 상품 등록하기</Link>
              </div>
            ) : '검색 조건에 맞는 상품이 없습니다.'}
          </div>
        ) : (
          <div className="adm-product-grid">
            {filtered.map((p) => {
              const status = productService.getExposureStatusForAdmin(p);
              const routes = Array.isArray(p?.routes) ? p.routes : [];
              const bookings = allBookings.filter((b) => Number(b.productId) === Number(p.id) && b.status === BOOKING_STATUS.CONFIRMED);
              const isActive = p.active !== false;
              return (
                <div key={p.id} className={`adm-product-card ${!isActive ? 'adm-product-card--inactive' : ''}`}>
                  <div className="adm-product-card__head">
                    <Link to={`/admin/products/${p.id}`} className="adm-product-card__title">{p.title}</Link>
                    <span className={`adm-badge ${status.cls}`}>{status.text}</span>
                  </div>
                  <div className="adm-product-card__meta">
                    <span>{p.category}</span>
                    <span className="adm-product-card__date">{productService.getDateDisplay(p)}</span>
                  </div>
                  {routes?.length > 0 && (
                    <div className="adm-product-card__routes" style={{ marginBottom: 8, paddingTop: 4, borderTop: '1px solid #eee' }}>
                      {routes.slice(0, 3).map((r, i) => (
                        <div key={r?.id ?? i} style={{ fontSize: 12, color: '#555', display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r?.name ?? '-'}</span>
                          <span style={{ flexShrink: 0, fontWeight: 600 }}>{r?.price != null ? `${Number(r.price).toLocaleString()}원` : '-'}</span>
                        </div>
                      ))}
                      {routes.length > 3 && <div style={{ fontSize: 11, color: '#999' }}>외 {routes.length - 3}개</div>}
                    </div>
                  )}
                  <div className="adm-product-card__stats">
                    <span>노선 {routes.length}개</span>
                    <span>예약 {bookings.length}건</span>
                  </div>
                  <div className="adm-product-card__actions">
                    <button
                      type="button"
                      onClick={() => handleToggle(p.id, isActive)}
                      className={`admin-btn admin-btn--sm ${isActive ? 'admin-btn--off' : 'admin-btn--on'}`}
                    >
                      {isActive ? 'OFF' : 'ON'}
                    </button>
                    <div className="adm-product-card__links">
                      <Link to={`/admin/products/${p.id}`} className="admin-btn admin-btn--sm">상세</Link>
                      <Link to={`/admin/products/${p.id}`} state={{ tab: 'routes' }} className="admin-btn admin-btn--sm">노선</Link>
                      <Link to={`/admin/products/${p.id}`} state={{ tab: 'reservations' }} className="admin-btn admin-btn--sm">예약</Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
