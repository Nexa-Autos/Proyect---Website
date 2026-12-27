#!/usr/bin/env bash
# Levanta Firestore (Java 25) y Cloud Storage (Docker) solo en esta máquina.
# Sin argumentos los deja corriendo; con argumentos ejecuta ese comando y los apaga.
set -euo pipefail
cd "$(dirname "$0")/.."

name=nexa-fake-gcs
docker rm -f "$name" >/dev/null 2>&1 || true
docker run -d --name "$name" -p 127.0.0.1:4443:4443 fsouza/fake-gcs-server:1.55.0 \
  -scheme http -backend memory -public-host localhost:4443 -external-url http://localhost:4443 >/dev/null
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT

export GCS_EMULATOR_URL=http://localhost:4443
firebase="npx --yes firebase-tools@16.0.1"
if [ $# -eq 0 ]; then
  $firebase emulators:start --project demo-nexa-test
else
  export PATH="$PWD/node_modules/.bin:$PWD/../node_modules/.bin:$PATH"
  $firebase emulators:exec --project demo-nexa-test "$*"
fi
