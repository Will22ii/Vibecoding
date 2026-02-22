/**
 * Reusable image with fallback when URL fails or is empty.
 * Uses picsum.photos for default placeholder; no external placeholder domain that may fail DNS.
 */

import { useState, useCallback } from 'react';

const DEFAULT_PLACEHOLDER = 'https://picsum.photos/400/300';

export function ImageWithFallback({
  src,
  alt = '',
  className,
  style,
  fallbackSrc = DEFAULT_PLACEHOLDER,
  placeholderNode,
  ...rest
}) {
  const [broken, setBroken] = useState(false);
  const [fallbackBroken, setFallbackBroken] = useState(false);

  const handleError = useCallback(() => {
    setBroken(true);
  }, []);

  const handleFallbackError = useCallback(() => {
    setFallbackBroken(true);
  }, []);

  const effectiveSrc = src && !broken ? src : fallbackSrc;
  const showPlaceholder = !effectiveSrc || (broken && fallbackBroken);

  if (showPlaceholder) {
    if (placeholderNode) return placeholderNode;
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e0 100%)',
          color: '#94a3b8',
          fontSize: 14,
          fontWeight: 600,
          ...style,
        }}
        role="img"
        aria-label={alt || '이미지 없음'}
      >
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      className={className}
      style={style}
      onError={broken ? handleFallbackError : handleError}
      {...rest}
    />
  );
}

export default ImageWithFallback;
