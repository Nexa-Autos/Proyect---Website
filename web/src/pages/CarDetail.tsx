import type { Car } from '@nexa/shared';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CarCard } from '../components/CarCard.tsx';
import { Gallery } from '../components/Gallery.tsx';
import { InquiryForm } from '../components/InquiryForm.tsx';
import { Reports } from '../components/Reports.tsx';
import { SellBand } from '../components/SellBand.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { WhatsAppButton } from '../components/WhatsAppButton.tsx';
import { IS_TEST } from '../env.ts';
import { similarCars } from '../lib/catalog.ts';
import {
  BODY_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  carName,
  km,
  seatRowsLabel,
  usd,
  tractionDetail,
  transmissionDetail,
} from '../lib/format.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';
import { siteConfig } from '../site.config.ts';
import { NotFound } from './NotFound.tsx';

const STATUS_LABELS = { available: 'Disponible', reserved: 'Reservado', sold: 'Vendido' } as const;

/** Un dato vacío no se muestra. */
const specs = (car: Car): [string, string | number | undefined][] => [
  ['Año modelo', car.year],
  ['Año de fabricación', car.yearBuilt],
  ['Kilometraje', km(car.km)],
  ['Motor', car.engine],
  ['Potencia', car.powerHp && `${car.powerHp} HP`],
  ['Transmisión', transmissionDetail(car)],
  ['Tracción', tractionDetail(car)],
  ['Combustible', FUEL_LABELS[car.fuel]],
  ['Carrocería', BODY_LABELS[car.bodyType]],
  ['Filas de asientos', car.seatRows && seatRowsLabel(car.seatRows)],
  ['Color exterior', car.colorExterior],
  ['Color interior', car.colorInterior],
  ['Ubicación', car.city],
  ['Código', car.code],
];

function CheckList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="checks">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function Contact({ car }: { car: Car }) {
  const label = `${carName(car)} ${car.year}, código ${car.code}`;
  const link = `${window.location.origin}${window.location.pathname}`;
  const reserved = car.status === 'reserved';

  return (
    <aside className="aside" id="consulta" aria-label="Contacto">
      <span className="note">Precio</span>
      <span className="detail-price">{usd(car.priceUsd)}</span>
      {car.status === 'sold' ? (
        <>
          <h2>Este auto ya se vendió</h2>
          <p>Mira los autos similares que tenemos disponibles.</p>
          <Link to="/autos" className="btn primary">
            Ver autos disponibles
          </Link>
        </>
      ) : (
        <>
          <h2>{reserved ? 'Avísame si se libera' : 'Me interesa este auto'}</h2>
          <WhatsAppButton message={`Hola, me interesa el ${label}. ${link}`} className="btn primary">
            Consultar por WhatsApp
          </WhatsAppButton>
          {!reserved && (
            <Link to={`/cita?motivo=compra&auto=${car.code}`} className="btn line">
              Agendar cita
            </Link>
          )}
          <InquiryForm
            key={car.code}
            kind={reserved ? 'notify_available' : 'interested'}
            carCode={car.code}
            button={reserved ? 'Avísame si se libera' : 'Dejar mis datos'}
            message={
              reserved
                ? `Avísenme si se libera el ${label}. ${link}`
                : `Me interesa el ${label}. ${link}`
            }
          />
          {siteConfig.tradeInEnabled && (
            <p>
              ¿Tienes un auto para entregar como parte de pago?{' '}
              <Link to="/vender">Pide su tasación</Link>.
            </p>
          )}
        </>
      )}
    </aside>
  );
}

export function CarDetail() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { data: content, failed } = useData(async () => {
    const [car, cars] = await Promise.all([data.getCar(slug), data.getCars()]);
    return { car, cars };
  }, slug);
  const car = content?.car;
  usePageTitle(car ? `${carName(car)} ${car.year}` : 'Ficha del auto');

  // El código manda: si el resto del enlace no coincide, se corrige la dirección.
  useEffect(() => {
    if (car && car.slug !== slug) void navigate(`/autos/${car.slug}`, { replace: true });
  }, [car, slug, navigate]);

  if (failed) return <LoadError />;
  if (!content) return <Loading />;
  if (!car) return <NotFound />;
  const similar = similarCars(content.cars, car);

  return (
    <>
      <div className="wrap detail">
        <Link to="/autos" className="link">
          Volver al catálogo
        </Link>
        <p className="eyebrow">
          {BODY_LABELS[car.bodyType]}, {STATUS_LABELS[car.status]}
        </p>
        <h1 className="h2 h2sm">{carName(car)}</h1>
        <p className="muted">
          {[car.year, km(car.km), TRANSMISSION_LABELS[car.transmission], car.city]
            .filter(Boolean)
            .join(', ')}
        </p>
        {IS_TEST && car.sample && <p className="note">Auto, datos e imágenes de ejemplo.</p>}
        <Reports car={car} />
        <div className="gv">
          <div>
            <Gallery key={car.code} photos={car.photos} />
            <section>
              <h2>Ficha técnica</h2>
              <dl className="specs">
                {specs(car)
                  .filter(([, value]) => value)
                  .map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
              </dl>
            </section>
            {car.description && (
              <section>
                <h2>Sobre este auto</h2>
                <p className="lead">{car.description}</p>
              </section>
            )}
            <CheckList title="Historial y documentos" items={car.history} />
            <CheckList title="Equipamiento" items={car.equipment} />
          </div>
          <Contact car={car} />
        </div>
        {similar.length > 0 && (
          <section className="similar">
            <h2 className="h2 h2sm">Autos similares</h2>
            <div className="g3">
              {similar.map((other) => (
                <CarCard key={other.code} car={other} level="h3" />
              ))}
            </div>
          </section>
        )}
      </div>
      <SellBand />
      {car.status !== 'sold' && (
        <div className="mob bottom-bar">
          <span className="bar-price">{usd(car.priceUsd)}</span>
          <a href="#consulta" className="btn primary">
            Consultar
          </a>
          {car.status === 'available' && (
            <Link to={`/cita?motivo=compra&auto=${car.code}`} className="btn line">
              Cita
            </Link>
          )}
        </div>
      )}
    </>
  );
}
