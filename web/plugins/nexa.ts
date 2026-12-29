import { readFileSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';

interface Options {
  environment: 'test' | 'live';
  apiUrl: string;
  indexable: boolean;
}

interface Item {
  slug?: string;
  sample?: boolean;
}

const STATIC_ROUTES = [
  'autos',
  'vender',
  'vender/solicitud',
  'cita',
  'articulos',
  'videos',
  'privacidad',
];

const contentSecurityPolicy = (apiUrl: string): string => {
  // Las fotos se suben a una URL firmada de Cloud Storage cuando hay API.
  const api = apiUrl ? ` ${new URL(apiUrl).origin}` : '';
  const storage = apiUrl ? ' https://storage.googleapis.com' : '';
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    `img-src 'self' data: blob:${api}${storage}`,
    "font-src 'self'",
    `connect-src 'self'${api}${storage}`,
    "media-src 'self'",
    // 'self': el visor de informes muestra PDF propios.
    "frame-src 'self' https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
};

/**
 * Reglas de entorno al compilar: CSP y noindex en cada HTML, contenido de ejemplo
 * fuera de LIVE, y un index.html por cada ruta conocida más 404.html.
 */
export function nexaPlugin({ environment, apiUrl, indexable }: Options): Plugin {
  let config: ResolvedConfig;
  const live = environment === 'live';
  const publishable = (items: Item[]): Item[] =>
    live ? items.filter((item) => item.sample !== true) : items;

  return {
    name: 'nexa',
    enforce: 'pre',
    configResolved(resolved) {
      config = resolved;
    },
    transform(code, id) {
      if (!id.replace(/\\/g, '/').includes('/web/content/') || !id.endsWith('.json')) return null;
      return { code: JSON.stringify(publishable(JSON.parse(code) as Item[])), map: null };
    },
    transformIndexHtml: {
      order: 'post',
      handler() {
        // En desarrollo Vite inyecta estilos en línea: la CSP solo va en la compilación.
        if (config.command !== 'build') return [];
        const tags = [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: contentSecurityPolicy(apiUrl),
            },
            injectTo: 'head-prepend' as const,
          },
        ];
        if (!indexable) {
          tags.push({
            tag: 'meta',
            attrs: { name: 'robots', content: 'noindex, nofollow' } as never,
            injectTo: 'head-prepend' as const,
          });
        }
        return tags;
      },
    },
    async closeBundle() {
      if (config.command !== 'build') return;
      const out = path.resolve(config.root, config.build.outDir);
      const read = (name: string): Item[] =>
        publishable(
          JSON.parse(readFileSync(path.join(config.root, 'content', name), 'utf8')) as Item[],
        );
      const routes = [
        ...STATIC_ROUTES,
        ...read('cars.json').map((car) => `autos/${car.slug}`),
        ...[...read('articles-nexa.json'), ...read('articles.json')].map((article) => `articulos/${article.slug}`),
      ];
      const html = readFileSync(path.join(out, 'index.html'), 'utf8');
      for (const route of routes) {
        await mkdir(path.join(out, route), { recursive: true });
        await writeFile(path.join(out, route, 'index.html'), html);
      }
      await writeFile(path.join(out, '404.html'), html);
      if (live) await rm(path.join(out, 'samples'), { recursive: true, force: true });
    },
  };
}
