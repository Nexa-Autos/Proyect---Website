import {
  API_PREFIX,
  articleSchema,
  carSchema,
  codeFromSlug,
  itemOfCode,
  videoSchema,
} from '@nexa/shared';
import type { FastifyInstance } from 'fastify';
import type { z } from 'zod';
import type { Doc, PublicCollection } from '../data/store';
import { ApiError } from '../http/errors';
import type { Deps } from '../app';

const notFound = () => new ApiError(404, 'not_found', 'No encontrado');

export function registerCatalog(app: FastifyInstance, { config, store }: Deps): void {
  const options = { config: { rateLimit: { max: config.RATE_LIMIT_READS, timeWindow: '1 minute' } } };

  /** Valida cada documento; en LIVE nunca salen los de ejemplo. */
  const publish = <S extends z.ZodType>(schema: S, docs: Doc[], collection: PublicCollection): z.output<S>[] =>
    docs.flatMap((doc) => {
      if (config.APP_ENV === 'live' && doc.sample === true) return [];
      const parsed = schema.safeParse(doc);
      if (!parsed.success) {
        app.log.warn({ collection, event: 'invalid_document' });
        return [];
      }
      return [parsed.data];
    });

  const sendList = async <S extends z.ZodType>(schema: S, collection: PublicCollection) =>
    publish(schema, await store.list(collection), collection);

  const sendOne = async <S extends z.ZodType>(schema: S, collection: PublicCollection, id: string) => {
    const doc = await store.get(collection, id);
    const [item] = publish(schema, doc ? [doc] : [], collection);
    if (!item) throw notFound();
    return item;
  };

  const newestFirst = <T>(items: T[]) =>
    items.sort((a, b) =>
      String((b as Doc).publishedAt ?? '').localeCompare(String((a as Doc).publishedAt ?? '')),
    );

  app.get(`${API_PREFIX}/cars`, options, async () => {
    const cars = await sendList(carSchema, 'cars');
    // "Más recientes" es el item de inventario mayor.
    return cars.filter((car) => car.status !== 'sold').sort((a, b) => itemOfCode(b.code) - itemOfCode(a.code));
  });

  app.get<{ Params: { slug: string } }>(`${API_PREFIX}/cars/:slug`, options, async (request) => {
    // El código manda: si el resto del slug no coincide, la web corrige la URL.
    const code = codeFromSlug(request.params.slug);
    if (!code) throw notFound();
    return sendOne(carSchema, 'cars', code);
  });

  app.get(`${API_PREFIX}/articles`, options, async () => newestFirst(await sendList(articleSchema, 'articles')));

  app.get<{ Params: { slug: string } }>(`${API_PREFIX}/articles/:slug`, options, async (request) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(request.params.slug)) throw notFound();
    return sendOne(articleSchema, 'articles', request.params.slug);
  });

  app.get(`${API_PREFIX}/videos`, options, async () => newestFirst(await sendList(videoSchema, 'videos')));
}
