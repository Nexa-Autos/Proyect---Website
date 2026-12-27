// Revisa el propio repositorio: workflows y archivos que nunca deben subirse.
// Uso: node security/checks/repo.mjs [--root DIR] [--detail]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { documentFinding, hasDriveReference, isDocument } from './catalog.mjs';
import { option, report } from './lib.mjs';

const SENSITIVE = /(^|\/)(\.env(\.(?!example$|sample$)[\w.-]+)?|[\w.-]*service[-_]?account[\w.-]*\.json|client_secret[\w.-]*\.json|id_rsa|id_ed25519|[\w.-]+\.(pem|p12|pfx|key|tfstate|tfstate\.backup))$/i;
const PERSONAL = /\.(csv|xlsx?|sql|sqlite3?|db)$/i;

export function checkWorkflow(name, text) {
  const findings = [];
  const add = (severity, check, key) => findings.push({ severity, check, key: `${name}: ${key}` });
  const body = text.replace(/^\s*#.*$/gm, '');
  if (!/^permissions:/m.test(body)) add('high', 'workflow-sin-permisos', 'falta permissions');
  if (/write-all/.test(body)) add('high', 'workflow-permisos-amplios', 'write-all');
  if (/\bpull_request_target\b/.test(body)) add('high', 'workflow-pull-request-target', 'pull_request_target');
  for (const [, ref] of body.matchAll(/^\s*(?:-\s*)?uses:\s*["']?([^\s"'#]+)/gm)) {
    if (ref.startsWith('./')) continue;
    const pinned = ref.startsWith('docker://') ? /@sha256:[0-9a-f]{64}$/.test(ref) : /@[0-9a-f]{40}$/.test(ref);
    if (!pinned) add('high', 'accion-sin-fijar', ref);
  }
  // Texto escrito por terceros no debe pegarse dentro de un comando.
  const lines = body.split('\n');
  let runIndent = null;
  for (const line of lines) {
    const indent = line.search(/\S/);
    const start = line.match(/^(\s*(?:-\s+)?)run:\s*(.*)$/);
    if (start) runIndent = start[1].length;
    else if (runIndent !== null && indent >= 0 && indent <= runIndent) runIndent = null;
    if (runIndent !== null && /\$\{\{\s*github\.(head_ref|event\.(issue|pull_request|comment|review|head_commit|commits))/.test(line)) {
      add('high', 'workflow-inyeccion', line.trim());
    }
  }
  return findings;
}

const SOURCE = /\.(m?[jt]sx?|json|md|ya?ml|sh|py|html|css|txt|toml|env\.example)$/i;

/** El inventario y sus carpetas de Drive no se nombran en un repositorio público. */
export function checkDrive(path, text) {
  if (!SOURCE.test(path) || /(^|\/)package-lock\.json$/.test(path) || !hasDriveReference(text)) return [];
  return [{ severity: 'high', check: 'identificador-de-drive', key: path }];
}

export function checkFiles(paths) {
  const findings = [];
  for (const path of paths) {
    if (SENSITIVE.test(path)) findings.push({ severity: 'critical', check: 'archivo-sensible', key: path });
    else if (PERSONAL.test(path)) findings.push({ severity: 'medium', check: 'posibles-datos-reales', key: path });
  }
  return findings;
}

function main() {
  const root = option('--root') ?? '.';
  const tracked = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const findings = checkFiles(tracked);
  for (const path of tracked) {
    const file = join(root, path);
    if (!existsSync(file)) continue;
    const data = readFileSync(file);
    if (isDocument(path, data)) findings.push(documentFinding(path, data));
    findings.push(...checkDrive(path, data.toString('utf8')));
  }
  const dir = join(root, '.github', 'workflows');
  if (existsSync(dir)) {
    for (const file of readdirSync(dir)) {
      if (/\.ya?ml$/.test(file)) findings.push(...checkWorkflow(file, readFileSync(join(dir, file), 'utf8')));
    }
  }
  process.exit(report('repositorio', findings));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
