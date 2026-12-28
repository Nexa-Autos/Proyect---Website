import type { Photo } from '@nexa/shared';
import { asset } from '../env.ts';

/** Mientras un auto no tiene fotos. */
function NoPhoto({ className }: { className: string }) {
  return (
    <span className={`no-photo ${className}`}>
      <svg viewBox="0 90 800 290" aria-hidden="true">
        <path d="M90 300h60m140 0h220m140 0h60c20 0 30-12 30-30v-45c0-22-14-36-42-42l-92-18-70-55c-14-11-30-16-52-16H262c-24 0-40 8-54 26l-48 62-52 12c-22 6-32 18-32 40v36c0 20 8 30 30 30" />
        <circle cx="220" cy="300" r="62" />
        <circle cx="580" cy="300" r="62" />
      </svg>
      Fotos en camino
    </span>
  );
}

export function CarImage({
  photo,
  lazy = true,
  className,
  sizes = '100vw',
}: {
  photo: Photo | undefined;
  lazy?: boolean;
  className?: string | undefined;
  sizes?: string;
}) {
  if (!photo) return <NoPhoto className={className ?? ''} />;
  // Las fotos del inventario tienen una copia de 700 px junto a la grande.
  const real = /-1400\.webp$/.test(photo.url);
  const small = photo.url.replace(/-1400\.webp$/, '-700.webp');
  return (
    <img
      className={[className, real && 'real'].filter(Boolean).join(' ') || undefined}
      src={asset(photo.url)}
      srcSet={
        real
          ? `${asset(small)} ${Math.min(700, photo.width)}w, ${asset(photo.url)} ${photo.width}w`
          : undefined
      }
      sizes={real ? sizes : undefined}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      loading={lazy ? 'lazy' : 'eager'}
    />
  );
}
