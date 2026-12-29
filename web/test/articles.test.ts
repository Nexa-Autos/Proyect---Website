import { readFileSync } from 'node:fs';
import { articleSchema } from '@nexa/shared';
import { describe, expect, it } from 'vitest';
import realJson from '../content/articles-nexa.json';
import sampleJson from '../content/articles.json';
import { featuredFirst } from '../src/lib/articles.ts';
import { localService } from '../src/services/local.ts';

const real = articleSchema.array().parse(realJson);

describe('artículos', () => {
  it('los reales van primero y el destacado es real', async () => {
    const all = await localService.getArticles();
    expect(all.slice(0, real.length).every((article) => !article.sample)).toBe(true);
    expect(featuredFirst(all)[0]?.slug).toBe('36-grados-en-lima-tu-auto-ya-se-dio-cuenta');
  });

  it('ningún artículo de ejemplo está destacado', () => {
    expect(articleSchema.array().parse(sampleJson).filter((article) => article.featured)).toEqual([]);
  });

  it('cada portada real está publicada', () => {
    for (const article of real) {
      expect(() => readFileSync(new URL(`../public/${article.cover!.url}`, import.meta.url))).not.toThrow();
    }
  });
});
