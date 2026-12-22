import React from 'react';
import { PHOTOS, photoUrl, type PhotoId, type SitePhoto } from '../lib/fotos';

interface PhotoProps {
  id: PhotoId;
  sizes: string;
  className?: string;
  focus?: string;
  decorative?: boolean;
  eager?: boolean;
}

export const Photo: React.FC<PhotoProps> = ({ id, sizes, className = 'h-full w-full object-cover', focus, decorative, eager }) => {
  const photo: SitePhoto = PHOTOS[id];
  const position = focus ?? photo.focus;
  return (
    <img
      src={photoUrl(photo, 0)}
      srcSet={photo.widths.map((w, i) => `${photoUrl(photo, i as 0 | 1)} ${w}w`).join(', ')}
      sizes={sizes}
      alt={decorative ? '' : photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      style={position ? { objectPosition: position } : undefined}
      className={className}
    />
  );
};
