# Agent Surface API
The current implementation mirrors the approved live Agent Surface v3 release. This source alignment doesn't deploy anything or add credentials, permissions, database objects or additional capabilities.

Base route: `/functions/v1/agent-surface`. The API is deliberately limited to verified public discovery and own-account economy information.

| Route | Authentication | Contract |
| --- | --- | --- |
| GET /health | None | Readiness, supported capabilities, dependency status not probed |
| GET /moments?limit=50 | None | Public directory; limit 1–50, exact total |
| GET /moments/:uuid | None | Public detail, safe venue and source fields |
| GET /economy/:uuid | Signed-in account | Own Points, Keys, Gems and tier; no fabricated values |
| POST /checkins | Signed-in account | Unavailable until canonical verification authority is established |

Other previously documented capabilities, including token management, content search, attributions and claim rewards, are not supported by this release. No autonomous attendance, payout or external-provider authorization is implied.

The public deployment deliberately retains function-only gateway JWT verification disabled to allow anonymous discovery. Protected routes validate the caller inside the handler and use the caller-scoped database client. Do not apply this gateway setting globally. Existing dependencies are retained; `deno.json` and `supabase/config.toml` now match the deployed bundle.

Synthetic tests: `node --test supabase/functions/agent-surface/handler.test.mjs` (Node 24). The live public and anonymous checks passed following the approved v3 deployment. Real authenticated accounts and proof writes were not used for testing. Any future Edge deployment requires separate review and approval. This PR is repository parity only, not a deployment instruction.
