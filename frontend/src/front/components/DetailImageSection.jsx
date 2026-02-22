/**
 * Detail marketing images on Product Detail page only.
 * - Full width, no cropping, original aspect ratio.
 * - 24px spacing between images, lazy load.
 */
import { ImageWithFallback } from '../../components/ImageWithFallback';

function DetailImageItem({ src, alt }) {
  return (
    <div style={{ marginBottom: 24, width: '100%' }}>
      <ImageWithFallback
        src={src}
        alt={alt}
        loading="lazy"
        style={{
          width: '100%',
          display: 'block',
          objectFit: 'contain',
          maxWidth: '100%',
          height: 'auto',
          verticalAlign: 'top',
        }}
        placeholderNode={
          <div
            style={{
              width: '100%',
              minHeight: 120,
              background: '#f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              fontSize: 14,
            }}
          >
            이미지 없음
          </div>
        }
      />
    </div>
  );
}

export function DetailImageSection({ images }) {
  const list = Array.isArray(images) ? images.filter(Boolean) : [];
  if (list.length === 0) return null;

  return (
    <section aria-label="상세 이미지">
      {list.map((img, i) => (
        <DetailImageItem key={i} src={img} alt={`상세 이미지 ${i + 1}`} />
      ))}
    </section>
  );
}

export default DetailImageSection;
