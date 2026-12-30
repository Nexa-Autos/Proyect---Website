import type { Car } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { BODY_LABELS, TRANSMISSION_LABELS, carName, km, usd } from '../../lib/format.ts';
import { CarImage } from '../CarImage.tsx';
import { GoArrow } from '../GoArrow.tsx';
import { coverPhoto } from '../../lib/catalog.ts';

export function Inventory({ cars }: { cars: Car[] }) {
  const list = cars.slice(0, 6);
  const [selected, setSelected] = useState(0);
  const current = list[selected] ?? list[0];

  return (
    <section id="autos" className="sec">
      <div className="wrap section">
        <div className="section-head">
          <h2 className="h2">Autos disponibles</h2>
          <Link to="/autos" className="btn line">
            Ver todo el catálogo
          </Link>
        </div>
        {current ? (
          <div className="idx">
            <div className="rows">
              {list.map((car, index) => (
                <button
                  key={car.code}
                  type="button"
                  className="row"
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                  onMouseEnter={() => setSelected(index)}
                  onFocus={() => setSelected(index)}
                >
                  <span className="n">{carName(car)}</span>
                  <span className="m">
                    {car.year}, {km(car.km)}
                  </span>
                  <span className="pr">{usd(car.priceUsd)}</span>
                </button>
              ))}
            </div>
            <div className="peek">
              <div className="frame">
                <CarImage key={current.code} photo={coverPhoto(current)} className="peek-photo" sizes="(max-width: 800px) 100vw, 520px" />
              </div>
              <div className="peek-foot">
                <span>
                  {BODY_LABELS[current.bodyType]},{' '}
                  {TRANSMISSION_LABELS[current.transmission].toLowerCase()}, {km(current.km)}
                </span>
                <Link
                  to={`/autos/${current.slug}`}
                  className="go"
                  aria-label={`Ver ficha completa: ${carName(current)}, ${current.year}`}
                >
                  <GoArrow />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="lead">Pronto publicaremos nuevos autos.</p>
        )}
      </div>
    </section>
  );
}
