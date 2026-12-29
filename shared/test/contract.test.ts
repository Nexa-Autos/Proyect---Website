import { describe, expect, it } from 'vitest';
import {
  appointmentDates,
  carSlug,
  codeFromSlug,
  contactSchema,
  inquirySchema,
  phoneSchema,
  plateSchema,
  sellRequestSchema,
  videoSchema,
} from '../src/index.js';

const requestId = '3f0f2b0e-6c1a-4b1e-9a55-0d3c6f1b2a10';
const contact = { name: 'Persona de prueba', phone: '987 654 321' };
const consent = { privacy: true, version: 'v', acceptedAt: '2027-01-02T10:00:00Z' };

const full = {
  requestId,
  origin: 'full',
  service: 'brokerage',
  auto: {
    brand: 'BMW',
    model: 'X3',
    year: 2022,
    km: 42000,
    transmission: 'automatic',
    fuel: 'gasoline',
    city: 'Lima',
  },
  condition: 'very_good',
  ownerIsApplicant: true,
  accidents: 'no',
  debts: 'unknown',
  contact,
  consent,
};

describe('celular y placa', () => {
  it('normaliza el celular a +51', () => {
    expect(phoneSchema.parse('+51 987 654 321')).toBe('+51987654321');
    expect(phoneSchema.parse('987654321')).toBe('+51987654321');
    expect(phoneSchema.safeParse('887654321').success).toBe(false);
  });

  it('normaliza la placa', () => {
    expect(plateSchema.parse('abc123')).toBe('ABC-123');
    expect(plateSchema.safeParse('AB-1234').success).toBe(false);
  });
});

describe('contacto y consentimiento', () => {
  it('pide correo solo si es el canal elegido', () => {
    expect(contactSchema.safeParse(contact).success).toBe(true);
    expect(contactSchema.safeParse({ ...contact, preferredChannel: 'email' }).success).toBe(false);
  });

  it('rechaza campos desconocidos y consentimiento sin marcar', () => {
    expect(sellRequestSchema.safeParse({ ...full, extra: 1 }).success).toBe(false);
    expect(
      sellRequestSchema.safeParse({ ...full, consent: { ...consent, privacy: false } }).success,
    ).toBe(false);
  });
});

describe('solicitud de venta', () => {
  it('acepta intermediación y exige plazo en venta rápida', () => {
    expect(sellRequestSchema.safeParse(full).success).toBe(true);
    expect(sellRequestSchema.safeParse({ ...full, service: 'quick_sale' }).success).toBe(false);
    expect(
      sellRequestSchema.safeParse({ ...full, service: 'quick_sale', term: 'asap' }).success,
    ).toBe(true);
  });

  it('acepta la tasación corta', () => {
    const short = {
      requestId,
      origin: 'short',
      auto: { brandModel: 'Volvo XC60', year: 2021 },
      contact,
      consent,
    };
    expect(sellRequestSchema.safeParse(short).success).toBe(true);
  });
});

describe('videos', () => {
  const base = {
    id: 'v',
    title: 'Recorrido',
    category: 'tours',
    publishedAt: '2026-12-28T15:00:00.000Z',
  };
  it('acepta exactamente una fuente', () => {
    const youtubeId = 'M7lc1UVf-VE';
    const file = 'videos/recorrido.mp4';
    expect(videoSchema.safeParse({ ...base, youtubeId }).success).toBe(true);
    expect(videoSchema.safeParse({ ...base, file }).success).toBe(true);
    expect(videoSchema.safeParse({ ...base, youtubeId, file }).success).toBe(false);
    expect(videoSchema.safeParse(base).success).toBe(false);
    expect(videoSchema.safeParse({ ...base, file: 'https://x.test/a.mp4' }).success).toBe(false);
  });
});

describe('consultas, slugs y fechas', () => {
  it('exige el código del auto salvo en el aviso de videos', () => {
    const base = { requestId, contact, consent };
    expect(inquirySchema.safeParse({ ...base, kind: 'interested' }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, kind: 'videos_notify' }).success).toBe(true);
  });

  it('arma y lee el slug', () => {
    const slug = carSlug({
      brand: 'Mercedes-Benz',
      model: 'C 200',
      version: 'Avantgarde',
      year: 2021,
      code: 'NX-0004',
    });
    expect(slug).toBe('mercedes-benz-c-200-avantgarde-2021-nx-0004');
    expect(codeFromSlug(slug)).toBe('NX-0004');
    expect(codeFromSlug('toyota-hilux-2022-na1629')).toBe('NA1629');
    expect(codeFromSlug('toyota-hilux-2022')).toBeNull();
  });

  it('ofrece días sin hoy ni domingos, en hora de Lima', () => {
    // 03:00 UTC del sábado 2 es todavía viernes 1 en Lima.
    const dates = appointmentDates(new Date('2027-01-02T03:00:00Z'));
    expect(dates[0]).toBe('2027-01-02');
    expect(dates).not.toContain('2027-01-03');
    expect(dates).toHaveLength(12);
  });
});
