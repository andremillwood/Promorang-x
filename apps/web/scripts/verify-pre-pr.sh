#!/usr/bin/env bash
# Same hard gates as Web Build; no remote jobs or production writes.
set -euo pipefail
cd "$(dirname "$0")/../../.."
# Match the Web Build runtime; a newer local Node can mask missing browser globals.
node_major="$(node -p 'process.versions.node.split(".")[0]')"
if [[ "$node_major" != "20" ]]; then
  echo "Web Build uses Node 20; pre-PR verification found Node $(node -p 'process.versions.node'). Switch to Node 20 and retry." >&2
  exit 1
fi
npm run i18n:audit --workspace apps/web
npm run test:db:commerce

node tests/acquisition.mjs
node tests/ticket-billing.mjs
node tests/commercial-jm.mjs
node tests/acquisition-ui.mjs
node tests/stakeholder-activation-db.mjs
npm run test:pwa --workspace apps/web
npm run test:seo --workspace apps/web
npm run test:i18n --workspace apps/web
npm run test --workspace apps/web -- --maxWorkers=1 --minWorkers=1 src/lib/admin-surface.test.ts src/lib/auth-roles.test.ts src/pages/AdminDashboard.access.test.tsx
node fdi/check-motion.mjs
npm run test --workspace apps/web -- --maxWorkers=1 --minWorkers=1 src/components/merchant/PilotPreview.test.tsx src/components/participant/ReferralsSection.motion.test.tsx src/lib/participation-motion.test.ts
npm run test --workspace apps/web -- --maxWorkers=1 --minWorkers=1 src/lib/public-object-continuity.test.ts src/lib/resumable-intent.test.ts
npm run test --workspace packages/shared -- --maxWorkers=1 --minWorkers=1 tests/find-or-ask.test.ts
npm run test --workspace packages/shared -- --maxWorkers=1 --minWorkers=1 tests/stakeholder-activation.test.ts
npm run test --workspace apps/web -- --maxWorkers=1 --minWorkers=1 src/lib/discovery-signal.test.ts src/lib/find-or-ask-routing.test.ts src/lib/find-or-ask-stakeholder.test.ts src/lib/find-or-ask-origin.test.ts src/lib/find-or-ask-journey.integration.test.ts src/i18n/i18n.test.ts

# Catch fixture and component regressions beyond the focused CI gates.
npm run test --workspace apps/web -- --pool=threads --maxWorkers=1 --minWorkers=1
npm run build --workspace apps/web
port="${PROMORANG_PREVIEW_PORT:-4173}"
log="$(mktemp)"
if curl --silent --output /dev/null --max-time 1 "http://127.0.0.1:$port"; then
  echo "Preview port $port is occupied. Set PROMORANG_PREVIEW_PORT to an unused port." >&2
  exit 1
fi
(cd apps/web; exec node ../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port "$port" --strictPort) >"$log" 2>&1 &
preview_pid=$!
cleanup() { kill "$preview_pid" 2>/dev/null || true; rm -f "$log"; }
trap cleanup EXIT
ready=0
for attempt in {1..30}; do
  if curl -fsS "http://127.0.0.1:$port/search" >/dev/null; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then cat "$log"; exit 1; fi
FIND_OR_ASK_BASE_URL="http://127.0.0.1:$port" node apps/web/scripts/verify-find-or-ask-browser.mjs
