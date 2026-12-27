// Resume el informe JSON de OWASP ZAP sin publicar las rutas.
// Uso: node security/checks/zap.mjs <informe.json> [--detail]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { report } from './lib.mjs';

const RISK = ['low', 'low', 'medium', 'high'];

export function fromZap(data) {
  return (data.site ?? []).flatMap((site) =>
    (site.alerts ?? []).map((alert) => ({
      severity: RISK[Number(alert.riskcode)] ?? 'high',
      check: 'web-publicada',
      key: `${alert.pluginid} ${alert.name} (${alert.count ?? alert.instances?.length ?? 1} casos)`,
    })),
  );
}

function main() {
  const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  if (!data.site?.length) {
    console.log('[zap] el informe está vacío: no se llegó a analizar la web.');
    process.exit(1);
  }
  process.exit(report('zap', fromZap(data)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
