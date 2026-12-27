import { z } from 'zod';
import { carCodeSchema, kmSchema, usdSchema, yearSchema } from './car.js';
import { consentSchema, contactSchema } from './contact.js';

export const SERVICES = ['brokerage', 'quick_sale'] as const;
export const TERMS = ['asap', 'month', 'no_rush'] as const;
export const CONDITIONS = ['excellent', 'very_good', 'good', 'needs_work'] as const;
export const YES_NO_UNKNOWN = ['yes', 'no', 'unknown'] as const;
export const MAINTENANCE = ['yes', 'no', 'some'] as const;
/** El auto que ofrece un cliente puede usar GLP/GNV, además de los combustibles del catálogo. */
export const SELL_FUELS = ['gasoline', 'diesel', 'hybrid', 'electric', 'lpg_cng'] as const;
export const APPOINTMENT_REASONS = ['buy', 'brokerage', 'quick_sale', 'advice'] as const;
export const SLOTS = ['morning', 'afternoon'] as const;
export const INQUIRY_KINDS = ['interested', 'notify_available', 'videos_notify'] as const;

export const MAX_PHOTOS = 10;
export const MAX_COMMENTS = 1000;

export const requestIdSchema = z.uuid();

const text = (message: string, max = 80) =>
  z.string(message).trim().min(1, message).max(max, message);

export const plateSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{3}-?\d{3}$/, 'Revisa el formato de la placa.')
  .transform((plate) => plate.replace(/^([A-Z0-9]{3})-?(\d{3})$/, '$1-$2'));

/** Auto de la solicitud completa (paso 1). */
export const sellAutoSchema = z.strictObject({
  brand: text('Elige la marca de tu auto.'),
  model: text('Escribe el modelo.'),
  version: z.string().trim().max(80).optional(),
  year: yearSchema,
  km: kmSchema,
  transmission: z.enum(['automatic', 'manual'], 'Elige una opción.'),
  fuel: z.enum(SELL_FUELS, 'Elige una opción.'),
  city: text('Dinos dónde está el auto.'),
  plate: plateSchema.optional(),
});

/** Auto de la tasación corta: "marca y modelo" en un solo campo. */
export const shortAutoSchema = z.strictObject({
  brandModel: text('Escribe el modelo.', 120),
  year: yearSchema,
  km: kmSchema.optional(),
});

const sellBase = {
  requestId: requestIdSchema,
  contact: contactSchema,
  consent: consentSchema,
  marketing: z.boolean().default(false),
};

export const shortSellRequestSchema = z.strictObject({
  ...sellBase,
  origin: z.literal('short'),
  service: z.enum(SERVICES).optional(),
  term: z.enum(TERMS).optional(),
  auto: shortAutoSchema,
});

export const fullSellRequestSchema = z.strictObject({
  ...sellBase,
  origin: z.literal('full'),
  service: z.enum(SERVICES),
  auto: sellAutoSchema,
  condition: z.enum(CONDITIONS, 'Elige el estado de tu auto.'),
  ownerIsApplicant: z.boolean('Responde esta pregunta.'),
  accidents: z.enum(YES_NO_UNKNOWN, 'Responde esta pregunta.'),
  debts: z.enum(YES_NO_UNKNOWN, 'Responde esta pregunta.'),
  dealerMaintenance: z.enum(MAINTENANCE).optional(),
  /** Solo intermediación. */
  expectedPriceUsd: usdSchema.optional(),
  /** Solo venta rápida, y obligatorio en ella. */
  term: z.enum(TERMS, 'Elige un plazo.').optional(),
  /** Solo venta rápida. */
  minPriceUsd: usdSchema.optional(),
  photoIds: z.array(z.string().min(1).max(200)).max(MAX_PHOTOS).default([]),
  comments: z.string().trim().max(MAX_COMMENTS).optional(),
});

export const sellRequestSchema = z
  .discriminatedUnion('origin', [shortSellRequestSchema, fullSellRequestSchema])
  .superRefine((request, ctx) => {
    if (request.origin !== 'full') return;
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (request.service === 'quick_sale') {
      if (!request.term) fail('term', 'Elige un plazo.');
      if (request.expectedPriceUsd !== undefined)
        fail('expectedPriceUsd', 'Solo aplica a intermediación.');
    } else {
      if (request.term !== undefined) fail('term', 'Solo aplica a venta rápida.');
      if (request.minPriceUsd !== undefined) fail('minPriceUsd', 'Solo aplica a venta rápida.');
    }
  });

export const appointmentSchema = z.strictObject({
  requestId: requestIdSchema,
  reason: z.enum(APPOINTMENT_REASONS, 'Elige una opción.'),
  date: z.iso.date('Elige una opción.'),
  slot: z.enum(SLOTS, 'Elige una opción.'),
  carCode: carCodeSchema.optional(),
  autoText: z.string().trim().max(120).optional(),
  contact: contactSchema,
  consent: consentSchema,
});

export const inquirySchema = z
  .strictObject({
    requestId: requestIdSchema,
    carCode: carCodeSchema.optional(),
    kind: z.enum(INQUIRY_KINDS),
    contact: contactSchema,
    consent: consentSchema,
  })
  .refine((inquiry) => inquiry.kind === 'videos_notify' || Boolean(inquiry.carCode), {
    path: ['carCode'],
    message: 'Falta el código del auto.',
  });

export type Service = (typeof SERVICES)[number];
export type Term = (typeof TERMS)[number];
export type Condition = (typeof CONDITIONS)[number];
export type SellFuel = (typeof SELL_FUELS)[number];
export type AppointmentReason = (typeof APPOINTMENT_REASONS)[number];
export type Slot = (typeof SLOTS)[number];
export type InquiryKind = (typeof INQUIRY_KINDS)[number];
export type SellRequest = z.infer<typeof sellRequestSchema>;
export type SellRequestInput = z.input<typeof sellRequestSchema>;
export type Appointment = z.infer<typeof appointmentSchema>;
export type AppointmentInput = z.input<typeof appointmentSchema>;
export type Inquiry = z.infer<typeof inquirySchema>;
export type InquiryInput = z.input<typeof inquirySchema>;
