import cors from '@fastify/cors';
import { TURNSTILE_HEADER } from '@nexa/shared';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import { ApiError } from './errors';

export async function registerSecurity(app: FastifyInstance, allowedOrigins: string[]): Promise<void> {
  const allowed = new Set(allowedOrigins.map((url) => new URL(url).origin));

  // El navegador ya bloquea la lectura desde otros orígenes; esto además impide que escriban.
  app.addHook('onRequest', async (request) => {
    const { origin } = request.headers;
    if (request.method !== 'GET' && request.method !== 'OPTIONS' && origin && !allowed.has(origin)) {
      throw new ApiError(403, 'origin_not_allowed', 'Origen no permitido');
    }
  });

  app.addHook('onSend', async (request, reply) => {
    reply.header('x-content-type-options', 'nosniff');
    reply.header('referrer-policy', 'no-referrer');
    reply.header('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
    reply.header('strict-transport-security', 'max-age=31536000; includeSubDomains');
    if (request.method !== 'GET') reply.header('cache-control', 'no-store');
  });

  await app.register(cors, {
    origin: [...allowed],
    methods: ['GET', 'POST'],
    allowedHeaders: ['content-type', TURNSTILE_HEADER],
    maxAge: 600,
  });

  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: () => new ApiError(429, 'rate_limited', 'Demasiados intentos. Espera un momento.'),
  });
}
