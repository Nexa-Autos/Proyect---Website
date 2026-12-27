// Cada prueba planta un fallo y comprueba que se detecta, y que lo correcto pasa.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fromAudit } from '../checks/deps.mjs';
import { activeExceptions } from '../checks/lib.mjs';
import { checkFiles, checkWorkflow } from '../checks/repo.mjs';
import { fromSarif } from '../checks/sarif.mjs';
import { checkSite, cspProblems } from '../checks/site.mjs';
import { fromZap } from '../checks/zap.mjs';

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; frame-src https://www.youtube-nocookie.com">`;
const NOINDEX = '<meta name="robots" content="noindex, nofollow">';

function site(files) {
  const dir = mkdtempSync(join(tmpdir(), 'nexa-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
const checks = (findings) => findings.map((f) => f.check);

test('un sitio correcto no tiene hallazgos', () => {
  const dir = site({ 'index.html': `<head>${CSP}${NOINDEX}</head>`, 'assets/a.js': 'console.log(1)' });
  assert.deepEqual(checkSite('test', dir), []);
  assert.deepEqual(checkSite('live', dir), []);
});

test('detecta CSP ausente y noindex ausente en TEST', () => {
  const dir = site({ 'index.html': '<head></head>', 'autos/index.html': `<!-- ${CSP} -->` });
  const found = checks(checkSite('test', dir));
  assert.equal(found.filter((c) => c === 'test:csp-ausente').length, 2);
  assert.equal(found.filter((c) => c === 'test:sin-noindex').length, 2);
});

test('rechaza una CSP abierta', () => {
  assert.deepEqual(cspProblems("default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' *"), [
    'script-inline',
    'script-eval',
    'script-abierto',
  ]);
  assert.deepEqual(cspProblems("img-src 'self'"), ['sin-default-src']);
});

test('LIVE rechaza ejemplos, simulación, URL de TEST y claves', () => {
  const key = 'AIza' + 'a'.repeat(35);
  const dir = site({
    'index.html': CSP + NOINDEX,
    'assets/a.js': `const c={sample:!0};fetch("https://test.nexaautos.com");"Modo de prueba: no se envió a nadie";"${key}"`,
    'assets/b.js': 'const slug="marca-modelo-ejemplo-2022-nx-0001"',
  });
  const found = checks(checkSite('live', dir, { samples: ['marca-modelo-ejemplo-2022-nx-0001'] }));
  for (const c of ['datos-de-ejemplo', 'formulario-simula-exito', 'url-del-otro-entorno', 'clave-api-google']) {
    assert.ok(found.includes(`live:${c}`), c);
  }
});

test('detecta la URL de la API del otro entorno', () => {
  const dir = site({ 'index.html': CSP + NOINDEX, 'a.js': 'fetch("https://api-live.example/v1")' });
  assert.deepEqual(checks(checkSite('test', dir, { otherApiUrl: 'https://api-live.example' })), ['test:url-del-otro-entorno']);
});

test('detecta archivos que no deben subirse', () => {
  const found = checkFiles(['.env', 'web/.env.live', 'infra/service-account.json', 'x/key.pem', 'clientes.csv']);
  assert.equal(found.filter((f) => f.severity === 'critical').length, 4);
  assert.equal(found.filter((f) => f.severity === 'medium').length, 1);
  assert.deepEqual(checkFiles(['web/.env.example', 'web/src/env.ts']), []);
});

test('detecta workflows inseguros', () => {
  const bad = [
    'on: pull_request_target',
    'jobs:',
    '  a:',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - run: |',
    '          echo "${{ github.event.pull_request.title }}"',
  ].join('\n');
  assert.deepEqual(checks(checkWorkflow('x.yml', bad)).sort(), [
    'accion-sin-fijar',
    'workflow-inyeccion',
    'workflow-pull-request-target',
    'workflow-sin-permisos',
  ]);
  const good = `permissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@${'a'.repeat(40)}\n`;
  assert.deepEqual(checkWorkflow('y.yml', good), []);
});

test('lee la gravedad de npm audit, SARIF y ZAP', () => {
  assert.equal(fromAudit({ vulnerabilities: { a: { name: 'a', severity: 'moderate', range: '<1' } } })[0].severity, 'medium');
  const sarif = {
    runs: [
      {
        tool: { driver: { name: 'x' }, extensions: [{ rules: [{ id: 'r', properties: { 'security-severity': '7.5' } }] }] },
        results: [{ ruleId: 'r' }, { ruleId: 'otra', level: 'note' }],
      },
    ],
  };
  assert.deepEqual(fromSarif(sarif).map((f) => f.severity), ['high', 'low']);
  assert.equal(fromZap({ site: [{ alerts: [{ riskcode: '3', pluginid: '1', name: 'n' }] }] })[0].severity, 'high');
});

test('una excepción vencida o sin aprobación no vale', () => {
  const file = join(site({}), 'e.json');
  writeFileSync(
    file,
    JSON.stringify([
      { id: 'ok', reason: 'r', approvedBy: 'Flavio', expires: '2027-02-01' },
      { id: 'vencida', reason: 'r', approvedBy: 'Flavio', expires: '2026-01-01' },
      { id: 'sin-aprobar', reason: 'r', expires: '2027-02-01' },
    ]),
  );
  assert.deepEqual([...activeExceptions(file, '2027-01-01')], ['ok']);
});
