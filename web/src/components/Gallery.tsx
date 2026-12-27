import type { Photo } from '@nexa/shared';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { CarImage } from './CarImage.tsx';
import { NextIcon, PrevIcon } from './icons.tsx';

/** Galería con flechas, teclado y deslizamiento. */
export function Gallery({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const count = photos.length;
  const tall = photos.some((photo) => photo.height > photo.width);
  const go = (step: number) => setIndex((value) => (value + step + count) % count);

  const onKey = (event: KeyboardEvent) => {
    if (count < 2) return;
    if (event.key === 'ArrowLeft') go(-1);
    if (event.key === 'ArrowRight') go(1);
  };
  const onUp = (event: PointerEvent) => {
    const from = start.current;
    start.current = null;
    if (from === null || count < 2) return;
    const distance = event.clientX - from;
    if (Math.abs(distance) > 40) go(distance > 0 ? -1 : 1);
  };

  return (
    <div role="group" aria-label="Fotos del auto" onKeyDown={onKey}>
      <div
        className={tall ? 'gallery-main tall' : 'gallery-main'}
        tabIndex={0}
        onPointerDown={(event) => (start.current = event.clientX)}
        onPointerUp={onUp}
      >
        <CarImage photo={photos[index]} lazy={false} sizes="(max-width: 900px) 100vw, 760px" />
        {count > 1 && (
          <>
            <button type="button" className="round prev" onClick={() => go(-1)} aria-label="Foto anterior">
              <PrevIcon />
            </button>
            <button type="button" className="round next" onClick={() => go(1)} aria-label="Foto siguiente">
              <NextIcon />
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="thumbs">
          {photos.map((photo, position) => (
            <button
              key={photo.url}
              type="button"
              aria-pressed={position === index}
              aria-label={`Ver foto ${position + 1} de ${count}`}
              onClick={() => setIndex(position)}
            >
              <CarImage photo={photo} sizes="120px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
