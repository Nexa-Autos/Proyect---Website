import { BODY_TYPES, type BodyType, type Car, type Service, type Term } from '@nexa/shared';
import { useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { copy } from '../../content.copy.ts';
import { asset } from '../../env.ts';
import { coverPhoto } from '../../lib/catalog.ts';
import { gsap, useGSAP } from '../../lib/gsap.ts';
import { BODY_LABELS, carName, km as formatKm, number, usd } from '../../lib/format.ts';
import { reducedMotion } from '../../lib/motion.ts';
import { TERM_LABELS, sellPath } from '../../lib/params.ts';
import { CarImage } from '../CarImage.tsx';
import { GoArrow } from '../GoArrow.tsx';
import { NextIcon, PrevIcon } from '../icons.tsx';
import { Odometer } from '../Odometer.tsx';

const TERMS: Term[] = ['no_rush', 'month', 'asap'];
const BUDGET_STEP = 5000;

export interface SellChoice {
  km: number;
  term: Term;
  service: Service;
}

interface Props {
  cars: Car[] | undefined;
  choice: SellChoice;
  onKm: (km: number) => void;
  onTerm: (term: Term) => void;
  onService: (service: Service) => void;
}

const progress = (value: number, min: number, max: number) =>
  ({ '--p': `${max > min ? ((value - min) / (max - min)) * 100 : 100}%` }) as React.CSSProperties;

function Buy({ cars }: { cars: Car[] }) {
  const prices = cars.map((car) => car.priceUsd);
  const min = prices.length ? Math.floor(Math.min(...prices) / BUDGET_STEP) * BUDGET_STEP : 0;
  const max = prices.length ? Math.ceil(Math.max(...prices) / BUDGET_STEP) * BUDGET_STEP : 0;
  const [type, setType] = useState<BodyType | 'all'>('all');
  const [budget, setBudget] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  // Solo los tipos que hay en el catálogo.
  const types: (BodyType | 'all')[] = [
    'all',
    ...BODY_TYPES.filter((value) => cars.some((car) => car.bodyType === value)),
  ];

  const limit = budget ?? max;
  const matches = cars.filter(
    (car) => (type === 'all' || car.bodyType === type) && car.priceUsd <= limit,
  );
  const count = matches.length;
  const position = count ? ((index % count) + count) % count : 0;
  const current = matches[position];

  useGSAP(
    () => {
      if (!current || reducedMotion()) return;
      gsap.from('.shot', { xPercent: 6, autoAlpha: 0, duration: 0.55, ease: 'power3.out' });
    },
    { dependencies: [current?.code], scope: stage },
  );

  if (cars.length === 0)
    return (
      <div className="stage-empty">
        <h1 className="h1">Pronto publicaremos nuevos autos.</h1>
        <p className="lead">Dinos qué buscas y lo ubicamos.</p>
        <Link to="/cita?motivo=asesoria" className="btn light">
          Pedir que lo busquemos
        </Link>
      </div>
    );

  return (
    <>
      <div className="headrow">
        <h1 className="h1">Tu próximo auto te está esperando.</h1>
        <div className="finder">
          <div className="chips" role="group" aria-label="Tipo de auto">
            {types.map((value) => (
              <button
                key={value}
                type="button"
                className="chip"
                aria-pressed={type === value}
                onClick={() => {
                  setType(value);
                  setIndex(0);
                }}
              >
                {value === 'all' ? 'Todos' : BODY_LABELS[value]}
              </button>
            ))}
          </div>
          <label className="budget">
            <span>
              <span>
                Presupuesto hasta <strong>{usd(limit)}</strong>
              </span>
              <span aria-live="polite">{count === 1 ? '1 auto' : `${count} autos`}</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={1000}
              value={limit}
              style={progress(limit, min, max)}
              aria-valuetext={usd(limit)}
              onChange={(event) => {
                setBudget(Number(event.target.value));
                setIndex(0);
              }}
            />
          </label>
        </div>
      </div>

      {current ? (
        <>
          <div className="stagebox" ref={stage}>
            <div className="shot" key={current.code}>
              {current.cutout ? (
                <span className="cutout">
                  <img
                    src={asset(current.cutout.url)}
                    alt={current.cutout.alt}
                    width={current.cutout.width}
                    height={current.cutout.height}
                  />
                </span>
              ) : (
                <CarImage photo={coverPhoto(current)} lazy={false} className="stage-photo" sizes="(max-width: 800px) 100vw, 760px" />
              )}
            </div>
            {count > 1 && (
              <>
                <button
                  type="button"
                  className="round prev"
                  onClick={() => setIndex(position - 1)}
                  aria-label="Auto anterior"
                >
                  <PrevIcon />
                </button>
                <button
                  type="button"
                  className="round next"
                  onClick={() => setIndex(position + 1)}
                  aria-label="Auto siguiente"
                >
                  <NextIcon />
                </button>
              </>
            )}
          </div>
          <div className="specbar">
            <div className="spec full">
              <span>
                {BODY_LABELS[current.bodyType]}
                {count > 1 && `, ${position + 1} de ${count}`}
              </span>
              <strong>{carName(current)}</strong>
            </div>
            <div className="spec">
              <span>Año</span>
              <strong>{current.year}</strong>
            </div>
            <div className="spec">
              <span>Kilometraje</span>
              <strong>{number(current.km)}</strong>
            </div>
            <div className="spec">
              <span>Precio en dólares</span>
              <strong className="big">
                <Odometer
                  value={current.priceUsd}
                  length={String(max).length}
                  label={usd(current.priceUsd)}
                />
              </strong>
            </div>
            <Link
              to={`/autos/${current.slug}`}
              className="go full"
              aria-label={`Ver ficha completa: ${carName(current)}, ${current.year}`}
            >
              <GoArrow />
            </Link>
          </div>
        </>
      ) : (
        <div className="stage-empty">
          <p className="lead">Ningún auto entra en ese filtro. Dinos qué buscas y lo ubicamos.</p>
          <Link to="/cita?motivo=asesoria" className="btn light">
            Pedir que lo busquemos
          </Link>
        </div>
      )}
    </>
  );
}

function Sell({ choice, onKm, onTerm, onService }: Omit<Props, 'cars'>) {
  const service = choice.service === 'brokerage' ? copy.brokerage : copy.quickSale;
  const other: Service = choice.service === 'brokerage' ? 'quick_sale' : 'brokerage';
  return (
    <div className="sellgrid">
      <div className="sell-controls">
        <h1 className="h1">Véndelo sin atender a los interesados.</h1>
        <p className="lead on-dark">Dinos cuánto ha recorrido y cuándo quieres venderlo.</p>
        <div className="km">
          <Odometer value={choice.km} length={6} label={formatKm(choice.km)} />
          <span className="unit">km</span>
        </div>
        <input
          type="range"
          aria-label="Kilometraje de tu auto"
          aria-valuetext={formatKm(choice.km)}
          min={0}
          max={200000}
          step={1000}
          value={choice.km}
          style={progress(choice.km, 0, 200000)}
          onChange={(event) => onKm(Number(event.target.value))}
        />
        <div className="chips" role="group" aria-label="¿Cuándo quieres venderlo?">
          {TERMS.map((term) => (
            <button
              key={term}
              type="button"
              className="chip"
              aria-pressed={choice.term === term}
              onClick={() => onTerm(term)}
            >
              {TERM_LABELS[term]}
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <div className="rec" key={choice.service}>
          <span className="muted small">Te conviene</span>
          <h2 className="h2">{service.name}</h2>
          <p>{service.summary}</p>
          <Link to={sellPath(choice.service, choice.km, choice.term)} className="btn primary">
            Pedir tasación
          </Link>
          <button type="button" className="textlink" onClick={() => onService(other)}>
            Prefiero {other === 'brokerage' ? 'intermediación' : 'venta rápida'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Showroom({ cars, ...sell }: Props) {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  // La luz de la sala sigue al cursor.
  const light = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || reducedMotion()) return;
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    element.style.setProperty('--mx', `${((event.clientX - box.left) / box.width) * 100}%`);
    element.style.setProperty('--my', `${((event.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <section className="stage" onPointerMove={light}>
      <div className="lamp" aria-hidden="true" />
      <div className="wrap showroom">
        <div className="seg" role="group" aria-label="¿Qué quieres hacer?">
          <i
            aria-hidden="true"
            style={{ transform: mode === 'buy' ? 'translateX(0)' : 'translateX(calc(100% + 4px))' }}
          />
          <button type="button" aria-pressed={mode === 'buy'} onClick={() => setMode('buy')}>
            Quiero comprar
          </button>
          <button type="button" aria-pressed={mode === 'sell'} onClick={() => setMode('sell')}>
            Quiero vender
          </button>
        </div>
        {mode === 'sell' ? (
          <Sell {...sell} />
        ) : cars ? (
          <Buy cars={cars} />
        ) : (
          <div className="stage-empty" role="status">
            Cargando autos…
          </div>
        )}
      </div>
    </section>
  );
}
