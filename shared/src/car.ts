import { z } from 'zod';

export const BODY_TYPES = ['suv', 'sedan', 'pickup', 'hatchback', 'coupe', 'van'] as const;
export const TRANSMISSIONS = ['automatic', 'manual'] as const;
export const DRIVETRAINS = ['4x2', '4x4', 'awd'] as const;
/** 'lpg_cng' es el bicombustible gasolina y gas (GLP o GNV). */
export const FUELS = ['gasoline', 'diesel', 'hybrid', 'electric', 'lpg_cng'] as const;
export const DRIVEN_WHEELS = ['fwd', 'rwd'] as const;
export const CAR_STATUSES = ['available', 'reserved', 'sold'] as const;

export const MIN_YEAR = 1990;
export const MAX_KM = 500_000;

export const maxYear = (now: Date = new Date()): number => now.getUTCFullYear() + 1;

export const yearSchema = z
  .int('Elige el año.')
  .min(MIN_YEAR, 'Elige el año.')
  .refine((year) => year <= maxYear(), 'Elige el año.');

export const kmSchema = z
  .int('Escribe el kilometraje en números.')
  .min(0, 'Escribe el kilometraje en números.')
  .max(MAX_KM, 'Escribe el kilometraje en números.');

export const usdSchema = z
  .int('Escribe el monto en dólares.')
  .positive('Escribe el monto en dólares.');

/** 'NA' más el item del inventario. 'NX-0000' queda solo para datos de prueba. */
export const carCodeSchema = z.string().regex(/^(NA\d{3,6}|NX-\d{4})$/);

export const photoSchema = z.strictObject({
  url: z.string().min(1),
  alt: z.string(),
  width: z.int().positive(),
  height: z.int().positive(),
  /** Imagen armada con varias fotos o con textos de anuncio. */
  collage: z.boolean().optional(),
});

/** Informe de revisión de un auto: solo copias sin datos personales. */
export const reportSchema = z.strictObject({
  url: z.string().regex(/^(https:\/\/\S+|reports\/[\w/-]+\.pdf)$/),
  date: z.iso.date().optional(),
});

export const carSchema = z.strictObject({
  code: carCodeSchema,
  slug: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  version: z.string().optional(),
  bodyType: z.enum(BODY_TYPES),
  /** Año modelo. */
  year: yearSchema,
  /** Año de fabricación. */
  yearBuilt: yearSchema.optional(),
  km: kmSchema,
  priceUsd: usdSchema,
  transmission: z.enum(TRANSMISSIONS),
  /** Número de marchas, o 'cvt'. */
  gears: z.union([z.int().min(3).max(12), z.literal('cvt')]).optional(),
  drivetrain: z.enum(DRIVETRAINS).optional(),
  /** Detalle de un 4x2: tracción delantera o posterior. */
  drivenWheels: z.enum(DRIVEN_WHEELS).optional(),
  fuel: z.enum(FUELS),
  /** Filas de asientos. */
  seatRows: z.int().min(1).max(4).optional(),
  engine: z.string().optional(),
  powerHp: z.int().positive().optional(),
  colorExterior: z.string().optional(),
  colorInterior: z.string().optional(),
  city: z.string().optional(),
  status: z.enum(CAR_STATUSES),
  description: z.string().optional(),
  history: z.array(z.string()).default([]),
  equipment: z.array(z.string()).default([]),
  photos: z.array(photoSchema).default([]),
  /** El auto sin fondo, para la escena del Inicio. */
  cutout: photoSchema.optional(),
  reports: z
    .strictObject({ inspection: reportSchema.optional(), plateAnalysis: reportSchema.optional() })
    .optional(),
  publishedAt: z.iso.datetime(),
  sample: z.boolean().default(false),
});

export type Car = z.infer<typeof carSchema>;
export type BodyType = (typeof BODY_TYPES)[number];
export type Transmission = (typeof TRANSMISSIONS)[number];
export type Drivetrain = (typeof DRIVETRAINS)[number];
export type Fuel = (typeof FUELS)[number];
export type CarStatus = (typeof CAR_STATUSES)[number];
export type Photo = z.infer<typeof photoSchema>;
export type Report = z.infer<typeof reportSchema>;

const slugPart = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** marca-modelo-versión-año-código */
export const carSlug = (car: Pick<Car, 'brand' | 'model' | 'version' | 'year' | 'code'>): string =>
  [car.brand, car.model, car.version ?? '', String(car.year), car.code]
    .map(slugPart)
    .filter(Boolean)
    .join('-');

/** Código (NA1591) al final de un slug, o null. */
export const codeFromSlug = (slug: string): string | null => {
  const match = /(?:^|-)(na\d{3,6}|nx-\d{4})$/i.exec(slug);
  return match?.[1]?.toUpperCase() ?? null;
};

/** Número de item del código; sirve para ordenar "Más recientes". */
export const itemOfCode = (code: string): number => Number(code.replace(/\D/g, ''));
