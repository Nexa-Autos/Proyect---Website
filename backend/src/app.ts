import Fastify, { LogController, type FastifyError, type FastifyServerOptions } from 'fastify';
import type { Config } from './config';
import type { Store } from './data/store';
import type { FileStorage } from './files/storage';
import type { Captcha } from './http/captcha';
import { ApiError } from './http/errors';
import { registerSecurity } from './http/security';
import type { Calendar, Notifier } from './notify/notifier';
import { registerCatalog } from './routes/catalog';
import { registerForms } from './routes/forms';
import { registerUploads } from './routes/uploads';

export interface Deps {
  config: Config;
  store: Store;
  storage: FileStorage;
  notifier: Notifier;
  calendar: Calendar;
  captcha: Captcha;
  now: () => Date;
}

const BODY_LIMIT = 32 * 1024;

export async function buildApp(deps: Deps, logger: FastifyServerOptions['logger'] = false) {
  const app = Fastify({
    logger,
    // El registro automático incluye la dirección IP y la URL completa.
    logController: new LogController({ disableRequestLogging: true }),
    bodyLimit: BODY_LIMIT,
    // Cloud Run añade la IP real al final de X-Forwarded-For: se confía solo en ese último salto.
    trustProxy: deps.config.K_SERVICE ? (_address: string, hop: number) => hop === 0 : false,
  });
  app.removeContentTypeParser('text/plain');

  app.addHook('onResponse', async (request, reply) => {
    app.log.info({
      method: request.method,
      route: request.routeOptions.url ?? 'unknown',
      status: reply.statusCode,
      ms: Math.round(reply.elapsedTime),
    });
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof ApiError) return reply.code(error.status).send(error.toBody());
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      // Sin el mensaje: podría repetir datos de quien envió la solicitud.
      app.log.error({
        event: 'unhandled_error',
        route: request.routeOptions.url,
        errorName: error.name,
        errorCode: error.code,
        stack: error.stack?.split('\n').filter((line) => line.trimStart().startsWith('at ')),
      });
      return reply.code(500).send(new ApiError(500, 'internal', 'Algo falló. Inténtalo de nuevo.').toBody());
    }
    const code = status === 413 ? 'too_large' : status === 415 ? 'unsupported_type' : 'bad_request';
    return reply.code(status).send(new ApiError(status, code, 'No pudimos leer la solicitud').toBody());
  });

  app.setNotFoundHandler((_request, reply) => reply.code(404).send(new ApiError(404, 'not_found', 'No encontrado').toBody()));

  await registerSecurity(app, deps.config.ALLOWED_ORIGINS);
  app.get('/health', async () => ({ ok: true }));
  registerCatalog(app, deps);
  registerForms(app, deps);
  registerUploads(app, deps);
  return app;
}
