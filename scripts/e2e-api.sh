#!/usr/bin/env bash
# Run the API e2e spec against `wrangler dev --local` with a fresh local D1 (Turnstile's test secret
# always passes; the Worker still calls the real verify endpoint, so this needs outbound access).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf .wrangler/state
pnpm exec wrangler d1 execute opentts-db --local --file schema.sql >/dev/null
pnpm exec wrangler dev --local --port 8799 --var TURNSTILE_SECRET:1x0000000000000000000000000000000AA >/tmp/wrangler-e2e.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 40); do curl -s -o /dev/null localhost:8799/api/stats/votes && break; sleep 1; done
API_BASE=http://localhost:8799 pnpm exec playwright test tests/e2e/api.spec.ts --trace off
