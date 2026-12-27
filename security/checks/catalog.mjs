// Privacidad del catálogo: lo que sale del inventario no puede publicar datos internos.
// Los hallazgos nunca incluyen el valor encontrado, solo dónde está.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { walk } from './lib.mjs';

// Columnas internas del inventario: no deben existir como campo, diga lo que diga el contrato.
const FORBIDDEN_KEY = /^(placa|plate|dni|client|cliente|owner|propietari|comprador|buyer|asesor|advisor|telefono|teléfono|phone|celular|comision|comisión|commission|ganancia|margin|precioestimado|estimatedprice|nota|notes?$|clickup|drive(id|url|link|file|folder)|fileid|folderid)/i;
// Ejemplos de los campos de los formularios, no son de nadie.
const PLACEHOLDER_PHONES = new Set(['999999999', '987654321']);
const PHONE = /(?<![\w.])(?:(?:\+|00)?51[\s-]?)?(9\d{2})([\s-]?)(\d{3})\2(\d{3})(?![\w.])/g;
const PLATE = /(?<![A-Za-z0-9])[A-Z][A-Z0-9]{2}-?\d{3}(?![A-Za-z0-9])/;
const DNI_LABEL = /\bDNI\b[\s:#.°º"'-]{0,6}\d{8}(?!\d)/i;
const EIGHT_DIGITS = /(?<![\d.])\d{8}(?![\d.])/;
const LINK = /(?:https?:)?\/\/[^\s"'`<>()\\]+/g;
const DRIVE_HOSTS = new Set(['drive.google.com', 'docs.google.com', 'drive.usercontent.google.com']);
const DRIVE_ID = /(?<![\w+/=-])1[A-Za-z0-9_-]{32,43}(?![\w+/=-])/g;
const PHOTO_URL = /^(?:(?:[a-z]+|na\d+)\/)*na\d+-\d{2}-(?:1400|700)\.webp$/;
const SAMPLE_URL = /^samples\/[\w-]+\.svg$/;
const CUTOUT_URL = /^(?:(?:[a-z]+|na\d+)\/)*na\d+-sin-fondo\.webp$/;
const DOCUMENT = /\.(pdf|docx?|odt|rtf|pages)$/i;
// Campos con formato propio, que se revisan aparte.
const NOT_FREE_TEXT = new Set(['code', 'slug', 'url', 'publishedAt', 'youtubeId', 'id']);

const hasDriveId = (text) =>
  (text.match(DRIVE_ID) ?? []).some((id) => /[A-Z]/.test(id) && /[a-z]/.test(id) && /\d/.test(id));

/** Cada enlace se interpreta como URL: cuenta el host real, no un parecido dentro del texto. */
function isDriveLink(link) {
  const url = URL.parse(link, 'https://base.invalid');
  if (!url) return false;
  return DRIVE_HOSTS.has(url.hostname) || (/^lh\d\.googleusercontent\.com$/.test(url.hostname) && url.pathname.startsWith('/d/'));
}

export const hasDriveReference = (text) => (text.match(LINK) ?? []).some(isDriveLink) || hasDriveId(text);

/** Celulares de Perú presentes en el texto que no son los de site.config.ts. */
export function foreignPhones(text, allowed = new Set()) {
  return [...text.matchAll(PHONE)]
    .map((m) => m[1] + m[3] + m[4])
    .filter((phone) => !allowed.has(phone) && !PLACEHOLDER_PHONES.has(phone));
}

export function allowedPhones(siteConfigText) {
  return new Set([...siteConfigText.matchAll(PHONE)].map((m) => m[1] + m[3] + m[4]));
}

/** Qué metadatos trae una imagen, mirando su contenido y no su nombre. */
export function imageMetadata(data) {
  const found = new Set();
  const tag = (from, length) => data.toString('latin1', from, from + length);
  if (data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i + 4 <= data.length && data[i] === 0xff && data[i + 1] !== 0xda) {
      const marker = data[i + 1];
      if (marker === 0xe1 || marker === 0xed || marker === 0xfe) found.add('datos');
      if (marker === 0xe2) found.add('perfil');
      i += 2 + data.readUInt16BE(i + 2);
    }
  } else if (tag(1, 3) === 'PNG') {
    for (let i = 8; i + 8 <= data.length; i += 12 + data.readUInt32BE(i)) {
      const type = tag(i + 4, 4);
      if (['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) found.add('datos');
      if (type === 'iCCP') found.add('perfil');
    }
  } else if (tag(0, 4) === 'RIFF' && tag(8, 4) === 'WEBP') {
    for (let i = 12; i + 8 <= data.length; i += 8 + data.readUInt32LE(i + 4) + (data.readUInt32LE(i + 4) % 2)) {
      const type = tag(i, 4);
      if (type === 'EXIF' || type === 'XMP ') found.add('datos');
      if (type === 'ICCP') found.add('perfil');
    }
  } else {
    return null;
  }
  return found;
}

const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const RAW_PHOTO = new Set(['.heic', '.heif', '.tif', '.tiff']);

export const isDocument = (path, data) => DOCUMENT.test(path) || data.subarray(0, 5).toString('latin1') === '%PDF-';

/**
 * Los informes originales traen placa y nombre del cliente. Ningún documento sale
 * sin que Flavio apruebe ese archivo exacto (excepción en exceptions.json): la huella
 * incluye el contenido, así que cambiarlo anula la aprobación.
 */
export function documentFinding(path, data) {
  const digest = createHash('sha256').update(data).digest('hex').slice(0, 16);
  return { severity: 'high', check: 'documento-sin-aprobar', key: `${path} ${digest}` };
}

/** Revisa los archivos publicados (texto, nombres, documentos y fotos). */
export function checkPublished(files, { phones = new Set() } = {}) {
  const findings = [];
  const add = (severity, check, key) => findings.push({ severity, check, key });
  for (const file of files) {
    const extension = extname(file.path).toLowerCase();
    if (file.path.includes('#') || hasDriveReference(file.path)) add('high', 'nombre-de-drive', file.path);
    if (RAW_PHOTO.has(extension)) add('high', 'foto-original', file.path);
    const data = readFileSync(file.full);
    if (isDocument(file.path, data)) findings.push(documentFinding(file.path, data));
    if (IMAGE.has(extension)) {
      if (PLATE.test(file.path)) add('high', 'placa-en-nombre', file.path);
      const meta = imageMetadata(data);
      // El logo y el favicon son PNG: sus metadatos informan; los de una foto bloquean.
      const photo = extension !== '.png';
      if (meta === null) add(photo ? 'high' : 'medium', 'imagen-ilegible', file.path);
      else if (meta.has('datos')) add(photo ? 'high' : 'medium', 'foto-con-metadatos', file.path);
      else if (meta.has('perfil')) add('medium', 'foto-con-perfil-de-color', file.path);
    }
    if (file.text === null) continue;
    if (foreignPhones(file.text, phones).length) add('high', 'telefono-no-autorizado', file.path);
    if (DNI_LABEL.test(file.text)) add('critical', 'dni', file.path);
    if (hasDriveReference(file.text)) add('high', 'identificador-de-drive', file.path);
  }
  return findings;
}

/** Revisa el contenido de origen (web/content), que es lo que acaba dentro del paquete. */
export function checkContent(contentDir, { shared, phones = new Set() } = {}) {
  const findings = [];
  const add = (severity, check, key) => findings.push({ severity, check, key });

  const visit = (value, at, key) => {
    if (typeof value === 'string') {
      if (foreignPhones(value, phones).length) add('high', 'telefono-no-autorizado', at);
      if (DNI_LABEL.test(value)) add('critical', 'dni', at);
      if (hasDriveReference(value)) add('high', 'identificador-de-drive', at);
      if (!NOT_FREE_TEXT.has(key)) {
        if (PLATE.test(value)) add('high', 'posible-placa', at);
        if (EIGHT_DIGITS.test(value)) add('high', 'posible-dni', at);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, `${at}[${i}]`, key));
    } else if (value && typeof value === 'object') {
      for (const [name, item] of Object.entries(value)) {
        if (FORBIDDEN_KEY.test(name.replace(/[_\s-]/g, ''))) add('critical', 'campo-interno', `${at}.${name}`);
        visit(item, `${at}.${name}`, name);
      }
    }
  };

  for (const file of walk(contentDir).filter((f) => f.endsWith('.json'))) {
    const name = file.slice(contentDir.length + 1);
    const data = JSON.parse(readFileSync(file, 'utf8'));
    visit(data, name, '');
    if (name !== 'cars.json') continue;
    data.forEach((car, i) => {
      const at = `cars.json[${i}]`;
      // El contrato es estricto: un campo de más hace fallar la validación.
      if (shared && !shared.carSchema.safeParse(car).success) add('high', 'fuera-del-contrato', at);
      // El slug sale solo de marca, modelo, versión, año y código: nada más puede colarse en él.
      if (shared?.carSlug && car.slug !== shared.carSlug(car)) add('high', 'slug-fuera-de-regla', at);
      for (const photo of car.photos ?? []) {
        // Los dibujos propios (samples/) sirven también para autos sin foto.
        const ok = PHOTO_URL.test(photo.url) || SAMPLE_URL.test(photo.url);
        if (!ok) add('high', 'nombre-de-foto-fuera-de-regla', at);
      }
      if (car.cutout && !CUTOUT_URL.test(car.cutout.url)) add('high', 'nombre-de-foto-fuera-de-regla', at);
    });
  }
  return findings;
}

/**
 * Comparación local con placas y nombres reales: un valor por línea en un archivo
 * que nunca se sube. Se informa el número de línea, no el valor.
 */
export function checkDenyList(listFile, files) {
  const entries = readFileSync(listFile, 'utf8')
    .split('\n')
    .map((line, i) => ({ value: line.trim(), line: i + 1 }))
    .filter((e) => e.value.length >= 5);
  const patterns = entries.map(({ value, line }) => {
    const plate = /\d/.test(value) && value.replace(/[\s-]/g, '').length <= 7;
    const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const body = plate
      ? [...value.replace(/[\s-]/g, '')].map(escape).join('[\\s_-]?')
      : value.split(/\s+/).map(escape).join('[\\s_-]+');
    return { line, pattern: new RegExp(`(?<![A-Za-z0-9])${body}(?![A-Za-z0-9])`, 'i') };
  });
  const findings = [];
  for (const file of files) {
    for (const { line, pattern } of patterns) {
      if (pattern.test(file.path) || (file.text !== null && pattern.test(file.text))) {
        findings.push({ severity: 'critical', check: 'dato-del-inventario', key: `${file.path} (línea ${line})` });
      }
    }
  }
  return findings;
}

/** Contrato compilado de la misma rama que el contenido. */
export async function loadShared(contentDir) {
  const root = resolve(contentDir, '..', '..');
  if (!existsSync(join(root, 'shared', 'package.json'))) return { shared: null, missing: false };
  const entry = join(root, 'shared', 'dist', 'index.js');
  if (!existsSync(entry)) return { shared: null, missing: true };
  return { shared: await import(pathToFileURL(entry).href), missing: false };
}

export function loadPhones(contentDir) {
  const config = join(dirname(resolve(contentDir)), 'src', 'site.config.ts');
  return existsSync(config) ? allowedPhones(readFileSync(config, 'utf8')) : new Set();
}
