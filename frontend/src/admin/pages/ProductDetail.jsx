import { useState, useRef, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as routeService from '../../services/routeService';
import * as bookingHistoryService from '../../services/bookingHistoryService';
import * as bookingService from '../../services/bookingService';
import { ImageWithFallback } from '../../components/ImageWithFallback';

const { ROUTE_STATUS } = routeService;
const { BOOKING_STATUS } = bookingHistoryService;
const TRIP_TYPES = ['행사장행', '귀가행', '왕복'];

/* ─────────────── 노선 관리 탭 ─────────────── */

function RoutesSection({ productId, routes, onRefresh, hasBookings = false, routeIdsWithBookings = new Set() }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    tripType: '행사장행', name: '', price: '', seatCapacity: '45', minCapacity: '10',
    departureTime: '', arrivalTime: '', departureAddress: '',
    returnDepartureTime: '', returnArrivalTime: '',
  });

  const resetForm = () => {
    setForm({
      tripType: '행사장행', name: '', price: '', seatCapacity: '45', minCapacity: '10',
      departureTime: '', arrivalTime: '', departureAddress: '',
      returnDepartureTime: '', returnArrivalTime: '',
    });
    setEditingId(null);
  };

  const buildRouteData = () => ({
    tripType: form.tripType, name: form.name,
    price: Number(form.price), seatCapacity: Number(form.seatCapacity), minCapacity: Number(form.minCapacity),
    departureTime: form.departureTime, arrivalTime: form.arrivalTime, departureAddress: form.departureAddress,
    returnDepartureTime: form.tripType === '왕복' ? form.returnDepartureTime : '',
    returnArrivalTime: form.tripType === '왕복' ? form.returnArrivalTime : '',
  });

  const validateForm = () => {
    if (!form.name.trim()) { alert('노선명을 입력해주세요.'); return false; }
    if (!form.price || Number(form.price) <= 0) { alert('가격은 0보다 커야 합니다.'); return false; }
    if (!form.seatCapacity || Number(form.seatCapacity) <= 0) { alert('좌석수는 0보다 커야 합니다.'); return false; }
    if (!form.minCapacity || Number(form.minCapacity) <= 0) { alert('최소 출발 인원은 0보다 커야 합니다.'); return false; }
    if (Number(form.minCapacity) > Number(form.seatCapacity)) { alert('최소 출발 인원이 총 좌석수보다 클 수 없습니다.'); return false; }
    return true;
  };

  const handleAdd = async () => {
    if (hasBookings) { alert('예약이 있는 상품에는 노선을 추가할 수 없습니다.'); return; }
    if (!validateForm()) return;
    try {
      const created = await routeService.create(productId, buildRouteData());
      if (!created) alert('노선 추가에 실패했습니다.');
      else onRefresh();
      resetForm();
    } catch (e) {
      alert(e?.message || '노선 추가에 실패했습니다.');
    }
  };
  const handleUpdate = async () => {
    if (hasBookings) { alert('예약이 있는 상품의 노선은 수정할 수 없습니다.'); return; }
    if (!editingId || !validateForm()) return;
    try {
      const updated = await routeService.update(productId, editingId, buildRouteData());
      if (!updated) {
        alert('좌석 수는 현재 예약 수보다 적게 설정할 수 없습니다. 수정 내용을 확인해 주세요.');
        return;
      }
      onRefresh();
      resetForm();
    } catch (e) {
      alert(e?.message || '수정에 실패했습니다.');
    }
  };
  const handleDelete = async (routeId) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) return;
    const result = await routeService.remove(productId, routeId);
    if (result.success) onRefresh();
    else alert(result.message || '삭제할 수 없습니다.');
  };
  const handleSetInactive = async (route) => {
    if (!window.confirm(`"${route.name}" 노선을 비활성 처리하시겠습니까? 예약된 고객은 취소만 가능합니다.`)) return;
    try {
      await routeService.setInactive(productId, route.id);
      onRefresh();
    } catch (e) {
      alert(e?.message || '처리에 실패했습니다.');
    }
  };
  const handleToggleClose = async (route) => {
    if (route.status === ROUTE_STATUS.CLOSED || route.status === ROUTE_STATUS.INACTIVE) {
      try {
        await routeService.reopen(productId, route.id);
        onRefresh();
      } catch (e) {
        alert(e?.message || '재개에 실패했습니다.');
      }
    } else {
      if (!window.confirm(`"${route.name}" 노선을 마감하시겠습니까?`)) return;
      try {
        await routeService.close(productId, route.id);
        onRefresh();
      } catch (e) {
        alert(e?.message || '마감에 실패했습니다.');
      }
    }
  };
  const startEdit = (route) => {
    setEditingId(route.id);
    setForm({
      tripType: route.tripType, name: route.name, price: String(route.price),
      seatCapacity: String(route.seatCapacity), minCapacity: String(route.minCapacity),
      departureTime: route.departureTime || '', arrivalTime: route.arrivalTime || '',
      departureAddress: route.departureAddress || '',
      returnDepartureTime: route.returnDepartureTime || '', returnArrivalTime: route.returnArrivalTime || '',
    });
  };

  const lbl = { display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 };
  const inp = { width: '100%', padding: 8, fontSize: 14, border: '1px solid #e2e8f0', borderRadius: 6, boxSizing: 'border-box' };

  return (
    <div>
      <div className="adm-card" style={{ marginBottom: 20 }}>
        <h3 className="adm-card__title">{editingId ? '노선 수정' : '새 노선 추가'}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, marginBottom: 12 }}>
          <div><label style={lbl}>이동 유형</label><select value={form.tripType} onChange={(e) => setForm({ ...form, tripType: e.target.value })} style={inp}>{TRIP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div><label style={lbl}>노선명</label><input placeholder="예: 서울역 → 올림픽공원" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inp} /></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
          <div><label style={lbl}>가격 (원)</label><input type="number" placeholder="5000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} style={inp} /></div>
          <div><label style={lbl}>총 좌석수</label><input type="number" placeholder="45" value={form.seatCapacity} onChange={(e) => setForm({ ...form, seatCapacity: e.target.value })} style={inp} /></div>
          <div><label style={lbl}>최소 출발 인원</label><input type="number" placeholder="10" value={form.minCapacity} onChange={(e) => setForm({ ...form, minCapacity: e.target.value })} style={inp} /></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          <div><label style={lbl}>{form.tripType === '왕복' ? '가는편 출발' : '출발 시간'}</label><input type="time" value={form.departureTime} onChange={(e) => setForm({ ...form, departureTime: e.target.value })} style={inp} /></div>
          <div><label style={lbl}>{form.tripType === '왕복' ? '가는편 도착' : '도착 예정'}</label><input type="time" value={form.arrivalTime} onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })} style={inp} /></div>
        </div>
        {form.tripType === '왕복' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div><label style={lbl}>오는편 출발</label><input type="time" value={form.returnDepartureTime} onChange={(e) => setForm({ ...form, returnDepartureTime: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>오는편 도착</label><input type="time" value={form.returnArrivalTime} onChange={(e) => setForm({ ...form, returnArrivalTime: e.target.value })} style={inp} /></div>
          </div>
        )}
        <div style={{ marginBottom: 16 }}>
          <label style={lbl}>출발지 주소</label>
          <input placeholder="예: 서울특별시 용산구 한강대로 405 서울역" value={form.departureAddress} onChange={(e) => setForm({ ...form, departureAddress: e.target.value })} style={inp} />
        </div>
        {hasBookings && <p style={{ fontSize: 13, color: '#b45309', marginBottom: 12 }}>예약이 있는 상품은 노선 추가/수정/삭제가 제한됩니다. 비활성 처리만 가능합니다.</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          {editingId ? (
            <><button className="admin-btn admin-btn--primary" onClick={handleUpdate} disabled={hasBookings}>수정 저장</button><button className="admin-btn admin-btn--secondary" onClick={resetForm}>취소</button></>
          ) : (
            <button className="admin-btn admin-btn--primary" onClick={handleAdd} disabled={hasBookings}>+ 노선 추가</button>
          )}
        </div>
      </div>
      {routes.length === 0 ? (
        <div className="adm-card" style={{ textAlign: 'center', padding: 40, color: '#a0aec0' }}>등록된 노선이 없습니다. 위 폼에서 노선을 추가하세요.</div>
      ) : (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead><tr><th>유형</th><th>노선명</th><th>출발</th><th>도착</th><th style={{ textAlign: 'right' }}>가격</th><th style={{ textAlign: 'center' }}>좌석</th><th style={{ textAlign: 'center' }}>상태</th><th style={{ textAlign: 'center' }}>관리</th></tr></thead>
            <tbody>
              {routes.map((r) => {
                const remaining = routeService.getRemaining(r);
                const label = routeService.getStatusLabel(r);
                const isClosed = r.status === ROUTE_STATUS.CLOSED;
                const isInactive = r.status === ROUTE_STATUS.INACTIVE;
                const isInactiveOrClosed = isClosed || isInactive;
                const routeHasBookings = routeIdsWithBookings.has(r.id);
                return (
                  <tr key={r.id} style={{ opacity: isInactiveOrClosed ? 0.5 : 1 }}>
                    <td>{r.tripType}</td><td>{r.name}</td>
                    <td style={{ fontSize: 13 }}>{r.departureTime || '-'}</td><td style={{ fontSize: 13 }}>{r.arrivalTime || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{r.price.toLocaleString()}원</td>
                    <td style={{ textAlign: 'center' }}><span style={{ fontSize: 12 }}><b>{remaining}</b>/{r.seatCapacity}</span></td>
                    <td style={{ textAlign: 'center' }}><span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600, color: '#fff', background: label.color }}>{label.text}</span></td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button className="admin-btn admin-btn--sm" style={{ background: isInactiveOrClosed ? '#38a169' : '#718096', color: '#fff' }} onClick={() => handleToggleClose(r)}>{isInactiveOrClosed ? '재개' : '마감'}</button>
                      {routeHasBookings && !isInactive && <button className="admin-btn admin-btn--sm" style={{ background: '#94a3b8', color: '#fff' }} onClick={() => handleSetInactive(r)}>비활성</button>}
                      <button className="admin-btn admin-btn--sm" onClick={() => startEdit(r)} disabled={hasBookings}>수정</button>
                      <button className="admin-btn admin-btn--sm admin-btn--danger" onClick={() => handleDelete(r.id)}>삭제</button>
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

/* ─────────────── 예약 현황 탭 ─────────────── */

function ReservationsSection({ productId, bookings = [], onRefresh }) {
  const [actionMsg, setActionMsg] = useState(null);

  const handleCancel = async (b) => {
    if (b.status === BOOKING_STATUS.CANCELLED) {
      setActionMsg('이미 취소된 예약입니다.');
      return;
    }
    if (!window.confirm(`예약 ${b.id}을(를) 취소하시겠습니까? 좌석이 반환됩니다.`)) return;
    setActionMsg(null);
    if (import.meta.env.DEV) console.log('[ReservationsSection] cancelBooking', b.id);
    try {
      const res = await bookingService.cancelBooking(b.id);
      if (res.success) {
        setActionMsg('취소되었고 좌석이 반환되었습니다.');
        onRefresh?.();
      } else {
        setActionMsg(res.message || '취소에 실패했습니다.');
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[ReservationsSection] cancelBooking error', err);
      setActionMsg(err?.message || '취소에 실패했습니다.');
    }
  };

  if (bookings.length === 0) return <div className="adm-card" style={{ textAlign: 'center', padding: 40, color: '#a0aec0' }}>예약 내역이 없습니다.</div>;
  return (
    <div className="adm-card">
      {actionMsg && (
        <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#f0f9ff', color: '#0369a1', fontSize: 13 }}>
          {actionMsg}
        </div>
      )}
      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead><tr><th>예약번호</th><th>예약자</th><th>연락처</th><th>노선</th><th>유형</th><th style={{ textAlign: 'center' }}>수량</th><th style={{ textAlign: 'right' }}>금액</th><th style={{ textAlign: 'center' }}>상태</th><th>일시</th><th style={{ textAlign: 'center' }}>관리</th></tr></thead>
          <tbody>
            {bookings.map((b) => {
              const isCancelled = b.status === BOOKING_STATUS.CANCELLED;
              return (
                <tr key={b.id} style={{ opacity: isCancelled ? 0.5 : 1 }}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{b.id}</td>
                  <td>{b.buyerName || '-'}</td><td style={{ fontSize: 12 }}>{b.buyerPhone || '-'}</td>
                  <td>{b.routeName}</td><td>{b.tripType}</td>
                  <td style={{ textAlign: 'center' }}>{b.quantity}매</td>
                  <td style={{ textAlign: 'right' }}>{(b.totalPrice ?? 0).toLocaleString()}원</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${isCancelled ? 'badge--sold-out' : b.checkedIn ? 'badge--available' : 'badge--confirmed'}`}>{isCancelled ? '취소' : b.checkedIn ? '탑승완료' : '확정'}</span>
                  </td>
                  <td style={{ fontSize: 12, color: '#718096' }}>{b.createdAt ? new Date(b.createdAt).toLocaleDateString('ko-KR') : '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    {!isCancelled && (
                      <button type="button" className="admin-btn admin-btn--sm admin-btn--off" onClick={() => handleCancel(b)}>
                        취소
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─────────────── 설정 탭 ─────────────── */

function fileToDataUrl(file) {
  return new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(file); });
}

function SettingsSection({ product, onRefresh }) {
  const thumbnailRef = useRef(null);
  const detailRef = useRef(null);
  const isActive = product.active !== false;

  const [exposeStart, setExposeStart] = useState(product.exposeStartAt || '');
  const [exposeEnd, setExposeEnd] = useState(product.exposeEndAt || '');
  const [exposeError, setExposeError] = useState('');

  const handleToggleActive = async () => {
    if (isActive) await productService.deactivate(product.id);
    else await productService.activate(product.id);
    onRefresh();
  };

  const handleExposeSave = async () => {
    if (exposeStart && exposeEnd && exposeStart > exposeEnd) {
      setExposeError('노출 시작일이 종료일보다 늦을 수 없습니다.');
      return;
    }
    setExposeError('');
    const updated = await productService.updateProduct(product.id, { exposeStartAt: exposeStart, exposeEndAt: exposeEnd });
    if (!updated) {
      alert('저장에 실패했습니다.');
      return;
    }
    onRefresh();
    alert('노출 기간이 저장되었습니다.');
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    const updated = await productService.updateProduct(product.id, { thumbnail: url });
    if (!updated) alert('저장에 실패했습니다. 저장 공간을 확인한 뒤 다시 시도해 주세요.');
    onRefresh();
  };

  const handleDetailUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    const urls = await Promise.all(files.map(fileToDataUrl));
    const current = (product.detailImages || []).slice();
    const updated = await productService.updateProduct(product.id, { detailImages: [...current, ...urls] });
    if (!updated) alert('저장에 실패했습니다. 저장 공간을 확인한 뒤 다시 시도해 주세요.');
    onRefresh();
  };

  const removeDetailImage = async (idx) => {
    const next = (product.detailImages || []).filter((_, i) => i !== idx);
    const updated = await productService.updateProduct(product.id, { detailImages: next });
    if (!updated) alert('저장에 실패했습니다.');
    onRefresh();
  };

  const reorderDetailImage = async (idx, direction) => {
    const arr = (product.detailImages || []).slice();
    const next = direction === 'up' ? idx - 1 : idx + 1;
    if (next < 0 || next >= arr.length) return;
    [arr[idx], arr[next]] = [arr[next], arr[idx]];
    const updated = await productService.updateProduct(product.id, { detailImages: arr });
    if (!updated) alert('순서 변경에 실패했습니다.');
    onRefresh();
  };

  const inputStyle = { width: '100%', padding: '10px 12px', fontSize: 14, boxSizing: 'border-box', border: '1px solid #e2e8f0', borderRadius: 8 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 판매 상태 */}
      <div className="adm-card">
        <h3 className="adm-card__title">판매 상태</h3>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#2d3748', marginBottom: 4 }}>{isActive ? '판매중' : '비활성'}</div>
            <div style={{ fontSize: 13, color: '#718096' }}>{isActive ? '고객에게 상품이 노출됩니다.' : '고객에게 상품이 노출되지 않습니다.'}</div>
          </div>
          <button
            className="admin-btn"
            onClick={handleToggleActive}
            style={{
              padding: '8px 20px', fontWeight: 600,
              background: isActive ? '#fff5f5' : '#f0fff4',
              color: isActive ? '#c53030' : '#276749',
              border: `1px solid ${isActive ? '#fed7d7' : '#c6f6d5'}`,
            }}
          >
            {isActive ? '비활성화' : '활성화'}
          </button>
        </div>
      </div>

      {/* 노출 기간 */}
      <div className="adm-card">
        <h3 className="adm-card__title">노출 기간</h3>
        <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: '#718096', marginBottom: 4 }}>시작일</div>
            <input type="date" value={exposeStart} onChange={(e) => { setExposeStart(e.target.value); setExposeError(''); }} style={inputStyle} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: '#718096', marginBottom: 4 }}>종료일</div>
            <input type="date" value={exposeEnd} onChange={(e) => { setExposeEnd(e.target.value); setExposeError(''); }} style={inputStyle} />
          </div>
        </div>
        {exposeError && <div style={{ fontSize: 12, color: '#e53e3e', marginBottom: 8 }}>{exposeError}</div>}
        <button className="admin-btn admin-btn--primary" onClick={handleExposeSave}>저장</button>
      </div>

      {/* 이미지 */}
      <div className="adm-card">
        <h3 className="adm-card__title">이미지 관리</h3>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 8 }}>썸네일</div>
          <input ref={thumbnailRef} type="file" accept="image/*" onChange={handleThumbnailUpload} style={{ display: 'none' }} />
          {product.thumbnail ? (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <ImageWithFallback src={product.thumbnail} alt="thumb" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <button className="admin-btn admin-btn--secondary" onClick={() => thumbnailRef.current?.click()}>변경</button>
            </div>
          ) : (
            <button className="admin-btn admin-btn--secondary" onClick={() => thumbnailRef.current?.click()}>썸네일 업로드</button>
          )}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 4 }}>상세 이미지</div>
          <p style={{ fontSize: 12, color: '#718096', marginBottom: 8 }}>상품 상세 페이지에 노출 순서대로 표시됩니다. ↑↓로 순서 변경.</p>
          <input ref={detailRef} type="file" accept="image/*" multiple onChange={handleDetailUpload} style={{ display: 'none' }} />
          <button className="admin-btn admin-btn--secondary" onClick={() => detailRef.current?.click()} style={{ marginBottom: 12 }}>이미지 추가</button>
          {product.detailImages?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {product.detailImages.map((img, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b', minWidth: 24 }}>{i + 1}</span>
                  <ImageWithFallback src={img} alt={`d-${i}`} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0' }} />
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="admin-btn admin-btn--secondary" style={{ padding: '4px 8px', fontSize: 12 }} disabled={i === 0} onClick={() => reorderDetailImage(i, 'up')}>↑</button>
                    <button type="button" className="admin-btn admin-btn--secondary" style={{ padding: '4px 8px', fontSize: 12 }} disabled={i === product.detailImages.length - 1} onClick={() => reorderDetailImage(i, 'down')}>↓</button>
                  </div>
                  <button type="button" style={{ marginLeft: 'auto', width: 24, height: 24, borderRadius: '50%', border: 'none', background: '#e53e3e', color: '#fff', cursor: 'pointer', fontSize: 14, lineHeight: 1 }} onClick={() => removeDetailImage(i)} aria-label="삭제">×</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── 메인 컴포넌트 ─────────────── */

const TABS = [
  { key: 'routes', label: '노선 관리' },
  { key: 'reservations', label: '예약 현황' },
  { key: 'settings', label: '설정' },
];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state: locState } = useLocation();
  const [tab, setTab] = useState(locState?.tab || 'routes');
  const [refreshCount, setRefreshCount] = useState(0);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [routes, setRoutes] = useState([]);

  useEffect(() => {
    productService.getById(id).then(setProduct).catch(() => setProduct(null)).finally(() => setLoading(false));
  }, [id, refreshCount]);

  useEffect(() => {
    if (!id) return;
    bookingHistoryService.getByProductId(id).then(setBookings).catch(() => setBookings([]));
  }, [id, refreshCount]);

  useEffect(() => {
    if (!id) return;
    routeService.getByProductId(id).then(setRoutes).catch(() => setRoutes([]));
  }, [id, refreshCount]);

  if (loading) {
    return (
      <div className="adm-page">
        <p className="adm-page--error__text">로딩 중...</p>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="adm-page adm-page--not-found">
        <p className="adm-page--error__text">상품을 찾을 수 없습니다.</p>
        <Link to="/admin/products" className="adm-page--error__link">목록으로 돌아가기</Link>
      </div>
    );
  }

  const status = productService.getExposureStatusForAdmin(product);
  const dateDisplay = productService.getDateDisplay(product);
  const activeBookings = bookings.filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
  const totalRevenue = activeBookings.reduce((s, b) => s + b.totalPrice, 0);
  // Display only: read route data; seat capacity changes only in DB RPC (bookingService).
  const totalCapacity = routes.reduce((s, r) => s + (r.seatCapacity ?? 0), 0);
  const totalReserved = routes.reduce((s, r) => s + (r.reserved ?? 0), 0);
  const fillRate = totalCapacity > 0 ? Math.round((totalReserved / totalCapacity) * 100) : 0;

  return (
    <div className="adm-page">
      {/* Breadcrumb */}
      <div className="adm-breadcrumb">
        <Link to="/admin/products">상품</Link>
        <span className="adm-breadcrumb__sep">›</span>
        <span>{product.title}</span>
      </div>

      {/* Summary Header */}
      <div className="adm-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
          <ImageWithFallback
            src={product.thumbnail}
            alt={product.title}
            style={{ width: 96, height: 96, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            placeholderNode={
              <div style={{ width: 96, height: 96, borderRadius: 10, background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#a0aec0', fontSize: 12 }}>No Image</div>
            }
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{product.title}</h1>
              <span className={`adm-badge ${status.cls}`}>{status.text}</span>
            </div>
            <div style={{ fontSize: 14, color: '#718096', marginBottom: 12 }}>
              {product.category} · {dateDisplay} · {product.venue}
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div className="adm-mini-stat"><span className="adm-mini-stat__val">{routes.length}</span><span className="adm-mini-stat__lbl">노선</span></div>
              <div className="adm-mini-stat"><span className="adm-mini-stat__val">{activeBookings.length}</span><span className="adm-mini-stat__lbl">예약</span></div>
              <div className="adm-mini-stat"><span className="adm-mini-stat__val">{fillRate}%</span><span className="adm-mini-stat__lbl">탑승률</span></div>
              <div className="adm-mini-stat"><span className="adm-mini-stat__val" style={{ color: '#1a73e8' }}>{totalRevenue.toLocaleString()}</span><span className="adm-mini-stat__lbl">매출(원)</span></div>
            </div>
          </div>
          <button className="admin-btn admin-btn--sm" onClick={() => navigate(`/product/${product.id}`)}
            style={{ background: '#f7fafc', color: '#4a5568', border: '1px solid #e2e8f0', whiteSpace: 'nowrap', alignSelf: 'flex-start' }}>
            사용자 페이지 →
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs" style={{ marginBottom: 20 }}>
        {TABS.map((t) => (
          <button key={t.key} className={`admin-tabs__btn ${tab === t.key ? 'admin-tabs__btn--active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
            {t.key === 'routes' && routes.length > 0 && <span className="adm-tab-count">{routes.length}</span>}
            {t.key === 'reservations' && bookings.length > 0 && <span className="adm-tab-count">{bookings.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'routes' && <RoutesSection productId={id} routes={routes} onRefresh={() => setRefreshCount((n) => n + 1)} hasBookings={activeBookings.length > 0} routeIdsWithBookings={new Set(activeBookings.map((b) => b.routeId))} />}
      {tab === 'reservations' && (
        <ReservationsSection
          productId={id}
          bookings={bookings}
          onRefresh={() => bookingHistoryService.getByProductId(id).then(setBookings).catch(() => setBookings([]))}
        />
      )}
      {tab === 'settings' && <SettingsSection product={product} onRefresh={() => setRefreshCount((n) => n + 1)} />}
    </div>
  );
}
