import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import {
  isBookable,
  getPublicStatus,
  publicStatusValueToCssClass,
  publicStatusText,
  PUBLIC_STATUS,
} from '../../services/routeService';
import { ImageWithFallback } from '../../components/ImageWithFallback';

export function CardImage({ src, alt }) {
  return (
    <ImageWithFallback
      src={src}
      alt={alt}
      placeholderNode={
        <div className="card__thumb-placeholder">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
          </svg>
        </div>
      }
    />
  );
}

export function HeartButton({ liked, onToggle }) {
  return (
    <button
      type="button"
      className="heart-btn"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle?.();
      }}
      aria-label={liked ? '찜 해제' : '찜하기'}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill={liked ? '#ff4757' : 'none'} stroke={liked ? '#ff4757' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}

export default function ProductCard({ product, liked, onWishlistToggle }) {
  const routes = Array.isArray(product?.routes) ? product.routes : [];
  const bookableRoutes = routes.filter((r) => isBookable(r));
  const allUnavailable = bookableRoutes.length === 0;

  const bestPublic = allUnavailable
    ? PUBLIC_STATUS.SOLD_OUT
    : bookableRoutes.some((r) => getPublicStatus(r) === PUBLIC_STATUS.CONFIRMED)
      ? PUBLIC_STATUS.CONFIRMED
      : PUBLIC_STATUS.AVAILABLE;

  return (
    <Link to={`/product/${product.id}`} className="card product-card">
      <div className="card__thumb product-card__thumb">
        <CardImage src={product.thumbnail} alt={product.title} />
        <div className="card__thumb-gradient" />
        {routes.length > 0 && (
          <span className={`badge badge--lg ${publicStatusValueToCssClass(bestPublic)} product-card__badge`}>
            {publicStatusText(bestPublic)}
          </span>
        )}
        <HeartButton liked={liked} onToggle={onWishlistToggle} />
      </div>

      <div className="card__body product-card__body">
        <h3 className="product-card__title">{product.title}</h3>
        <div className="product-card__venue">{product?.venue ?? '-'}</div>
        <div className="product-card__date-inner">{productService.getDateDisplay(product)}</div>
      </div>
    </Link>
  );
}
