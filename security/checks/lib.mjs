// Utilidades comunes. Sin dependencias: se ejecuta con node a secas.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BLOCKING = new Set(['critical', 'high']);
const EXCEPTIONS_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'exceptions.json');

export function fingerprint(check, key) {
  return createHash('sha256').update(`${check}|${key}`).digest('hex').slice(0, 16);
}

/** Excepciones vigentes: con motivo, aprobadas por Flavio y sin vencer. */
export function activeExceptions(file = EXCEPTIONS_FILE, today = new Date().toISOString().slice(0, 10)) {
  if (!existsSync(file)) return new Set();
  const list = JSON.parse(readFileSync(file, 'utf8'));
  return new Set(
    list
      .filter((e) => e.reason && e.approvedBy === 'Flavio' && /^\d{4}-\d{2}-\d{2}$/.test(e.expires) && e.expires >= today)
      .map((e) => e.id),
  );
}

export function walk(dir, skip = () => false) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (skip(path, entry)) continue;
    if (entry.isDirectory()) out.push(...walk(path, skip));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

export function option(name, argv = process.argv.slice(2)) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

/**
 * Imprime el resultado y devuelve el código de salida.
 * El repositorio es público: en GitHub Actions solo salen categorías y cantidades.
 * Las rutas y valores solo se ven en local con --detail.
 */
export function report(name, findings, { exceptions = activeExceptions() } = {}) {
  const detail = process.argv.includes('--detail') && !process.env.GITHUB_ACTIONS;
  const open = findings.filter((f) => !exceptions.has(fingerprint(f.check, f.key)));
  const counts = new Map();
  for (const f of open) {
    const k = `${f.severity} ${f.check}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const blocking = open.filter((f) => BLOCKING.has(f.severity)).length;
  console.log(`[${name}] hallazgos: ${open.length}, bloquean: ${blocking}, con excepción: ${findings.length - open.length}`);
  for (const [k, n] of [...counts].sort()) console.log(`  ${k}: ${n}`);
  if (detail) {
    for (const f of open) console.log(`  - ${fingerprint(f.check, f.key)} ${f.severity} ${f.check} ${f.key}`);
  } else if (open.length) {
    console.log('  Para ver el detalle, ejecuta la misma prueba en local con --detail.');
  }
  return blocking ? 1 : 0;
}
