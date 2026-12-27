#!/usr/bin/env bash
# Análisis pasivo de la web de TEST con OWASP ZAP baseline. Nunca contra LIVE.
# Uso: security/checks/zap.sh <url-de-test> [--detail]
set -euo pipefail

URL="${1:?Falta la URL de TEST}"
case "$URL" in
  https://nexa-autos.github.io/Proyect---Website/test/) SCOPE='^(?!https://nexa-autos\.github\.io/Proyect---Website/test/).*' ;;
  https://test.nexaautos.com/) SCOPE='^(?!https://test\.nexaautos\.com/).*' ;;
  *) echo "Solo se permite analizar la web de TEST." >&2; exit 2 ;;
esac

IMAGE="ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c"
IMAGE="${ZAP_IMAGE:-$IMAGE}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
chmod 777 "$WORK"

# Todo lo que no sea TEST queda excluido, incluido LIVE, que comparte el mismo host.
# La salida de ZAP nombra las rutas con fallos, así que no va al registro.
docker run --rm -v "$WORK:/zap/wrk:rw" "$IMAGE" zap-baseline.py \
  -t "$URL" -J zap.json -I -m 3 \
  -z "-config globalexcludeurl.url_list.url(0).regex=$SCOPE -config globalexcludeurl.url_list.url(0).enabled=true -config globalexcludeurl.url_list.url(0).description=solo-test" \
  >"$WORK/zap.log" 2>&1 || true

if [ ! -s "$WORK/zap.json" ]; then
  echo "[zap] el análisis no terminó."
  exit 1
fi
node "$HERE/zap.mjs" "$WORK/zap.json" "${@:2}"
