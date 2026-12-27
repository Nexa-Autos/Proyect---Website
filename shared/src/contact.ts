import { z } from 'zod';

export const CHANNELS = ['whatsapp', 'call', 'email'] as const;

/** Versión del texto de consentimiento. Cambia cuando cambie la política de privacidad. */
export const CONSENT_VERSION = '2026-12-borrador';

const PHONE_ERROR = 'Ingresa un celular de 9 dígitos.';

/** Acepta espacios y +51; devuelve +51XXXXXXXXX. */
export const phoneSchema = z.string(PHONE_ERROR).transform((value, ctx) => {
  const digits = value.replace(/\s+/g, '').replace(/^\+51/, '');
  if (!/^9\d{8}$/.test(digits)) {
    ctx.addIssue({ code: 'custom', message: PHONE_ERROR });
    return z.NEVER;
  }
  return `+51${digits}`;
});

export const nameSchema = z
  .string('Escribe tu nombre.')
  .trim()
  .min(2, 'Escribe tu nombre.')
  .max(80, 'Escribe tu nombre.');

export const contactSchema = z
  .strictObject({
    name: nameSchema,
    phone: phoneSchema,
    email: z.email('Revisa tu correo.').max(254, 'Revisa tu correo.').optional(),
    preferredChannel: z.enum(CHANNELS).default('whatsapp'),
  })
  .refine((contact) => contact.preferredChannel !== 'email' || Boolean(contact.email), {
    path: ['email'],
    message: 'Revisa tu correo.',
  });

export const consentSchema = z.strictObject({
  privacy: z.literal(true, 'Necesitamos tu autorización para contactarte.'),
  version: z.string().min(1).max(40),
  acceptedAt: z.iso.datetime(),
});

export type Channel = (typeof CHANNELS)[number];
export type Contact = z.infer<typeof contactSchema>;
export type Consent = z.infer<typeof consentSchema>;
