export const contact = { name: 'Persona Ficticia', phone: '900 000 000', preferredChannel: 'whatsapp' };
export const consent = { privacy: true, version: '2026-12-borrador', acceptedAt: '2026-12-27T17:00:00.000Z' };
export const requestId = '3f0c8a52-0d0e-4a7e-9a1b-6c2a2b1d9e10';

export const appointment = { requestId, reason: 'buy', date: '2026-12-28', slot: 'morning', contact, consent };

export const sellRequest = {
  requestId,
  origin: 'full',
  service: 'brokerage',
  auto: {
    brand: 'Marca',
    model: 'Modelo',
    year: 2022,
    km: 42000,
    transmission: 'automatic',
    fuel: 'gasoline',
    city: 'Lima',
    plate: 'abc123',
  },
  condition: 'very_good',
  ownerIsApplicant: true,
  accidents: 'no',
  debts: 'no',
  contact,
  consent,
};

export const car = {
  code: 'NX-0001',
  slug: 'marca-modelo-2022-nx-0001',
  brand: 'Marca',
  model: 'Modelo',
  bodyType: 'suv',
  year: 2022,
  km: 10000,
  priceUsd: 30000,
  transmission: 'automatic',
  fuel: 'gasoline',
  status: 'available',
  publishedAt: '2026-12-01T00:00:00.000Z',
};
