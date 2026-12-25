# Stakeholder activation — release contract

The unit of onboarding is the actual job, not a product tour. Keep acquisition
source, exact internal destination, and the active authorized role across auth.
A signed-in explicit destination gets a single continue step, otherwise select a
goal; preference enrichment remains optional. Organization creation is only
required for workflows that need a workspace. PromoPush promoter signup and
goal options are independent of creator or participant walkthroughs.

## Evidence and measurement

Use existing real tool routes. Store an intent for each user/role/goal in a private
schema; a role must already be registered and the actor is derived from auth.uid.
The setup checkpoint is the durable preferences row on both web and mobile.
Outcome checkpoints read canonical funnel receipts, acquisition history, paid
ticket/sponsor/shop ledgers, verified PromoPush proof and active agency
relationships. Never count navigation, submissions awaiting verification, a draft
campaign or assumed revenue. Different receipts are required for repeat. The
admin summary groups signed-in goal selections by role, objective and source for
a 28-day cohort. No result after 24h is a recovery indicator, not proven churn.
The dashboard excludes PII, gross revenue estimates and unauthenticated visitors.

## Verification and rollout

Apply the migration after the acquisition, ticket checkout and commercial
migrations in a disposable database; test authenticated read/write isolation,
role validation, duplicate events, refund/decline and pending vs verified states.
Check the commercial desk and workspace creation, all role routes, email/Google
sign-in, explicit guest/AFTRHRS returns, responsive mobile flow and locales.
The admin summary requires the existing backend /funnels service deployment.
Run the localization audit without changing the baseline or disabling it.
The normal pre-PR verification and Web Build run `node tests/stakeholder-activation-db.mjs` against a synthetic PG17 schema; it checks authenticated owner-only intent and receipts, denies revoked roles, and verifies distinct real outcomes and service-only aggregate access.
Do not apply the migration or deploy to production before the release gates.

The native flow now collects country optionally and requires the same server
receipt; native commercial goal selection and native promoter workspace still
need a follow-up. Marketing/campaign and agency programme evidence relies on
existing brand funding receipts; exact cross-client attribution and standalone
content-drop conversions need separate authoritative adapters. Full pre-auth
cohort attribution, automated consent-based recovery and net-revenue attribution
are follow-ups; no outreach or payment is triggered by goal selection.

### Production migration reconciliation — 2026-12-24

The approved migration is recorded in the production Supabase ledger as
`20261224154554_stakeholder_activation.sql`. It supersedes the provisional
`202612230001_stakeholder_activation.sql` filename: do not replay the old
filename. The deployed and repository SQL match byte-for-byte (9,903 bytes).
Production verification confirmed all 68 referenced dependency columns exist;
anonymous and authenticated roles cannot directly read/write the private intents
table or call private helpers. Authenticated users may call only their own
activation RPCs; the summary RPC requires the service role. A read without
identity returned no rows, and the service summary returned no groups (empty
initial state). No real user intents, payments or commercial outcomes were created
during verification.
