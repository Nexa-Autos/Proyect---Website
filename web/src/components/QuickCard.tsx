import type { Car } from '@nexa/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { quickPhotos } from '../lib/catalog.ts';
import {
  FUEL_LABELS,
  km,
  seatRowsLabel,
  tractionDetail,
  transmissionDetail,
  usd,
} from '../lib/format.ts';
import { CarCard } from './CarCard.tsx';
import { CarImage } from './CarImage.tsx';

const DELAY = 250;
const EDGE = 12;

const hasMouse = (event: PointerEvent) =>
  event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Ventana flotante sobre la tarjeta. Es un extra para el mouse: no toma el foco ni se lee. */
function QuickView({ car, anchor }: { car: Car; anchor: DOMRect }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [shown, setShown] = useState(0);
  const photos = quickPhotos(car);

  // Centrada en la tarjeta, sin salir de la pantalla ni tapar la cabecera.
  useLayoutEffect(() => {
    const view = ref.current!;
    const screen = document.documentElement;
    const top = (document.querySelector('header.hd')?.getBoundingClientRect().bottom ?? 0) + 8;
    const width = Math.min(Math.max(anchor.width + 72, 380), screen.clientWidth - 2 * EDGE);
    view.style.width = `${width}px`;
    view.style.maxHeight = `${screen.clientHeight - top - 8}px`;
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
    const height = view.offsetHeight;
    view.style.left = `${clamp(anchor.left + (anchor.width - width) / 2, EDGE, screen.clientWidth - width - EDGE)}px`;
    view.style.top = `${clamp(anchor.top + (anchor.height - height) / 2, top, screen.clientHeight - height - 8)}px`;
  }, [anchor]);

  const scrub = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const part = Math.floor(((event.clientX - box.left) / box.width) * photos.length);
    setShown(Math.max(0, Math.min(part, photos.length - 1)));
  };

  const facts = [
    String(car.year),
    km(car.km),
    transmissionDetail(car),
    tractionDetail(car),
    FUEL_LABELS[car.fuel],
    car.seatRows && seatRowsLabel(car.seatRows),
  ].filter(Boolean);

  return (
    <Link ref={ref} to={`/autos/${car.slug}`} className="quick" tabIndex={-1} aria-hidden="true">
      <span className="quick-photo" onPointerMove={scrub}>
        {photos.length === 0 && <CarImage photo={undefined} />}
        {photos.map((photo, index) => (
          <span key={photo.url} hidden={index !== shown} data-cutout={photo === car.cutout || undefined}>
            <CarImage photo={photo} lazy={false} sizes="520px" />
          </span>
        ))}
        {photos.length > 1 && (
          <span className="quick-marks">
            {photos.map((photo, index) => (
              <i key={photo.url} data-on={index === shown || undefined} />
            ))}
          </span>
        )}
      </span>
      <span className="quick-body">
        <span className="quick-title">
          <strong>
            {car.brand} {car.model}
          </strong>
          <span className="price">{usd(car.priceUsd)}</span>
        </span>
        {car.version && <span className="note">{car.version}</span>}
        <span className="quick-facts">
          {facts.map((fact) => (
            <span key={String(fact)}>{fact}</span>
          ))}
        </span>
        {car.equipment.length > 0 && (
          <span className="note">{car.equipment.slice(0, 3).join(' · ')}</span>
        )}
      </span>
    </Link>
  );
}

/** Tarjeta del catálogo con vista rápida al dejar el mouse encima. */
export function QuickCard({ car }: { car: Car }) {
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  // Tras cerrar con Escape no vuelve a abrirse hasta salir de la tarjeta.
  const dismissed = useRef(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    setAnchor(null);
  }, []);

  const wait = (event: PointerEvent) => {
    // Un auto que solo tiene collages y no tiene recorte no abre la vista rápida.
    if (car.photos.length > 0 && quickPhotos(car).length === 0) return;
    if (anchor || timer.current || dismissed.current || !hasMouse(event)) return;
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      setAnchor(wrap.current!.getBoundingClientRect());
    }, DELAY);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!anchor) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      dismissed.current = true;
      close();
    };
    window.addEventListener('scroll', close, { passive: true, capture: true });
    window.addEventListener('resize', close);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, { capture: true });
      window.removeEventListener('resize', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchor, close]);

  return (
    <div
      className="card-wrap"
      ref={wrap}
      onPointerEnter={(event) => {
        // Si la ventana desapareció bajo el mouse, la salida no llega: se olvida al volver a entrar.
        dismissed.current = false;
        wait(event);
      }}
      onPointerMove={wait}
      onPointerLeave={close}
    >
      <CarCard car={car} />
      {anchor && <QuickView car={car} anchor={anchor} />}
    </div>
  );
}
