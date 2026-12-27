import { sellRequestSchema } from '@nexa/shared';
import { describe, expect, it } from 'vitest';
import {
  changeService,
  emptySell,
  stepErrors,
  toRequest,
  type SellValues,
} from '../src/components/sell/model.ts';

const filled: SellValues = {
  ...emptySell,
  service: 'quick_sale',
  brand: 'Otra',
  otherBrand: 'Lexus',
  model: 'NX',
  year: '2022',
  km: '30000',
  transmission: 'automatic',
  fuel: 'lpg_cng',
  city: 'Lima',
  condition: 'good',
  owner: 'yes',
  accidents: 'no',
  debts: 'unknown',
  term: 'asap',
  minPrice: '25000',
  name: 'Persona de prueba',
  phone: '987654321',
  consent: true,
};
const requestId = '3f0f2b0e-6c1a-4b1e-9a55-0d3c6f1b2a10';

describe('solicitud de venta', () => {
  it('arma una solicitud que cumple el contrato', () => {
    for (const step of [1, 2, 3])
      expect(Object.values(stepErrors(step, filled)).filter(Boolean)).toEqual([]);
    const request = sellRequestSchema.parse(toRequest(filled, requestId, []));
    expect(request.origin === 'full' && request.auto.brand).toBe('Lexus');
  });

  it('cambiar de servicio borra solo lo exclusivo del otro', () => {
    const changed = changeService(filled, 'brokerage');
    expect([changed.term, changed.minPrice, changed.model]).toEqual(['', '', 'NX']);
    expect(sellRequestSchema.safeParse(toRequest(changed, requestId, [])).success).toBe(true);
  });

  it('pide correo solo si es el canal elegido', () => {
    expect(stepErrors(3, { ...filled, channel: 'email' }).email).toBe('Revisa tu correo.');
    expect(stepErrors(3, filled).email).toBeUndefined();
  });
});
