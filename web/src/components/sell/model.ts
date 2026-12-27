import {
  MAX_COMMENTS,
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  PHOTO_TYPES,
  kmSchema,
  nameSchema,
  phoneSchema,
  plateSchema,
  usdSchema,
  yearSchema,
  type Channel,
  type Condition,
  type SellFuel,
  type SellRequestInput,
  type Service,
  type Term,
  type Transmission,
} from '@nexa/shared';
import { z } from 'zod';
import { newConsent } from '../form/contact.ts';
import { check, type Errors } from '../form/useForm.ts';

export const BRANDS = ['Audi', 'BMW', 'Mercedes-Benz', 'Toyota', 'Volvo'];
export const OTHER_BRAND = 'Otra';

export interface SellValues {
  // Paso 1
  service: Service | '';
  brand: string;
  otherBrand: string;
  model: string;
  version: string;
  year: string;
  km: string;
  transmission: Transmission | '';
  fuel: SellFuel | '';
  city: string;
  plate: string;
  // Paso 2
  condition: Condition | '';
  owner: 'yes' | 'no' | '';
  accidents: 'yes' | 'no' | '';
  debts: 'yes' | 'no' | 'unknown' | '';
  maintenance: 'yes' | 'no' | 'some' | '';
  expectedPrice: string;
  term: Term | '';
  minPrice: string;
  comments: string;
  // Paso 3
  name: string;
  phone: string;
  channel: Channel;
  email: string;
  consent: boolean;
  marketing: boolean;
}

export const emptySell: SellValues = {
  service: '',
  brand: '',
  otherBrand: '',
  model: '',
  version: '',
  year: '',
  km: '',
  transmission: '',
  fuel: '',
  city: '',
  plate: '',
  condition: '',
  owner: '',
  accidents: '',
  debts: '',
  maintenance: '',
  expectedPrice: '',
  term: '',
  minPrice: '',
  comments: '',
  name: '',
  phone: '',
  channel: 'whatsapp',
  email: '',
  consent: false,
  marketing: false,
};

/** Datos del paso 3: no se guardan en el borrador. */
export const PRIVATE_FIELDS = ['name', 'phone', 'channel', 'email', 'consent', 'marketing'] as const;

/** Cambiar de servicio borra solo lo exclusivo del otro. */
export const changeService = (values: SellValues, service: Service): SellValues => ({
  ...values,
  service,
  ...(service === 'brokerage' ? { term: '' as const, minPrice: '' } : { expectedPrice: '' }),
});

const emailSchema = z.email().max(254);
const required = (value: string, message: string) => (value.trim() ? undefined : message);
const money = (value: string) => (value ? check(usdSchema, Number(value)) : undefined);
const CHOOSE = 'Elige una opción.';
const ANSWER = 'Responde esta pregunta.';

/** Errores de un paso, en el orden de los campos. */
export function stepErrors(step: number, values: SellValues): Errors<SellValues> {
  if (step === 1) {
    return {
      service: required(values.service, CHOOSE),
      brand: required(values.brand, 'Elige la marca de tu auto.'),
      otherBrand:
        values.brand === OTHER_BRAND
          ? required(values.otherBrand, 'Elige la marca de tu auto.')
          : undefined,
      model: required(values.model, 'Escribe el modelo.'),
      year: check(yearSchema, Number(values.year)),
      km: values.km ? check(kmSchema, Number(values.km)) : 'Escribe el kilometraje en números.',
      transmission: required(values.transmission, CHOOSE),
      fuel: required(values.fuel, CHOOSE),
      city: required(values.city, 'Dinos dónde está el auto.'),
      plate: values.plate.trim() ? check(plateSchema, values.plate) : undefined,
    };
  }
  if (step === 2) {
    const quick = values.service === 'quick_sale';
    return {
      condition: required(values.condition, 'Elige el estado de tu auto.'),
      owner: required(values.owner, ANSWER),
      accidents: required(values.accidents, ANSWER),
      debts: required(values.debts, ANSWER),
      expectedPrice: quick ? undefined : money(values.expectedPrice),
      term: quick ? required(values.term, 'Elige un plazo.') : undefined,
      minPrice: quick ? money(values.minPrice) : undefined,
      comments:
        values.comments.length > MAX_COMMENTS
          ? `Máximo ${MAX_COMMENTS} caracteres.`
          : undefined,
    };
  }
  return {
    name: check(nameSchema, values.name),
    phone: check(phoneSchema, values.phone),
    email:
      values.channel === 'email' || values.email
        ? emailSchema.safeParse(values.email).success
          ? undefined
          : 'Revisa tu correo.'
        : undefined,
    consent: values.consent ? undefined : 'Necesitamos tu autorización para contactarte.',
  };
}

export const brandOf = (values: SellValues): string =>
  values.brand === OTHER_BRAND ? values.otherBrand.trim() : values.brand;

export function toRequest(
  values: SellValues,
  requestId: string,
  photoIds: string[],
): SellRequestInput {
  const quick = values.service === 'quick_sale';
  return {
    requestId,
    origin: 'full',
    service: values.service as Service,
    auto: {
      brand: brandOf(values),
      model: values.model,
      ...(values.version.trim() && { version: values.version }),
      year: Number(values.year),
      km: Number(values.km),
      transmission: values.transmission as Transmission,
      fuel: values.fuel as SellFuel,
      city: values.city,
      ...(values.plate.trim() && { plate: values.plate }),
    },
    condition: values.condition as Condition,
    ownerIsApplicant: values.owner === 'yes',
    accidents: values.accidents as 'yes' | 'no',
    debts: values.debts as 'yes' | 'no' | 'unknown',
    ...(values.maintenance && { dealerMaintenance: values.maintenance }),
    ...(!quick && values.expectedPrice && { expectedPriceUsd: Number(values.expectedPrice) }),
    ...(quick && { term: values.term as Term }),
    ...(quick && values.minPrice && { minPriceUsd: Number(values.minPrice) }),
    photoIds,
    ...(values.comments.trim() && { comments: values.comments }),
    contact: {
      name: values.name,
      phone: values.phone,
      preferredChannel: values.channel,
      ...(values.email && { email: values.email }),
    },
    consent: newConsent(),
    marketing: values.marketing,
  };
}

/** Devuelve las fotos aceptadas y si alguna se rechazó. */
export function pickPhotos(current: File[], added: File[]): { photos: File[]; rejected: boolean } {
  const valid = added.filter(
    (file) => (PHOTO_TYPES as readonly string[]).includes(file.type) && file.size <= MAX_PHOTO_BYTES,
  );
  const photos = [...current, ...valid].slice(0, MAX_PHOTOS);
  return { photos, rejected: photos.length < current.length + added.length };
}
