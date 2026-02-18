import { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as wishlistService from '../../services/wishlistService';
import {
  getByProductIdAndType,
  getRemaining,
  isBookable,
  getPublicStatusLabel,
  publicStatusToCssClass,
} from '../../services/routeService';

/* ─── SafeImage ─── */

function SafeImage({ src, alt, className, style, placeholderText = '이미지 없음', fillParent = false }) {
  const [broken, setBroken] = useState(false);
  const handleError = useCallback(() => setBroken(true), []);
  if (!src || broken) {
    const phStyle = fillParent
      ? { position: 'absolute', inset: 0 }
      : { aspectRatio: '16/9', width: '100%', ...style };
    return (
      <div className="img-placeholder" style={phStyle}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 6, opacity: 0.5 }}>
          <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
        </svg>
        <div>{placeholderText}</div>
      </div>
    );
  }
  return <img className={className} src={src} alt={alt} style={style} onError={handleError} />;
}

/* ─── Icons ─── */

function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ed8936" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a73e8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
  );
}

/* ─── Naver Map Link ─── */

function naverMapUrl(address) {
  return `https://map.naver.com/v5/search/${encodeURIComponent(address)}`;
}

/* ─── Booking Modal (slide-up) ─── */

const TRIP_TYPES = [
  { value: '행사장행', label: '행사장행', icon: '→' },
  { value: '귀가행', label: '귀가행', icon: '←' },
  { value: '왕복', label: '왕복', icon: '⇄' },
];

function BookingModal({ product, open, onClose, onComplete }) {
  const [tripType, setTripType] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const today = new Date().toISOString().slice(0, 10);
  const futureDates = (product.dates || []).filter((d) => d >= today);

  useEffect(() => {
    if (open) {
      setTripType('');
      setSelectedDate('');
      setSelectedRouteId('');
      setQuantity(1);
      document.body.style.overflow = 'hidden';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const routes = getByProductIdAndType(product.id, tripType);
  const selectedRoute = routes.find((r) => r.id === selectedRouteId);
  const remaining = selectedRoute ? getRemaining(selectedRoute) : 0;
  const canBook = selectedRoute ? isBookable(selectedRoute) && remaining > 0 : false;
  const totalPrice = selectedRoute ? selectedRoute.price * quantity : 0;

  const isComplete = tripType && selectedDate && selectedRouteId && canBook && quantity > 0;

  const handleNext = () => {
    if (!isComplete) return;
    onComplete({ tripType, selectedDate, route: selectedRoute, quantity, totalPrice });
  };

  if (!open) return null;

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal-sheet">
        <div className="modal-sheet__handle" />
        <div className="modal-sheet__header">
          <h2 className="modal-sheet__title">셔틀버스 예약</h2>
          <button className="modal-sheet__close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-sheet__body">
          {/* Step 1: Trip Type */}
          <div className="modal-step">
            <div className="modal-step__label">이동 유형</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {TRIP_TYPES.map((t) => (
                <button
                  key={t.value}
                  className={`pill ${tripType === t.value ? 'pill--active' : ''}`}
                  style={{ flex: 1, justifyContent: 'center', display: 'flex', gap: 4, alignItems: 'center' }}
                  onClick={() => { setTripType(t.value); setSelectedRouteId(''); setQuantity(1); }}
                >
                  <span style={{ fontSize: 14 }}>{t.icon}</span> {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Date */}
          {tripType && (
            <div className="modal-step">
              <div className="modal-step__label">날짜 선택</div>
              {futureDates.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#a0aec0', padding: 16, fontSize: 13 }}>
                  선택 가능한 날짜가 없습니다
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {futureDates.map((d) => (
                    <button
                      key={d}
                      className={`pill ${selectedDate === d ? 'pill--active' : ''}`}
                      onClick={() => setSelectedDate(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Route */}
          {tripType && selectedDate && (
            <div className="modal-step">
              <div className="modal-step__label">노선 선택</div>
              {routes.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#a0aec0', padding: 16, fontSize: 13 }}>
                  해당 유형의 노선이 없습니다
                </div>
              ) : (
                <div className="route-list">
                  {routes.map((r) => {
                    const rRemaining = getRemaining(r);
                    const rBookable = isBookable(r) && rRemaining > 0;
                    const rLabel = getPublicStatusLabel(r);
                    const isSelected = selectedRouteId === r.id;
                    return (
                      <div
                        key={r.id}
                        className={[
                          'route-card',
                          isSelected && 'route-card--selected',
                          !rBookable && 'route-card--disabled',
                        ].filter(Boolean).join(' ')}
                        onClick={() => { if (!rBookable) return; setSelectedRouteId(r.id); setQuantity(1); }}
                      >
                        <div className="route-card__info">
                          <div className="route-card__name">{r.name}</div>
                          <div className="route-card__meta">
                            {r.departureTime && <span>{r.departureTime} 출발</span>}
                            {r.arrivalTime && <span> → {r.arrivalTime} 도착 예정</span>}
                          </div>
                          {r.departureAddress && (
                            <a
                              href={naverMapUrl(r.departureAddress)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{ fontSize: 11, color: '#1a73e8', fontWeight: 600, marginTop: 4, display: 'inline-block' }}
                            >
                              네이버 지도 길찾기 →
                            </a>
                          )}
                        </div>
                        <div className="route-card__right">
                          <span className="route-card__price">{r.price.toLocaleString()}원</span>
                          <span className={`badge ${publicStatusToCssClass(r)}`}>{rLabel.text}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 4: Quantity */}
          {selectedRoute && canBook && (
            <div className="modal-step">
              <div className="modal-step__label">수량</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="qty-stepper">
                  <button className="qty-stepper__btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
                  <span className="qty-stepper__val">{quantity}</span>
                  <button className="qty-stepper__btn" onClick={() => setQuantity((q) => Math.min(remaining, q + 1))} disabled={quantity >= remaining}>+</button>
                </div>
              </div>
            </div>
          )}

          {/* Summary */}
          {selectedRoute && canBook && (
            <div className="modal-summary">
              <div className="modal-summary__row">
                <span>{tripType} · {selectedRoute.name}</span>
              </div>
              {selectedRoute.departureTime && (
                <div className="modal-summary__row">
                  <span style={{ color: '#718096' }}>{selectedDate} {selectedRoute.departureTime} 출발</span>
                </div>
              )}
              <div className="modal-summary__total">
                <span>{quantity}매</span>
                <span style={{ color: '#1a73e8', fontSize: 18, fontWeight: 800 }}>{totalPrice.toLocaleString()}원</span>
              </div>
            </div>
          )}
        </div>

        <div className="modal-sheet__footer">
          <button
            className="btn btn--primary"
            onClick={handleNext}
            disabled={!isComplete}
            style={isComplete ? { background: '#1a73e8' } : {}}
          >
            {!tripType ? '이동 유형을 선택하세요' : !selectedDate ? '날짜를 선택하세요' : !selectedRouteId ? '노선을 선택하세요' : isComplete ? `${totalPrice.toLocaleString()}원 예약하기` : '예약 불가'}
          </button>
        </div>
      </div>
    </>
  );
}

/* ─── Detail Page ─── */

export default function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [, refresh] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const product = productService.getById(id);

  if (!product || product.active === false || !productService.isExposed(product)) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>
          {!product ? '상품을 찾을 수 없습니다.' : '현재 노출 중이 아닌 상품입니다.'}
        </p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  const expired = productService.isExpired(product);
  const dateDisplay = productService.getDateDisplay(product);

  const handleBookingComplete = ({ tripType, selectedDate, route, quantity }) => {
    setModalOpen(false);
    navigate(`/product/${id}/buyer-info`, {
      state: { product, tripType, selectedDate, route, quantity },
    });
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', background: '#f5f6f8', minHeight: '100vh', paddingBottom: 80 }}>
      {/* Hero */}
      <div className="detail-hero">
        <SafeImage className="detail-hero__img" src={product.thumbnail} alt={product.title} placeholderText="썸네일 없음" fillParent />
        <div className="detail-hero__overlay" />
        <span className="detail-hero__category badge badge--lg" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}>
          {product.category}
        </span>
        <button
          className="heart-btn heart-btn--hero"
          onClick={() => { wishlistService.toggle(product.id); refresh((n) => n + 1); }}
          aria-label={wishlistService.has(product.id) ? '찜 해제' : '찜하기'}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill={wishlistService.has(product.id) ? '#ff4757' : 'none'} stroke={wishlistService.has(product.id) ? '#ff4757' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
        <h1 className="detail-hero__title">{product.title}</h1>
      </div>

      <div style={{ padding: '24px 16px 0' }}>
        {/* Info Row */}
        <div className="info-row" style={{ marginBottom: 24 }}>
          <div className="info-row__item">
            <div className="info-row__icon"><CalendarIcon /></div>
            <div className="info-row__label">날짜</div>
            <div className="info-row__value">{dateDisplay}</div>
          </div>
          <div className="info-row__item">
            <div className="info-row__icon"><MapPinIcon /></div>
            <div className="info-row__label">장소</div>
            <div className="info-row__value">{product.venue}</div>
          </div>
        </div>

        {/* Detail Images */}
        {product.detailImages?.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <div className="section-divider">상세 정보</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {product.detailImages.map((img, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                  <SafeImage src={img} alt={`상세 이미지 ${i + 1}`} style={{ width: '100%', display: 'block' }} placeholderText="상세 이미지 없음" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom */}
      <div className="sticky-bottom">
        {expired ? (
          <button className="btn btn--primary" disabled style={{ background: '#718096', opacity: 1 }}>행사 종료</button>
        ) : (
          <button
            className="btn btn--primary"
            onClick={() => setModalOpen(true)}
            style={{ background: '#1a73e8' }}
          >
            셔틀버스 예약하기
          </button>
        )}
      </div>

      {/* Booking Modal */}
      <BookingModal
        product={product}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleBookingComplete}
      />
    </div>
  );
}
