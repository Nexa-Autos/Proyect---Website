import { BODY_TYPES, type BodyType, type Car } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { BODY_LABELS } from '../../lib/format.ts';
import { CarCard } from '../CarCard.tsx';

/** `total` es lo que se ve en /autos, con los reservados. */
export function Stock({ cars, total }: { cars: Car[]; total: number }) {
  const [type, setType] = useState<BodyType | 'all'>('all');
  // Un tipo sin autos no se muestra.
  const types: (BodyType | 'all')[] = [
    'all',
    ...BODY_TYPES.filter((value) => cars.some((car) => car.bodyType === value)),
  ];
  const shown = cars.filter((car) => type === 'all' || car.bodyType === type).slice(0, 6);

  return (
    <section id="autos" className="pv-band">
      <div className="pv-wrap">
        <div className="pv-head">
          <h2>Autos disponibles</h2>
          {cars.length > 0 && (
            <div className="pv-tabs" role="group" aria-label="Tipo de auto">
              {types.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="pv-tab"
                  aria-pressed={type === value}
                  onClick={() => setType(value)}
                >
                  {value === 'all' ? 'Todos' : BODY_LABELS[value]}
                </button>
              ))}
            </div>
          )}
        </div>
        {shown.length > 0 ? (
          <div className="pv-grid">
            {shown.map((car) => (
              <CarCard key={car.code} car={car} level="h3" />
            ))}
          </div>
        ) : (
          <p>Pronto publicaremos nuevos autos.</p>
        )}
        {total > 0 && (
          <div className="pv-more">
            <Link to="/autos" className="pv-btn navy">
              {total === 1 ? 'Ver el auto' : `Ver los ${total} autos`}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
