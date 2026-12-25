# PROMORANG admin — operational clarity, December 25

## As inspected
Exact main and verified production alias: f413b4ee8e4d57085cec105e1d89848439c17ae0 (`www.promorang.co`, Vercel READY). Admin overhaul #179 and integrated release #184 were merged. Admin operating and Web Build checks were green; the latest #203 premerge head also had green compatibility, admin and web checks. This is source review and synthetic regression evidence, not authenticated production visual or task verification.

## Workspaces preserved
- Command Centre: Today, Analytics & ROI, Live Operations. Acquisition: Leads & CRM, Growth opportunities, Discovery pipeline, Owner acquisition. External merchants is a separate linked route.
- Stakeholders: accounts, host applications. Inventory/distribution: Moments directory, Create Moment, Catalog, PromoPush, AftrHrs. Campaigns: compiler, proof builder.
- Finance: commerce/orders, payouts/escrow, Gem Economy. Trust: support, verification, moderation, Pioneer, scout evidence, event evidence, audit. System: Access/PromoKeys, config.
- All 28 configured destinations and six moderator tools remain; standalone routes /admin/merchants, /admin/promoshare, /admin/featured, /admin/aftrhrs, /admin/kyc remain unchanged. AdminPresentsPanel is imported but never mounted in the shell; review owner-authorized invitation workflows and role gating separately before adding a route. PromoShare/featured are not linked in this grouped shell.

## First tranche
- Compact task-focused workspace group nav and existing native mobile tool switch. Explicit prohibited-tool feedback. Audit requires backend master-administrator access; legacy access snapshot has only platformAdmin/moderator, so label it restricted and distinguish 403; where the server eventually sends masterAdmin: false, suppress the audit route affordance. Never infer capability from user metadata.
- Today: reduce redundant shells, maintain full-row native links, bring commercial and risk work before secondary market/financial summaries. Real zeros remain zero; metric status unavailable wins even if a stale count is present. Future-public Moments are already public, not publisher-ready; receipts metric includes issued/pending. Unprocessed payment events have no known dedicated ledger destination, so show as an indicator without a false action.
- Verification: remove banner/heuristic lesson cards; show actual review panel and short evidence/payment distinction. Backend read failure/missing count must not render 0. Keep platform-only audit and Moment links out of moderator experience.
- Audit: distinguish authorization denial, malformed or failed response, loading and genuine zero; operator-bound query key; hide cached audit records on error, no expansion of actor/target/metadata fields; preserve most recent 100-record read-only scope, not a platform-wide correction ledger.
- Analytics: visible query data only; refuse failed/null/truncated result, no zero-denominator rate. This does not prove role-policy coverage or that a real analytics server aggregate is complete.

## Source boundaries (separate work)
- Operating summary counts canonical tables with individual status; external_pipeline returns merchant records/timeline; CRM summary represents diagnostic leads, not collected revenue. Operations overview and moderation still have older fallbacks. KYC getKYCStats ignores count errors and zero-fills. Authorization/mocks/financial actions are not changed by this UI patch.
- Verification Hub and Moderation overlap. KYC/proof/withdrawal legacy backend mock branches can simulate success when DB absent; no evidence the branch is happening live. Fail-closed backend remediation belongs in independent security work.
- CRM board horizontal minimum width 1560px, page counts not overall pipeline count, filters not always synchronized to deep link, summary error says to run migration. Growth has implementation instructions in UI; payouts can display empty after failed fetch. These are next work areas, not fixed by this tranche.
- External prospect tasks, brand/owner acquisition, payout reconciliation, evidence chains, wallet/finance and moderation exceptions require real role-specific QA. Frontend tool visibility isn't authorization.

## Quality gate
Use synthetic fixtures and server capability snapshots. Require complete error/empty/loading/denied cases, exact labels and underlying provenance, no new untranslated UI copy, full keyboard/focus and touch targets/contrast in dark/light at mobile/tablet/desktop; retain direct deep links, moderation and finance protections. Validate authenticated synthetic operator roles before release. No real user/private record or privileged action used in this review.
