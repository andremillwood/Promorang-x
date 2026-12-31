# Activation Gem idempotency authority — private release candidate

Base: actual main 16378a8e96f37bd3457a02e0ef65ca49ae321999 / tree 8179576cd6ae7aedcd56f575ca802a2c42bbe50e, verified identical at 2026-12-31 around 21:22 UTC. No change applied to the live database, source, or deployments.

## Confirmed facts

Read-only live catalog confirmed the exact previous definitions and ACLs; no user rows, keys, wallets, balances or transactions queried. A service-only shared ledger RPC returned an existing global idempotency key regardless of actor, currency, signed amount, action, source or reference, including its unique-violation path. Four actor-facing SECURITY DEFINER activation RPCs invoked it and ignored the returned tuple before advancing state. Funding additionally returned an existing reservation by global key without checking its owner or request. In an isolated PGlite fixture with fabricated identities, the old function returned another user's reservation and issued a paid pass without a matching debit. That is synthetic reproduction only, not evidence of production exploitation.

Catalog found only two canonical SQL reservation creation paths: funding and paid access. Direct anon/authenticated writes to the wallets, ledger, reservation and reserve are already denied; direct pass grants are RLS-protected (SELECT-only policy); tier creates/updates are manager-scoped. These ACL/policy definitions are left unchanged.

## Candidate

- Share the same ledger operation tuple across every caller. A stable global key may retry only the same user, currency, signed rounded amount, transaction type, source, reference ID and table. Check both fast paths, recheck after wallet lock (same-account concurrency), and verify the newly returned tuple; a constraint failure without a matching ledger row propagates rather than returning NULL.
- Secure funding and paid access share an advisory lock per reservation key; check reservation owner, proposal/purpose, exact funding amount or linked purchase tier/pass and immutable original debit before returning an idempotent result. A paid pass retry can return its existing status even after tier sale closes, but creates no new pass, debit, funding or inventory.
- Payout/refund retry is returned only to a currently authorized manager after matching canonical ledger proof and completed status. The ledger actor is the payout/refund beneficiary; legitimate accepted collaborator managers also retain authority (not a new operator permission). A wrong key, amount or reference fails; no state transition occurs.
- New refund also needs the target reservation's exact original debit, and an atomic sufficient-reserve update. A historical nominal reservation, unsupported purpose, missing linked purchase pass or missing reserve is held for review. The wallet-first lock ordering is preserved and a failed reserve update rolls back credit. This does not backfill or reconcile historical data.
- No grants, table definitions, foreign keys, RLS policies, pricing, denominational rules, balances, historical data, sales windows or UI changed. No new money mechanism.
- Shared ledger function affects all existing internal callers (Points, conversions, community, referrals, Gems etc.); a mismatching reused key now fails closed instead of silently returning an unrelated row. Descriptions/freeform metadata are not turned into authority.

## Expected catalog fingerprints

| function | previous body MD5 | replacement body MD5 |
|---|---|---|
| post_economy_transaction | 1b52d6092d54b9f88301d1859448cfed | 3d88d2317e9f2f4d8cff711d63864a70 |
| secure_activation_gems | fcf9043ce5c899dfa6f68cbb64391a1f | e9981e63fcd5e613718033a8e85f3218 |
| purchase_activation_access_with_gems | c0355e5d9e317bd7718512fac0741cd5 | 78025cb702ece9e65475e84fe0db62ca |
| release_activation_payout_gems | e62083aa38b961fbba8e2d231d88056f | b15e274c6cac4d8491bf49714e8e3af1 |
| refund_activation_gem_reservation | 006235d2db8ffae571d28b5999a5d7b5 | cf33037d7d8cedbb2c1f16a84ed1079d |
| can_manage_activation (unchanged) | 224e79f016bc65525fa5c7513442d902 | same |

Preflight: catalog-only `activation-gem-idempotency-preflight.sql`; compare signatures/body hashes and ACLs, stop on divergence. Ledger ACL postgres/service only; four actor-facing RPCs retain existing grants (including anon, but actor checks/manager authority prevent anonymous use); SECURITY DEFINER search_path public unchanged. No arbitrary SQL or live transaction permitted. If explicitly approved, apply exact forward migration through legitimate migration registration, validate catalog hashes and ACLs/aliases without calling real financial RPCs. Release source only exact approved tree, no force.

Forward SQL SHA256: 90d977e2af9a8c47598b762644b2cec9159ebfe04b91be42e11e7a4107238fcf.
Exact rollback SQL SHA256: 8882a19df2c085e4b4e17733680494c60897a9f6f8237a6c351a2acfaa6fc3a0. Recovery script restores previous exact definitions but also reintroduces defect; prefer forward correction. Requires separate explicit approval; never modify historical rows for rollback.

## Tests

Network-isolated local PGlite 10/10: old defect reproduction, full immutable ledger tuple, service role scope, owner and purchase tier/purpose/amount checks, normal paid funding/access/manager payout/refund and accepted collaborator retry, anonymous and unauthorized manager denial, wrong-ledger paths unchanged, historical nominal reservation held, missing reserve/late unique constraint atomic rollback, unexpected unique violation rollback, original body fingerprint and ACL restored exactly. Synthetic tables use canonical DDL and exact function definitions, with unrelated FK targets as stubs and a synthetic pass-code generator. The test covers concrete unique failure, not multi-session concurrent execution (no local PostgreSQL server; single PGlite session); lock/recheck and unique-handler match are source-reviewed. Existing live triggers were metadata inspected (no BEFORE rewrite of ledger); unrelated downstream trigger side effects not simulated.

Full backend existing suite on exact base: 82/82 Jest, 886 passed +4 TODO, 78/78 Node = 964 passed, no regression. Test process external IPv4/IPv6 denied. No live RPC, payment, user balances, actual keys or data were tested.

## Residual holds

Historical aggregate reserve funding, paid payout allocation history, refunds/reversals and prior receipts need independent reconciliation; no actual record/ledger query, no claim of historical validity or exploitation. Existing aggregate payout eligibility is not redesigned here. Tier sales_start/end enforcement is separately identified but excluded from this approval scope. Existing clients' request key lifetime outside RPC, real multi-session concurrency, and real production app/service behavior remain separate validation gates. No production approval inferred.
