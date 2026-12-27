import type { BodyType, Car, Drivetrain, Fuel, Transmission } from '@nexa/shared';

export const number = (value: number): string => value.toLocaleString('en-US');
export const usd = (value: number): string => `US$ ${number(value)}`;
export const km = (value: number): string => `${number(value)} km`;

export const carName = (car: Pick<Car, 'brand' | 'model' | 'version'>): string =>
  [car.brand, car.model, car.version].filter(Boolean).join(' ');

export const BODY_LABELS: Record<BodyType, string> = {
  suv: 'SUV',
  sedan: 'Sedán',
  pickup: 'Pickup',
  hatchback: 'Hatchback',
  coupe: 'Coupé',
  van: 'Van',
};
export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  automatic: 'Automático',
  manual: 'Mecánico',
};
export const DRIVETRAIN_LABELS: Record<Drivetrain, string> = {
  '4x2': '4x2',
  '4x4': '4x4',
  awd: 'Integral (AWD)',
};
export const FUEL_LABELS: Record<Fuel, string> = {
  gasoline: 'Gasolina',
  diesel: 'Diésel',
  hybrid: 'Híbrido',
  electric: 'Eléctrico',
  lpg_cng: 'Gasolina / GLP',
};

export const seatRowsLabel = (rows: number): string => (rows === 1 ? '1 fila' : `${rows} filas`);

/** "Automático, 8 vel." o "Automático CVT". */
export const transmissionDetail = ({ transmission, gears }: Pick<Car, 'transmission' | 'gears'>): string => {
  const label = TRANSMISSION_LABELS[transmission];
  if (gears === undefined) return label;
  return gears === 'cvt' ? `${label} CVT` : `${label}, ${gears} vel.`;
};

export const tractionDetail = ({
  drivetrain,
  drivenWheels,
}: Pick<Car, 'drivetrain' | 'drivenWheels'>): string | undefined => {
  if (drivenWheels) return drivenWheels === 'fwd' ? 'Delantera (4x2)' : 'Posterior (4x2)';
  return drivetrain && DRIVETRAIN_LABELS[drivetrain];
};

export const date = (iso: string): string =>
  new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Lima',
  }).format(new Date(iso));

/** "jueves 31" a partir de YYYY-MM-DD. */
export const dayLabel = (day: string): string => {
  const parsed = new Date(`${day}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat('es-PE', { weekday: 'long', timeZone: 'UTC' }).format(
    parsed,
  );
  return `${weekday} ${parsed.getUTCDate()}`;
};

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
