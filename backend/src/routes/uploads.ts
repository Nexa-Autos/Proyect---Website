import { randomUUID } from 'node:crypto';
import { API_PREFIX, HONEYPOT_FIELD, uploadRequestSchema } from '@nexa/shared';
import type { FastifyInstance } from 'fastify';
import type { Deps } from '../app';
import { ApiError } from '../http/errors';

const DAY_MS = 86_400_000;

export function registerUploads(app: FastifyInstance, { config, store, storage, now }: Deps): void {
  const options = { config: { rateLimit: { max: config.RATE_LIMIT_UPLOADS, timeWindow: '1 minute' } } };

  app.post(`${API_PREFIX}/uploads`, options, async (request, reply) => {
    // La web envía el campo trampa en todos sus POST.
    const { [HONEYPOT_FIELD]: trap, ...body } = (request.body ?? {}) as Record<string, unknown>;
    const parsed = uploadRequestSchema.safeParse(body);
    if (!parsed.success || (trap !== undefined && trap !== '')) {
      throw new ApiError(400, 'invalid', 'Solo se aceptan fotos JPG o PNG de hasta 10 MB');
    }
    const { contentType, size } = parsed.data;
    const photoId = randomUUID();

    await store.createUpload(photoId, {
      contentType,
      size,
      claimedBy: null,
      expireAt: new Date(now().getTime() + DAY_MS),
    });
    const signed = await storage.signUpload(`uploads/${photoId}`, contentType, size);
    return reply.code(201).send({ photoId, ...signed, expiresAt: signed.expiresAt.toISOString() });
  });
}
