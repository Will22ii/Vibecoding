import { useState, useEffect } from 'react';
import * as productService from '../../services/productService';
import ProductCard from '../components/ProductCard';
import { useWishlist } from '../../hooks/useWishlist';

const CATEGORIES = ['전체', '콘서트', '페스티벌', '스포츠'];

export default function Explore() {
  const [category, setCategory] = useState('전체');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { has, toggle } = useWishlist();

  useEffect(() => {
    productService.getActive().then(setProducts).catch(() => setProducts([])).finally(() => setLoading(false));
  }, []);

  const filtered =
    category === '전체'
      ? products
      : products.filter((p) => p.category === category);

  return (
    <div className="page">
      <h1 className="page__title">탐색</h1>
      <p className="page__desc">행사 셔틀 상품을 둘러보세요</p>

      <div className="pill-group" style={{ marginBottom: 16 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill ${category === cat ? 'pill--active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty-state">로딩 중...</div>
      ) : (
        <div className="product-grid">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} liked={has(product.id)} onWishlistToggle={() => toggle(product.id)} />
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          해당 카테고리에 등록된 상품이 없습니다.
        </div>
      )}
    </div>
  );
}
