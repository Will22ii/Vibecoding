import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as productService from '../../services/productService';
import { REGIONS, PREDEFINED_ROUTES } from '../../config/routeConstants';
import { ImageWithFallback } from '../../components/ImageWithFallback';

const CATEGORIES = ['콘서트', '페스티벌', '스포츠'];
const ROUND_OPTIONS = [1, 2, 3];

const defaultRoundTime = () => ({ departureTime: '', arrivalTime: '', returnDepartureTime: '', returnArrivalTime: '' });

function Section({ title, children }) {
  return (
    <section className="policy-section">
      {title && <h2 className="policy-section__title">{title}</h2>}
      {children}
    </section>
  );
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

export default function ProductCreate() {
  const navigate = useNavigate();
  const thumbnailRef = useRef(null);
  const detailRef = useRef(null);

  const [meta, setMeta] = useState({
    name: '',
    category: CATEGORIES[0],
    venue: '',
    exposeStartAt: new Date().toISOString().slice(0, 10),
    exposeEndAt: '',
    thumbnail: '',
    detailImages: [],
    description: '',
  });

  const [schedule, setSchedule] = useState([
    { date: '', totalRounds: 1, roundTimes: [defaultRoundTime()] },
  ]);
  const [routeTab, setRouteTab] = useState(REGIONS.CAPITAL);
  const [routeConfigs, setRouteConfigs] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const totalRounds = Math.min(3, Math.max(1, schedule[0]?.totalRounds || 1));
  const predefinedList = PREDEFINED_ROUTES[routeTab] || [];

  const addScheduleRow = () => {
    setSchedule((prev) => [...prev, { date: '', totalRounds: 1, roundTimes: [defaultRoundTime()] }]);
  };

  const updateSchedule = (index, field, value) => {
    setSchedule((prev) => {
      const next = [...prev];
      if (field === 'date') {
        next[index] = { ...next[index], date: value };
      } else if (field === 'totalRounds') {
        const rounds = Math.min(3, Math.max(1, Number(value) || 1));
        const roundTimes = Array.from({ length: rounds }, (_, i) => next[index].roundTimes[i] || defaultRoundTime());
        next[index] = { ...next[index], totalRounds: rounds, roundTimes };
      }
      return next;
    });
  };

  const updateRoundTime = (scheduleIndex, roundIndex, field, value) => {
    setSchedule((prev) => {
      const next = [...prev];
      const roundTimes = [...(next[scheduleIndex].roundTimes || [])];
      roundTimes[roundIndex] = { ...(roundTimes[roundIndex] || defaultRoundTime()), [field]: value };
      next[scheduleIndex] = { ...next[scheduleIndex], roundTimes };
      return next;
    });
  };

  const toggleRoute = (template) => {
    const id = template.id || template.name;
    setRouteConfigs((prev) => {
      const exists = prev.some((c) => (c.templateId || c.id) === id);
      if (exists) return prev.filter((c) => (c.templateId || c.id) !== id);
      const perRoundTimes = Array.from({ length: totalRounds }, () => defaultRoundTime());
      return [...prev, {
        templateId: id,
        id,
        name: template.name,
        tripType: template.tripType || '행사장행',
        departureAddress: template.departureAddress || '',
        price: template.price ?? 5000,
        seatCapacity: template.seatCapacity ?? 45,
        minCapacity: template.minCapacity ?? 15,
        perRoundTimes,
        returnTimeOverride: '',
      }];
    });
  };

  const updateRouteConfig = (templateId, field, value) => {
    setRouteConfigs((prev) => prev.map((c) => {
      if ((c.templateId || c.id) !== templateId) return c;
      return { ...c, [field]: value };
    }));
  };

  const setRouteConfigRoundTime = (templateId, roundIndex, field, value) => {
    setRouteConfigs((prev) => prev.map((c) => {
      if ((c.templateId || c.id) !== templateId) return c;
      const perRoundTimes = [...(c.perRoundTimes || [])];
      perRoundTimes[roundIndex] = { ...(perRoundTimes[roundIndex] || defaultRoundTime()), [field]: value };
      return { ...c, perRoundTimes };
    }));
  };

  const syncRouteConfigRounds = (rounds) => {
    const n = rounds ?? totalRounds;
    setRouteConfigs((prev) => prev.map((c) => {
      const current = c.perRoundTimes || [];
      const perRoundTimes = Array.from({ length: n }, (_, i) => current[i] || defaultRoundTime());
      return { ...c, perRoundTimes };
    }));
  };

  const validate = () => {
    const errs = {};
    if (!meta.name?.trim()) errs.name = '상품명을 입력하세요.';
    if (!meta.venue?.trim()) errs.venue = '장소를 입력하세요.';
    const hasDate = schedule.some((s) => s.date);
    if (!hasDate) errs.schedule = '최소 1개의 날짜를 입력하세요.';
    if (routeConfigs.length === 0) errs.routes = '최소 1개의 노선을 선택하세요.';
    if (meta.exposeStartAt && meta.exposeEndAt && meta.exposeStartAt > meta.exposeEndAt) errs.expose = '노출 시작일이 종료일보다 늦을 수 없습니다.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || saving) return;
    setSaving(true);

    const scheduleNormalized = schedule
      .filter((s) => s.date)
      .map((s) => ({
        date: s.date,
        totalRounds: s.totalRounds,
        roundTimes: (s.roundTimes || []).slice(0, s.totalRounds).map((rt) => ({
          departureTime: rt.departureTime || '',
          arrivalTime: rt.arrivalTime || '',
          returnDepartureTime: rt.returnDepartureTime || '',
          returnArrivalTime: rt.returnArrivalTime || '',
        })),
      }));

    if (scheduleNormalized.length === 0) {
      setErrors({ schedule: '유효한 날짜를 입력하세요.' });
      setSaving(false);
      return;
    }

    const metaPayload = {
      name: meta.name.trim(),
      category: meta.category,
      venue: meta.venue.trim(),
      exposeStartAt: meta.exposeStartAt || scheduleNormalized[0].date,
      exposeEndAt: meta.exposeEndAt || scheduleNormalized[scheduleNormalized.length - 1].date,
      thumbnail: meta.thumbnail,
      detailImages: meta.detailImages,
      description: meta.description || '',
    };

    const routeConfigsPayload = routeConfigs.map((c) => ({
      templateId: c.templateId || c.id,
      name: c.name,
      tripType: c.tripType,
      price: Number(c.price) || 5000,
      seatCapacity: Number(c.seatCapacity) || 45,
      minCapacity: Number(c.minCapacity) || 15,
      departureAddress: c.departureAddress || '',
      perRoundTimes: (c.perRoundTimes || []).slice(0, totalRounds).map((rt) => ({
        departureTime: rt.departureTime || '',
        arrivalTime: rt.arrivalTime || '',
        returnDepartureTime: rt.returnDepartureTime || '',
        returnArrivalTime: rt.returnArrivalTime || '',
      })),
      returnTimeOverride: c.returnTimeOverride || '',
    }));

    try {
      const product = await productService.createWithRoutes({
        meta: metaPayload,
        schedule: scheduleNormalized,
        routeConfigs: routeConfigsPayload,
      });
      if (!product) {
        setErrors({ submit: '상품 생성에 실패했습니다.' });
        setSaving(false);
        return;
      }
      navigate(`/admin/products/${product.id}`);
    } catch (e) {
      setErrors({ submit: e?.message || '저장에 실패했습니다.' });
    }
    setSaving(false);
  };

  const defaultTimes = schedule[0]?.roundTimes || [defaultRoundTime()];

  return (
    <div className="adm-page">
      <div className="adm-page__header">
        <h1 className="adm-page__title">상품 만들기</h1>
        <p className="adm-page__desc">메타, 일정, 노선을 한 번에 설정합니다. Product가 단일 운영 단위입니다.</p>
      </div>

      {/* A. Meta */}
      <Section title="A. 상품 정보">
        <div className="adm-card">
          <div className="policy-field">
            <label className="policy-field__label">상품명</label>
            <input
              type="text"
              className="policy-field__input"
              value={meta.name}
              onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value.slice(0, 100) }))}
              placeholder="예: 2026 서울 뮤직 페스티벌"
              maxLength={100}
            />
            {errors.name && <span className="policy-field__error">{errors.name}</span>}
          </div>
          <div className="policy-field">
            <label className="policy-field__label">카테고리</label>
            <select
              className="policy-field__input"
              value={meta.category}
              onChange={(e) => setMeta((m) => ({ ...m, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="policy-field">
            <label className="policy-field__label">장소 (venue)</label>
            <input
              type="text"
              className="policy-field__input"
              value={meta.venue}
              onChange={(e) => setMeta((m) => ({ ...m, venue: e.target.value.slice(0, 200) }))}
              placeholder="올림픽공원"
              maxLength={200}
            />
            {errors.venue && <span className="policy-field__error">{errors.venue}</span>}
          </div>
          <div className="policy-field">
            <label className="policy-field__label">노출 기간</label>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <input
                type="date"
                className="policy-field__input policy-field__input--sm"
                value={meta.exposeStartAt}
                onChange={(e) => setMeta((m) => ({ ...m, exposeStartAt: e.target.value }))}
              />
              <input
                type="date"
                className="policy-field__input policy-field__input--sm"
                value={meta.exposeEndAt}
                onChange={(e) => setMeta((m) => ({ ...m, exposeEndAt: e.target.value }))}
                placeholder="비우면 마지막 일정까지"
              />
            </div>
            {errors.expose && <span className="policy-field__error">{errors.expose}</span>}
          </div>
          <div className="policy-field">
            <label className="policy-field__label">설명 (선택)</label>
            <textarea
              className="policy-field__input"
              value={meta.description}
              onChange={(e) => setMeta((m) => ({ ...m, description: e.target.value }))}
              placeholder="상품 설명"
              rows={2}
            />
          </div>
          <div className="policy-field">
            <label className="policy-field__label">썸네일</label>
            <input ref={thumbnailRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                const url = await fileToDataUrl(file);
                setMeta((m) => ({ ...m, thumbnail: url }));
              }
            }} />
            <button type="button" className="admin-btn admin-btn--secondary" onClick={() => thumbnailRef.current?.click()}>파일 선택</button>
            {meta.thumbnail && <ImageWithFallback src={meta.thumbnail} alt="thumb" style={{ marginTop: 8, maxWidth: 160, borderRadius: 8 }} />}
          </div>
          <div className="policy-field">
            <label className="policy-field__label">상세 이미지</label>
            <p style={{ fontSize: 12, color: '#718096', marginBottom: 6 }}>여러 장 추가 가능. 순서는 상품 상세 페이지 노출 순서입니다.</p>
            <input ref={detailRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              const urls = await Promise.all(files.map(fileToDataUrl));
              setMeta((m) => ({ ...m, detailImages: [...m.detailImages, ...urls] }));
            }} />
            <button type="button" className="admin-btn admin-btn--secondary" onClick={() => detailRef.current?.click()}>이미지 추가</button>
            {meta.detailImages?.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {meta.detailImages.map((img, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b', minWidth: 24 }}>{i + 1}</span>
                    <ImageWithFallback src={img} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 6 }} />
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" className="admin-btn admin-btn--secondary" style={{ padding: '4px 8px', fontSize: 12 }} disabled={i === 0} onClick={() => setMeta((m) => { const arr = [...m.detailImages]; [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; return { ...m, detailImages: arr }; })}>↑</button>
                      <button type="button" className="admin-btn admin-btn--secondary" style={{ padding: '4px 8px', fontSize: 12 }} disabled={i === meta.detailImages.length - 1} onClick={() => setMeta((m) => { const arr = [...m.detailImages]; [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]; return { ...m, detailImages: arr }; })}>↓</button>
                    </div>
                    <button type="button" style={{ marginLeft: 'auto', width: 24, height: 24, borderRadius: '50%', border: 'none', background: '#e53e3e', color: '#fff', cursor: 'pointer', fontSize: 14, lineHeight: 1 }} onClick={() => setMeta((m) => ({ ...m, detailImages: m.detailImages.filter((_, j) => j !== i) }))} aria-label="삭제">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* B. Schedule */}
      <Section title="B. 일정 (날짜·회차·시간)">
        <div className="adm-card">
          {schedule.map((row, idx) => (
            <div key={idx} className="policy-schedule-row">
              <div className="policy-field">
                <label className="policy-field__label">날짜</label>
                <input type="date" className="policy-field__input" value={row.date} onChange={(e) => updateSchedule(idx, 'date', e.target.value)} />
              </div>
              <div className="policy-field">
                <label className="policy-field__label">회차 (1~3)</label>
                <select className="policy-field__input policy-field__input--sm" value={row.totalRounds} onChange={(e) => { const rounds = Math.min(3, Math.max(1, Number(e.target.value) || 1)); updateSchedule(idx, 'totalRounds', rounds); syncRouteConfigRounds(rounds); }}>
                  {ROUND_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="policy-round-times">
                {(row.roundTimes || []).slice(0, row.totalRounds).map((rt, rIdx) => (
                  <div key={rIdx} className="policy-round-time">
                    <span className="policy-round-time__label">{rIdx + 1}회차</span>
                    <input type="text" placeholder="출발" className="policy-field__input policy-field__input--sm" value={rt.departureTime} onChange={(e) => updateRoundTime(idx, rIdx, 'departureTime', e.target.value)} />
                    <input type="text" placeholder="도착" className="policy-field__input policy-field__input--sm" value={rt.arrivalTime} onChange={(e) => updateRoundTime(idx, rIdx, 'arrivalTime', e.target.value)} />
                    <input type="text" placeholder="귀가" className="policy-field__input policy-field__input--sm" value={rt.returnDepartureTime || rt.returnArrivalTime || ''} onChange={(e) => { const v = e.target.value; updateRoundTime(idx, rIdx, 'returnDepartureTime', v); updateRoundTime(idx, rIdx, 'returnArrivalTime', v); }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          {errors.schedule && <span className="policy-field__error">{errors.schedule}</span>}
          <button type="button" className="admin-btn admin-btn--secondary policy-add-row" onClick={addScheduleRow}>+ 날짜 추가</button>
        </div>
      </Section>

      {/* C. Route selection */}
      <Section title="C. 노선 선택 (수도권 / 지방)">
        <div className="adm-card">
          <div className="policy-route-tabs">
            <button type="button" className={`policy-route-tab ${routeTab === REGIONS.CAPITAL ? 'policy-route-tab--active' : ''}`} onClick={() => setRouteTab(REGIONS.CAPITAL)}>수도권</button>
            <button type="button" className={`policy-route-tab ${routeTab === REGIONS.REGIONAL ? 'policy-route-tab--active' : ''}`} onClick={() => setRouteTab(REGIONS.REGIONAL)}>지방</button>
          </div>
          <div className="policy-route-list">
            {predefinedList.map((route) => {
              const id = route.id || route.name;
              const checked = routeConfigs.some((c) => (c.templateId || c.id) === id);
              return (
                <label key={id} className="policy-route-check">
                  <input type="checkbox" checked={checked} onChange={() => toggleRoute(route)} />
                  <span>{route.name}</span>
                  <span className="policy-route-check__meta">{route.price?.toLocaleString()}원 · {route.seatCapacity}석</span>
                </label>
              );
            })}
          </div>
          {errors.routes && <span className="policy-field__error">{errors.routes}</span>}
        </div>
      </Section>

      {/* D. Per-route config */}
      <Section title="D. 노선별 설정 (가격·좌석·회차별 시간)">
        <div className="adm-card">
          <p className="policy-section__hint">선택한 노선별로 가격, 좌석, 회차별 도착/귀가 시간을 설정합니다.</p>
          {routeConfigs.length === 0 ? (
            <p className="policy-section__muted">위에서 노선을 선택하면 여기에서 설정할 수 있습니다.</p>
          ) : (
            <div className="policy-route-times">
              {routeConfigs.map((cfg) => {
                const rid = cfg.templateId || cfg.id;
                const mapping = cfg.perRoundTimes || [];
                return (
                  <div key={rid} className="policy-route-time-block">
                    <div className="policy-route-time-block__name">{cfg.name}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 }}>
                      <div className="policy-field">
                        <label className="policy-field__label">가격 (원)</label>
                        <input type="number" className="policy-field__input policy-field__input--sm" value={cfg.price} onChange={(e) => updateRouteConfig(rid, 'price', e.target.value)} />
                      </div>
                      <div className="policy-field">
                        <label className="policy-field__label">총 좌석</label>
                        <input type="number" className="policy-field__input policy-field__input--sm" value={cfg.seatCapacity} onChange={(e) => updateRouteConfig(rid, 'seatCapacity', e.target.value)} />
                      </div>
                      <div className="policy-field">
                        <label className="policy-field__label">최소 출발 인원</label>
                        <input type="number" className="policy-field__input policy-field__input--sm" value={cfg.minCapacity} onChange={(e) => updateRouteConfig(rid, 'minCapacity', e.target.value)} />
                      </div>
                    </div>
                    <div className="policy-field" style={{ marginBottom: 8 }}>
                      <label className="policy-field__label">귀가 시간 override (선택)</label>
                      <input type="text" className="policy-field__input policy-field__input--sm" value={cfg.returnTimeOverride || ''} onChange={(e) => updateRouteConfig(rid, 'returnTimeOverride', e.target.value)} placeholder="예: 21:30-23:00" />
                    </div>
                    {Array.from({ length: totalRounds }, (_, rIdx) => {
                      const roundMap = mapping[rIdx] || defaultRoundTime();
                      const def = defaultTimes[rIdx] || defaultRoundTime();
                      return (
                        <div key={rIdx} className="policy-route-time-row">
                          <span className="policy-route-time-row__label">{rIdx + 1}회</span>
                          <input type="text" placeholder={def.departureTime || '출발'} className="policy-field__input policy-field__input--sm" value={roundMap.departureTime ?? ''} onChange={(e) => setRouteConfigRoundTime(rid, rIdx, 'departureTime', e.target.value)} />
                          <input type="text" placeholder={def.arrivalTime || '도착'} className="policy-field__input policy-field__input--sm" value={roundMap.arrivalTime ?? ''} onChange={(e) => setRouteConfigRoundTime(rid, rIdx, 'arrivalTime', e.target.value)} />
                          <input type="text" placeholder="귀가" className="policy-field__input policy-field__input--sm" value={roundMap.returnDepartureTime ?? ''} onChange={(e) => setRouteConfigRoundTime(rid, rIdx, 'returnDepartureTime', e.target.value)} />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Section>

      {errors.submit && <div className="policy-field__error policy-field__error--block">{errors.submit}</div>}
      <div className="policy-actions">
        <button type="button" className="admin-btn admin-btn--primary policy-actions__submit" onClick={handleSave} disabled={saving}>
          {saving ? '저장 중…' : '상품 생성'}
        </button>
      </div>
    </div>
  );
}
