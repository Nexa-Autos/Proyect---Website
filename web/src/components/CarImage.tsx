import type { Photo } from '@nexa/shared';
import { asset } from '../env.ts';

export function CarImage({
  photo,
  lazy = true,
  className,
}: {
  photo: Photo | undefined;
  lazy?: boolean;
  className?: string;
}) {
  if (!photo) return <span className={`no-photo ${className ?? ''}`}>Foto por agregar</span>;
  return (
    <img
      className={className}
      src={asset(photo.url)}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      loading={lazy ? 'lazy' : 'eager'}
    />
  );
}
