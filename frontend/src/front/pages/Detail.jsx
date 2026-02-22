import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import { useWishlist } from '../../hooks/useWishlist';
import {
  getRemaining,
  isBookable,
  getPublicStatusLabel,
  publicStatusToCssClass,
} from '../../services/routeService';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import DetailImageSection from '../components/DetailImageSection';

/* ─── SafeImage: hero and detail images with fallback ─── */
function SafeImage({ src, alt, className, style, placeholderText = '이미지 없음', fillParent = false }) {
  const placeholderNode = (
    <div
      className="img-placeholder"
      style={fillParent ? { position: 'absolute', inset: 0 } : { aspectRatio: '16/9', width: '100%', ...style }}
    >
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 6, opacity: 0.5 }}>
        <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
      </svg>
      <div>{placeholderText}</div>
    </div>
  );
  return (
    <ImageWithFallback
      src={src}
      alt={alt}
      className={className}
      style={style}
      placeholderNode={placeholderNode}
    />
  );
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
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const routesFromProduct = Array.isArray(product.routes) ? product.routes : [];
  const routes = tripType
    ? routesFromProduct.filter((r) => (r.tripType ?? r.trip_type) === tripType)
    : routesFromProduct;
  const selectedRoute = routes.find((r) => r.id === selectedRouteId);
  const remaining = selectedRoute ? getRemaining(selectedRoute) : 0;
  const canBook = selectedRoute ? isBookable(selectedRoute) && remaining > 0 : false;
  const totalPrice = selectedRoute ? (selectedRoute.price ?? 0) * quantity : 0;

  useEffect(() => {
    if (selectedRoute && remaining >= 0) {
      setQuantity((q) => Math.min(remaining, Math.max(1, q)));
    }
  }, [selectedRouteId, remaining]);

  const quantityValid = quantity >= 1 && quantity <= remaining;
  const isComplete = tripType && selectedDate && selectedRouteId && canBook && quantity > 0 && quantityValid;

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
                          <span className="route-card__price">{(r.price ?? 0).toLocaleString()}원</span>
                          <span style={{ fontSize: 12, color: rRemaining > 0 ? '#059669' : '#a0aec0', marginTop: 2, display: 'block' }}>
                            잔여 {rRemaining}석
                          </span>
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
              <div className="modal-step__label">수량 (잔여 {remaining}석)</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="qty-stepper">
                  <button className="qty-stepper__btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
                  <span className="qty-stepper__val">{quantity}</span>
                  <button className="qty-stepper__btn" onClick={() => setQuantity((q) => Math.min(remaining, q + 1))} disabled={quantity >= remaining}>+</button>
                </div>
              </div>
              {quantity > remaining && remaining > 0 && (
                <p style={{ fontSize: 13, color: '#dc2626', marginTop: 8 }}>잔여 좌석({remaining}석)을 초과할 수 없습니다.</p>
              )}
              {quantity <= 0 && (
                <p style={{ fontSize: 13, color: '#dc2626', marginTop: 8 }}>수량은 1 이상이어야 합니다.</p>
              )}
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
            {!tripType ? '이동 유형을 선택하세요' : !selectedDate ? '날짜를 선택하세요' : !selectedRouteId ? '노선을 선택하세요' : !quantityValid ? `수량을 확인하세요 (잔여 ${remaining}석)` : isComplete ? `${totalPrice.toLocaleString()}원 예약하기` : '예약 불가'}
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
  const { has: hasWishlist, toggle: toggleWishlist } = useWishlist();
  const [modalOpen, setModalOpen] = useState(false);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProduct = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setProduct(null);
    if (import.meta.env.DEV) console.debug('[Detail] loading product id', id);
    productService.getById(id).then((p) => setProduct(p)).catch((err) => {
      if (import.meta.env.DEV) console.warn('[Detail] getById failed', err);
      setProduct(null);
    }).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ color: '#666' }}>로딩 중...</p>
      </div>
    );
  }
  if (!product || product.active === false || !productService.isExposed(product)) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>
          {!product ? '상품을 찾을 수 없습니다.' : '현재 노출 중이 아닌 상품입니다.'}
        </p>
        {!product && (
          <button type="button" onClick={loadProduct} style={{ marginRight: 12, padding: '10px 20px', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
            다시 시도
          </button>
        )}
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
    <div className="checkout-page page-wrapper">
      <div className="checkout-page__content content-scroll">
        {/* Hero */}
        <div className="detail-hero">
          <SafeImage className="detail-hero__img" src={product.thumbnail} alt={product.title} placeholderText="썸네일 없음" fillParent />
          <div className="detail-hero__overlay" />
          <span className="detail-hero__category badge badge--lg" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}>
            {product.category}
          </span>
          <button
            className="heart-btn heart-btn--hero"
            onClick={() => toggleWishlist(product.id)}
            aria-label={hasWishlist(product.id) ? '찜 해제' : '찜하기'}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill={hasWishlist(product.id) ? '#ff4757' : 'none'} stroke={hasWishlist(product.id) ? '#ff4757' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
          <h1 className="detail-hero__title">{product.title}</h1>
        </div>

        <div style={{ padding: '24px 16px 24px' }}>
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

          {/* Detail marketing images: full width, no crop, 24px spacing, lazy load */}
          {import.meta.env.DEV && console.debug('[Detail] detail_images', { detailImages: product.detailImages, detail_images: product.detail_images, count: (product.detailImages ?? product.detail_images ?? []).length })}
          <DetailImageSection images={product.detailImages ?? product.detail_images ?? []} />
        </div>
      </div>

      {/* 하단 고정: 예약정보/결제 페이지와 동일한 위치 */}
      <div className="checkout-page__bottom bottom-action">
        {expired ? (
          <button className="btn btn--blue" disabled style={{ width: '100%', background: '#718096', opacity: 1 }}>행사 종료</button>
        ) : (
          <button
            className="btn btn--blue"
            onClick={() => setModalOpen(true)}
            style={{ width: '100%', background: '#1a73e8' }}
          >
            셔틀버스 예약하기
          </button>
        )}
      </div>

      {/* Booking Modal */}
      <BookingModal
        key={modalOpen ? 'open' : 'closed'}
        product={product}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleBookingComplete}
      />
    </div>
  );
}
