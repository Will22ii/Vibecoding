import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as routeService from '../../services/routeService';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const { BOOKING_STATUS } = bookingHistoryService;
const CATEGORIES = ['콘서트', '페스티벌', '스포츠'];
const STATUS_OPTIONS = ['전체', '노출중', '노출 예정', '종료', '비활성'];

function getExposureStatus(product) {
  if (product.active === false) return '비활성';
  if (productService.isExpired(product)) return '종료';
  if (productService.isExposed(product)) return '노출중';
  return '노출 예정';
}

function statusBadgeCls(status) {
  if (status === '노출중') return 'adm-badge--live';
  if (status === '노출 예정') return 'adm-badge--soon';
  return 'adm-badge--off';
}

/* ─── Image Helper ─── */

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

/* ─── Create Product Modal ─── */

function CreateProductModal({ open, onClose, onCreated }) {
  const thumbnailRef = useRef(null);
  const detailRef = useRef(null);

  const [form, setForm] = useState({
    title: '', category: '콘서트', venue: '',
    exposeStartAt: new Date().toISOString().slice(0, 10), exposeEndAt: '',
  });
  const [dates, setDates] = useState([]);
  const [dateInput, setDateInput] = useState('');
  const [thumbnailData, setThumbnailData] = useState('');
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [detailImages, setDetailImages] = useState([]);
  const [errors, setErrors] = useState({});

  const resetAll = () => {
    setForm({ title: '', category: '콘서트', venue: '', exposeStartAt: new Date().toISOString().slice(0, 10), exposeEndAt: '' });
    setDates([]);
    setDateInput('');
    setThumbnailData('');
    setThumbnailPreview('');
    setDetailImages([]);
    setErrors({});
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors((prev) => ({ ...prev, [e.target.name]: '' }));
  };

  const addDate = () => {
    if (!dateInput || dates.includes(dateInput)) return;
    setDates([...dates, dateInput].sort());
    setDateInput('');
  };

  const handleThumbnail = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    setThumbnailData(url);
    setThumbnailPreview(url);
  };

  const handleDetailImages = async (e) => {
    const files = Array.from(e.target.files || []);
    const urls = await Promise.all(files.map(fileToDataUrl));
    setDetailImages((prev) => [...prev, ...urls]);
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = '상품명을 입력해주세요.';
    if (!form.venue.trim()) errs.venue = '장소를 입력해주세요.';
    if (dates.length === 0) errs.dates = '행사 날짜를 1개 이상 선택해주세요.';
    if (form.exposeStartAt && form.exposeEndAt && form.exposeStartAt > form.exposeEndAt) {
      errs.expose = '노출 시작일이 종료일보다 늦을 수 없습니다.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const newProduct = productService.create({ ...form, dates, thumbnail: thumbnailData, detailImages });
    resetAll();
    onCreated(newProduct);
  };

  const handleClose = () => { resetAll(); onClose(); };

  if (!open) return null;

  const inputStyle = { width: '100%', padding: '10px 12px', fontSize: 14, boxSizing: 'border-box', border: '1px solid #e2e8f0', borderRadius: 8 };
  const labelStyle = { display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 13, color: '#2d3748' };
  const errStyle = { fontSize: 12, color: '#e53e3e', marginTop: 4 };

  return (
    <>
      <div className="modal-overlay" onClick={handleClose} />
      <div className="adm-drawer">
        <div className="adm-drawer__header">
          <h2 className="adm-drawer__title">새 상품 등록</h2>
          <button className="adm-drawer__close" onClick={handleClose}>✕</button>
        </div>
        <form className="adm-drawer__body" onSubmit={handleSubmit}>
          <div className="adm-field">
            <label style={labelStyle}>상품명 <span style={{ color: '#e53e3e' }}>*</span></label>
            <input name="title" value={form.title} onChange={handleChange} style={inputStyle} placeholder="2026 서울 뮤직 페스티벌" />
            {errors.title && <div style={errStyle}>{errors.title}</div>}
          </div>

          <div className="adm-field-row">
            <div className="adm-field" style={{ flex: 1 }}>
              <label style={labelStyle}>카테고리 <span style={{ color: '#e53e3e' }}>*</span></label>
              <select name="category" value={form.category} onChange={handleChange} style={inputStyle}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="adm-field" style={{ flex: 1 }}>
              <label style={labelStyle}>장소 <span style={{ color: '#e53e3e' }}>*</span></label>
              <input name="venue" value={form.venue} onChange={handleChange} style={inputStyle} placeholder="올림픽공원" />
              {errors.venue && <div style={errStyle}>{errors.venue}</div>}
            </div>
          </div>

          <div className="adm-field">
            <label style={labelStyle}>행사 날짜 <span style={{ color: '#e53e3e' }}>*</span></label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input type="date" value={dateInput} onChange={(e) => setDateInput(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
              <button type="button" onClick={addDate} className="admin-btn admin-btn--primary" style={{ whiteSpace: 'nowrap', padding: '10px 14px' }}>추가</button>
            </div>
            {dates.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {dates.map((d) => (
                  <span key={d} className="adm-tag">
                    {d}
                    <button type="button" onClick={() => setDates(dates.filter((x) => x !== d))} className="adm-tag__remove">×</button>
                  </span>
                ))}
              </div>
            )}
            {errors.dates && <div style={errStyle}>{errors.dates}</div>}
          </div>

          <div className="adm-field">
            <label style={labelStyle}>노출 기간</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#718096', marginBottom: 4 }}>시작일</div>
                <input name="exposeStartAt" type="date" value={form.exposeStartAt} onChange={handleChange} style={inputStyle} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#718096', marginBottom: 4 }}>종료일</div>
                <input name="exposeEndAt" type="date" value={form.exposeEndAt} onChange={handleChange} style={inputStyle} />
              </div>
            </div>
            {errors.expose && <div style={errStyle}>{errors.expose}</div>}
            <div style={{ fontSize: 11, color: '#a0aec0', marginTop: 4 }}>종료일을 비워두면 마지막 행사일까지 노출됩니다.</div>
          </div>

          <div className="adm-field">
            <label style={labelStyle}>썸네일 이미지</label>
            <input ref={thumbnailRef} type="file" accept="image/*" onChange={handleThumbnail} style={{ display: 'none' }} />
            <button type="button" onClick={() => thumbnailRef.current?.click()} className="admin-btn admin-btn--secondary" style={{ marginBottom: 8 }}>파일 선택</button>
            {thumbnailPreview && (
              <div style={{ position: 'relative', width: 160, marginTop: 4 }}>
                <img src={thumbnailPreview} alt="thumb" style={{ width: '100%', borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <button type="button" onClick={() => { setThumbnailData(''); setThumbnailPreview(''); }}
                  style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.5)', color: '#fff', cursor: 'pointer', fontSize: 13, lineHeight: 1 }}>×</button>
              </div>
            )}
          </div>

          <div className="adm-field">
            <label style={labelStyle}>상세 이미지 (다중)</label>
            <input ref={detailRef} type="file" accept="image/*" multiple onChange={handleDetailImages} style={{ display: 'none' }} />
            <button type="button" onClick={() => detailRef.current?.click()} className="admin-btn admin-btn--secondary" style={{ marginBottom: 8 }}>파일 선택</button>
            {detailImages.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {detailImages.map((img, i) => (
                  <div key={i} style={{ position: 'relative', width: 72 }}>
                    <img src={img} alt={`d-${i}`} style={{ width: '100%', borderRadius: 6, border: '1px solid #e2e8f0' }} />
                    <button type="button" onClick={() => setDetailImages((prev) => prev.filter((_, j) => j !== i))}
                      style={{ position: 'absolute', top: 2, right: 2, width: 18, height: 18, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.5)', color: '#fff', cursor: 'pointer', fontSize: 11, lineHeight: 1 }}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" className="admin-btn admin-btn--primary" style={{ width: '100%', padding: '14px 0', fontSize: 15, marginTop: 8 }}>
            상품 등록
          </button>
          <p style={{ fontSize: 12, color: '#a0aec0', textAlign: 'center', marginTop: 10 }}>
            노선은 상품 등록 후, 상품 상세에서 추가할 수 있습니다.
          </p>
        </form>
      </div>
    </>
  );
}

/* ─── Product List Page ─── */

export default function ProductList() {
  const navigate = useNavigate();
  const [, refresh] = useState(0);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [showCreate, setShowCreate] = useState(false);

  const products = productService.getAll();

  const filtered = products.filter((p) => {
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (catFilter !== '전체' && p.category !== catFilter) return false;
    if (statusFilter !== '전체' && getExposureStatus(p) !== statusFilter) return false;
    return true;
  });

  const handleToggle = (id, active) => {
    if (active) productService.deactivate(id);
    else productService.activate(id);
    refresh((n) => n + 1);
  };

  const handleCreated = (newProduct) => {
    setShowCreate(false);
    refresh((n) => n + 1);
    navigate(`/admin/products/${newProduct.id}`);
  };

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 className="adm-page__title">상품</h1>
            <p className="adm-page__desc">셔틀 상품을 관리합니다. 총 {products.length}개</p>
          </div>
          <button className="admin-btn admin-btn--primary" style={{ padding: '10px 20px', fontSize: 14 }} onClick={() => setShowCreate(true)}>
            + 새 상품
          </button>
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

      {/* Table */}
      <div className="adm-section">
        {filtered.length === 0 ? (
          <div className="adm-card" style={{ textAlign: 'center', padding: '48px 20px', color: '#a0aec0' }}>
            {products.length === 0 ? (
              <div>
                <div style={{ fontSize: 15, marginBottom: 12 }}>등록된 상품이 없습니다.</div>
                <button className="admin-btn admin-btn--primary" onClick={() => setShowCreate(true)}>첫 상품 등록하기</button>
              </div>
            ) : '검색 조건에 맞는 상품이 없습니다.'}
          </div>
        ) : (
          <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table" style={{ marginBottom: 0 }}>
                <thead>
                  <tr>
                    <th>상품명</th>
                    <th>카테고리</th>
                    <th>날짜</th>
                    <th style={{ textAlign: 'center' }}>상태</th>
                    <th style={{ textAlign: 'center' }}>노선</th>
                    <th style={{ textAlign: 'right' }}>예약</th>
                    <th style={{ textAlign: 'center' }}>판매</th>
                    <th style={{ textAlign: 'center' }}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const status = getExposureStatus(p);
                    const routes = routeService.getByProductId(p.id);
                    const bookings = bookingHistoryService.getByProductId(p.id).filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
                    const isActive = p.active !== false;
                    return (
                      <tr key={p.id} style={{ opacity: isActive ? 1 : 0.55 }}>
                        <td>
                          <Link to={`/admin/products/${p.id}`} style={{ color: '#1a73e8', fontWeight: 600 }}>{p.title}</Link>
                        </td>
                        <td style={{ fontSize: 13 }}>{p.category}</td>
                        <td style={{ fontSize: 13, color: '#4a5568', whiteSpace: 'nowrap' }}>{productService.getDateDisplay(p)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`adm-badge ${statusBadgeCls(status)}`}>{status}</span>
                        </td>
                        <td style={{ textAlign: 'center', fontSize: 13 }}>{routes.length}개</td>
                        <td style={{ textAlign: 'right', fontSize: 13, fontWeight: 600 }}>{bookings.length}건</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => handleToggle(p.id, isActive)}
                            className="admin-btn admin-btn--sm"
                            style={{
                              background: isActive ? '#fff5f5' : '#f0fff4',
                              color: isActive ? '#c53030' : '#276749',
                              border: `1px solid ${isActive ? '#fed7d7' : '#c6f6d5'}`,
                            }}
                          >
                            {isActive ? 'OFF' : 'ON'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <Link to={`/admin/products/${p.id}`} className="admin-btn admin-btn--sm" style={{ background: '#f7fafc', color: '#4a5568', border: '1px solid #e2e8f0' }}>상세</Link>
                          {' '}
                          <Link to={`/admin/products/${p.id}`} state={{ tab: 'routes' }} className="admin-btn admin-btn--sm" style={{ background: '#f0f4ff', color: '#1a73e8', border: '1px solid #d0dce8' }}>노선</Link>
                          {' '}
                          <Link to={`/admin/products/${p.id}`} state={{ tab: 'reservations' }} className="admin-btn admin-btn--sm" style={{ background: '#eff6ff', color: '#059669', border: '1px solid #d1fae5' }}>예약</Link>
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

      <CreateProductModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={handleCreated} />
    </div>
  );
}
