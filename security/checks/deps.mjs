// Dependencias vulnerables según npm audit, sin publicar cuáles son.
// Uso: node security/checks/deps.mjs [--detail]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { report } from './lib.mjs';

const LEVELS = { critical: 'critical', high: 'high', moderate: 'medium', low: 'low', info: 'low' };

export function fromAudit(audit) {
  return Object.values(audit.vulnerabilities ?? {}).map((v) => ({
    severity: LEVELS[v.severity] ?? 'high',
    check: 'dependencia-vulnerable',
    key: `${v.name} ${v.range}`,
  }));
}

function main() {
  if (!existsSync('package.json')) {
    console.log('[dependencias] todavía no hay package.json: nada que revisar.');
    return;
  }
  if (!existsSync('package-lock.json')) {
    console.log('[dependencias] falta package-lock.json: no se puede revisar.');
    process.exit(1);
  }
  const run = spawnSync('npm', ['audit', '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let audit;
  try {
    audit = JSON.parse(run.stdout);
  } catch {
    audit = null;
  }
  // Si la consulta falla, la prueba falla: no se da por buena una revisión que no se hizo.
  if (!audit?.metadata) {
    console.log('[dependencias] npm audit no respondió.');
    process.exit(1);
  }
  process.exit(report('dependencias', fromAudit(audit)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
