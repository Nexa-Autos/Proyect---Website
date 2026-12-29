// Genera artículos y videos de ejemplo. Uso: node web/scripts/sample-content.mjs
// Los artículos reales están en content/articles-nexa.json y este script no los toca.
// Los autos salen del inventario: ver sync-inventory.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const write = (path, text) => writeFileSync(fileURLToPath(new URL(path, root)), text);
mkdirSync(fileURLToPath(new URL('content/', root)), { recursive: true });
mkdirSync(fileURLToPath(new URL('public/samples/', root)), { recursive: true });

// Dibujo propio para las portadas de ejemplo.
const SHAPES = {
  suv: 'M90 300h60m140 0h220m140 0h60c20 0 30-12 30-30v-45c0-22-14-36-42-42l-92-18-70-55c-14-11-30-16-52-16H262c-24 0-40 8-54 26l-48 62-52 12c-22 6-32 18-32 40v36c0 20 8 30 30 30',
};
const car = (shape, tone, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${label}"><g transform="translate(0 60)" fill="none" stroke="${tone.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${SHAPES[shape]}"/><circle cx="220" cy="300" r="62"/><circle cx="580" cy="300" r="62"/><circle cx="220" cy="300" r="26"/><circle cx="580" cy="300" r="26"/><path d="M40 366h720" opacity=".35"/></g></svg>\n`;

const TONE = { line: '#4a7fc8' };
write('public/samples/cover.svg', car('suv', TONE, 'Imagen de ejemplo'));

const slug = (...parts) =>
  parts.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const ARTICLES = [
  ['Seminuevos de gama alta en Perú: qué busca hoy el comprador', 'market'],
  ['Qué revisar antes de comprar un seminuevo', 'buying'],
  ['Cómo preparar tu auto antes de venderlo', 'selling'],
  ['Qué influye en el precio de reventa', 'market'],
  ['Transferencia vehicular en Perú, paso a paso', 'paperwork'],
  ['SUV premium: en qué fijarse antes de elegir', 'models'],
  ['Intermediación o venta rápida: cuál te conviene', 'selling'],
];
const cover = { url: 'samples/cover.svg', alt: 'Imagen de ejemplo del artículo', width: 800, height: 600 };
const articles = ARTICLES.map(([title, category], i) => ({
  slug: slug(title),
  title,
  summary: 'Texto de ejemplo: resumen de dos líneas que explica de qué trata el artículo.',
  category,
  publishedAt: new Date(Date.UTC(2026, 11, 20 - i, 15)).toISOString(),
  featured: false,
  cover,
  blocks: [
    { type: 'paragraph', text: 'Este es un texto de ejemplo para ver cómo se lee un artículo. El contenido real lo escribirá el equipo de Nexa Autos.' },
    { type: 'heading', text: 'Historial de mantenimiento' },
    { type: 'paragraph', text: 'Pide las constancias de servicio y confirma que las revisiones se hayan hecho a tiempo. Un historial completo también ayuda cuando decidas vender.' },
    { type: 'heading', text: 'Documentos en regla' },
    { type: 'list', items: ['Información registral en SUNARP', 'Papeletas pendientes', 'SOAT y revisión técnica cuando corresponda'] },
    { type: 'image', image: cover },
    { type: 'heading', text: 'Prueba de manejo e inspección' },
    { type: 'paragraph', text: 'Maneja el auto en distintas condiciones y, si tienes dudas, solicita una inspección mecánica independiente.' },
  ],
  sample: true,
}));

// El video de prueba es la demostración oficial del reproductor de YouTube.
const videos = [
  ['Recorrido completo: el auto destacado del mes', 'tours'],
  ['Cómo tasamos un auto', 'tips'],
  ['Primeras impresiones al volante', 'reviews'],
  ['Consejos para vender mejor', 'tips'],
  ['Sedán ejecutivo, por dentro y por fuera', 'tours'],
  ['SUV híbrida: lo que hay que saber', 'reviews'],
].map(([title, category], i) => ({
  id: `video-${i + 1}`,
  youtubeId: 'M7lc1UVf-VE',
  title,
  category,
  publishedAt: new Date(Date.UTC(2026, 11, 18 - i, 15)).toISOString(),
  sample: true,
}));

write('content/articles.json', `${JSON.stringify(articles, null, 2)}\n`);
write('content/videos.json', `${JSON.stringify(videos, null, 2)}\n`);
