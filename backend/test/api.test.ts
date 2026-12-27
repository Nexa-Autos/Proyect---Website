import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { appointment, car, contact, consent, requestId, sellRequest } from './fixtures';
import { testApp } from './memory';

const liveEnv = {
  APP_ENV: 'live',
  GCP_PROJECT_ID: 'demo-nexa-live',
  TEST_NOTIFY_EMAIL: undefined,
  TEAM_NOTIFY_EMAIL: 'equipo@example.com',
};

type App = Awaited<ReturnType<typeof testApp>>['app'];
const post = (app: App, path: string, payload: object, headers: Record<string, string> = {}) =>
  app.inject({ method: 'POST', url: `/v1/${path}`, payload, headers });

describe('catálogo', () => {
  const cars = [
    car,
    { ...car, code: 'NX-0002', status: 'sold' },
    { ...car, code: 'NX-0003', sample: true, publishedAt: '2026-12-02T00:00:00.000Z' },
  ];

  async function withCars(env = {}) {
    const context = await testApp(env);
    for (const item of cars) context.store.collection('cars').set(item.code, item);
    return context;
  }

  it('lista sin vendidos y con los más recientes primero', async () => {
    const { app } = await withCars();
    const response = await app.inject('/v1/cars');
    expect(response.json().map((c: { code: string }) => c.code)).toEqual(['NX-0003', 'NX-0001']);
  });

  it('LIVE nunca entrega contenido de ejemplo', async () => {
    const { app } = await withCars(liveEnv);
    expect((await app.inject('/v1/cars')).json().map((c: { code: string }) => c.code)).toEqual(['NX-0001']);
    expect((await app.inject('/v1/cars/x-nx-0003')).statusCode).toBe(404);
  });

  it('la ficha se encuentra por el código, también si está vendido', async () => {
    const { app } = await withCars();
    expect((await app.inject('/v1/cars/lo-que-sea-nx-0002')).json().status).toBe('sold');
    expect((await app.inject('/v1/cars/sin-codigo')).statusCode).toBe(404);
  });

  it('no publica documentos con campos fuera del contrato', async () => {
    const { app, store } = await testApp();
    store.collection('cars').set(car.code, { ...car, ownerPhone: '+51900000000' });
    expect((await app.inject('/v1/cars')).json()).toEqual([]);
  });
});

describe('formularios', () => {
  it('201 al crear y 200 con el mismo id al reintentar, avisando una sola vez', async () => {
    const { app, store, sent, events } = await testApp();
    const first = await post(app, 'appointments', appointment);
    const second = await post(app, 'appointments', appointment);
    expect([first.statusCode, second.statusCode]).toEqual([201, 200]);
    expect(second.json()).toEqual(first.json());
    expect(store.collection('appointments').size).toBe(1);
    expect(sent).toHaveLength(1);
    expect(events).toHaveLength(1);

    const saved = store.collection('appointments').get(first.json().id)!;
    expect(saved.contact).toMatchObject({ phone: '+51900000000' });
    expect(saved.expireAt).toEqual(new Date('2027-03-27T17:00:00Z'));
    expect(JSON.stringify([sent, events])).not.toContain('900000000');
    expect(JSON.stringify(sent[0]!.body)).not.toContain(contact.name);
  });

  it('rechaza domingos, campos desconocidos y falta de consentimiento', async () => {
    const { app, store } = await testApp();
    const sunday = await post(app, 'appointments', { ...appointment, date: '2027-01-03' });
    const extra = await post(app, 'appointments', { ...appointment, isAdmin: true });
    const noConsent = await post(app, 'appointments', { ...appointment, consent: { ...consent, privacy: false } });
    expect([sunday, extra, noConsent].map((r) => r.statusCode)).toEqual([400, 400, 400]);
    expect(Object.keys(sunday.json().error.fields)).toEqual(['date']);
    expect(Object.keys(extra.json().error.fields)).toEqual(['isAdmin']);
    expect(Object.keys(noConsent.json().error.fields)).toEqual(['consent.privacy']);
    expect(store.collection('appointments').size).toBe(0);
  });

  it('el campo trampa responde como éxito pero no guarda ni avisa', async () => {
    const { app, store, sent } = await testApp();
    const response = await post(app, 'appointments', { ...appointment, website: 'http://spam.invalid' });
    expect(response.statusCode).toBe(201);
    expect(store.collection('appointments').size).toBe(0);
    expect(sent).toHaveLength(0);
    expect((await post(app, 'appointments', { ...appointment, website: '' })).statusCode).toBe(201);
    expect(store.collection('appointments').size).toBe(1);
  });

  it('guarda consultas y la tasación corta', async () => {
    const { app } = await testApp();
    const inquiry = { requestId, carCode: 'NX-0001', kind: 'interested', contact, consent };
    const short = { requestId, origin: 'short', auto: { brandModel: 'Marca Modelo', year: 2021 }, contact, consent };
    expect((await post(app, 'inquiries', inquiry)).statusCode).toBe(201);
    expect((await post(app, 'sell-requests', short)).statusCode).toBe(201);
  });

  it('respeta el captcha cuando está activo', async () => {
    const { app } = await testApp({}, { captcha: { verify: async (token) => token === 'bueno' } });
    expect((await post(app, 'appointments', appointment)).statusCode).toBe(403);
    expect((await post(app, 'appointments', appointment, { 'x-turnstile-token': 'bueno' })).statusCode).toBe(201);
  });

  it('un fallo del aviso no pierde la solicitud', async () => {
    const { app, store } = await testApp({}, { notifier: { send: async () => Promise.reject(new Error('caído')) } });
    expect((await post(app, 'appointments', appointment)).statusCode).toBe(201);
    expect(store.collection('appointments').size).toBe(1);
  });

  it('un error interno no filtra detalles', async () => {
    const { app, store } = await testApp();
    vi.spyOn(store, 'exists').mockRejectedValue(new Error('detalle interno +51900000000'));
    const response = await post(app, 'appointments', appointment);
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('detalle');
  });
});

describe('fotos', () => {
  const photo = () =>
    sharp({ create: { width: 30, height: 30, channels: 3, background: '#fff' } })
      .withExif({ IFD0: { Make: 'Camara' } })
      .jpeg()
      .toBuffer();

  async function upload(context: Awaited<ReturnType<typeof testApp>>, content: Buffer) {
    const response = await post(context.app, 'uploads', { contentType: 'image/jpeg', size: content.length });
    expect(response.statusCode).toBe(201);
    const { photoId } = response.json();
    context.storage.files.set(`uploads/${photoId}`, content);
    return photoId as string;
  }

  it('solo acepta JPG o PNG de hasta 10 MB', async () => {
    const { app } = await testApp();
    for (const body of [
      { contentType: 'image/svg+xml', size: 10 },
      { contentType: 'image/jpeg', size: 11 * 1024 * 1024 },
    ]) {
      expect((await post(app, 'uploads', body)).statusCode).toBe(400);
    }
  });

  it('acepta el campo trampa vacío que envía la web y rechaza el lleno', async () => {
    const { app } = await testApp();
    const body = { contentType: 'image/jpeg', size: 10 };
    expect((await post(app, 'uploads', { ...body, website: '' })).statusCode).toBe(201);
    expect((await post(app, 'uploads', { ...body, website: 'spam' })).statusCode).toBe(400);
  });

  it('guarda una copia sin metadatos y borra la original', async () => {
    const context = await testApp();
    const photoId = await upload(context, await photo());
    const response = await post(context.app, 'sell-requests', { ...sellRequest, photoIds: [photoId] });
    expect(response.statusCode).toBe(201);
    const path = `photos/${response.json().id}/${photoId}`;
    expect([...context.storage.files.keys()]).toEqual([path]);
    expect((await sharp(context.storage.files.get(path)!).metadata()).exif).toBeUndefined();
  });

  it('rechaza un archivo que no es la imagen que dice ser', async () => {
    const context = await testApp();
    const photoId = await upload(context, Buffer.from('<html></html>'));
    const response = await post(context.app, 'sell-requests', { ...sellRequest, photoIds: [photoId] });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.fields.photoIds).toBeDefined();
    expect(context.store.collection('sellRequests').size).toBe(0);
  });

  it('no deja usar la foto de otra solicitud', async () => {
    const context = await testApp();
    const photoId = await upload(context, await photo());
    await post(context.app, 'sell-requests', { ...sellRequest, photoIds: [photoId] });
    const other = { ...sellRequest, requestId: 'b7a1f2c4-5d6e-4f80-9a1b-2c3d4e5f6a7b', photoIds: [photoId] };
    expect((await post(context.app, 'sell-requests', other)).statusCode).toBe(400);
  });
});

describe('protecciones', () => {
  it('CORS solo para el origen del entorno', async () => {
    const { app, store } = await testApp();
    const own = await post(app, 'appointments', appointment, { origin: 'http://localhost:5173' });
    expect(own.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const other = await post(app, 'appointments', appointment, { origin: 'https://otro.invalid' });
    expect(other.statusCode).toBe(403);
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
    expect(store.collection('appointments').size).toBe(1);
  });

  it('limita los envíos por IP', async () => {
    const { app } = await testApp({ RATE_LIMIT_FORMS: '2' });
    const statuses = [];
    for (let i = 0; i < 3; i++) statuses.push((await post(app, 'appointments', appointment)).statusCode);
    expect(statuses).toEqual([201, 200, 429]);
  });

  it('en Cloud Run no se puede falsear la IP con X-Forwarded-For', async () => {
    const { app } = await testApp({
      GCP_PROJECT_ID: 'ejemplo-test',
      FIRESTORE_EMULATOR_HOST: undefined,
      GCS_EMULATOR_URL: undefined,
      K_SERVICE: 'nexa-api',
      RATE_LIMIT_FORMS: '1',
    });
    const from = (chain: string) => post(app, 'appointments', appointment, { 'x-forwarded-for': chain });
    expect((await from('1.1.1.1, 9.9.9.9')).statusCode).toBe(201);
    expect((await from('2.2.2.2, 9.9.9.9')).statusCode).toBe(429);
    expect((await from('2.2.2.2, 8.8.8.8')).statusCode).toBe(200);
  });

  it('limita el tamaño y el tipo del cuerpo', async () => {
    const { app } = await testApp();
    expect((await post(app, 'appointments', { x: 'a'.repeat(40_000) })).statusCode).toBe(413);
    const text = await app.inject({
      method: 'POST',
      url: '/v1/appointments',
      payload: 'hola',
      headers: { 'content-type': 'text/plain' },
    });
    expect(text.statusCode).toBe(415);
  });
});
