/**
 * Top hero slider on Home. Uses ONLY product.thumbnail.
 * Rotates image + title/category/venue + date together every 5s.
 * Pause on touch; 16:9, full width in container, no layout shift.
 */
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import * as productService from '../../services/productService';

const AUTOPLAY_MS = 5000;

export function HeroSlider({ products }) {
  const items = Array.isArray(products) ? products.slice(0, 8) : [];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setIndex((i) => (items.length ? Math.min(i, items.length - 1) : 0));
  }, [items.length]);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    intervalRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, AUTOPLAY_MS);
    return () => clearInterval(intervalRef.current);
  }, [items.length, paused]);

  const goTo = (i) => setIndex(i);

  if (items.length === 0) return null;

  return (
    <div
      className="hero-slider"
      style={{ width: '100%', marginBottom: 24 }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 3000)}
    >
      <div className="hero-slider__track" style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: 16, overflow: 'hidden', background: '#1a1a2e' }}>
        {items.map((product, i) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="hero-slider__slide"
            style={{
              position: 'absolute',
              inset: 0,
              opacity: i === index ? 1 : 0,
              pointerEvents: i === index ? 'auto' : 'none',
              transition: 'opacity 0.4s ease',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ position: 'absolute', inset: 0 }}>
              <ImageWithFallback
                src={product.thumbnail}
                alt={product.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
                placeholderNode={
                  <div style={{ width: '100%', height: '100%', background: '#2d3748', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a0aec0', fontSize: 14 }}>
                    이미지 없음
                  </div>
                }
              />
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '20px 16px 16px', background: 'linear-gradient(transparent, rgba(0,0,0,0.75))', color: '#fff' }}>
              <div style={{ fontSize: 11, opacity: 0.9, marginBottom: 4 }}>{product.category ?? ''} · {product.venue ?? ''}</div>
              <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.2, marginBottom: 4 }}>{product.title}</div>
              <div style={{ fontSize: 12, opacity: 0.9 }}>{productService.getDateDisplay(product)}</div>
            </div>
          </Link>
        ))}
      </div>
      {items.length > 1 && (
        <div className="hero-slider__dots" style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`슬라이드 ${i + 1}`}
              onClick={(e) => { e.preventDefault(); goTo(i); }}
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                border: 'none',
                padding: 0,
                background: i === index ? '#1a73e8' : '#cbd5e0',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default HeroSlider;
