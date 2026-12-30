#!/usr/bin/env bash
# From the worktree root with a credential-free preview and Playwright in NODE_PATH.
set -euo pipefail
export REVIEW_GRAPH=1
capture() {
  node docs/design/v3/capture.cjs "$@"
}
capture after 390 1440
capture light 390 1440
capture matrix 320 375 430 768 1024 1366 1920
for locale in es-419 pt-BR; do
  REVIEW_LOCALE="$locale" capture matrix 390 1440
done
