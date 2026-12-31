# V3 implementation tracker

[Operations review, browser evidence and next steps](operations-review.md)

[PR #261](https://github.com/andremillwood/Promorang-x/pull/261) merged into main as 43e51dbb3. Vercel served that revision on the web and API domains at release. Branch feat/promorang-design-system-v3 from e5083c7dddc58876a2bd180779d4cc559f375a39. The original dirty checkout remains separate. Read [baseline](baseline.md), [reference index](reference-manifest.md), [screenshots](visual-acceptance.md), [component decisions](component-library.md) and [accessibility](accessibility.md). Numbers below refer to the index.

| Workstream | Phase | Surface | Route | Role | Reference image | Existing component | Target component | Implementation status | Visual verification | Functional verification | Accessibility verification | Dependencies | Outstanding issues | Commit SHA | Pull request | Release status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | 0 | Web | App.tsx | All | 1–26 | Route tree | Same | IMPLEMENTED | 10 captures | 104 tests | Inventory | Local fixtures | Server grant audit | 5962e50aa | #261 | Released scope only |
| Foundation | 1 | Web/PWA | Participant routes | Member | 5,25 | ParticipantWorldLayout | Responsive rail and tabs | IN PROGRESS | Desktop and mobile | 12 shell tests | Collapse state and names | ThemeContext | Full library migration, tablet and device QA | ef1993588 | #261 | Released scope only |
| Home | 2 | Web/PWA | /today | Member | 5,25 | PeopleHome | Cover, shortcuts and feed | IMPLEMENTED | Both themes | 30 Home tests | Width smoke | Canonical feed | Sparse and stale data review | c7ead40e9, 0e31336dc | #261 | Released scope only |
| Discover | 2 | Web/PWA | /discover | Guest/member | 5,15 | PublicDiscoverExperience, Discover | Guide and signed-in filters | IN PROGRESS | Guest and member both themes | 10 guest tests | Search and reset | Directory | Signed-in search behavior | ae6ef58ea | #261 | Released scope only |
| Detail | 2 | Web/PWA | /moments/:id | Guest/member | 14–16 | PublicMomentDetail, MomentDetail | Shared entry styles | IN PROGRESS | Guest both themes | External plans and Pieces | Corrected badge | Ticket inventory | Paid, host and signed-in visuals | c7ead40e9, 0e31336dc | #261 | Released scope only |
| Authentication | 2 | Web/PWA | /auth | Guest | 5 by analogy | AuthPage | Entry controls | IMPLEMENTED | Sign-in and signup both themes | 21 auth tests | Localized form tests | Isolated auth | Real provider callbacks | c7ead40e9 | #261 | Released scope only |
| Card | 2 | Web/PWA | /card | Member | 5,22 | MyPromoCard | Access before ledger | IMPLEMENTED | Empty benefits both themes | 17 card tests | Summary controls | Verified issuance | Valid, stale and expired device passes | c7ead40e9 | #261 | Released scope only |
| Continuity | 2 | Web/PWA | /onboarding and invite links | Guests | 23 | Existing auth and sharing | Preserve intent | IN PROGRESS | No layout change | 14 storage and onboarding tests | Existing controls unchanged | Isolated accounts | Real provider and installed PWA return | 5dedf50fe | #262 | Released c9647f2e6 |
| Directories | 2–3 | Web/PWA | /discover/{moments,content,venues}, /scenes, /music, /vault | Member | 1,3,10,15–18,21–22 | Existing route owners | DirectoryHeader | IN PROGRESS | [Graph and captures](journey-review.md) | 16 links and return paths | Sampled contrast and names | Catalogue and grants | Populated and device checks | a34c6b25c | #263 | Released 276ae9006 |
| Saved Moments | 3 | Web | /saved | Member | 19,21 | SavedCollections | Count, views and return | IN PROGRESS | [Review](journey-review.md#saved-moments) | Browser loop | Localized controls | Account fixture | Label removal on real account | 0e887c781 | #266 | Released a8977e718 |
| Culture navigation | 3 | Web | Music, Content, Drops, Pulse | Member | 3,6,7,17,18,26 | CultureLinks | [Navigation loop](journey-review.md#culture-navigation) | IN PROGRESS | Mobile and desktop | 40 tests | Labels and return | Fixtures | Playback, operator roles and device checks | 5a7824c40 | #267 | Released 0b50bcc84 |
| Community | 3 | Web | Scenes, Crews, Profile | Member | 1,19,23 | The Link and Crew read states | [Navigation loop](journey-review.md#scenes-crews-and-the-link) | IN PROGRESS | Mobile and desktop | 30 web and 3 service tests | Clipboard fallback | Fixtures | Device sharing and real membership | f476b879e | #268 | Released 998931576 |
| Access navigation | 3 | Web | /card, /vault | Member | 5,15,22–24 | AccessTabs | [View changes](journey-review.md#card-and-vault) | IN PROGRESS | Mobile and desktop | Card and access tests | Keyboard and return focus | Fixtures | Physical presentation and scanning | fb899b191 | #269 | Released 2a6d11f4a |
| Task views | 3 | Web | Today, Pulse, Crews, Profile | Member | 1,20,24–26 | TaskTabs, The Link | [Review](journey-review.md#participant-task-views) | IN PROGRESS | Phone and desktop | Component and navigation | Back and Escape | Fixtures | Populated accounts and native sharing | 8f06256c8 | #270 | Released 24a360bb3 |
| Browse controls | 3 | Web | Discover, Moments, Scenes | Member | 1,5,15–17 | DirectoryTools, Explore menu | [Browse loop](journey-review.md#browse-controls) | IN PROGRESS | Phone and desktop | Filter and navigation checks | Return focus | Fixtures | Real inventory and devices | 37a8a5e1b | #271 | Released bdbaed198 |
| Media controls | 3 | Web | Music, Content and Drops | Member | 3,6–8,18,19 | Track actions, DirectoryTools | [Media loop](journey-review.md#media-controls) | IN PROGRESS | Phone and desktop | Component and navigation checks | Focus, Back and filtering | Fixtures | Playback and live publishing | — | Feature branch | Pending at capture |
| Engagement | 3 | Web | See manifest | Member | 1–9,17–23,26 | Mapped routes | Shared objects | IN PROGRESS | Pending | Pending | Pending | Rights and ownership | Full journeys | — | — | Unreleased |
| Commerce | 4 | Workspace | /merchant/scan, /organizer/{events,tickets,check-ins} | Merchant/host | 10–13 | StaffScanner, OrganizerWorkspace | Counter and event workflows | IN PROGRESS | Both themes except events | 5 host and 16 scanner tests | Heading and width checks | Test issuances | Physical scans, admission and paid flow | ae6ef58ea | #261 | Released scope only |
| Host door | 4 | Web/PWA | /organizer/events, /organizer/check-ins, /host/moments/:momentId/guests | Host | 12–13 | OrganizerWorkspace and HostGuestOperations | Event guest links and scoped board | IN PROGRESS | [Host captures](host-review.md) | 33 focused tests | Labels, focus and responsive checks | Guest RSVP API | Live credentials, device and offline checks | 465219ba7 | #264 | Released e9494ad82 |
| Studios | 5 | Workspace | /dashboard, /admin | Authorized roles | 2,4,20,24 | DashboardLayout | Role tools | NOT STARTED | Pending | Pending | Pending | Role fixtures | Verify grants | — | — | Unreleased |
| Native | 6 | iOS/Android | Expo tabs | Member | 5,14,18,23 | Native tabs | [Navigation review](native-review.md) | IN PROGRESS | Expo web | TypeScript, shared tests and exports | Browser fixtures | Physical devices | Native fonts, navigation, offline | c914e338c | #265 | Merged 2e31829c3, device distribution pending |
| QA | 7 | All | Five routes sampled | Guest/member | 5,14,25 | Vitest | Plus Chrome capture | IN PROGRESS | See evidence | 158 passed | Partial | Device lab | All release gates open | 0e31336dc | #261 | Released scope only |

## [Invitation continuity in PR #262](https://github.com/andremillwood/Promorang-x/pull/262)

Before this change a repeated effect replaced the invited Moment with /home in StrictMode. A failed storage getter could interrupt sign-in. Tests now cover an invitation carrying both query and fragment, a setup retry, an existing setup receipt, each storage provider unavailable independently and concurrent invitations. The web test runner uses the same shared source as Vite. The feed test isolates the music query in 4be6596ad.

Web Vitest 3.2.4 passed all 1,217 tests across 201 files with --pool=threads --maxWorkers=4 --minWorkers=1. The translation audit found zero new or increased groups.
No visual markup changed. The previous signup images in [operations review](operations-review.md) document the layout only. The routing evidence comes from MemoryRouter with simulated user and preferences. If both storage providers are unavailable the destination cannot persist across a reload.

Next, open an invitation using a dedicated test account in an isolated environment, complete provider sign-in, verify setup appears only when required and confirm the original query and fragment survive. Repeat with an installed PWA and a returning account. Check keyboard focus after navigation. Do not transact.

## Verification and cost for #261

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

## Follow-up: public acquisition continuity (private candidate)

See [review](public-acquisition-review.md) for reconciliation against V3 and existing role-specific product capabilities. This is independent of concurrent main changes. No release or production actions.

## Public conversion continuity (private, pending approval)

[About, Pricing, Contact and business entry review](public-conversion-review.md) continues the V3 acquisition work. The exact existing fee groups, contact submission contract, business brief/resume and public chrome remain intact. Before/after captures and 48 isolated browser scenarios document visual improvements; actual physical-device and provider work remain open. No production or paid preview deployed by this tranche.

## Public learning and service continuity (approved Dec 31, 2026)

The public Help, three Careers, PromoPush information, Developers, Guides, Academy, Playbooks and guide article experiences enter the V3 public UI tranche. The Help search, onboarding replay, genuine applicant form contract and conditional campaign language remain intact. Developer documentation and learning links remain truthful. Verification evidence is retained separately; physical-device and actual provider workflows remain outside this UI release. No backend, payment, permission or database change.

## Private distribution workflow continuation (Dec 31)

[Distribution workflow review](distribution-workflow-review.md) maps all signed-in roles and brings promoter assignments and creator tracked links into task-first V3 surfaces, with directly reachable Today tools, authentic status/metrics, QR/flyer/clipboard handling, responsive themes and managed-client containment. Ambiguous cross-currency earnings are explicitly unavailable rather than asserting JMD. No publication, value movement, authority grant or production release.

## Private role task density continuation

[Role task density review](role-task-density-review.md) records the founder's anti-stacking principle and source-backed role priorities. The first applied tranche is Host Door Board (check-in, guest list, and latest failed message retry in distinct task views). Actual event scope, arrival/held records, offline and pending/error state stay visible; ancillary totals and help are progressive disclosures. No new backend claims, guest-administration features, finances or production release.

## Private guest landing persuasion continuation

[Public landing persuasion review](public-landing-persuasion-review.md) captures the founder-approved promotion + boomerang and PromoCard-centered direction, first-viewport conversion, actual local proof and distinct stakeholder routes. The dedicated browser-guest journey is separate from signed-in/PWA operation; existing Card/Vault release is preserved. This is a private candidate, not a production deployment.

### Superseding private guest superhero revision

[Interactive superhero and navigation review](public-landing-superhero-review.md) restores one above-fold contextual action panel from the canonical opportunity sources, keeps direct PromoCard conversion and replaces complex desktop dropdown lists with scoped, purpose-oriented panels. Existing operating paths remain intact. Prior private landing is superseded; no release.
