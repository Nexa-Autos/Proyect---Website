import type { Car } from '@nexa/shared';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { asset } from '../../env.ts';
import { carName, km, usd } from '../../lib/format.ts';

/** Tubos de luz de la sala: ancho, inicio y fin de cada uno. */
const TUBES = [
  '250,128 940,-10 940,-1 250,131',
  '360,196 940,104 940,117 360,200',
  '500,258 940,214 940,231 500,262',
];

/** Primero carga el auto visible; los demás recortes, después. */
function Stage({ car, others }: { car: Car; others: Car[] }) {
  const [ready, setReady] = useState(false);
  const cutout = car.cutout!;

  useEffect(() => {
    if (!ready) return;
    for (const other of others) new Image().src = asset(other.cutout!.url);
  }, [ready, others]);

  return (
    <div className="pv-stage">
      <Link
        key={car.code}
        to={`/autos/${car.slug}`}
        className="pv-rig"
        aria-label={`Ver ficha completa: ${carName(car)}, ${car.year}`}
      >
        <span className="pv-shadow" aria-hidden="true" />
        <img className="pv-mirror" src={asset(cutout.url)} alt="" aria-hidden="true" />
        <img
          className="pv-car"
          src={asset(cutout.url)}
          alt={cutout.alt}
          width={cutout.width}
          height={cutout.height}
          fetchPriority="high"
          onLoad={() => setReady(true)}
        />
      </Link>
    </div>
  );
}

export function Hero({ cars }: { cars: Car[] }) {
  const [selected, setSelected] = useState(0);
  const current = cars[selected] ?? cars[0];
  const hero = useRef<HTMLElement>(null);

  // En el celular la barra fija taparía el selector: aparece al dejar atrás la portada.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => document.documentElement.toggleAttribute('data-portada', entry!.intersectionRatio > 0.6),
      { threshold: [0, 0.6, 1] },
    );
    observer.observe(hero.current!);
    return () => {
      observer.disconnect();
      document.documentElement.removeAttribute('data-portada');
    };
  }, []);

  return (
    <section className="pv-hero" ref={hero}>
      <svg className="pv-lights" viewBox="0 0 920 400" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
        <defs>
          <filter id="pv-glow" x="-30%" y="-200%" width="160%" height="500%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        {TUBES.map((points) => (
          <g key={points} className="pv-tube">
            <polygon points={points} fill="#bcd8ff" opacity=".55" filter="url(#pv-glow)" />
            <polygon points={points} fill="#f4f8ff" />
          </g>
        ))}
      </svg>
      <div className="pv-copy">
        <h1>Tu próximo auto te está esperando.</h1>
        <p>Seminuevos de gama media alta en Perú. Elige el tuyo, o déjanos vender el que ya tienes.</p>
        <div className="pv-actions">
          <Link to="/autos" className="pv-btn white">
            Ver autos
          </Link>
          <Link to="/vender" className="pv-btn glass">
            Vender mi auto
          </Link>
        </div>
      </div>
      {current && <Stage car={current} others={cars} />}
      {cars.length > 1 && (
        <div className="pv-picks" role="group" aria-label="Auto en portada">
          {cars.map((car) => (
            <button
              key={car.code}
              type="button"
              className="pv-pick"
              aria-pressed={car === current}
              onClick={() => setSelected(cars.indexOf(car))}
            >
              <strong>
                {car.brand} {car.model}
              </strong>
              <span>
                {car.year}, {km(car.km)}
              </span>
              <span className="price">{usd(car.priceUsd)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
