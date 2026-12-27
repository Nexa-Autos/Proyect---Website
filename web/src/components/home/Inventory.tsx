import type { Car } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { IS_TEST } from '../../env.ts';
import { BODY_LABELS, TRANSMISSION_LABELS, carName, km, usd } from '../../lib/format.ts';
import { CarImage } from '../CarImage.tsx';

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
                <CarImage key={current.code} photo={current.photos[0]} className="peek-photo" />
              </div>
              <div className="peek-foot">
                <span>
                  {BODY_LABELS[current.bodyType]},{' '}
                  {TRANSMISSION_LABELS[current.transmission].toLowerCase()}, {km(current.km)}
                </span>
                <Link to={`/autos/${current.slug}`} className="btn primary">
                  Ver ficha
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="lead">Pronto publicaremos nuevos autos.</p>
        )}
        {IS_TEST && <p className="note">Autos, precios y kilometrajes de ejemplo.</p>}
      </div>
    </section>
  );
}
