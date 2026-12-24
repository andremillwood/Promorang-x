# Production schema compatibility and reconciliation

## Contract and scope

This is an additive control alongside the existing Web Build and production
Moment RPC check. It does **not** change or replay a migration, alter access,
invoke a payment, or claim that a catalog match is operational functionality.
The original 76 findings in [the Moment audit](moment-schema-audit-20261223.md)
remain immutable. Their dispositions and new findings live in
[schema-reconciliation-register.json](schema-reconciliation-register.json).
Initial presence observations are metadata only, all still pending individual
caller/feature/authorization review.

The scanner uses the existing locked TypeScript AST parser, not a text grep.
It inventories tracked JS/TS/JSX/TSX application source under apps, backend,
packages, root src and Supabase Edge Functions. Test/spec/fixture/mock,
generated database types and migration directories are excluded from app
query scanning. Historical and legacy app implementations and maintenance
scripts within these roots are intentionally included as **candidates**;
route reachability and feature flags must be established before calling a
finding active. Comments, strings that are not call arguments, and ordinary
Array/Buffer/typed-array `.from()` calls are not treated as database calls.

Literal relation and RPC calls, root select/filter and object-literal write
columns, distinct read/write operation contracts, static named RPC arguments, storage buckets, Edge Function calls,
Realtime subscriptions and relationship projections are distinct contracts.
Dynamic targets/columns, computed payloads, unresolved receiver types,
embedded joins/aliases and unparsed filter expressions are explicitly reported
for manual review, not assumed to be public tables. This is lexical analysis,
not full type or data-flow analysis; query builders stored and modified across
different statements, indirect REST calls, complex PostgREST expressions,
computed relationships, explicit schemas outside the declared catalog coverage, other clients and externally owned systems
need their own reviews. Code in generated or external packages is outside the
scanner. Source-only results are never proof of runtime availability.

## Operator-run live comparison

1. Using the **authorized** Supabase connector, run
   [catalog-export.sql](../scripts/schema-compatibility/catalog-export.sql).
   This only reads catalog metadata, migration ledger and bucket names. It
   deliberately excludes data rows, credentials, RPC bodies and cron command
   text. Save the returned `catalog` JSON object to a private local file,
   permission 0600, outside the repository. If the connector limits large
   result payloads, collect deterministic hash/name partitions and combine
   without silently dropping tables/signatures; verify counts and retain the
   actual capture time and project identity privately. Optional
   `edgeFunctions` may be populated from an authorized list of function slugs.
2. In a clean checkout of the exact deployed/intended commit:

   ```sh
   npm ci --legacy-peer-deps --ignore-scripts
   node --test scripts/schema-compatibility/check.test.mjs
   node scripts/schema-compatibility/check.mjs audit \
     --catalog /private/path/catalog.json \
     --out /private/path/schema-audit.json
   ```

   The full report is written to the private path (permission 0600) and only a compact count
   summary is printed. Do **not** attach the full live report to a public GitHub
   issue/PR, check it into the repository, or upload it as a public CI artifact.
   Both catalog and report contain potentially security-sensitive metadata.
   `--strict` returns nonzero for structural metadata mismatches; during the
   historical backlog, use the report to prioritize and independently verify
   fixes, not to indiscriminately apply migrations. On a fully reconciled
   release the strict result must use a catalog no older than 24 hours and pass along with the actual API/role tests.
3. Treat `missing_relation`, `missing_column`, `missing_rpc`,
   `rpc_signature_mismatch` and optional missing bucket/Edge Function signals
   as leads requiring owner/caller validation. A missing parent can create
   many dependent column findings. Count unique root defects separately from
   repeated caller occurrences and dependent columns.
4. Metadata matches are **verified metadata only**. Test real queries,
   foreign-key/embed resolution, correct API exposure, anon/authenticated
   authorized and unauthorized roles, synthetic writes and recovery, and
   relevant end-to-end flows. Confirm Realtime publication + RLS separately,
   and do not change bucket policies without reviewing actual access. Generated
   web type coverage and stale names/columns are compared against live
   metadata, not regenerated wholesale; regenerate and test in an authorized
   environment after canonical scope is reconciled. Type mapping, constraints,
   nullability, FK shape, triggers, jobs, grants and runtime role behavior
   require targeted review beyond static name parity.

## New-contract CI gate

The separate Schema Compatibility pull-request workflow runs the deterministic
fixtures, validates the immutable historical register, then compares the
candidate and exact PR base SHA for newly introduced caller contracts. A new
reference must have a specific, dated `reviewedContracts` entry with the
exact key printed by the failing check (file, kind, schema, target, member).
No unresolved original public relation can receive a new caller or operation even with a generic
review record. A title or a compilation pass alone is insufficient.

Use one of:
- `live_catalog`: verified against authorized live metadata, with exact
  source/contract and successful bounded query/role test reference.
- `tested_migration`: exact compatible migration path/version and its isolated
  regression test. Before production, independently confirm that exact
  migration is applied and the runtime checks pass.
- `manual_contract`: exact dynamic/embedded/external contract and explicitly
  enumerated target/authorization evidence, test and review record.

For every entry provide `key`, `method`, `reference`, `checkedAt`
(ISO timestamp) and `test`. Do not put API keys, individual user data or
private live security details in the public register. Document sensitive
evidence in the authorized private operational record and use a non-sensitive
reference. Reviewers must verify the actual evidence: CI validates the shape
and scope of the reviewed contract, not the truth of a manually recorded
assertion. Never mark a dependency resolved just to make CI green.

The PR job is secretless and runs against source; it **does not** access the
production database or assert that all existing references are healthy.
Protected release checks should run the authorized private catalog and API/role
verification after applicable migration deployment and before promotion.
No protected credential/branch-rule/workflow environment was created by this
PR. Keep existing i18n, browser, and Moment-schema checks intact; repository
owners must separately make the new CI check required if branch protection is
not already enforcing it.

## Migration drift and ownership

Only `supabase/migrations/` is the proposed canonical owner of new Supabase
changes. Preserve historical `backend/migrations/`, `apps/web/supabase/
migrations/`, `database-migrations/` and other records. The comparison reports
exact version mismatches, probable same-name/different-version counterparts,
duplicate versions and legacy migration paths. These are **investigation
candidates**, not authorization to rerun/relabel SQL. In particular, check
migration contents/dependencies/applied statements before reconciling either
side. The current live ledger can contain RPC repairs or migrations applied
under different timestamps. A filename/name match is not a content identity.

No blanket `db push`, ledger rewrite, drop, forced migration or duplicate
financial infrastructure. Each change must record intended effect, root
dependency, exact SQL checksum/version, isolated regression, rollback plan,
PR/commit, CI results, production application and readback. Work in small
non-overlapping branches and coordinate concurrent product releases.

## Reconciliation register dispositions

Each historical ID remains, even if retired. New findings need a distinct ID
and source path/contract. Status is one of `pending_investigation`,
`resolved`, `verified_operational`, `retired`, `intentional_external`, or
`external_blocker`. Non-pending status requires one of the ten user-approved
classifications, evidence `method`, `reference` and `verifiedAt`, and a
`verification` result; priority and owner should be recorded when triaged.
Keep implementation, merge, deployment, production verification and commercial
outcome separate. Never call an intentionally unavailable/untested path
operational. Avoid including any live security-sensitive details in the
public repository; retain private evidence separately.
