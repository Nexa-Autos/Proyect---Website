// Pruebas propias sobre los sitios ya compilados.
// Uso: node security/checks/site.mjs [--live DIR] [--test DIR] [--content web/content] [--detail]
// Antes de subir fotos o catálogo, en local: añade --deny-list <archivo con placas y nombres>.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkContent, checkDenyList, checkPublished, loadPhones, loadShared } from './catalog.mjs';
import { option, report, walk } from './lib.mjs';

const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.txt', '.xml', '.map', '.svg', '.webmanifest']);
const SIMULATION = 'Modo de prueba: no se envió a nadie';
// Los patrones van partidos para que los escáneres no los tomen por claves reales.
const SECRETS = [
  ['clave-privada', new RegExp('-----BEGIN [A-Z ]*PRIVATE' + ' KEY-----')],
  ['clave-aws', /\bAKIA[0-9A-Z]{16}\b/],
  ['token-github', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/],
  ['clave-api-google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['secreto-oauth-google', /\bGOCSPX-[0-9A-Za-z_-]{20,}/],
  ['cuenta-de-servicio', new RegExp('"type"\\s*:\\s*"service' + '_account"')],
  ['token-slack', /\bxox[baprs]-[0-9A-Za-z-]{10,}/],
];

const posix = (p) => p.split(sep).join('/');

function read(dir) {
  return walk(dir).map((path) => ({
    full: path,
    path: posix(relative(dir, path)),
    text: TEXT.has(extname(path).toLowerCase()) ? readFileSync(path, 'utf8') : null,
  }));
}

function withoutComments(html) {
  // Se repite hasta que no quede nada; un comentario sin cerrar anula el resto, como en el navegador.
  let clean = html;
  let previous;
  do {
    previous = clean;
    clean = clean.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  } while (clean !== previous);
  return clean;
}

function metas(html) {
  const clean = withoutComments(html);
  return (clean.match(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi) ?? []).map((tag) => {
    const attrs = {};
    for (const m of tag.matchAll(/([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3];
    }
    return attrs;
  });
}

/** Devuelve los problemas de una política CSP; vacío si es aceptable. */
export function cspProblems(policy) {
  const directives = new Map();
  for (const part of policy.split(';')) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) directives.set(name.toLowerCase(), values);
  }
  const script = directives.get('script-src') ?? directives.get('default-src');
  if (!script) return ['sin-default-src'];
  const problems = [];
  if (script.includes("'unsafe-inline'")) problems.push('script-inline');
  if (script.includes("'unsafe-eval'")) problems.push('script-eval');
  if (script.some((v) => ['*', 'http:', 'https:', 'data:'].includes(v))) problems.push('script-abierto');
  return problems;
}

function collectSamples(contentDir) {
  const found = new Set();
  const visit = (value) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!value || typeof value !== 'object') return;
    if (value.sample === true) {
      for (const key of ['slug', 'code', 'id', 'title']) {
        const v = value[key];
        if (typeof v === 'string' && (v.length >= 10 || /^NX-\d{4}$/.test(v))) found.add(v);
      }
    }
    Object.values(value).forEach(visit);
  };
  for (const file of walk(contentDir)) {
    if (file.endsWith('.json')) visit(JSON.parse(readFileSync(file, 'utf8')));
  }
  return [...found];
}

export function checkSite(env, dir, { samples = [], otherApiUrl, phones } = {}) {
  const findings = [];
  const add = (severity, check, key) => findings.push({ severity, check: `${env}:${check}`, key });
  const files = read(dir);
  const pages = files.filter((f) => f.path.endsWith('.html'));
  if (!pages.length) add('high', 'sin-paginas', 'no hay ningún .html en la carpeta');

  for (const page of pages) {
    const tags = metas(page.text);
    const csp = tags.find((t) => t['http-equiv']?.toLowerCase() === 'content-security-policy');
    if (!csp) add('high', 'csp-ausente', page.path);
    else for (const p of cspProblems(csp.content ?? '')) add('high', `csp-${p}`, page.path);
    const noindex = tags.some((t) => t.name?.toLowerCase() === 'robots' && /noindex/i.test(t.content ?? ''));
    // En LIVE es obligatorio solo mientras no haya dominio, por eso informa y no bloquea.
    if (!noindex) add(env === 'test' ? 'high' : 'medium', 'sin-noindex', page.path);
  }

  for (const file of files) {
    if (/(^|\/)\.env(\.|$)/.test(file.path) || /\.(pem|key|p12|pfx)$/i.test(file.path)) {
      add('critical', 'archivo-sensible', file.path);
    }
    if (file.path.endsWith('.map')) add('medium', 'source-map', file.path);
    if (file.text === null) continue;
    for (const [name, pattern] of SECRETS) {
      if (pattern.test(file.text)) add('critical', name, file.path);
    }
    if (otherApiUrl && file.text.includes(otherApiUrl)) add('high', 'url-del-otro-entorno', file.path);
    if (env === 'test') continue;

    if (/test\.nexaautos\.com|\/Proyect---Website\/test\//.test(file.text)) add('high', 'url-del-otro-entorno', file.path);
    if (file.text.includes('nexa:test:')) add('medium', 'prefijo-del-otro-entorno', file.path);
    if (file.text.includes(SIMULATION)) add('high', 'formulario-simula-exito', file.path);
    if (/\bsample["'`]?\s*:\s*(true|!0)\b/.test(file.text)) add('high', 'datos-de-ejemplo', file.path);
    for (const sample of samples) {
      if (file.text.includes(sample) || file.path.includes(sample)) add('high', 'datos-de-ejemplo', `${file.path} (${sample})`);
    }
  }
  if (env === 'test' && files.some((f) => f.text?.includes('nexa:live:') && !f.text.includes('nexa:test:'))) {
    add('medium', 'prefijo-del-otro-entorno', 'almacenamiento');
  }
  for (const f of checkPublished(files, { phones })) findings.push({ ...f, check: `${env}:${f.check}` });
  return findings;
}

async function main() {
  const live = option('--live');
  const test = option('--test');
  if (!live && !test) {
    console.error('Uso: site.mjs [--live DIR] [--test DIR] [--content DIR] [--deny-list ARCHIVO] [--detail]');
    process.exit(2);
  }
  for (const dir of [live, test].filter(Boolean)) {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      console.error('La carpeta a revisar no existe.');
      process.exit(2);
    }
  }
  const content = option('--content') ?? join('web', 'content');
  let samples = [];
  if (live && existsSync(content)) samples = collectSamples(content);
  else if (live) console.log('Aviso: no se encontró la carpeta de contenido; solo se busca la marca "sample".');
  const phones = loadPhones(content);

  const findings = [];
  if (live) findings.push(...checkSite('live', live, { samples, phones, otherApiUrl: process.env.TEST_API_URL }));
  if (test) findings.push(...checkSite('test', test, { phones, otherApiUrl: process.env.LIVE_API_URL }));

  if (existsSync(content)) {
    const { shared, missing } = await loadShared(content);
    // Sin contrato compilado no se puede asegurar qué campos salen: no se publica.
    if (missing) findings.push({ severity: 'high', check: 'contrato-sin-compilar', key: 'shared/dist' });
    findings.push(...checkContent(content, { shared, phones }));
  } else {
    console.log('Aviso: sin carpeta de contenido no se revisa el catálogo de origen.');
  }

  const denyList = option('--deny-list');
  if (denyList) {
    const roots = [live, test, existsSync(content) ? content : undefined].filter(Boolean);
    findings.push(...checkDenyList(denyList, roots.flatMap(read)));
  }
  process.exit(report('sitio', findings));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
