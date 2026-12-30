import { carSchema, carSlug } from '@nexa/shared';
import { describe, expect, it } from 'vitest';
import carsJson from '../content/cars.json';
import reviewedPhotos from '../scripts/inventory/photos.json';
import { collagesLast, coverPhoto, filterCars, heroCars, quickPhotos, similarCars, sortCars } from '../src/lib/catalog.ts';
import { sellPath } from '../src/lib/params.ts';
import { cars } from './fixtures.ts';

const filter = (query: string) => filterCars(cars, new URLSearchParams(query));

describe('catálogo', () => {
  it('combina filtros con Y', () => {
    const result = filter('tipo=suv&marca=BMW');
    expect(result.map((car) => car.model)).toEqual(['X5']);
  });

  it('filtra por filas de asientos con coincidencia exacta', () => {
    const rows = cars.map((car, index) => ({ ...car, seatRows: index < 2 ? 3 : 2 }));
    expect(filterCars(rows, new URLSearchParams('filas=3'))).toHaveLength(2);
    expect(filterCars(cars, new URLSearchParams('filas=3'))).toHaveLength(0);
  });

  it('intercambia mínimo y máximo', () => {
    expect(filter('precio_min=40000&precio_max=30000')).toEqual(
      filter('precio_min=30000&precio_max=40000'),
    );
  });

  it('ignora el modelo sin marca', () => {
    expect(filter('modelo=X5')).toHaveLength(cars.length);
  });

  it('"Más recientes" pone el item mayor primero', () => {
    const shuffled = [cars[5]!, cars[0]!, cars[2]!];
    expect(sortCars(shuffled, 'recientes').map((car) => car.code)).toEqual(['NA1004', 'NA1002', 'NA999']);
  });

  it('ordena por precio', () => {
    const prices = sortCars(cars, 'precio-asc').map((car) => car.priceUsd);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('propone similares disponibles, primero del mismo tipo', () => {
    const similar = similarCars(cars, cars[0]!);
    expect(similar).toHaveLength(3);
    expect(similar.every((car) => car.status === 'available' && car.bodyType === 'suv')).toBe(true);
  });
});

describe('catálogo publicado', () => {
  it('cumple el contrato, sin autos de ejemplo', () => {
    for (const car of carSchema.array().parse(carsJson)) {
      expect(car.sample).toBe(false);
      expect(car.slug).toBe(carSlug(car));
    }
  });
});

describe('solicitud desde un enlace', () => {
  it('arma la ruta de la solicitud', () => {
    expect(sellPath('quick_sale', 42000, 'asap')).toBe(
      '/vender/solicitud?servicio=venta-rapida&km=42000&plazo=cuanto-antes',
    );
  });
});

describe('fotos revisadas', () => {
  it('los nombres de archivo no llevan placas', () => {
    const files = Object.values(reviewedPhotos).flatMap((list) => list.map((photo) => photo.file));
    expect(files.filter((file) => /(?<![a-z])[a-z][a-z0-9]{2}-?\d{3}(?!\d)/i.test(file))).toEqual([]);
  });
});

describe('collages', () => {
  const photo = (name: string, collage?: true) => ({ url: name, alt: name, width: 4, height: 3, ...(collage && { collage }) });
  const mixed = { ...cars[0]!, photos: [photo('c1', true), photo('a'), photo('b'), photo('c2', true), photo('d'), photo('e'), photo('f')] };
  const only = { ...cars[0]!, photos: [photo('c1', true)] };

  it('van al final y nunca son portada si hay otra foto', () => {
    expect(collagesLast(mixed.photos).map((p) => p.url)).toEqual(['a', 'b', 'd', 'e', 'f', 'c1', 'c2']);
    expect(coverPhoto(mixed)?.url).toBe('a');
    expect(coverPhoto(only)?.url).toBe('c1');
  });

  it('la vista rápida usa las 4 primeras fotos sueltas o el recorte', () => {
    expect(quickPhotos(mixed).map((p) => p.url)).toEqual(['a', 'b', 'd', 'e']);
    expect(quickPhotos({ ...only, cutout: photo('sin-fondo') }).map((p) => p.url)).toEqual(['sin-fondo']);
    expect(quickPhotos(only)).toEqual([]);
  });
});

describe('portada', () => {
  const cutout = { url: 'autos/na1/na1-sin-fondo.webp', alt: 'Auto', width: 100, height: 50 };
  const ready = cars.slice(0, 4).map((car) => ({ ...car, status: 'available' as const, cutout }));
  const codes = (list: typeof cars) => list.map((car) => car.code);

  it('muestra los autos pedidos, en ese orden', () => {
    const wanted = [ready[2]!.code, ready[0]!.code];
    expect(codes(heroCars(ready, wanted))).toEqual(wanted);
  });

  it('cambia el que no está disponible o no tiene recorte por el más reciente que sí', () => {
    const list = [ready[0]!, { ...ready[1]!, status: 'reserved' as const }, { ...ready[2]!, cutout: undefined }, ready[3]!];
    const wanted = [ready[3]!.code, ready[1]!.code, ready[2]!.code];
    expect(codes(heroCars(list, wanted))).toEqual([ready[3]!.code, ready[0]!.code]);
  });
});
