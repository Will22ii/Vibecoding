import { useState } from 'react';
import * as productService from '../../services/productService';
import * as routeService from '../../services/routeService';
const { ROUTE_STATUS } = routeService;

const TRIP_TYPES = ['행사장행', '귀가행', '왕복'];

export default function RouteManage() {
  const products = productService.getAll();
  const [selectedProductId, setSelectedProductId] = useState('');
  const [routes, setRoutes] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    tripType: '행사장행', name: '', price: '', seatCapacity: '45', minCapacity: '10',
  });

  const refreshRoutes = (pid) => {
    setRoutes([...routeService.getByProductId(pid)]);
  };

  const handleProductChange = (e) => {
    const pid = e.target.value;
    setSelectedProductId(pid);
    setEditingId(null);
    resetForm();
    if (pid) refreshRoutes(pid);
    else setRoutes([]);
  };

  const resetForm = () => {
    setForm({ tripType: '행사장행', name: '', price: '', seatCapacity: '45', minCapacity: '10' });
    setEditingId(null);
  };

  const handleAdd = () => {
    if (!selectedProductId || !form.name || !form.price) {
      alert('모든 항목을 입력해주세요.');
      return;
    }
    routeService.create(selectedProductId, {
      tripType: form.tripType,
      name: form.name,
      price: Number(form.price),
      seatCapacity: Number(form.seatCapacity),
      minCapacity: Number(form.minCapacity),
    });
    refreshRoutes(selectedProductId);
    resetForm();
  };

  const handleUpdate = () => {
    if (!editingId) return;
    routeService.update(selectedProductId, editingId, {
      tripType: form.tripType,
      name: form.name,
      price: Number(form.price),
      seatCapacity: Number(form.seatCapacity),
      minCapacity: Number(form.minCapacity),
    });
    refreshRoutes(selectedProductId);
    resetForm();
  };

  const handleDelete = (routeId) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) return;
    routeService.remove(selectedProductId, routeId);
    refreshRoutes(selectedProductId);
  };

  const handleToggleClose = (route) => {
    if (route.status === ROUTE_STATUS.CLOSED) {
      routeService.reopen(selectedProductId, route.id);
    } else {
      if (!window.confirm(`"${route.name}" 노선을 마감 처리하시겠습니까?`)) return;
      routeService.close(selectedProductId, route.id);
    }
    refreshRoutes(selectedProductId);
  };

  const startEdit = (route) => {
    setEditingId(route.id);
    setForm({
      tripType: route.tripType,
      name: route.name,
      price: String(route.price),
      seatCapacity: String(route.seatCapacity),
      minCapacity: String(route.minCapacity),
    });
  };

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontSize: 20, marginBottom: 20 }}>노선 관리</h1>

      <div style={{ marginBottom: 20 }}>
        <label style={{ fontWeight: 600, marginRight: 10 }}>상품 선택:</label>
        <select
          value={selectedProductId}
          onChange={handleProductChange}
          style={{ padding: 8, fontSize: 14, minWidth: 300 }}
        >
          <option value="">상품을 선택하세요</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.category}] {p.title}
            </option>
          ))}
        </select>
      </div>

      {selectedProductId && (
        <>
          <div
            style={{
              border: '1px solid #ddd',
              borderRadius: 8,
              padding: 16,
              marginBottom: 20,
              background: '#fafafa',
            }}
          >
            <h3 style={{ marginBottom: 12, fontSize: 15 }}>
              {editingId ? '노선 수정' : '노선 추가'}
            </h3>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <select
                value={form.tripType}
                onChange={(e) => setForm({ ...form, tripType: e.target.value })}
                style={{ padding: 8, fontSize: 14 }}
              >
                {TRIP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                placeholder="노선명 (예: 서울역 → 올림픽공원)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ flex: 1, padding: 8, fontSize: 14, minWidth: 200 }}
              />
              <input
                placeholder="가격"
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                style={{ width: 100, padding: 8, fontSize: 14 }}
              />
              <input
                placeholder="좌석수"
                type="number"
                value={form.seatCapacity}
                onChange={(e) => setForm({ ...form, seatCapacity: e.target.value })}
                style={{ width: 80, padding: 8, fontSize: 14 }}
              />
              <input
                placeholder="최소인원"
                type="number"
                value={form.minCapacity}
                onChange={(e) => setForm({ ...form, minCapacity: e.target.value })}
                style={{ width: 80, padding: 8, fontSize: 14 }}
              />
              {editingId ? (
                <>
                  <button
                    onClick={handleUpdate}
                    style={{
                      padding: '8px 16px',
                      background: '#1a73e8',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    수정 저장
                  </button>
                  <button
                    onClick={resetForm}
                    style={{
                      padding: '8px 16px',
                      background: '#999',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    취소
                  </button>
                </>
              ) : (
                <button
                  onClick={handleAdd}
                  style={{
                    padding: '8px 16px',
                    background: '#333',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  추가
                </button>
              )}
            </div>
          </div>

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 14,
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid #333' }}>
                <th style={{ textAlign: 'left', padding: 10 }}>이동 유형</th>
                <th style={{ textAlign: 'left', padding: 10 }}>노선명</th>
                <th style={{ textAlign: 'right', padding: 10 }}>가격</th>
                <th style={{ textAlign: 'center', padding: 10 }}>좌석 현황</th>
                <th style={{ textAlign: 'center', padding: 10 }}>상태</th>
                <th style={{ textAlign: 'center', padding: 10 }}>관리</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((r) => {
                const remaining = routeService.getRemaining(r);
                const label = routeService.getStatusLabel(r);
                const isClosed = r.status === ROUTE_STATUS.CLOSED;
                return (
                  <tr
                    key={r.id}
                    style={{
                      borderBottom: '1px solid #eee',
                      opacity: isClosed ? 0.5 : 1,
                    }}
                  >
                    <td style={{ padding: 10 }}>{r.tripType}</td>
                    <td style={{ padding: 10 }}>{r.name}</td>
                    <td style={{ padding: 10, textAlign: 'right' }}>
                      {r.price.toLocaleString()}원
                    </td>
                    <td style={{ padding: 10, textAlign: 'center', fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{remaining}</span>
                      <span style={{ color: '#999' }}>/{r.seatCapacity}</span>
                      <span style={{ color: '#aaa', fontSize: 11, marginLeft: 4 }}>
                        (최소 {r.minCapacity})
                      </span>
                    </td>
                    <td style={{ padding: 10, textAlign: 'center' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 10px',
                          borderRadius: 12,
                          fontSize: 12,
                          fontWeight: 600,
                          color: '#fff',
                          background: label.color,
                        }}
                      >
                        {label.text}
                      </span>
                    </td>
                    <td style={{ padding: 10, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => handleToggleClose(r)}
                        style={{
                          marginRight: 6,
                          padding: '4px 10px',
                          fontSize: 12,
                          cursor: 'pointer',
                          background: isClosed ? '#38a169' : '#718096',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                        }}
                      >
                        {isClosed ? '재개' : '마감'}
                      </button>
                      <button
                        onClick={() => startEdit(r)}
                        style={{
                          marginRight: 6,
                          padding: '4px 10px',
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        수정
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        style={{
                          padding: '4px 10px',
                          fontSize: 12,
                          color: '#e53e3e',
                          cursor: 'pointer',
                        }}
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {routes.length === 0 && (
            <p style={{ textAlign: 'center', color: '#999', marginTop: 20 }}>
              등록된 노선이 없습니다.
            </p>
          )}
        </>
      )}
    </div>
  );
}
