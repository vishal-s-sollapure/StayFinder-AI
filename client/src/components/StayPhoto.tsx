import { useEffect, useState } from 'react';
import type { ArtworkVariant } from '../types/stay';
import { StayArtwork } from '../assets/StayArtwork';

interface StayPhotoProps {
  src?: string;
  alt: string;
  artworkVariant: ArtworkVariant;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
  zoomOnHover?: boolean;
}

/**
 * Editorial hospitality photography frame with automatic fallback to `StayArtwork`
 * if an image file fails to load.
 */
export function StayPhoto({
  src,
  alt,
  artworkVariant,
  className = '',
  imgClassName = '',
  loading = 'lazy',
  zoomOnHover = false,
}: StayPhotoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <StayArtwork
        variant={artworkVariant}
        label={alt}
        className={className}
      />
    );
  }

  return (
    <div className={`relative overflow-hidden bg-ivory-muted ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${
          zoomOnHover
            ? 'transition-transform duration-500 ease-out group-hover:scale-[1.03]'
            : ''
        } ${imgClassName}`}
      />
    </div>
  );
}
