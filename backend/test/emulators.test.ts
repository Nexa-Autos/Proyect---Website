/** Recorrido completo contra los emuladores: npm run test:emulators -w @nexa/backend */
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { createFirestore, FirestoreStore } from '../src/data/firestore';
import { deleteContactData } from '../src/domain/deletion';
import { createStorage, GcsStorage } from '../src/files/gcs';
import { noCaptcha } from '../src/http/captcha';
import { localEnv } from './env';
import { car, sellRequest } from './fixtures';

const config = loadConfig({ ...localEnv, FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST });
const db = createFirestore(config.GCP_PROJECT_ID);
const clients = createStorage(config.GCP_PROJECT_ID, config.GCS_EMULATOR_URL);
const bucket = clients.data.bucket(config.PHOTOS_BUCKET);
const quiet = { send: async () => {}, createTentative: async () => {} };

describe('con emuladores', () => {
  it('sube una foto, guarda la solicitud y la borra a pedido', async () => {
    await clients.data.createBucket(config.PHOTOS_BUCKET);
    const storage = new GcsStorage(clients, config.PHOTOS_BUCKET);
    const app = await buildApp({
      config,
      store: new FirestoreStore(db),
      storage,
      notifier: quiet,
      calendar: quiet,
      captcha: noCaptcha,
      now: () => new Date(),
    });

    await db.collection('cars').doc(car.code).set(car);
    expect((await app.inject('/v1/cars')).json()).toHaveLength(1);

    const photo = await sharp({ create: { width: 30, height: 30, channels: 3, background: '#fff' } })
      .jpeg()
      .toBuffer();
    const signed = (
      await app.inject({ method: 'POST', url: '/v1/uploads', payload: { contentType: 'image/jpeg', size: photo.length } })
    ).json();
    const put = await fetch(signed.url, { method: 'PUT', headers: signed.headers, body: new Uint8Array(photo) });
    expect(put.status).toBe(200);

    const payload = { ...sellRequest, photoIds: [signed.photoId] };
    const first = await app.inject({ method: 'POST', url: '/v1/sell-requests', payload });
    const second = await app.inject({ method: 'POST', url: '/v1/sell-requests', payload });
    expect([first.statusCode, second.statusCode]).toEqual([201, 200]);
    const { id } = first.json();
    expect(await storage.size(`photos/${id}/${signed.photoId}`)).toBeGreaterThan(0);
    expect(await storage.size(`uploads/${signed.photoId}`)).toBeNull();

    const by = { phone: '+51900000000' };
    expect((await deleteContactData(db, bucket, by, false)).sellRequests).toBe(1);
    await deleteContactData(db, bucket, by, true);
    expect((await db.collection('sellRequests').doc(id).get()).exists).toBe(false);
    expect(await storage.size(`photos/${id}/${signed.photoId}`)).toBeNull();
  });
});
