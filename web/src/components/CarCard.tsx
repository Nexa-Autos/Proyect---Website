import type { Car } from '@nexa/shared';
import { Link } from 'react-router';
import { coverPhoto } from '../lib/catalog.ts';
import { BODY_LABELS, TRANSMISSION_LABELS, carName, km, usd } from '../lib/format.ts';
import { CarImage } from './CarImage.tsx';

export function CarCard({ car, level: Heading = 'h2' }: { car: Car; level?: 'h2' | 'h3' }) {
  return (
    <Link to={`/autos/${car.slug}`} className="card">
      <span className="ph">
        <CarImage photo={coverPhoto(car)} sizes="(max-width: 700px) 100vw, 420px" />
      </span>
      <span className="card-body">
        <span className="eyebrow">{BODY_LABELS[car.bodyType]}</span>
        {car.status === 'reserved' && <span className="tag">Reservado</span>}
        <Heading>{carName(car)}</Heading>
        <span className="note">
          {car.year}, {km(car.km)}, {TRANSMISSION_LABELS[car.transmission]}
        </span>
        <span className="card-foot">
          <span className="price">{usd(car.priceUsd)}</span>
          <span className="link">Ver ficha</span>
        </span>
      </span>
    </Link>
  );
}
