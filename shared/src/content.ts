import { z } from 'zod';
import { photoSchema } from './car.js';

export const ARTICLE_CATEGORIES = ['market', 'buying', 'selling', 'paperwork', 'models'] as const;
export const VIDEO_CATEGORIES = ['tours', 'reviews', 'tips'] as const;

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** Los artículos son bloques de datos: nunca HTML. */
export const articleBlockSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('paragraph'), text: z.string().min(1) }),
  z.strictObject({ type: z.literal('heading'), text: z.string().min(1) }),
  z.strictObject({ type: z.literal('list'), items: z.array(z.string().min(1)).min(1) }),
  z.strictObject({ type: z.literal('image'), image: photoSchema }),
]);

export const articleSchema = z.strictObject({
  slug: slugSchema,
  title: z.string().min(1),
  summary: z.string().optional(),
  category: z.enum(ARTICLE_CATEGORIES),
  publishedAt: z.iso.datetime(),
  featured: z.boolean().default(false),
  cover: photoSchema.optional(),
  blocks: z.array(articleBlockSchema),
  sample: z.boolean().default(false),
});

/** Cada video tiene una sola fuente: YouTube o un archivo propio. */
export const videoSchema = z
  .strictObject({
    id: z.string().min(1),
    youtubeId: z.string().regex(/^[\w-]{11}$/).optional(),
    /** Ruta relativa de una copia propia, mientras no haya enlace de YouTube. */
    file: z.string().regex(/^videos\/[a-z0-9-]+\.mp4$/).optional(),
    poster: photoSchema.optional(),
    orientation: z.enum(['landscape', 'portrait']).optional(),
    title: z.string().min(1),
    category: z.enum(VIDEO_CATEGORIES),
    publishedAt: z.iso.datetime(),
    sample: z.boolean().default(false),
  })
  .refine((video) => (video.youtubeId === undefined) !== (video.file === undefined), {
    message: 'Un video lleva youtubeId o file, uno solo',
    path: ['youtubeId'],
  });

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];
export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];
export type ArticleBlock = z.infer<typeof articleBlockSchema>;
export type Article = z.infer<typeof articleSchema>;
export type Video = z.infer<typeof videoSchema>;
