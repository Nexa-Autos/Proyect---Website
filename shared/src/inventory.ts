/**
 * Convierte una fila de la hoja de inventario en un auto del catálogo.
 * La hoja tiene datos personales: aquí solo se leen las columnas de INVENTORY_COLUMNS.
 */
import {
  carSchema,
  carSlug,
  type BodyType,
  type Car,
  type CarStatus,
  type Fuel,
  type Transmission,
} from './car.js';

export const INVENTORY_COLUMNS = [
  'item',
  'ESTATUS',
  'MARCA',
  'MODELO',
  'VERSION',
  'KM',
  'AÑO FAB.',
  'AÑO MODELO',
  'CARROCERIA',
  'COLOR EXTERIOR',
  'COLOR INTERIOR',
  'FILAS',
  'TRASMISIÓN',
  'VELOCIDADES',
  'TRACCIÓN',
  'MOTOR',
  '# CILINDROS',
  'INDUCCION',
  'HP',
  'COMBUSTIBLE',
  'MANTENIMIENTOS',
  'ADICIONALES',
  'PRECIO PUBLICACION',
  'PRECIO ACTUALIZADO',
] as const;

export type InventoryColumn = (typeof INVENTORY_COLUMNS)[number];
export type InventoryRow = Partial<Record<InventoryColumn, string>>;

const clean = (value: string | undefined): string => (value ?? '').replace(/\s+/g, ' ').trim();
const key = (value: string | undefined): string =>
  clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Estado de la fila; null si no es disponible, reservado ni vendido. */
export function inventoryStatus(row: InventoryRow): CarStatus | null {
  const states: Record<string, CarStatus> = {
    disponible: 'available',
    reservado: 'reserved',
    vendido: 'sold',
  };
  return states[key(row.ESTATUS)] ?? null;
}

export function inventoryCode(row: InventoryRow): string | null {
  const item = /^(\d{3,6})(?:\.0+)?$/.exec(clean(row.item))?.[1];
  return item ? `NA${item}` : null;
}

/** "US$ 12,900.00" o "99948.0" a entero; undefined si no es un número. */
function integer(value: string | undefined): number | undefined {
  const text = clean(value).replace(/^(US)?\$\s*/i, '').replace(/,(?=\d{3}(\D|$))/g, '');
  return /^\d+(\.\d+)?$/.test(text) ? Math.round(Number(text)) : undefined;
}

const BODIES: Record<string, BodyType> = {
  suv: 'suv',
  syv: 'suv',
  sedan: 'sedan',
  hatchback: 'hatchback',
  hatcback: 'hatchback',
  'pick up': 'pickup',
  pickup: 'pickup',
  van: 'van',
  coupe: 'coupe',
};
const TRANSMISSION: Record<string, Transmission> = {
  automatico: 'automatic',
  mecanico: 'manual',
  manual: 'manual',
};
const FUEL: Record<string, Fuel> = {
  gasolina: 'gasoline',
  diesel: 'diesel',
  hibrido: 'hybrid',
  electrico: 'electric',
  'gasolina/glp': 'lpg_cng',
  'gasolina/gnv': 'lpg_cng',
};
const INDUCTION: Record<string, string> = {
  aspirado: 'aspirado',
  turbo: 'turbo',
  twinturbo: 'biturbo',
  biturbo: 'biturbo',
  supercargado: 'supercargado',
};

const SPELLING: [RegExp, string][] = [
  [/undercouting/gi, 'Undercoating'],
  [/\bunico\b/gi, 'Único'],
  [/\bcamara\b/gi, 'Cámara'],
  [/\bmecanico\b/gi, 'Mecánico'],
  [/\benergia\b/gi, 'energía'],
  [/\bcalefaccion\b/gi, 'Calefacción'],
  [/\bbateria\b/gi, 'Batería'],
  [/\brecien\b/gi, 'recién'],
  [/\bllantas\b/gi, 'Llantas'],
  [/\binalambrico\b/gi, 'inalámbrico'],
  [/\baleron\b/gi, 'Alerón'],
  [/\bapple car ?play\b/gi, 'Apple CarPlay'],
  [/\bmarca audi\b/gi, 'marca Audi'],
];

const spell = (text: string): string =>
  SPELLING.reduce((result, [pattern, fix]) => result.replace(pattern, fix), text);

/** Separa por comas sin partir lo que va entre comillas, y quita las comillas. */
export function splitExtras(value: string | undefined): string[] {
  const parts: string[] = [];
  let part = '';
  let quoted = false;
  for (const char of value ?? '') {
    if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) {
      parts.push(part);
      part = '';
    } else part += char;
  }
  parts.push(part);
  const unique = new Map(parts.map((p) => spell(clean(p))).filter(Boolean).map((p) => [key(p), p]));
  return [...unique.values()];
}

function color(value: string | undefined): string | undefined {
  const text = clean(value)
    .toLowerCase()
    .replace(/\bmarron\b/g, 'marrón')
    .replace(/\bmetalico\b/g, 'metálico');
  return text && text !== '-' ? text.charAt(0).toUpperCase() + text.slice(1) : undefined;
}

function names(row: InventoryRow): { brand: string; model: string; version?: string } {
  const brand = clean(row.MARCA).replace(/^mercedes[ -]?benz$/i, 'Mercedes-Benz');
  let model = clean(row.MODELO);
  if (brand === 'Mercedes-Benz') model = model.replace(/^([A-Z]{1,3})(\d{2,3})$/, '$1 $2');
  const version = clean(row.VERSION);
  return { brand, model, ...(version && version !== '-' && { version }) };
}

function maintenance(value: string | undefined): string | undefined {
  const text = key(value);
  const dealer = text.includes('concesionario');
  const workshop = text.includes('particular');
  if (dealer && workshop) return 'Mantenimientos en concesionario y en taller particular';
  if (dealer) return 'Mantenimientos en concesionario';
  return workshop ? 'Mantenimientos en taller particular' : undefined;
}

export interface Converted {
  /** null si falta un dato esencial. */
  car: Omit<Car, 'photos'> | null;
  /** Datos omitidos o imposibles de convertir. No incluyen datos personales. */
  issues: string[];
}

export function carFromRow(row: InventoryRow, publishedAt: string): Converted {
  const issues: string[] = [];
  const read = <T>(column: InventoryColumn, value: T | undefined): T | undefined => {
    if (value === undefined && clean(row[column]) && clean(row[column]) !== '-')
      issues.push(`${column} no se pudo convertir`);
    return value;
  };

  const code = inventoryCode(row);
  const status = inventoryStatus(row);
  const { brand, model, version } = names(row);
  const year = integer(row['AÑO MODELO']);
  const km = integer(row.KM);
  const priceUsd = integer(row['PRECIO ACTUALIZADO']) || integer(row['PRECIO PUBLICACION']);
  const bodyType = BODIES[key(row.CARROCERIA)];
  const transmission = TRANSMISSION[key(row['TRASMISIÓN'])];
  const fuel = FUEL[key(row.COMBUSTIBLE).replace(/\s+/g, ' ').replace(/ ?\/ ?/g, '/')];

  const essential = { item: code, ESTATUS: status, MARCA: brand, MODELO: model, KM: km, 'AÑO MODELO': year };
  const missing = Object.entries({
    ...essential,
    PRECIO: priceUsd,
    CARROCERIA: bodyType,
    'TRASMISIÓN': transmission,
    COMBUSTIBLE: fuel,
  })
    .filter(([, value]) => value === undefined || value === null || value === '')
    .map(([column]) => `falta o no se entiende ${column}`);
  if (missing.length) return { car: null, issues: missing };

  const speeds = key(row.VELOCIDADES);
  const gears = read('VELOCIDADES', speeds === 'cvt' ? ('cvt' as const) : integer(row.VELOCIDADES));
  const traction = key(row['TRACCIÓN']);
  const drivetrain = read(
    'TRACCIÓN',
    traction.startsWith('awd')
      ? ('awd' as const)
      : traction.startsWith('4x4')
        ? ('4x4' as const)
        : /^(fwd|rwd|4x2)/.test(traction)
          ? ('4x2' as const)
          : undefined,
  );
  const drivenWheels = traction.startsWith('fwd') ? 'fwd' : traction.startsWith('rwd') ? 'rwd' : undefined;
  // La hoja escribe "2 Filas" o solo el número.
  const rows = integer(clean(row.FILAS).replace(/ ?filas?$/i, ''));
  const seatRows = read('FILAS', rows !== undefined && rows >= 1 && rows <= 4 ? rows : undefined);
  const size = read('MOTOR', /^\d(\.\d+)?$/.test(clean(row.MOTOR)) ? Number(row.MOTOR) : undefined);
  const engine = size
    ? [`${size.toFixed(1)} L`, clean(row['# CILINDROS']), INDUCTION[key(row.INDUCCION)]]
        .filter(Boolean)
        .join(' ')
    : undefined;
  const extras = splitExtras(row.ADICIONALES);
  const owner = (text: string) => /due[ñn]o|mantenimiento/i.test(text);
  const history = [...extras.filter(owner), maintenance(row.MANTENIMIENTOS)].filter(
    (item): item is string => Boolean(item),
  );

  const draft = {
    code: code!,
    brand,
    model,
    version,
    bodyType,
    year,
    yearBuilt: read('AÑO FAB.', integer(row['AÑO FAB.'])),
    km,
    priceUsd,
    transmission,
    gears,
    drivetrain,
    drivenWheels,
    fuel,
    seatRows,
    engine,
    powerHp: read('HP', integer(row.HP)),
    colorExterior: color(row['COLOR EXTERIOR']),
    colorInterior: color(row['COLOR INTERIOR']),
    status,
    history,
    equipment: extras.filter((item) => !owner(item)),
    publishedAt,
  };
  const present = Object.fromEntries(Object.entries(draft).filter(([, value]) => value !== undefined));
  const slug = carSlug({ brand, model, version, year: year!, code: code! });
  const parsed = carSchema.safeParse({ ...present, slug });
  if (!parsed.success) {
    return { car: null, issues: parsed.error.issues.map((issue) => `dato fuera de rango: ${issue.path.join('.')}`) };
  }
  const { photos: _photos, ...car } = parsed.data;
  return { car, issues };
}
