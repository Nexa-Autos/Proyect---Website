// Resume resultados SARIF (CodeQL o Semgrep) sin publicar dónde están.
// Uso: node security/checks/sarif.mjs <archivo-o-carpeta> [--detail]
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { report, walk } from './lib.mjs';

export function fromSarif(sarif) {
  const findings = [];
  for (const run of sarif.runs ?? []) {
    const rules = new Map();
    const tools = [run.tool?.driver, ...(run.tool?.extensions ?? [])];
    for (const tool of tools) for (const rule of tool?.rules ?? []) rules.set(rule.id, rule);
    for (const result of run.results ?? []) {
      if (result.suppressions?.length) continue;
      const id = result.ruleId ?? result.rule?.id;
      const rule = rules.get(id);
      const score = Number(rule?.properties?.['security-severity']);
      const level = result.level ?? rule?.defaultConfiguration?.level ?? 'warning';
      let severity;
      if (score >= 9) severity = 'critical';
      else if (score >= 7) severity = 'high';
      else if (score >= 4) severity = 'medium';
      else if (score >= 0) severity = 'low';
      else severity = level === 'error' ? 'high' : level === 'warning' ? 'medium' : 'low';
      const at = result.locations?.[0]?.physicalLocation;
      findings.push({
        severity,
        check: 'analisis-del-codigo',
        key: `${id} ${at?.artifactLocation?.uri ?? ''}:${at?.region?.startLine ?? 0}`,
      });
    }
  }
  return findings;
}

function main() {
  const target = process.argv[2];
  const files = statSync(target).isDirectory() ? walk(target).filter((f) => f.endsWith('.sarif')) : [target];
  if (!files.length) {
    console.log('[código] no hay resultados que leer.');
    process.exit(1);
  }
  process.exit(report('código', files.flatMap((f) => fromSarif(JSON.parse(readFileSync(f, 'utf8'))))));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
