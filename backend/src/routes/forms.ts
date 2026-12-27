import { createHash, randomUUID } from 'node:crypto';
import {
  API_PREFIX,
  appointmentDates,
  appointmentSchema,
  HONEYPOT_FIELD,
  inquirySchema,
  MAX_PHOTO_BYTES,
  sellRequestSchema,
  TURNSTILE_HEADER,
} from '@nexa/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { Deps } from '../app';
import type { Doc, PrivateCollection } from '../data/store';
import { sanitizePhoto } from '../domain/photos';
import { ApiError } from '../http/errors';

const DAY_MS = 86_400_000;

export const documentId = (requestId: string) => createHash('sha256').update(requestId).digest('hex').slice(0, 24);

function invalid(fields: Record<string, string>): ApiError {
  return new ApiError(400, 'invalid', 'Revisa los datos enviados', fields);
}

function parse<S extends z.ZodType>(schema: S, body: unknown): z.output<S> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const keys = issue.code === 'unrecognized_keys' ? issue.keys : [null];
    for (const key of keys) {
      const path = [...issue.path, ...(key ? [key] : [])].join('.') || 'body';
      fields[path] ??= issue.message;
    }
  }
  throw invalid(fields);
}

export function registerForms(app: FastifyInstance, deps: Deps): void {
  const { config, store, storage, notifier, calendar, captcha, now } = deps;
  const options = { config: { rateLimit: { max: config.RATE_LIMIT_FORMS, timeWindow: '1 minute' } } };

  /** Honeypot y captcha. Devuelve el cuerpo sin el campo trampa, o null si lo llenó un robot. */
  async function screen(request: FastifyRequest): Promise<Doc | null> {
    const { body } = request;
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid({ body: 'Se esperaba un objeto' });
    const { [HONEYPOT_FIELD]: trap, ...rest } = body as Doc;
    if (trap !== undefined && trap !== '') return null;
    const token = request.headers[TURNSTILE_HEADER.toLowerCase()];
    if (!(await captcha.verify(typeof token === 'string' ? token : undefined, request.ip))) {
      throw new ApiError(403, 'captcha_failed', 'No pudimos verificar el envío. Inténtalo de nuevo.');
    }
    return rest;
  }

  const record = (id: string, data: object): Doc => {
    const created = now();
    return {
      ...data,
      id,
      createdAt: created,
      // Firestore borra el documento pasado el plazo de conservación.
      expireAt: new Date(created.getTime() + config.RETENTION_DAYS * DAY_MS),
    };
  };

  /** El aviso nunca hace fallar una solicitud que ya quedó guardada. */
  async function announce(subject: string, id: string, extra?: () => Promise<void>): Promise<void> {
    try {
      await notifier.send({
        to: config.TEAM_NOTIFY_EMAIL ?? config.TEST_NOTIFY_EMAIL ?? '',
        subject,
        body: `Identificador: ${id}`,
      });
      await extra?.();
    } catch (error) {
      app.log.error({ event: 'notification_failed', id, errorName: (error as Error).name });
    }
  }

  /** Copia limpia (sin metadatos) de cada foto, lista antes de guardar la solicitud. */
  async function preparePhotos(photoIds: string[], owner: string): Promise<string[]> {
    const bad = () => invalid({ photoIds: 'Una de las fotos no es válida. Vuelve a subirla.' });
    const paths: string[] = [];
    for (const photoId of photoIds) {
      if (!(await store.claimUpload(photoId, owner))) throw bad();
      const target = `photos/${owner}/${photoId}`;
      paths.push(target);
      if ((await storage.size(target)) !== null) continue; // Ya procesada en un intento anterior.
      const source = `uploads/${photoId}`;
      const size = await storage.size(source);
      if (size === null || size > MAX_PHOTO_BYTES) throw bad();
      const photo = await sanitizePhoto(await storage.read(source));
      if (!photo) throw bad();
      await storage.write(target, photo.content, photo.type);
    }
    return paths;
  }

  /** 201 al crear; 200 con el mismo id si se repite el requestId. */
  async function save(collection: PrivateCollection, id: string, data: object) {
    return store.create(collection, id, record(id, data));
  }

  app.post(`${API_PREFIX}/sell-requests`, options, async (request, reply) => {
    const body = await screen(request);
    if (!body) return reply.code(201).send({ id: documentId(randomUUID()) });
    const data = parse(sellRequestSchema, body);
    const id = documentId(data.requestId);
    if (await store.exists('sellRequests', id)) return reply.code(200).send({ id });

    // La tasación corta no lleva fotos.
    const photoIds = data.origin === 'full' ? [...new Set(data.photoIds)] : [];
    const photos = await preparePhotos(photoIds, id);
    const stored = data.origin === 'full' ? { ...data, photoIds, photos } : data;
    if (!(await save('sellRequests', id, stored))) return reply.code(200).send({ id });

    for (const photoId of photoIds) {
      await storage.remove(`uploads/${photoId}`).catch(() => app.log.warn({ event: 'upload_cleanup_failed', id }));
    }
    await announce(`Nueva solicitud de venta (${data.service ?? 'tasación corta'})`, id);
    return reply.code(201).send({ id });
  });

  app.post(`${API_PREFIX}/appointments`, options, async (request, reply) => {
    const body = await screen(request);
    if (!body) return reply.code(201).send({ id: documentId(randomUUID()) });
    const data = parse(appointmentSchema, body);
    const id = documentId(data.requestId);
    if (await store.exists('appointments', id)) return reply.code(200).send({ id });
    if (!appointmentDates(now()).includes(data.date)) throw invalid({ date: 'Elige uno de los días disponibles' });
    if (!(await save('appointments', id, data))) return reply.code(200).send({ id });

    await announce(`Cita solicitada (${data.reason})`, id, () =>
      calendar.createTentative({ title: `Cita solicitada (${data.reason})`, date: data.date, slot: data.slot, guests: [] }),
    );
    return reply.code(201).send({ id });
  });

  app.post(`${API_PREFIX}/inquiries`, options, async (request, reply) => {
    const body = await screen(request);
    if (!body) return reply.code(201).send({ id: documentId(randomUUID()) });
    const data = parse(inquirySchema, body);
    const id = documentId(data.requestId);
    if (!(await save('inquiries', id, data))) return reply.code(200).send({ id });

    await announce(`Nueva consulta (${data.kind})`, id);
    return reply.code(201).send({ id });
  });
}
