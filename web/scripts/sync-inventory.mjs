// Vuelca el inventario de Drive al catálogo (web/content/cars.json y web/public/autos).
// Recibe la hoja y las fotos YA descargadas; nada de eso entra al repositorio.
//
//   npm run sync:inventory -w web -- --sheet /ruta/inventario.csv --photos /ruta/fotos
//
// --sheet   CSV de la pestaña INVENTARIO. La primera columna es el item.
// --photos  una carpeta por auto, "#ITEM - PLACA - Marca Modelo", con las fotos sueltas.
//
// Solo se publican las fotos anotadas en inventory/photos.json, que alguien revisó antes
// (sin placas legibles, personas ni documentos). La placa solo sirve para emparejar la carpeta.
// Si el nombre de un archivo lleva la placa, en photos.json se escribe {placa}.
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  carFromRow,
  carSchema,
  carSlug,
  INVENTORY_COLUMNS,
  inventoryCode,
  inventoryStatus,
  itemOfCode,
} from '@nexa/shared';
import { convertPhoto } from './inventory/photo.mjs';
import { parseCsv } from './inventory/csv.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({ options: { sheet: { type: 'string' }, photos: { type: 'string' } } });
if (!values.sheet || !values.photos) {
  console.error('Uso: sync-inventory.mjs --sheet inventario.csv --photos carpeta');
  process.exit(2);
}
// npm ejecuta el script dentro de web/; las rutas son respecto a donde se llamó.
const from = process.env.INIT_CWD ?? process.cwd();
const sheet = resolve(from, values.sheet);
const photosDir = resolve(from, values.photos);

const [header, ...lines] = parseCsv(await readFile(sheet, 'utf8'));
const columns = header.map((name, i) => (i === 0 ? 'item' : name.trim()));
const lost = [...INVENTORY_COLUMNS, 'PLACA'].filter((name) => !columns.includes(name));
if (lost.length) {
  console.error(`A la hoja le faltan columnas: ${lost.join(', ')}`);
  process.exit(1);
}
const pick = (line, name) => line[columns.indexOf(name)] ?? '';
// Solo pasan las columnas permitidas; la placa va aparte y no sale de este proceso.
const rows = lines.map((line) => ({
  plate: pick(line, 'PLACA').replace(/[^a-z0-9]/gi, '').toUpperCase(),
  data: Object.fromEntries(INVENTORY_COLUMNS.map((name) => [name, pick(line, name)])),
}));

const carsFile = join(root, 'content', 'cars.json');
const previous = new Map(
  JSON.parse(await readFile(carsFile, 'utf8'))
    .filter((car) => !car.sample)
    .map((car) => [car.code, car]),
);
const reviewed = JSON.parse(await readFile(join(root, 'scripts', 'inventory', 'photos.json'), 'utf8'));
const folders = (await readdir(photosDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const match = /^#\s*(\d+)\s*-\s*([A-Za-z0-9]+)\s*-/.exec(entry.name);
    return match && { path: join(photosDir, entry.name), code: `NA${match[1]}`, plate: match[2].toUpperCase() };
  })
  .filter(Boolean);

const report = [];
const cars = [];
const now = new Date().toISOString();
const pad = (n) => String(n).padStart(2, '0');

/** Borra las fotos numeradas del auto; el recorte sin fondo se conserva. */
async function removePhotos(out) {
  if (!existsSync(out)) return;
  const numbered = (await readdir(out)).filter((file) => /-\d{2}-(1400|700)\.webp$/.test(file));
  await Promise.all(numbered.map((file) => rm(join(out, file))));
}

/** Fotos del auto: las nuevas si hay carpeta descargada; si no, las que ya tenía. */
async function photosFor(code, plate, before) {
  const ofItem = folders.filter((folder) => folder.code === code);
  if (ofItem.length === 0) return before?.photos ?? [];
  const folder = ofItem.find((candidate) => candidate.plate === plate);
  const out = join(root, 'public', 'autos', code.toLowerCase());
  if (!folder) {
    report.push(`${code}: la carpeta de fotos no coincide con la hoja; no se usan sus fotos`);
    await rm(out, { recursive: true, force: true });
    return [];
  }
  const list = (reviewed[code] ?? []).map((photo) => ({ ...photo, file: photo.file.replace('{placa}', plate) }));
  const found = await readdir(folder.path);
  const unreviewed = found.filter((file) => !list.some((photo) => photo.file === file));
  if (unreviewed.length) report.push(`${code}: ${unreviewed.length} foto(s) sin revisar, no se publican`);
  const absent = list.filter((photo) => !existsSync(join(folder.path, photo.file)));
  if (absent.length) {
    report.push(`${code}: faltan ${absent.length} foto(s) revisadas; se deja como estaba`);
    return before?.photos ?? [];
  }
  await removePhotos(out);
  if (list.length === 0) return [];
  await mkdir(out, { recursive: true });
  const photos = [];
  for (const [i, photo] of list.entries()) {
    const base = `${code.toLowerCase()}-${pad(i + 1)}`;
    const { large, small, width, height } = await convertPhoto(join(folder.path, photo.file), photo.cover);
    await writeFile(join(out, `${base}-1400.webp`), large);
    await writeFile(join(out, `${base}-700.webp`), small);
    const collage = photo.collage ? { collage: true } : {};
    photos.push({ url: `autos/${code.toLowerCase()}/${base}-1400.webp`, alt: photo.alt, width, height, ...collage });
  }
  return photos;
}

for (const { plate, data } of rows) {
  const code = inventoryCode(data);
  const status = inventoryStatus(data);
  if (!code || !status) continue;
  const before = previous.get(code);
  // Un vendido solo se conserva si ya estaba publicado.
  if (status === 'sold' && !before) continue;
  const { car, issues } = carFromRow(data, before?.publishedAt ?? now);
  report.push(...issues.map((issue) => `${code}: ${issue}`));
  if (!car) continue;
  const photos = await photosFor(code, plate, before);
  if (photos.length === 0) report.push(`${code}: sin fotos utilizables`);
  // El recorte y los informes no vienen de la hoja: se conservan mientras su archivo siga ahí.
  const cutout = before?.cutout && existsSync(join(root, 'public', before.cutout.url)) ? before.cutout : undefined;
  cars.push(carSchema.parse({ ...car, slug: carSlug(car), photos, cutout, reports: before?.reports }));
}

for (const code of previous.keys()) {
  if (cars.some((car) => car.code === code)) continue;
  await rm(join(root, 'public', 'autos', code.toLowerCase()), { recursive: true, force: true });
  report.push(`${code}: retirado del catálogo`);
}

cars.sort((a, b) => itemOfCode(b.code) - itemOfCode(a.code));
await writeFile(carsFile, `${JSON.stringify(cars, null, 2)}\n`);
console.log(report.join('\n'));
console.log(`Autos en el catálogo: ${cars.length}. Con fotos: ${cars.filter((c) => c.photos.length).length}.`);
