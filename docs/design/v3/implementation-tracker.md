# V3 implementation tracker

[Operations review, browser evidence and next steps](operations-review.md)

[Draft PR #261](https://github.com/andremillwood/Promorang-x/pull/261) targets main. Branch feat/promorang-design-system-v3 from e5083c7dddc58876a2bd180779d4cc559f375a39. The original dirty checkout remains separate. Read [baseline](baseline.md), [reference index](reference-manifest.md), [screenshots](visual-acceptance.md), [component decisions](component-library.md) and [accessibility](accessibility.md). Numbers below refer to the index.

| Workstream | Phase | Surface | Route | Role | Reference image | Existing component | Target component | Implementation status | Visual verification | Functional verification | Accessibility verification | Dependencies | Outstanding issues | Commit SHA | Pull request | Release status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | 0 | Web | App.tsx | All | 1–26 | Route tree | Same | IMPLEMENTED | 10 captures | 104 tests | Inventory | Local fixtures | Server grant audit | 5962e50aa | #261 | Unreleased |
| Foundation | 1 | Web/PWA | Participant routes | Member | 5,25 | ParticipantWorldLayout | Responsive rail and tabs | IN PROGRESS | Desktop and mobile | 12 shell tests | Collapse state and names | ThemeContext | Full library migration, tablet and device QA | ef1993588 | #261 | Unreleased |
| Home | 2 | Web/PWA | /today | Member | 5,25 | PeopleHome | Cover, shortcuts and feed | IMPLEMENTED | Both themes | 30 Home tests | Width smoke | Canonical feed | Sparse and stale data review | c7ead40e9, 0e31336dc | #261 | Unreleased |
| Discover | 2 | Web/PWA | /discover | Guest/member | 5,15 | PublicDiscoverExperience, Discover | Guide and signed-in filters | IN PROGRESS | Guest and member both themes | 10 guest tests | Search and reset | Directory | Signed-in search behavior | ae6ef58ea | #261 | Unreleased |
| Detail | 2 | Web/PWA | /moments/:id | Guest/member | 14–16 | PublicMomentDetail, MomentDetail | Shared entry styles | IN PROGRESS | Guest both themes | External plans and Pieces | Corrected badge | Ticket inventory | Paid, host and signed-in visuals | c7ead40e9, 0e31336dc | #261 | Unreleased |
| Authentication | 2 | Web/PWA | /auth | Guest | 5 by analogy | AuthPage | Entry controls | IMPLEMENTED | Sign-in and signup both themes | 21 auth tests | Localized form tests | Isolated auth | Real provider callbacks | c7ead40e9 | #261 | Unreleased |
| Card | 2 | Web/PWA | /card | Member | 5,22 | MyPromoCard | Access before ledger | IMPLEMENTED | Empty benefits both themes | 17 card tests | Summary controls | Verified issuance | Valid, stale and expired device passes | c7ead40e9 | #261 | Unreleased |
| Continuity | 2 | Web/PWA | /onboarding and invite links | Guests | 23 | Existing auth and sharing | Preserve intent | NOT STARTED | Pending | Pending | Pending | Isolated accounts | End-to-end return | — | — | Unreleased |
| Engagement | 3 | Web | See manifest | Member | 1–9,17–23,26 | Mapped routes | Shared objects | NOT STARTED | Pending | Pending | Pending | Rights and ownership | Full journeys | — | — | Unreleased |
| Commerce | 4 | Workspace | /merchant/scan, /organizer/{events,tickets,check-ins} | Merchant/host | 10–13 | StaffScanner, OrganizerWorkspace | Counter and event workflows | IN PROGRESS | Both themes except events | 5 host and 16 scanner tests | Heading and width checks | Test issuances | Physical scans, admission and paid flow | ae6ef58ea | #261 | Unreleased |
| Studios | 5 | Workspace | /dashboard, /admin | Authorized roles | 2,4,20,24 | DashboardLayout | Role tools | NOT STARTED | Pending | Pending | Pending | Role fixtures | Verify grants | — | — | Unreleased |
| Native | 6 | iOS/Android | Expo tabs | Member | 5,14,18,23 | Native tabs | Shared contracts | NOT STARTED | Pending | Pending | Pending | Physical devices | Native fonts, navigation, offline | — | — | Unreleased |
| QA | 7 | All | Five routes sampled | Guest/member | 5,14,25 | Vitest | Plus Chrome capture | IN PROGRESS | See evidence | 158 passed | Partial | Device lab | All release gates open | 0e31336dc | #261 | Unreleased |

## Verification and cost

Local Vite production builds succeeded for both revisions, with existing large chunk warnings. A baseline build process initially exited with a bus error. A clean retry succeeded. The shared token TypeScript check passed. The focused run passed 158 tests across 11 files before the final CSS polish. No full CI, SEO generation, security audit, field metrics or physical validation has run.

All emitted assets under dist/assets, raw bytes by extension across all chunks, not initial transfer size.

| Type | Main | V3 | Change |
|---|---:|---:|---:|
| JavaScript | 8,007,195 | 8,009,331 | +2,136 |
| CSS | 832,476 | 844,566 | +12,090 |
| JPEG | 2,525,505 | 2,525,505 | 0 |
| WebP | 13,751,366 | 13,751,366 | 0 |

[Chrome comparison](evidence/comparison.json) records intercepted requests as n, including local assets and stubbed calls. At 390px Home went from 113 to 114. At 1440px Home went from 113 to 118 and single-result Discover from 115 to 119. Other counts stayed equal. The existing 279,034-byte Home JPEG and four desktop-only WebP category photos account for the extra requests. No new dependencies, API reads, polling or hosting configuration. Monitor cold-cache image transfer before expansion. LCP, INP, CLS and actual hosting spend are unverified.

[Responsive checks](evidence/responsive.json) supplement 390 and 1440 with the other seven dark English sizes, plus Spanish and Portuguese at 320, 390 and 1440 before final CSS polish. No document overflow detected. Final screenshots cover 390×844 and 1440×900 in both themes. Expand light and translated checks, keyboard, assistive technology, offline and permission failures. Physical iPhone PWA, Android PWA, native iOS and native Android are all outstanding.

## Preservation and release decision

No route deletion, migration, backend, payment, role policy, analytics, service worker or production configuration change. No new financial or ticket claims. Stubbed responses cannot validate RLS, reconciliation, transaction correctness or provider callbacks. No new backend deficiency confirmed. Review unmatched demand, receipt availability and card links with authorized isolated accounts. Validate attribution at authentication return, RSVP, share and redemption before reporting conversion or retention.

Hold production. Publication was explicitly approved. The feature branch is pushed and the review is a draft. Nothing was merged or deployed.

## Resume

1. Use the existing feature worktree. Read DESIGN.md, inspect the relevant manifest images and run the commands below with workspace dependencies, Chrome and Playwright available. Use an isolated build without Supabase credentials. The capture harness intercepts API traffic and blocks service workers.
2. Verify member Discover, paid and external detail, registration return, onboarding, sharing and real test card states. Repeat installed-device checks before commercial acceptance.
3. Follow stakeholder-workspaces.md for merchant redemption and organizer ticketing. Keep tests isolated from production. Continue engagement and native phases against the mapped routes.
4. Review CI and attach new evidence to draft PR #261. Keep deployment and merge separate.

```sh
node_modules/.bin/tsc --noEmit -p packages/ui-tokens/tsconfig.build.json
cd apps/web
../../node_modules/.bin/vitest run web-surfaces PublicMoment ParticipantWorldLayout ParticipationFeed PeopleHome MyPromoCard MomentDetail AuthPage PublicDiscover DiscoveryWorkspace PublicMobileNavigation MomentDirectory
../../node_modules/.bin/vite build
../../node_modules/.bin/vite preview --host 127.0.0.1 --port 5287 --strictPort
```

From the worktree root in a second terminal, run the following. Set NODE_PATH to the installed Playwright module directory if needed.

```sh
node docs/design/v3/capture.cjs after 390 1440
node docs/design/v3/capture.cjs light 390 1440
node docs/design/v3/capture.cjs matrix 320 375 430 768 1024 1366 1920
REVIEW_LOCALE=es-419 node docs/design/v3/capture.cjs matrix 320 390 1440
REVIEW_LOCALE=pt-BR node docs/design/v3/capture.cjs matrix 320 390 1440
```
