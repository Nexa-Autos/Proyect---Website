// Genera el contenido de ejemplo (web/content y web/public/samples). Uso: node web/scripts/sample-content.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const write = (path, text) => writeFileSync(fileURLToPath(new URL(path, root)), text);
mkdirSync(fileURLToPath(new URL('content/', root)), { recursive: true });
mkdirSync(fileURLToPath(new URL('public/samples/', root)), { recursive: true });

// Siluetas propias mientras no lleguen las fotos reales.
const SHAPES = {
  suv: 'M90 300h60m140 0h220m140 0h60c20 0 30-12 30-30v-45c0-22-14-36-42-42l-92-18-70-55c-14-11-30-16-52-16H262c-24 0-40 8-54 26l-48 62-52 12c-22 6-32 18-32 40v36c0 20 8 30 30 30',
  sedan: 'M80 300h70m140 0h220m140 0h70c20 0 30-12 30-30v-30c0-22-14-34-42-40l-110-16-80-50c-14-9-30-14-52-14h-130c-24 0-42 6-60 20l-70 52-66 14c-22 6-32 18-32 38v26c0 20 10 30 32 30',
  pickup: 'M90 300h60m140 0h220m140 0h60c14 0 22-8 22-22v-92H548l-12-10-60-58c-10-10-24-14-42-14H300c-20 0-32 8-40 24l-30 62-112 18c-28 6-42 20-42 44v26c0 14 8 22 22 22',
  hatchback: 'M100 300h55m140 0h210m140 0h50c18 0 28-12 28-30v-60l-40-78c-8-16-22-22-40-22H300c-24 0-44 8-62 24l-62 58-60 16c-22 6-32 18-32 38v26c0 18 8 28 26 28',
};
const car = (shape, tone, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${label}"><rect width="800" height="600" fill="${tone.bg}"/><g transform="translate(0 60)" fill="none" stroke="${tone.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${SHAPES[shape]}"/><circle cx="220" cy="300" r="62"/><circle cx="580" cy="300" r="62"/><circle cx="220" cy="300" r="26"/><circle cx="580" cy="300" r="26"/><path d="M40 366h720" opacity=".35"/></g></svg>\n`;

const TONES = [
  { bg: '#e3eaf4', line: '#0a3a7a' },
  { bg: '#d9e2ef', line: '#072a5a' },
  { bg: '#edf1f7', line: '#3b5c8f' },
];
for (const shape of Object.keys(SHAPES))
  TONES.forEach((tone, i) => write(`public/samples/${shape}-${i + 1}.svg`, car(shape, tone, 'Imagen de ejemplo')));
write('public/samples/cover.svg', car('suv', TONES[0], 'Imagen de ejemplo'));

const slug = (...parts) =>
  parts.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// marca, modelo, versión, carrocería, año, km, precio, transmisión, tracción, combustible, motor, HP, estado
const CARS = [
  ['BMW', 'X5', 'xDrive40i', 'suv', 2022, 28500, 62900, 'automatic', 'awd', 'gasoline', '3.0 L turbo', 335, 'available'],
  ['Audi', 'Q5', '45 TFSI', 'suv', 2021, 34200, 36500, 'automatic', 'awd', 'gasoline', '2.0 L turbo', 261, 'available'],
  ['Toyota', 'Land Cruiser Prado', '', 'suv', 2022, 41000, 58000, 'automatic', '4x4', 'diesel', '2.8 L turbodiésel', 201, 'reserved'],
  ['Mercedes-Benz', 'C 200', '', 'sedan', 2021, 30800, 33900, 'automatic', '4x2', 'gasoline', '1.5 L turbo', 204, 'available'],
  ['Porsche', 'Macan', '', 'suv', 2020, 39600, 54500, 'automatic', 'awd', 'gasoline', '2.0 L turbo', 248, 'available'],
  ['Ford', 'Ranger', 'Raptor', 'pickup', 2022, 25100, 47900, 'automatic', '4x4', 'diesel', '2.0 L biturbo', 213, 'available'],
  ['Volvo', 'XC60', 'Recharge', 'suv', 2022, 22300, 48900, 'automatic', 'awd', 'hybrid', '2.0 L híbrido', 455, 'available'],
  ['BMW', '320i', 'Sport Line', 'sedan', 2020, 45800, 28900, 'automatic', '4x2', 'gasoline', '2.0 L turbo', 184, 'available'],
  ['Audi', 'A4', '40 TFSI', 'sedan', 2021, 27600, 31500, 'automatic', '4x2', 'gasoline', '2.0 L turbo', 190, 'available'],
  ['Toyota', 'Hilux', 'SRV', 'pickup', 2023, 18900, 39900, 'manual', '4x4', 'diesel', '2.8 L turbodiésel', 201, 'available'],
  ['Mercedes-Benz', 'GLC 300', '', 'suv', 2021, 36700, 45900, 'automatic', 'awd', 'gasoline', '2.0 L turbo', 258, 'available'],
  ['Volkswagen', 'Golf', 'GTI', 'hatchback', 2021, 29400, 29500, 'manual', '4x2', 'gasoline', '2.0 L turbo', 241, 'available'],
  ['Lexus', 'NX', '350h', 'suv', 2023, 14200, 52500, 'automatic', 'awd', 'hybrid', '2.5 L híbrido', 240, 'available'],
  ['Land Rover', 'Defender', '110', 'suv', 2022, 31900, 69900, 'automatic', '4x4', 'diesel', '3.0 L turbodiésel', 249, 'available'],
  ['Mazda', 'CX-5', 'Signature', 'suv', 2022, 26800, 30900, 'automatic', 'awd', 'gasoline', '2.5 L turbo', 228, 'sold'],
];

const cars = CARS.map(([brand, model, version, bodyType, year, km, priceUsd, transmission, drivetrain, fuel, engine, powerHp, status], i) => {
  const code = `NX-${String(i + 1).padStart(4, '0')}`;
  const shape = bodyType === 'suv' || bodyType === 'sedan' || bodyType === 'pickup' ? bodyType : 'hatchback';
  const name = [brand, model, version].filter(Boolean).join(' ');
  return {
    code,
    slug: slug(brand, model, version, year, code),
    brand,
    model,
    ...(version && { version }),
    bodyType,
    year,
    km,
    priceUsd,
    transmission,
    drivetrain,
    fuel,
    engine,
    powerHp,
    colorExterior: ['Negro', 'Blanco', 'Gris', 'Azul'][i % 4],
    colorInterior: ['Cuero negro', 'Cuero marrón', 'Cuero beige'][i % 3],
    city: 'Lima',
    status,
    description: `Auto de ejemplo. Aquí irá la descripción de este ${name}: estado general, historia y lo que lo hace especial.`,
    history: ['Un solo dueño', 'Mantenimientos en concesionario', 'SOAT vigente', 'Sin papeletas pendientes'],
    equipment: ['Asientos eléctricos', 'Cámara de retroceso', 'Apple CarPlay y Android Auto', 'Control crucero', 'Faros LED'],
    photos: [1, 2, 3].map((n) => ({
      url: `samples/${shape}-${n}.svg`,
      alt: `${name}, imagen de ejemplo ${n}`,
      width: 800,
      height: 600,
    })),
    publishedAt: new Date(Date.UTC(2026, 11, 26 - i, 15)).toISOString(),
    sample: true,
  };
});

const ARTICLES = [
  ['Seminuevos de gama alta en Perú: qué busca hoy el comprador', 'market', true],
  ['Qué revisar antes de comprar un seminuevo', 'buying', false],
  ['Cómo preparar tu auto antes de venderlo', 'selling', false],
  ['Qué influye en el precio de reventa', 'market', false],
  ['Transferencia vehicular en Perú, paso a paso', 'paperwork', false],
  ['SUV premium: en qué fijarse antes de elegir', 'models', false],
  ['Intermediación o venta rápida: cuál te conviene', 'selling', false],
];
const cover = { url: 'samples/cover.svg', alt: 'Imagen de ejemplo del artículo', width: 800, height: 600 };
const articles = ARTICLES.map(([title, category, featured], i) => ({
  slug: slug(title),
  title,
  summary: 'Texto de ejemplo: resumen de dos líneas que explica de qué trata el artículo.',
  category,
  publishedAt: new Date(Date.UTC(2026, 11, 20 - i, 15)).toISOString(),
  featured,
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

write('content/cars.json', `${JSON.stringify(cars, null, 2)}\n`);
write('content/articles.json', `${JSON.stringify(articles, null, 2)}\n`);
write('content/videos.json', `${JSON.stringify(videos, null, 2)}\n`);
