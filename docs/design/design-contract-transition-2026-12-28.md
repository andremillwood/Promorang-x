# PROMORANG — Design Contract v2 Transition and Reference Register

**Evidence baseline:** main 81fb2f7b0503ba117ad4cb2049ee57a16d90ed01 (#248). Document change only. No runtime, economic, permission, account, data or deployment change is implied. For in-progress rollout consult the latest verified Platform Upgrade Control workbook and production evidence; don't assume every screen is already aligned.

## 1. Why consolidate

The previous root DESIGN.md (Git blob 235eb140a3d03e06cd0a36e8476259b360ae6700) contained 13,223 whitespace-separated words and 2,375 newline-delimited lines. It remains byte-for-byte at [DESIGN-LEGACY-2026-12-28.md](../../DESIGN-LEGACY-2026-12-28.md). Its relative links are preserved by keeping the archived file at the root. It is historical reference, not a second active design authority. The new root [DESIGN.md](../../DESIGN.md) is the current presentation/interaction contract if approved.

Recent founder feedback (December 26–28):
- actual iPhone PWA screenshots showed an obscuring white status-bar wash, long promotional hero, weak first action, and navigation/continuity frustrations;
- merchant redemption page put camera below headings and explanation; user wants native counter workflow, not a website form;
- Place, Discover, Scene, PromoShare, Admin and profile exposed long copy or internal concepts; user asked for less text and human social connections;
- desktop homepage looked sparse and lacked previous superheader; restore useful width, separate desktop and PWA composition;
- user preferred media-led moment card visible on profile and wanted the same visual family for offers/deals/content;
- explicit design guidance: proximity, control next to affected thing, above-fold 14-inch laptop and narrow widths, one dominant element, shared container and exact alignment, no layout shift or weight shift, full clickable row with pre-hover cue, summary/Show more, one matching skeleton, one filled primary button, no nested modals, shareable tab/filter URLs, shared component reuse, restrained logos, monospace only machine text, straight charts and explicit marks;
- user asked for meaningful motion, transitions, tabs and carousel, and a comprehensive graph/loop across every PWA role/route, not merely responsive web. User approved #246 foundation, #247 directory/offline, #248 explicit recovery. Actual iPhone and Expo-native parity are distinct from browser tests.
- references supplied by the founder: Spotify mobile browsing, Groupon mobile deals, profile Moment card, Phantom, OpenUI, Refero Styles, Scrolltide, Scroll Shaders, CTA Gallery, Footer Design. Use these for particular interactions (not to make a clone).

## 2. Authority and reconciliation crosswalk

Do not revise authorization or economics through a visual-document rewrite. Product completion contract C1–C21, A+ execution workstreams and canonical family work remain active where consistent. Earlier documents that refer to older navigation, serif branding, mandatory hero, or Gem-only payments are not directions to restore obsolete UI or authorize commerce. Do not erase historical evidence. Update sibling spec references when a subsequent scoped task changes their actual domain; use this precedence now.

| Earlier doctrine | Retained / clarified in v2 | Superseded or investigated |
| --- | --- | --- |
| Canonical Gem Economy, 0.5 guided activation, 0.7 journey state | Human action, proof, retained-value and exact state boundaries (§1/§4/§7); preserve existing records and funding | Gem-only paid actions, unconditional value/redemption assumptions. Founder denomination conditional on reconciliation. No automatic monetary activation. |
| 0–0.14 North Star, navigation, layout, motivation, social return | Useful experience, role jobs, consent, first meaningful action, one move, device continuity (§1/§2/§5/§6) | Compulsory unified cinematic hero and one navigation vocabulary across platforms without checking current shell. |
| 1–4 feeling, core loop, learning ladder, reference intelligence | Cultural identity, clear action and real product references before code (§1/§4/§8) | Generic brand-name inspiration treated as visual deliverable. |
| 5–7 dashboard, object first, surface rules | Job-first desk/mobile, distinct object card families, read truth (§2/§4/§5) | Duplicate screens, explanatory mastheads, passive metrics. |
| 8–12 direction, cinematic proposal, aesthetic, proof and composition | Selective Culture/Vault immersion, actual artwork, proximity, token hierarchy, semantic marks (§3/§4/§7) | Universal glass/hero, dark-only or cream-only defaults, competing editorial typography. |
| 13–20 journey, imagery, interaction, taste, typography, component and language | Role-specific journeys, primitives, accessible type, truthful minimal copy (§3–§7) | Overly conceptual labels, ornamental marks, unverified reward effects. |
| 21–27 preservation, acceptance, release order and final rule | Existing product contracts, graph, scoped release, independent device and visual QA (§8) | “Complete” from compilation or browser screenshot alone; no new roadmap. |
| Public object destination and PromoCard value proposition (Oct 8) | Same object destination/return, real Card/Vault access/benefits, source/eligibility (§2/§4/§7) | Implying an unfunded offer, preloaded credit or bank/payment function exists (future capability only). |

Historical documents retained and referenced: [completion](product-completion-contract-v1.md), [execution](a-plus-platform-execution-plan.md), [code-first design system](code-first-design-system.md), [brand grammar](promorang-brand-grammar-v2.md), [commercial language](participation-market-language-v1.md), [public object continuity](public-object-auth-continuity-v1.md), [language and internationalization](customer-language-and-internationalization-standard.md), [canonical object production map](canonical-object-production-map-v1.md) and [route readiness registry](route-readiness-registry-v1.md). These are domain and implementation evidence, not permission to bypass v2 visual or actual data requirements.

## 3. Source map and existing primitives

Repo paths below were checked against the cached source at #248. Presence means source exists; it does not establish every route consumes it or native parity.

| Domain | Source paths | State / specific follow-up |
| --- | --- | --- |
| Semantic design tokens and brand grammar | packages/ui-tokens/src/index.ts; apps/web/src/index.css; apps/mobile/constants/DesignTokens.ts | Shared package legacy DM Sans/Fraunces and semantic dark bias differ from current web local Poppins. Native System/legacy palette also differs. No global swap. Reconcile one token mapping and audit actual adapters/contrast. |
| Public desktop header | apps/web/src/components/culture/PublicHomeBar.tsx; apps/web/src/components/HeaderSearchPreview.tsx | Preserve restored header and desktop widths; validate narrow desktop, keyboard, marketing and guest routing. |
| Participant / guest shell | apps/web/src/components/layouts/ParticipantWorldLayout.tsx; apps/web/src/components/navigation/PublicMobileNavigation.tsx; apps/web/src/components/navigation/PrimaryNavigationLink.tsx; apps/web/src/components/navigation/MobileNavigationOwner.ts | Current participant Today, Discover, Ask/Post, Card, Vault; guest Home, Discover, Shop, Offers, Business. Older ConsumerShell uses four legacy destinations; audit rather than reactivate. One navigation owner and actual selection. |
| Native route parity | apps/mobile/app/(tabs)/_layout.tsx; packages/shared/src/promocard-product.ts; apps/mobile/components/AppHeader.tsx; apps/mobile/components/people/ExperienceShell.tsx; apps/mobile/components/navigation/SpatialCanvasLayout.tsx | Existing Expo tab list uses index/people/post/earn/card; discover/shop/propose/rewards/dashboard/promoshare/vault hidden. Explicitly different from current PWA; target semantic parity via planned native route changes, not renaming hidden routes blindly. Actual iOS/Android build/install remains separate. |
| Safe areas, startup and tab continuity | apps/web/index.html; apps/web/src/components/welcome/InstalledWelcome.tsx; apps/web/src/lib/installed-tab-scroll.ts; apps/web/src/components/navigation/PrimaryNavigationLink.tsx | Startup and tabs approved #233/#234; local physical iPhone behavior still verify, status bar and keyboard states. |
| Adaptive dialog/sheet/menu | apps/web/src/components/ui/dialog.tsx; drawer.tsx; sheet.tsx; context-menu.tsx; dropdown-menu.tsx in same directory; apps/web/src/lib/use-sheet-viewport.ts; apps/web/src/components/ui/interaction-primitives.css | #246 responsive-sheet opt-in and viewport helper; not all dialogs transformed. Audit call sites; never nest modals. |
| Carousel, segmented controls, chips | apps/web/src/components/ui/carousel.tsx; tabs.tsx; toggle-group.tsx in same directory; apps/web/src/components/dashboard/RoleWorkspaceTabs.tsx | Existing primitives; #246 swipe/carousel foundation. Preserve one filter system and correct URL/query. No blanket rollout claim. |
| Search, scan, share | apps/web/src/components/HeaderSearchPreview.tsx; apps/web/src/pages/StaffScanner.tsx; apps/web/src/components/merchant/MerchantScannerStation.tsx; apps/web/src/lib/nativeWebApis.ts; apps/web/src/components/participant/ContextualInvite.tsx; apps/mobile/components/camera/CameraMomentScanner.tsx | #236 scanner-first, permission/manual fallback. Physical camera not verified. #245 invitations privacy support; no assumption of unrestricted connections, contact access or dispatch. |
| Load/state/recovery | apps/web/src/components/ui/skeleton.tsx; EmptyState.tsx; toast.tsx; apps/web/src/components/OfflineNotice.tsx; apps/web/src/components/ChunkErrorBoundary.tsx; apps/web/public/offline.html; apps/web/public/sw.js; apps/mobile/components/SkeletonLoader.tsx | #247 offline notice, #248 explicit recovery; unchanged lazy JS hash may need Home. Pending read truth (T120), paused/replayed actions (T121) and native/actual SW lifecycle remain distinct. |
| Shared object families | apps/web/src/components/MomentCard.tsx; apps/web/src/components/feed/cards/MomentFeedCard.tsx; apps/web/src/components/promorang/PromoCardObject.tsx; apps/web/src/components/promorang/SignatureObjects.tsx; apps/web/src/components/people/ProfileCommunity.tsx; apps/mobile/components/people/PromoCardFace.tsx; apps/mobile/components/LivingFeedCard.tsx | Use shared object patterns; avoid card-within-card, profile-only style discrepancy. Verify current retail/offer and collective vs personal Piece journey and actual consent. |
| Forms, confirmation, sticky action | apps/web/src/components/ui/form.tsx; input.tsx; alert-dialog.tsx; apps/web/src/components/StickyJoinBar.tsx; apps/web/src/lib/use-sheet-viewport.ts | Existing source; verify focus, keyboard, sticky area, error and actual transaction conditions. Native has own components. |
| Motion | apps/web/src/components/ui/interaction-primitives.css; apps/web/src/lib/participation-motion.ts; apps/mobile/constants/DesignTokens.ts; apps/mobile/hooks/useReduceTransparency.ts | 100/150/200/240ms web; native 150/220ms. Shared old motion 150/250/450ms remains different. Respect actual reduced-motion and transparency settings; audit effect use. |

Missing or unconverged site-wide behavior is not automatically admitted as "implemented": search overlay, action sheet, swipe actions, global toast/undo semantics, sticky actions, universal keyboard-aware forms, skeleton coverage and native parity must be mapped to actual route/role consumers, verified or marked unknown. User requested all these primitives; avoid duplicating primitives to tick a checklist.

### Current contrast discrepancy verified from source

Compute relative luminance on sRGB using WCAG formula, not perception: #FF5500 with white 3.21:1, with #0B0B0C 6.14:1; #FF6600 with white 2.94:1, with #141414 6.27:1. Dark theme already sets dark primary label; light theme uses white in base token. Actual composed button/copy contrasts must be tested because CSS overrides can differ. This is a concrete shared-token audit item, not an authorization to replace palette globally.

## 4. Reference system and visual acceptance

For each material journey, create a reference manifest BEFORE production code. Capture the exact state (app/platform/device, title, date, URL or approved screenshot), annotate the selected pattern, the problem it solves and what to avoid. Attach a before/after composition or prototype and evidence. Start with this shortlist; it is not a claim that lower-level reference screens are already vetted for every journey.

| Reference | Exact pattern to evaluate | PROMORANG application / limits |
| --- | --- | --- |
| Founder-supplied Spotify mobile screenshot, Dec 26 | Actual trending cover art visible beneath compact header, horizontal shelf, recognizable stable nav | Today/Discover: content immediately visible, large imagery, less exposition; no copied artwork, Premium upsell or identical interface. |
| Founder-supplied Groupon mobile screenshot, Dec 26 | Search in header, category icons, visible curated deal/price cards, local context | Public Home/Shop/Offers: scan real inventory and see location before conversion; no promotional clutter, claims or invented discount. |
| Founder-supplied profile Moment card, Dec 27 | Event art, time/place and clear participation/recap | Same object family across feed/detail/profile/Vault, remove unreadable badges and truncated essential eligibility; do not copy inconsistent legacy states. |
| Founder-supplied merchant scanner / admin record screenshots Dec 27 | Primary workflow pushed below fold by explanatory panels | Counter scanner/manual first, admin exception summary/next action first; technical details collapsed. These are counterexamples, not designs to copy. |
| [Phantom](https://phantom.com/) | Premium, recognizable retained-value object and approachable onboarding; evaluate source mobile screens before borrowing | Vault/Card onboarding and ability to act, not token trading, finance claims or their visual identity. |
| [OpenUI Explore](https://openui.lol/explore), [Mobbin](https://mobbin.com/) | Route-specific actual mobile/web screens, flow videos and patterns | Reference discovery for tabs/sheets/onboarding/forms/ticketing/social; verify captured version and platform. Free access first. |
| [Refero Styles](https://styles.refero.design/) | Design tokens, type, spacing and hierarchy of real public websites | Translate selected patterns into native PROMORANG brand; never replace local token system with foreign design.md. |
| [CTA Gallery](https://www.cta.gallery/) and [Footer Design](https://www.footer.design/) | Single action, concise conversion context; public footer hierarchy | Acquisition and marketplace checkout path, not repeated promos/site footers inside installed app. |
| [Scrolltide](https://www.scrolltide.co/) and [Scroll Shaders](https://scrollshaders.com/) | Licensed campaign/hero motion and visual storytelling, not a general app UI system | Only scoped brand/marketing exploration; never copy protected previews, use paid material without license/approval, impose motion on everyday app screens or load heavy GPU assets by default. |
| [Apple HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets), [Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Stable navigation, single contextual sheet, adaptive safe areas, readable accessible interaction | Native and installed PWA; use platform behavior where supported. PWA does not have identical OS privileges. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Core Web Vitals](https://web.dev/articles/vitals) | Objective contrast, focus, interactive target and responsiveness thresholds | Test real UI states. Targets are acceptance goals, not existing measured scores. |

For external references record license/use boundary, no download or account approval implied. Use publicly available examples before paying for a reference service. Use screenshots/visual review in addition to code and behavioral tests. Reference screenshot inspection is not a guarantee of licensed reusable assets.

### Review card template (one per route / role / state)

- Task / route / role / entry source / intended result / next action:
- Existing source, state/API/authority contract and scoped release:
- Before screenshot and issue; 2–3 specific reference screens, date, viewport and chosen gestures:
- Proposed composition / type tokens / image and action hierarchy / shared components:
- Desktop, browser mobile, installed PWA, React Native (applicable dimensions), light and dark, accessibility and keyboard:
- Healthy populated, loading, genuine empty, read failure, offline, denied, pending/unconfirmed, verified completion; fixture vs real readback:
- Back/tab continuity; interrupted sign-in and consent, destructive boundary:
- Measurements: first useful action, performance/device context, contrast, density, actual visual defect before/after:
- Work queue and graph dependencies, regression tests and CI, approval scope, hosted/prod deployment evidence; physical devices not yet checked must be explicit.

### Current release boundary

#248 main exact source and public deployments verified, CI3/3, 6 private browser fixture scenarios, 6 hosted and 6 production fixture scenarios. No transaction, reward, permission or balance changes. Physical iPhone/Android and actual installed service-worker lifecycle still separate. T120/T121 read/write recovery, T66/T126/T127 direct protection, T124/T125/T128 authority/commerce and other open work remain independent, not closed by this documentation. Design v2 does not resume held economic mechanisms or approve any new deployment.
