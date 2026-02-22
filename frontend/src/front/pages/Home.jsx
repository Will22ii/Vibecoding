import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as productService from '../../services/productService';
import ProductCard from '../components/ProductCard';
import HeroSlider from '../components/HeroSlider';
import { useWishlist } from '../../hooks/useWishlist';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { has, toggle } = useWishlist();

  useEffect(() => {
    productService.getExposed().then(setProducts).catch(() => setProducts([])).finally(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const highlighted = products.slice(0, 4);
  const upcoming = products.filter((p) => (p.dates || []).some((d) => d >= today)).slice(0, 4);

  return (
    <div className="page">
      <HeroSlider products={products} />

      {upcoming.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <h2 className="page__section-title">곧 다가오는 행사</h2>
          <div className="product-grid">
            {upcoming.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} liked={has(product.id)} onWishlistToggle={() => toggle(product.id)} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="page__section-title">추천 상품</h2>
        {loading ? (
          <div className="empty-state">로딩 중...</div>
        ) : (
          <div className="product-grid">
            {highlighted.map((product) => (
              <ProductCard key={product.id} product={product} liked={has(product.id)} onWishlistToggle={() => toggle(product.id)} />
            ))}
          </div>
        )}
        {!loading && highlighted.length === 0 && (
          <div className="empty-state">등록된 상품이 없습니다. <Link to="/explore">탐색</Link>에서 확인하세요.</div>
        )}
        {!loading && products.length > 4 && (
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Link to="/explore" className="pill pill--active" style={{ display: 'inline-block', padding: '10px 20px' }}>전체 보기</Link>
          </div>
        )}
      </section>
    </div>
  );
}
