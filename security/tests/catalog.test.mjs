// Privacidad del catálogo: se plantan datos inventados y se comprueba que se detectan.
// Los valores se arman por partes para que ningún escáner los tome por reales.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import {
  allowedPhones,
  checkContent,
  checkDenyList,
  checkPublished,
  foreignPhones,
  hasDriveReference,
  imageMetadata,
} from '../checks/catalog.mjs';
import { checkDrive } from '../checks/repo.mjs';

const PHONE = '9' + '12 345 678';
const PLATE = 'ZZZ' + '-000';
const DRIVE_ID = '1' + 'aB3'.repeat(11);

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'nexa-'));
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data);
  }
  return dir;
}
const asFiles = (files) => {
  const dir = folder(files);
  return Object.entries(files).map(([path, data]) => ({
    path,
    full: join(dir, path),
    text: typeof data === 'string' ? data : null,
  }));
};
const names = (findings) => [...new Set(findings.map((f) => f.check))].sort();

const chunk = (type, size = 2) => {
  const head = Buffer.alloc(8);
  head.write(type, 0, 'latin1');
  head.writeUInt32LE(size, 4);
  return Buffer.concat([head, Buffer.alloc(size + (size % 2))]);
};
const webp = (...types) =>
  Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'), ...types.map((t) => chunk(t))]);
const jpeg = (marker) => Buffer.from([0xff, 0xd8, 0xff, marker, 0, 4, 0, 0, 0xff, 0xda, 0, 2]);

test('lee los metadatos de una foto por su contenido', () => {
  assert.deepEqual([...imageMetadata(webp('VP8 '))], []);
  assert.deepEqual([...imageMetadata(webp('VP8 ', 'EXIF'))], ['datos']);
  assert.deepEqual([...imageMetadata(webp('ICCP', 'VP8 '))], ['perfil']);
  assert.deepEqual([...imageMetadata(jpeg(0xe1))], ['datos']);
  assert.deepEqual([...imageMetadata(jpeg(0xe0))], []);
  assert.equal(imageMetadata(Buffer.from('no es una imagen')), null);
});

test('solo admite los teléfonos de site.config.ts', () => {
  const allowed = allowedPhones("whatsapp: '51" + "912345678' as string | null");
  assert.equal(foreignPhones(`wa.me/51912345678 o +51 ${PHONE}`, allowed).length, 0);
  assert.equal(foreignPhones(`llama al ${PHONE}`).length, 1);
  assert.equal(foreignPhones('placeholder "987 654 321", 1.912345678, x912345678').length, 0);
});

test('reconoce enlaces e identificadores de Drive sin confundir otras cadenas', () => {
  assert.ok(hasDriveReference(`folder="${DRIVE_ID}"`));
  assert.ok(hasDriveReference('https://drive.google' + '.com/drive/folders/x'));
  assert.ok(!hasDriveReference(`sha512-${DRIVE_ID}== y ${'1'.repeat(40)}`));
  assert.equal(checkDrive('web/scripts/sync.mjs', `const id = '${DRIVE_ID}';`).length, 1);
  assert.equal(checkDrive('package-lock.json', DRIVE_ID).length, 0);
});

test('bloquea lo publicado con datos internos', () => {
  const found = checkPublished(
    asFiles({
      'assets/a.js': `"${PHONE}";"DNI: ${'1234' + '5678'}";"${DRIVE_ID}"`,
      'autos/na1591-01-1400.webp': webp('VP8 ', 'EXIF'),
      'autos/#1591 - x.webp': webp('VP8 '),
    }),
  );
  assert.deepEqual(names(found), [
    'dni',
    'foto-con-metadatos',
    'identificador-de-drive',
    'nombre-de-drive',
    'telefono-no-autorizado',
  ]);
  assert.ok(!JSON.stringify(found).includes(PHONE), 'el hallazgo no repite el dato');
  assert.deepEqual(checkPublished(asFiles({ 'autos/na1591-01-700.webp': webp('VP8 ') })), []);
});

test('ningún documento sale sin aprobar ese archivo exacto', () => {
  const [one] = checkPublished(asFiles({ 'reports/na1591.pdf': Buffer.from('%PDF-1.7 uno') }));
  const [two] = checkPublished(asFiles({ 'reports/na1591.pdf': Buffer.from('%PDF-1.7 dos') }));
  assert.equal(one.check, 'documento-sin-aprobar');
  assert.notEqual(one.key, two.key);
  assert.deepEqual(names(checkPublished(asFiles({ 'a/disfrazado.bin': Buffer.from('%PDF-1.4') }))), ['documento-sin-aprobar']);
});

test('revisa el catálogo de origen', () => {
  const car = {
    code: 'NA1591',
    slug: 'marca-modelo-2022-na1591',
    model: 'GLA 180',
    drivetrain: '4x2',
    drivenWheels: 'fwd',
    publishedAt: '2026-12-26T15:00:00.000Z',
    priceUsd: 62900,
    photos: [{ url: 'inventario/na1591-01-1400.webp', alt: 'Frente' }],
  };
  const shared = { carSchema: { safeParse: (c) => ({ success: !('extra' in c) }) }, carSlug: () => car.slug };
  assert.deepEqual(checkContent(folder({ 'cars.json': JSON.stringify([car]) }), { shared }), []);

  const bad = {
    ...car,
    extra: 1,
    driveFolderId: 'x',
    placa: PLATE,
    slug: 'otro',
    description: `Placa ${PLATE}`,
    photos: [{ url: 'inventario/abc.jpg', alt: '' }],
    cutout: { url: 'inventario/otro.png', alt: '' },
  };
  assert.deepEqual(names(checkContent(folder({ 'cars.json': JSON.stringify([bad]) }), { shared })), [
    'campo-interno',
    'fuera-del-contrato',
    'nombre-de-foto-fuera-de-regla',
    'posible-placa',
    'slug-fuera-de-regla',
  ]);
});

test('compara con la lista local sin repetir el valor', () => {
  const list = join(folder({ 'lista.txt': `${PLATE}\nNombre Inventado\n` }), 'lista.txt');
  const found = checkDenyList(list, asFiles({ 'a.js': 'zzz000 y nombre   inventado', 'b.js': 'nada' }));
  assert.equal(found.length, 2);
  assert.ok(!/ZZZ|Inventado/i.test(JSON.stringify(found)));
});
