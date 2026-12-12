import React from 'react';
import { IMAGE_VARIANTS, type ImageVariantEntry } from '../../data/imageVariants.ts';

export type ImageVariantTier = 'thumb' | 'hero';

export interface OptimizedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'loading'> {
  src: string;
  alt: string;
  variant?: ImageVariantTier;
  pictureClassName?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  fallbackWidth?: number;
  fallbackHeight?: number;
}

function lookupImageVariant(rawSrc: string): ImageVariantEntry | null {
  const clean = String(rawSrc || '').trim();
  if (!clean) return null;

  const candidates = [clean];
  try {
    candidates.push(decodeURIComponent(clean));
  } catch {
    // Ignore malformed URI components
  }

  for (const cand of candidates) {
    if (IMAGE_VARIANTS[cand]) return IMAGE_VARIANTS[cand];
    if (cand.startsWith('/public/src/assets/images/')) {
      const normalized = cand.replace(/^\/public/, '');
      if (IMAGE_VARIANTS[normalized]) return IMAGE_VARIANTS[normalized];
    }
    if (cand.startsWith('/public/images/')) {
      const normalized = cand.replace(/^\/public/, '');
      if (IMAGE_VARIANTS[normalized]) return IMAGE_VARIANTS[normalized];
    }
    if (cand.startsWith('/wallpapers/')) {
      const normalized = cand.replace(/^\/wallpapers\//, '/images/');
      if (IMAGE_VARIANTS[normalized]) return IMAGE_VARIANTS[normalized];
    }
  }

  return null;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  variant = 'thumb',
  pictureClassName = 'contents',
  loading = 'eager',
  decoding = 'async',
  fetchPriority,
  width,
  height,
  fallbackWidth = 640,
  fallbackHeight = 480,
  className = '',
  ...imgProps
}) => {
  const entry = lookupImageVariant(src);

  if (entry) {
    const tier = variant === 'hero' ? entry.hero : entry.thumb;
    const resolvedWidth = width ?? tier.w;
    const resolvedHeight = height ?? tier.h;

    return (
      <picture className={pictureClassName}>
        <source srcSet={tier.avif} type="image/avif" />
        <source srcSet={tier.webp} type="image/webp" />
        <img
          src={tier.jpg}
          alt={alt}
          width={resolvedWidth}
          height={resolvedHeight}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          className={className}
          {...imgProps}
        />
      </picture>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width ?? fallbackWidth}
      height={height ?? fallbackHeight}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      className={className}
      {...imgProps}
    />
  );
};
