import { itemOfCode, type Car, type Photo } from '@nexa/shared';

export const PAGE_SIZE = 12;

export const ORDERS = [
  ['recientes', 'Más recientes'],
  ['precio-asc', 'Precio: menor a mayor'],
  ['precio-desc', 'Precio: mayor a menor'],
  ['km', 'Menor kilometraje'],
] as const;

/** Nombres de los filtros en la URL. */
export const FILTER_KEYS = [
  'tipo',
  'marca',
  'modelo',
  'precio_min',
  'precio_max',
  'anio_min',
  'anio_max',
  'km_max',
  'transmision',
  'combustible',
  'traccion',
  'filas',
] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];

const numberOf = (params: URLSearchParams, key: FilterKey): number | undefined => {
  const value = params.get(key);
  return value && /^\d+$/.test(value) ? Number(value) : undefined;
};

/** Las fotos sueltas primero: los collages quedan al final. */
export const collagesLast = (photos: Photo[]): Photo[] =>
  [...photos].sort((a, b) => Number(Boolean(a.collage)) - Number(Boolean(b.collage)));

/** La portada no es un collage si hay otra foto. */
export const coverPhoto = (car: Car): Photo | undefined => collagesLast(car.photos)[0];

/** Fotos de la vista rápida: sin collages; si solo hay collages, el auto sin fondo. */
export const quickPhotos = (car: Car): Photo[] => {
  const single = car.photos.filter((photo) => !photo.collage).slice(0, 4);
  if (single.length > 0) return single;
  return car.cutout ? [car.cutout] : [];
};

/** Los filtros se combinan con "Y". */
export function filterCars(cars: Car[], params: URLSearchParams): Car[] {
  const text = (key: FilterKey) => params.get(key) ?? '';
  const exact: [string, (car: Car) => string | undefined][] = [
    [text('tipo'), (car) => car.bodyType],
    [text('marca'), (car) => car.brand],
    [text('marca') && text('modelo'), (car) => car.model],
    [text('transmision'), (car) => car.transmission],
    [text('combustible'), (car) => car.fuel],
    [text('traccion'), (car) => car.drivetrain],
    [text('filas'), (car) => car.seatRows?.toString()],
  ];
  const range = (car: number, min?: number, max?: number) => {
    // Si el mínimo supera al máximo, se intercambian.
    const [low, high] = min !== undefined && max !== undefined && min > max ? [max, min] : [min, max];
    return (low === undefined || car >= low) && (high === undefined || car <= high);
  };
  return cars.filter(
    (car) =>
      exact.every(([wanted, read]) => !wanted || read(car) === wanted) &&
      range(car.priceUsd, numberOf(params, 'precio_min'), numberOf(params, 'precio_max')) &&
      range(car.year, numberOf(params, 'anio_min'), numberOf(params, 'anio_max')) &&
      range(car.km, undefined, numberOf(params, 'km_max')),
  );
}

/** "Más recientes" es el item mayor primero; también desempata los otros órdenes. */
export function sortCars(cars: Car[], order: string): Car[] {
  const recent = (a: Car, b: Car) => itemOfCode(b.code) - itemOfCode(a.code);
  const by: Record<string, (a: Car, b: Car) => number> = {
    'precio-asc': (a, b) => a.priceUsd - b.priceUsd,
    'precio-desc': (a, b) => b.priceUsd - a.priceUsd,
    km: (a, b) => a.km - b.km,
  };
  const main = by[order];
  return [...cars].sort((a, b) => (main ? main(a, b) : 0) || recent(a, b));
}

/** Hasta 3 disponibles: primero el mismo tipo y luego el precio más cercano. */
export function similarCars(cars: Car[], car: Car, limit = 3): Car[] {
  const distance = (other: Car) => Math.abs(other.priceUsd - car.priceUsd);
  const sameType = (other: Car) => Number(other.bodyType === car.bodyType);
  return cars
    .filter((other) => other.code !== car.code && other.status === 'available')
    .sort((a, b) => sameType(b) - sameType(a) || distance(a) - distance(b))
    .slice(0, limit);
}

/**
 * Autos del selector de la portada, en el orden pedido. El que no esté disponible o no tenga
 * recorte se cambia por el disponible más reciente que sí lo tenga. `cars` viene del más reciente.
 */
export const heroCars = (cars: Car[], codes: string[]): Car[] => {
  const ready = cars.filter((car) => car.status === 'available' && car.cutout);
  const chosen = codes.map((code) => ready.find((car) => car.code === code));
  const spare = ready.filter((car) => !chosen.includes(car));
  return chosen.map((car) => car ?? spare.shift()).filter((car) => car !== undefined);
};
