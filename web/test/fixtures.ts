import { carSchema, carSlug, type Car } from '@nexa/shared';

// Autos inventados: las pruebas no dependen del inventario del día.
const car = (item: number, brand: string, model: string, bodyType: Car['bodyType'], priceUsd: number, status: Car['status'] = 'available') =>
  carSchema.parse({
    code: `NA${item}`,
    slug: carSlug({ brand, model, year: 2022, code: `NA${item}` }),
    brand,
    model,
    bodyType,
    year: 2022,
    km: item,
    priceUsd,
    transmission: 'automatic',
    fuel: 'gasoline',
    status,
    publishedAt: '2026-12-01T00:00:00.000Z',
  });

export const cars: Car[] = [
  car(1004, 'BMW', 'X5', 'suv', 62000),
  car(1003, 'BMW', '320i', 'sedan', 28000),
  car(1002, 'Audi', 'Q5', 'suv', 36000),
  car(1001, 'Toyota', 'Hilux', 'pickup', 39000),
  car(1000, 'Volvo', 'XC60', 'suv', 48000),
  car(999, 'Mazda', 'CX-5', 'suv', 30000),
  car(998, 'Lexus', 'NX', 'suv', 52000, 'sold'),
];
