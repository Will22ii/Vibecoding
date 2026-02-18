import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import * as wishlistService from '../../services/wishlistService';
import {
  getByProductId,
  getRemaining,
  isBookable,
  getPublicStatus,
  publicStatusValueToCssClass,
  publicStatusText,
  PUBLIC_STATUS,
} from '../../services/routeService';

const CATEGORIES = ['전체', '콘서트', '페스티벌', '스포츠'];

function seatBarColor(ratio) {
  if (ratio > 0.3) return 'seat-bar__fill--green';
  if (ratio > 0.1) return 'seat-bar__fill--orange';
  return 'seat-bar__fill--red';
}

function CardImage({ src, alt }) {
  const [broken, setBroken] = useState(false);
  const handleError = useCallback(() => setBroken(true), []);

  if (!src || broken) {
    return (
      <div className="card__thumb-placeholder">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
          <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
        </svg>
      </div>
    );
  }

  return <img src={src} alt={alt} onError={handleError} />;
}

function HeartButton({ productId, onToggle }) {
  const liked = wishlistService.has(productId);
  return (
    <button
      className="heart-btn"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        wishlistService.toggle(productId);
        onToggle();
      }}
      aria-label={liked ? '찜 해제' : '찜하기'}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill={liked ? '#ff4757' : 'none'} stroke={liked ? '#ff4757' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}

function ProductCard({ product, onWishlistChange }) {
  const routes = getByProductId(product.id);
  const bookableRoutes = routes.filter((r) => isBookable(r));
  const totalRemaining = bookableRoutes.reduce((sum, r) => sum + getRemaining(r), 0);
  const totalCapacity = routes.reduce((sum, r) => sum + r.seatCapacity, 0);
  const allUnavailable = bookableRoutes.length === 0 || totalRemaining === 0;
  const ratio = totalCapacity > 0 ? totalRemaining / totalCapacity : 0;

  const bestPublic = allUnavailable
    ? PUBLIC_STATUS.SOLD_OUT
    : bookableRoutes.some((r) => getPublicStatus(r) === PUBLIC_STATUS.CONFIRMED)
      ? PUBLIC_STATUS.CONFIRMED
      : PUBLIC_STATUS.AVAILABLE;

  return (
    <Link to={`/product/${product.id}`} className="card">
      {/* 썸네일 */}
      <div className="card__thumb">
        <CardImage src={product.thumbnail} alt={product.title} />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 48,
            background: 'linear-gradient(transparent, rgba(0,0,0,0.35))',
          }}
        />
        {routes.length > 0 && (
          <span
            className={`badge badge--lg ${publicStatusValueToCssClass(bestPublic)}`}
            style={{ position: 'absolute', top: 10, left: 10 }}
          >
            {publicStatusText(bestPublic)}
          </span>
        )}
        <HeartButton productId={product.id} onToggle={onWishlistChange} />
        <span
          style={{
            position: 'absolute',
            bottom: 8,
            right: 10,
            fontSize: 11,
            color: 'rgba(255,255,255,0.9)',
            fontWeight: 500,
          }}
        >
          {productService.getDateDisplay(product)}
        </span>
      </div>{/* card__thumb */}

      {/* 정보 */}
      <div style={{ padding: '14px 14px 16px' }}>
        <div
          style={{
            fontSize: 15,
            fontWeight: 700,
            lineHeight: 1.35,
            marginBottom: 8,
            color: '#1a1a2e',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.title}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2.5" strokeLinecap="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span style={{ fontSize: 12, color: '#888', lineHeight: 1 }}>{product.venue}</span>
        </div>

        {/* 좌석 현황 */}
        {routes.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#aaa' }}>
                {routes.length}개 노선
              </span>
              {allUnavailable ? (
                <span style={{ fontSize: 13, fontWeight: 700, color: '#a0aec0' }}>
                  전석매진
                </span>
              ) : (
                <span style={{ fontSize: 13, fontWeight: 700, color: '#2d3748' }}>
                  <span style={{ color: '#1a73e8' }}>{totalRemaining}</span>
                  <span style={{ color: '#aaa', fontWeight: 400 }}> / {totalCapacity}석</span>
                </span>
              )}
            </div>

            {!allUnavailable && (
              <div className="seat-bar">
                <div
                  className={`seat-bar__fill ${seatBarColor(ratio)}`}
                  style={{ width: `${((totalCapacity - totalRemaining) / totalCapacity) * 100}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}

export default function Home() {
  const [category, setCategory] = useState('전체');
  const [, refresh] = useState(0);
  const products = productService.getExposed();

  const filtered =
    category === '전체'
      ? products
      : products.filter((p) => p.category === category);

  return (
    <div className="page">
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4, color: '#1a1a2e' }}>
        셔틀버스
      </h1>
      <p style={{ fontSize: 14, color: '#999', marginBottom: 24 }}>
        콘서트·페스티벌·스포츠 행사 셔틀 예약
      </p>

      <div className="pill-group" style={{ marginBottom: 24 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`pill ${category === cat ? 'pill--active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="product-grid">
        {filtered.map((product) => (
          <ProductCard key={product.id} product={product} onWishlistChange={() => refresh((n) => n + 1)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          해당 카테고리에 등록된 상품이 없습니다.
        </div>
      )}
    </div>
  );
}
