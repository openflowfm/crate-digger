#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
npm run build:desktop-v2
if [[ -n "${ELECTRON_BINARY:-}" ]]; then
  exec "$ELECTRON_BINARY" desktop/v2/main.cjs
fi
exec npx --yes electron@45.6.1 desktop/v2/main.cjs
