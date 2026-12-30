import type { Car } from '@nexa/shared';
import { Link } from 'react-router';
import { coverPhoto } from '../lib/catalog.ts';
import { TRANSMISSION_LABELS, carName, km, usd } from '../lib/format.ts';
import { CarImage } from './CarImage.tsx';
import { GoArrow } from './GoArrow.tsx';

export function CarCard({ car, level: Heading = 'h2' }: { car: Car; level?: 'h2' | 'h3' }) {
  const reserved = car.status === 'reserved';
  return (
    <Link
      to={`/autos/${car.slug}`}
      className="car-shot"
      aria-label={`Ver ficha completa: ${carName(car)}, ${car.year}, ${usd(car.priceUsd)}${reserved ? ', reservado' : ''}`}
    >
      {/* La foto se recorta a 1:1: hace falta una copia más ancha que la tarjeta. */}
      <CarImage photo={coverPhoto(car)} sizes="(max-width: 620px) 130vw, 600px" />
      {reserved && <span className="tag">Reservado</span>}
      <span className="shot-info">
        <span className="shot-price">{usd(car.priceUsd)}</span>
        <Heading className="shot-name">{carName(car)}</Heading>
        <span className="shot-meta">
          {car.year}, {km(car.km)}, {TRANSMISSION_LABELS[car.transmission].toLowerCase()}
        </span>
      </span>
      <span className="go">
        <GoArrow />
      </span>
    </Link>
  );
}
