#!/usr/bin/env bash
# Busca claves en todo el historial con gitleaks (versión y suma fijadas).
# Uso: security/checks/secrets.sh [--detail]   (Linux x64; en otro sistema instala gitleaks antes)
set -euo pipefail

VERSION=8.30.1
SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

BIN="$(command -v gitleaks || true)"
if [ -z "$BIN" ]; then
  curl -sSfL -o "$WORK/gitleaks.tar.gz" \
    "https://github.com/gitleaks/gitleaks/releases/download/v$VERSION/gitleaks_${VERSION}_linux_x64.tar.gz"
  echo "$SHA256  $WORK/gitleaks.tar.gz" | sha256sum -c --quiet
  tar -xzf "$WORK/gitleaks.tar.gz" -C "$WORK" gitleaks
  BIN="$WORK/gitleaks"
fi

"$BIN" git . --redact --no-banner --log-level error --exit-code 0 \
  --report-format sarif --report-path "$WORK/secrets.sarif"

# Cualquier clave filtrada bloquea.
node --input-type=module - "$WORK/secrets.sarif" "$HERE/lib.mjs" "$@" <<'JS'
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [sarif, lib] = process.argv.slice(2);
const { report } = await import(pathToFileURL(lib).href);
const findings = JSON.parse(readFileSync(sarif, 'utf8')).runs.flatMap((run) =>
  (run.results ?? []).map((r) => {
    const at = r.locations?.[0]?.physicalLocation;
    return {
      severity: 'critical',
      check: 'clave-filtrada',
      key: `${r.ruleId} ${at?.artifactLocation?.uri}:${at?.region?.startLine} ${r.partialFingerprints?.commitSha?.slice(0, 7) ?? ''}`,
    };
  }),
);
process.exit(report('claves', findings));
JS
