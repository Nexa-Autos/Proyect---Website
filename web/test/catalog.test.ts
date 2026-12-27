import { carSchema } from '@nexa/shared';
import { describe, expect, it } from 'vitest';
import carsJson from '../content/cars.json';
import { filterCars, similarCars, sortCars } from '../src/lib/catalog.ts';
import { recommendedService, sellPath } from '../src/lib/params.ts';

const cars = carSchema.array().parse(carsJson);
const filter = (query: string) => filterCars(cars, new URLSearchParams(query));

describe('catálogo', () => {
  it('combina filtros con Y', () => {
    const result = filter('tipo=suv&marca=BMW');
    expect(result.map((car) => car.model)).toEqual(['X5']);
  });

  it('intercambia mínimo y máximo', () => {
    expect(filter('precio_min=40000&precio_max=30000')).toEqual(
      filter('precio_min=30000&precio_max=40000'),
    );
  });

  it('ignora el modelo sin marca', () => {
    expect(filter('modelo=X5')).toHaveLength(cars.length);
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

describe('recomendación de venta', () => {
  it('depende del plazo', () => {
    expect(recommendedService('no_rush')).toBe('brokerage');
    expect(recommendedService('month')).toBe('brokerage');
    expect(recommendedService('asap')).toBe('quick_sale');
  });

  it('arma la ruta de la solicitud', () => {
    expect(sellPath('quick_sale', 42000, 'asap')).toBe(
      '/vender/solicitud?servicio=venta-rapida&km=42000&plazo=cuanto-antes',
    );
  });
});
