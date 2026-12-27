import { CONSENT_VERSION, nameSchema, phoneSchema, type Consent } from '@nexa/shared';
import { check } from './useForm.ts';

export interface ContactValues {
  name: string;
  phone: string;
  consent: boolean;
}

export const emptyContact: ContactValues = { name: '', phone: '', consent: false };

export const contactErrors = (values: ContactValues) => ({
  name: check(nameSchema, values.name),
  phone: check(phoneSchema, values.phone),
  consent: values.consent ? undefined : 'Necesitamos tu autorización para contactarte.',
});

export const newConsent = (): Consent => ({
  privacy: true,
  version: CONSENT_VERSION,
  acceptedAt: new Date().toISOString(),
});
