import type { Car } from '@nexa/shared';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Dialog } from '../components/Dialog.tsx';
import { SelectField, TextField, type Option } from '../components/form/Fields.tsx';
import { CloseIcon } from '../components/icons.tsx';
import { QuickCard } from '../components/QuickCard.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import {
  FILTER_KEYS,
  ORDERS,
  PAGE_SIZE,
  filterCars,
  sortCars,
  type FilterKey,
} from '../lib/catalog.ts';
import {
  BODY_LABELS,
  DRIVETRAIN_LABELS,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  km,
  seatRowsLabel,
} from '../lib/format.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';

const load = () => data.getCars();

const unique = <T,>(values: (T | undefined)[]): T[] =>
  [...new Set(values.filter((value): value is T => value !== undefined))].sort();

const options = (all: string, values: (string | number)[], labels?: Record<string, string>) => [
  ['', all] as Option,
  ...values.map((value) => [String(value), labels?.[value] ?? String(value)] as Option),
];

/** Campo numérico que se aplica al salir o con Enter, no en cada tecla. */
function RangeInput({
  name,
  label,
  placeholder,
  value,
  onCommit,
}: {
  name: string;
  label: string;
  placeholder: string;
  value: string;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [applied, setApplied] = useState(value);
  if (applied !== value) {
    setApplied(value);
    setDraft(value);
  }
  return (
    <TextField
      name={name}
      label={label}
      placeholder={placeholder}
      inputMode="numeric"
      value={draft}
      onChange={(text) => setDraft(text.replace(/\D/g, ''))}
      onBlur={() => draft !== value && onCommit(draft)}
      onKeyDown={(event) => event.key === 'Enter' && draft !== value && onCommit(draft)}
    />
  );
}

function Filters({
  cars,
  params,
  change,
  clear,
  prefix = '',
}: {
  /** Distingue los campos del panel móvil de los de escritorio. */
  prefix?: string;
  cars: Car[];
  params: URLSearchParams;
  change: (key: FilterKey, value: string) => void;
  clear: () => void;
}) {
  const value = (key: FilterKey) => params.get(key) ?? '';
  const brand = value('marca');
  const models = unique(cars.filter((car) => car.brand === brand).map((car) => car.model));
  const maxKm = Math.ceil(Math.max(0, ...cars.map((car) => car.km)) / 10000);
  const kmSteps = Array.from({ length: maxKm }, (_, index) => (index + 1) * 10000);
  const rows = unique(cars.map((car) => car.seatRows));
  const select = (key: FilterKey, label: string, list: Option[], disabled = false) => (
    <SelectField
      name={prefix + key}
      label={label}
      value={value(key)}
      options={list}
      onChange={(next) => change(key, next)}
      disabled={disabled}
    />
  );
  const range = (key: FilterKey, label: string, placeholder: string) => (
    <RangeInput
      name={prefix + key}
      label={label}
      placeholder={placeholder}
      value={value(key)}
      onCommit={(next) => change(key, next)}
    />
  );
  return (
    <div className="filters">
      <h2>Filtrar</h2>
      {select(
        'tipo',
        'Tipo',
        options('Todos los tipos', unique(cars.map((car) => car.bodyType)), BODY_LABELS),
      )}
      {select('marca', 'Marca', options('Todas las marcas', unique(cars.map((car) => car.brand))))}
      {select('modelo', 'Modelo', options('Todos los modelos', models), !brand)}
      <div className="pair">
        {range('precio_min', 'US$ mín.', 'Desde')}
        {range('precio_max', 'US$ máx.', 'Hasta')}
      </div>
      <div className="pair">
        {range('anio_min', 'Año mín.', 'Desde')}
        {range('anio_max', 'Año máx.', 'Hasta')}
      </div>
      {select('km_max', 'Kilometraje máximo', [
        ['', 'Cualquiera'],
        ...kmSteps.map((step) => [String(step), km(step)] as Option),
      ])}
      {select(
        'transmision',
        'Transmisión',
        options('Todas', unique(cars.map((car) => car.transmission)), TRANSMISSION_LABELS),
      )}
      {select(
        'combustible',
        'Combustible',
        options('Todos', unique(cars.map((car) => car.fuel)), FUEL_LABELS),
      )}
      {select(
        'traccion',
        'Tracción',
        options('Todas', unique(cars.map((car) => car.drivetrain)), DRIVETRAIN_LABELS),
      )}
      {rows.length > 0 &&
        select('filas', 'Filas de asientos', [
          ['', 'Todas'],
          ...rows.map((count) => [String(count), seatRowsLabel(count)] as Option),
        ])}
      <button type="button" className="btn line" onClick={clear}>
        Limpiar filtros
      </button>
    </div>
  );
}

export function Catalog() {
  usePageTitle('Autos en venta');
  const { data: cars, failed } = useData(load);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  // El panel es solo del celular: si la pantalla se ensancha, se cierra.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const onChange = () => desktop.matches && setOpen(false);
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);
  const order = params.get('orden') ?? 'recientes';
  const pages = Math.max(1, Number(params.get('pag')) || 1);

  const change = (key: FilterKey | 'orden', value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'marca') next.delete('modelo');
    // Si el mínimo supera al máximo, se intercambian.
    for (const [low, high] of [
      ['precio_min', 'precio_max'],
      ['anio_min', 'anio_max'],
    ] as const) {
      const min = next.get(low);
      const max = next.get(high);
      if (min && max && Number(min) > Number(max)) {
        next.set(low, max);
        next.set(high, min);
      }
    }
    next.delete('pag');
    setParams(next, { preventScrollReset: true });
  };
  const clear = () => setParams(order === 'recientes' ? {} : { orden: order });
  const more = () => {
    const next = new URLSearchParams(params);
    next.set('pag', String(pages + 1));
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const matches = cars ? sortCars(filterCars(cars, params), order) : [];
  const shown = matches.slice(0, pages * PAGE_SIZE);
  const active = FILTER_KEYS.filter((key) => params.get(key)).length;

  return (
    <>
      <section className="weave head">
        <div className="wrap stack">
          <p className="eyebrow">Autos en venta</p>
          <h1 className="h2 h1sm">Seminuevos disponibles</h1>
          <p className="lead">Selección de gama media alta y premium. Precios en dólares.</p>
        </div>
      </section>
      {failed && <LoadError />}
      {!cars && !failed && <Loading />}
      {cars && (
        <div className="wrap cat">
          <aside className="desk" aria-label="Filtros">
            <Filters cars={cars} params={params} change={change} clear={clear} />
          </aside>
          <div>
            <div className="mob filter-bar">
              <button
                type="button"
                className="btn line filter-toggle"
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
              >
                {`Filtrar${active ? ` (${active})` : ''}`}
              </button>
            </div>
            {open && (
              <Dialog label="Filtros" className="sheet" onClose={() => setOpen(false)}>
                <div className="modal-head">
                  <h2>Filtrar</h2>
                  <button type="button" className="modal-close" onClick={() => setOpen(false)} aria-label="Cerrar">
                    <CloseIcon />
                  </button>
                </div>
                <div className="sheet-body">
                  <Filters cars={cars} params={params} change={change} clear={clear} prefix="m-" />
                </div>
                <button type="button" className="btn primary" onClick={() => setOpen(false)}>
                  {matches.length === 1 ? 'Ver 1 auto' : `Ver ${matches.length} autos`}
                </button>
              </Dialog>
            )}
            <div className="toolbar">
              <span aria-live="polite">
                {matches.length === 1 ? '1 auto' : `${matches.length} autos`}
              </span>
              <SelectField
                name="orden"
                label="Ordenar"
                value={order}
                options={ORDERS}
                onChange={(value) => change('orden', value)}
              />
            </div>
            {shown.length > 0 ? (
              <div className="cars">
                {shown.map((car) => (
                  <QuickCard key={car.code} car={car} />
                ))}
              </div>
            ) : (
              <div className="center">
                <p className="lead">No hay autos con esos filtros.</p>
                <div className="actions">
                  <button type="button" className="btn primary" onClick={clear}>
                    Limpiar filtros
                  </button>
                  <Link to="/cita?motivo=asesoria" className="btn line">
                    Pedir que lo busquemos
                  </Link>
                </div>
              </div>
            )}
            {shown.length < matches.length && (
              <div className="center">
                <button type="button" className="btn line" onClick={more}>
                  Ver más autos
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
