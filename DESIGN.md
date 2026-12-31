# PROMORANG Design System V3

**Owner:** FlashCreate Company Limited · **Standard date:** 28 December 2026  
**Scope:** public web, installed PWA, React Native and all stakeholder workspaces.  
**Purpose:** one practical design contract for designers, engineers and coding agents.

Read this file first, then inspect the actual route, shared components, tokens, role permissions and canonical data. The [transition and reference register](docs/design/design-contract-transition-2026-12-28.md) records evidence, old doctrine mapping and unresolved parity. The [original doctrine](DESIGN-LEGACY-2026-12-28.md) is preserved byte-for-byte as historical product philosophy. Do not use its superseded UI or economic assumptions as implementation instructions.

This contract governs **presentation and interaction**, not financial authorization, rewards, legal status, backend contracts, role grants or deployment. The [product completion contract](docs/design/product-completion-contract-v1.md), [execution plan](docs/design/a-plus-platform-execution-plan.md) and object/family contracts retain their domain and sequence where consistent with verified behavior and current founder decisions. Resolve conflicts explicitly; do not restart the product or introduce parallel systems.

## V3 precedence

[Reference register](docs/design/v3/reference-manifest.md) and [implementation evidence](docs/design/v3/implementation-tracker.md). Access to more. The signed-in Home label supersedes Today while preserving /today. Dark is the initial consumer appearance. Explicit light and system settings win. The shared V3 semantic palette supersedes the warm V2 presentation on migrated surfaces. Retain local Poppins and its space glyph fallback. Use the wide participant sidebar, compact tablet header and five mobile destinations. Keep public acquisition and operational chrome distinct. The V2 comparisons below are historical measurements. No visual reference grants a product capability.

## 1. Product promise and non-negotiables

**Make more of life.** Find something worth doing, share it with people, access a real benefit, show up and keep what matters. Connect daily culture, community and commerce. PROMORANG is not an explanation of its infrastructure.

- **World:** people, places, Moments, Content, Scenes and Crews are the visible experience.
- **Objects:** PromoCard, tickets, passes, offers, Pieces, receipts and memories are distinct, recognizable things.
- **Utility:** controls help someone act; they do not compete with the world or object.
- **Movement that returns with value:** notice → choose → act → verify where necessary → access or keep → return. Not every action earns money.
- **One move:** one dominant purpose and one filled primary action per screen state. A browse screen may have a dominant inventory rail rather than a global CTA.
- **Truth belongs in behavior; humanity belongs in copy.** Never invent inventory, attendance, earnings, ownership, proof, discounts or eligibility. Show uncertainty and a useful next step.
- **Beautiful by default:** real imagery, upright brand type, space, restrained colour, visual hierarchy, tactile feedback. Do not hide weak product logic with effects.
- Preserve working routes, business logic, entitlements, privacy and accessibility. A prototype, source change, fixture or preview is not production readiness.

Every screen quickly answers: **What is available? Why is it relevant? What can I do? What happens when I do it?** Returning users enter useful activity, not repeated explanation.

### Public acquisition: the brand explains why before the product shows what

PROMORANG combines **promotion + boomerang**: put more into life, get more out of it. This is a value loop, not a visual gimmick or an economy guarantee. The outward move is finding, sharing, creating or participating; the meaningful return is a genuine connection, memory, eligible access/benefit or, for an authorized business, actual participation and attributable commercial outcomes. The result must be supported by the product and current eligibility; do not imply a reward for every action. Express the loop in the brand narrative and product feedback through clear action, truthful state, relevant next step and retained context, not decorative motion, invented metrics, money or duplicate mechanisms.

A first-time public visitor is not the same as a returning signed-in or installed-app user. The acquisition landing must answer who it serves, what it is, where and when it is relevant, why to care and how to get value, before resembling an inventory screen. Lead with authentic human-centered campaign imagery, an understandable promise and direct exploration/activation. Make **PromoCard** a prominent, tangible digital access product with a clear conversion path; only eligible offers and actual access appear, not a bank card, guaranteed rewards or unavailable physical stock. Follow with understandable benefits, selected authentic inventory as proof and a concise discover → participate → keep/return journey. Show businesses, hosts, creators, communities and agencies the outcome they can pursue and direct routes, without burying the product identity beneath a catalogue. Preserve search, market choice, real inventory, honest empty/error states, share links and normal navigation. The acquisition experience is browser-guest only after authentication settles; operational/PWA surfaces prioritize immediate use and never replay the brochure. Use large, restrained photographic compositions, existing upright brand typography and intentional editorial ivory/ink sections; campaign illustration is clearly marked and distinct from verified listing photos. Progressively disclose examples, keep a clear next action in the first usable viewport and preserve reduced-motion, language, keyboard and narrow-width behavior.

The public acquisition **superhero** combines the persuasive brand image and meaningful first action with one real, interactive contextual highlight. The highlight is a single selected category record from canonical public inventory, never an invented or auto-advancing ad carousel. Keep direct primary discovery and PromoCard activation visible, preserve actual detail routes and truthful unavailable/loading/retry states, and keep full-list browsing and offer request tasks separately reachable. Desktop acquisition menus may group related destinations by purpose and concise outcome cues where enough destinations warrant a wider panel; prefer a simple direct link or compact dropdown when they do not. Preserve keyboard and touch navigation and keep mobile direct task navigation rather than duplicating a desktop mega menu.

For acquisition below the superhero: build editorial chapters, not repeated equal-weight cards, decorative callouts or duplicated marketing copy. Lead with one real product object or one purposeful photograph per chapter, generous type hierarchy and a meaningful action; vary image/text scale and composition. Explain promotion→boomerang through actual outcomes, not three interchangeable blocks. Give real Scenes immersive artwork with truthful source labels; stock-library category illustrations must not masquerade as actual Scene photos. Let public preview, request form and stakeholder routing remain practical and reachable without turning marketing into a utility dashboard. Compact secondary link directories preserved as navigation, not separate conversion cards. Review the full page from hero to existing footer in mobile and desktop light/dark, not just its first viewport.

### Task architecture is an upstream design gate, not founder feedback

Before styling or changing components, independently audit each authorized role's actual objective, entry route, primary job, critical exceptions, secondary jobs, and completion/recovery path. Record the task graph: role and scope → entry/intent → meaningful action → canonical outcome/error → recovery/return. Inspect information hierarchy and the first usable viewport on desktop and narrow/installed-mobile contexts, including safe-area navigation and keyboard. Compare existing native and web task access when both exist. Identify unrelated stacked jobs, duplicate navigation, misleading status, buried actions, missing affordances, and dead ends; decide whether a simple screen, separate route, tabs/segments, disclosure, or a real sequential form is justified **before visual polish**. Do not wait for the founder to detect these structural issues. Only then apply the shared visual system and verify the real outcome, denied/loading/offline/failure/pending/confirmed states, keyboard/touch, deep-link/Back, scope changes, and whether actual task completion is easier. Missing authority or inventory is not a UI problem to conceal.

## 2. Three delivery experiences, one product

| Surface | Primary job | Structure |
| --- | --- | --- |
| Public desktop and browser mobile | Acquire, discover, compare, trust, transact when eligible | Brand-led guest landing communicates promise, PromoCard, benefits, real local proof and role-specific next actions. Compact guest navigation; discovery routes remain inventory-first on both widths. |
| Installed PWA | Participate repeatedly, discover nearby, ask/post, use access, collect and return | App shell first; safe-area-aware header and persistent bottom navigation; one main scroll area, contextual sheets, stable tabs, explicit recovery. No site footer or oversized marketing statement in the operating path. |
| React Native (Expo) | Same outcomes plus idiomatic camera, sharing, notification and device lifecycle | Native stack/tab navigation, safe areas, OS permission prompts, platform-appropriate controls; independent iOS/Android verification, not a WebView wrapping the website. |
| Stakeholder workspace on any device | Complete today's role-specific work | Compact task queue, real status and next action. Desktop keyboard/table/rail; mobile task-first flow and role-aware navigation. |

### Navigation and continuity

- Guest mobile browser: Home · Discover · Shop · Offers · For business. Signed-in participant target: Home · Discover · Ask/Post · Card · Vault; profile/settings from avatar. Current signed-in PWA uses these destinations in ParticipantWorldLayout; native implementation differs today (see transition register), so reconcile navigation without losing routes/deep links. Center Ask/Post uses the accessible semantics of a composer action, not a fake selected destination.
- Desktop uses actual width (feature + shelves, multi-column cards, supporting rail if useful). Shared container governs alignment. Avoid a narrow mobile column floating in unused 14-inch space, but keep prose readable.
- One owner of each navigation bar. Active selection follows actual route. Nested details retain parent context. Keep shareable filters and tabs in URL; no fake tab state or duplicate search/filter bars.
- Preserve scroll by route and account scope; restore on return, never across sign-out/unrelated account. Deep links reach the intended object after sign-in; back returns to origin with filters/position. Role switching explicit and server-authorized; personal profile is not an admin dashboard.
- Use approved PWA splash for actual boot, then first-run visual welcome (Moments, The Link, PromoCard) when eligible. Dismissible and retained completion; no artificial delay. Returning user goes to intended journey. OS splash limitations differ by browser.
- iOS status-bar background matches shell; no white gradient wash. Android edge-to-edge bars respect contrast. Avoid double-padding and keyboard traps; use dynamic viewport/safe-area insets on web and native safe-area components. Keep primary actions above nav and keyboard.

## 3. Visual language and tokens

Use semantic tokens and shared primitives. No per-page palette or global swaps. Shared source: packages/ui-tokens/src/index.ts; current adapters: apps/web/src/index.css and apps/mobile/constants/DesignTokens.ts. Differences are recorded as work, not declared fixed. Resolve adapter mismatches in a reviewed shared-token change.

| Role | Target / rule | Current source evidence |
| --- | --- | --- |
| Brand action | Signal orange #FF5500 / existing orange variants; dark label when needed for AA | Shared signal500, semantic primary #FF6A00; web light HSL 24 100% 50%, dark 24 100% 55%; native #FF5500 |
| Light canvas / ink | Warm paper / near-black text | Web 40 33% 98% / 0 0% 8%; native #F7F5F2 / #080808 |
| Dark canvas / ink | Obsidian/charcoal / warm off-white | Web 0 0% 6% / 40 20% 95%; shared ink950 #0B0B0C; native black #080808 |
| Reward / value | Gold/amber for real unlock or retained objects, not every CTA | Shared gold #F6C453; web accent 45 100% 55% light |
| Status | Success, warning, error, info paired with label or mark; colour never alone | Shared green #22C55E, cyan #4CC6F0; native success #67C587, error #EF625B, warning #F2B84B, info #65A7E8 |
| Borders / depth | Subtle semantic stroke; one overlay elevation; distinct object geometry | CSS border/input/ring; shared quiet/active/paper; native border/shadow |

Orange is not automatically readable. White on current light orange #FF6600 gives ~2.94:1; #141414 on it gives ~6.27:1. Require measured contrast in the actual state and background. Correct affected shared components separately; do not claim the current palette already passes everywhere.

### Type, sizing and spacing

- Upright geometric brand. Existing web display/UI roles use local Promorang Poppins (400, 600, 800) with Promorang Space glyph workaround, system fallback. Preserve them; no global serif swap. Older Anton/DM Sans/Fraunces campaign usage may remain where intentional. Native currently uses System/platform families; align type roles and verify licensing/loading before font replacement.
- New screen targets (CSS px/native logical units, scalable): captions 12–13; metadata 13–14; body 15–16; labels 14–16; section 20–24; route title 24–32 mobile, 28–40 desktop. Public hero 36–64 only where justified, never on an operating screen at the expense of the first task. Body line-height 1.4–1.55; heading 1.1–1.25. These are review bounds, not a global CSS reset.
- Body 400, labels 600, brand heading 800 in current web type; native equivalent readable weights. Monospace for literal code/IDs/machine text or established theme exception, not ordinary menus. No weight change on selection.
- Shared spacing scale 4/8/12/16/20/24/32/40/48/64. Related items 4–8; card interior 12–16; mobile gutter 16–20; section separation 20–32 in operations/feeds, 32–48 editorial. Native container 18 and scale 4/8/14/22/30/44 await mapping. Align sibling controls. No unnecessary max-widths, nested wrapper panels or arbitrary alignment.
- Minimum target 44 × 44 logical units for mobile touch, preferably 48 for frequent/critical controls. Keyboard focus and comfortable hit areas on desktop. Scale type for accessibility. No clipping or truncation of critical information.
- Radius target 8–12 controls, 12–20 cards, 18–24 sheets/objects, full for chips/avatars where appropriate. Actual shared 8–32, web base 2, native 6–26 differ; reconcile by component role, not arbitrary global swap.
- Brand Move, Explore, Return, Proof and Kept marks have distinct meanings ([brand grammar](docs/design/promorang-brand-grammar-v2.md)). One major mark per viewport; no decorative watermark repetition.

Four modes: **Culture** (real imagery/social energy), **Guided action** (calm conversion), **Operations** (task/status), **Vault** (tactile retained objects). Both light and dark are legitimate. Contrast, not decoration, decides; respect user/system preference. Glass, gradients, glow and shaders are selective, with opaque/static alternatives; no effect required to operate.

## 4. Composition and content density

One shared container, one dominant element, controls next to what they change. Keep main task above fold on 320/390-width mobile and 14-inch desktop where feasible. Real imagery, inventory or next task in first usable viewport. Avoid abstract headings, slogans, metric grids and first-use explanations.

- One screen title, optional concise subtitle and one sentence of contextual help when needed. No repeated greetings, “operating move”, “canonical record”, “proof boundary” or database labels in ordinary UI. Admin gets human-readable exception/status/next action; raw IDs/audit history behind details.
- Full clickable row/card with visible cue before hover and accessible separate secondary actions; no nested interactive HTML. No duplicate filters, badge piles, competing primary CTAs or empty passive sections. Use recognizable brand logos for dependencies/integrations with accessible names, only where they add clarity. Charts use straight-line interpolation and square marks where appropriate, show isolated data points and real units; never imply data where none exists. Date, time, price and availability next to the relevant object.
- Summary first; group long sets with horizontal rails, pagination or Show more. Lazy-load, preserve position. Carousel is not a substitute for discoverable navigation or an important form. Reserve stable geometry; no horizontal page overflow.
- **Do not stack independent jobs.** If a workspace makes an operator scroll through unrelated workflows to reach an action, separate genuinely distinct jobs into a small set of named, role-specific task views or segmented tabs. The selected task gets the usable viewport; move ancillary instructions and infrequent metrics into contextual disclosure. A normal sequential form or single inventory list does not need artificial tabs. Keep current scope, critical exceptions, availability, pending state and irreversible-action consequences visible across the views. Preserve URL selection, Back/Forward and unrelated parameters; inactive action surfaces must not remain live. Retain in-progress task inputs and results within the same account/object only, and clear them on scope change. Use keyboard-operable tab semantics, readable 44px touch targets, dark/light and narrow-to-wide layouts, and verify actual task visibility and successful/error transitions on both mobile and desktop.
- Prefer verified photography/flyers or owned art; meaningful alt, safe crop, focal point and stable aspect ratio. Explicit illustrative label if representative. Never imply a real venue/event image from unrelated stock or generated art; neutral fallback if unavailable. Respect rights and consent.

### Object patterns (same family across feed, detail, profile and Vault)

| Object | Card essentials | Next action / detail |
| --- | --- | --- |
| Moment/event | Image, title, real date/time/place/status, social cue if verified | View, join/RSVP, get ticket or real external source. Access/payment separate from attendance/proof. |
| Offer/perk/deal/drop | Image, merchant/creator, actual benefit or price, terms, availability | Claim/view eligibility, then Card when issued. Reserved vs redeemed distinct. |
| Content | Media, creator, optional scene/moment context, real interaction signals | View, save, comment, share/invite; authorized commercial mission/drop distinct from organic engagement. |
| Place | Name/image or neutral map, type/location, upcoming items | Explore/directions or claim venue for eligible owner. Unclaimed source clearly marked. |
| Scene/Crew/person | Identity, interest, recent activity when permitted | Join/follow/connect/invite with consent. Member lists/profiles respect privacy; no private credentials/balances. |
| Ticket/pass/PromoCard | Credential, actual event/benefit and state, issued QR when available | Open/scan/download supported credential. No fake QR or download. Vault/Card separate personal entitlement from public collection. |
| Piece | Collective item identity, approved attributes, actual supply/availability | Collective view and owner-specific view in Vault; consented profile showcase; no implied value/yield/trading or unverified issuance. |
| Receipt/proof | Actual outcome, date, amount/currency if relevant, state/reference | Details/recover/dispute. RSVP ≠ attendance; submitted proof ≠ verified; redemption validation ≠ fulfilled purchase. |

## 5. Role journeys and commercial clarity

Today is a starting point, not a dashboard. Select the best verified next action from role and state; if unavailable, offer an honest alternative. Deep-link to work instead of teaching the domain model.

| Role | First action / useful result |
| --- | --- |
| Participant | Discover, save, join, claim or Ask/Post a want. See opted-in people, invite a friend, access Card/Vault, return to upcoming or saved activity. |
| Creator/promoter | Create/share eligible content, approved offer or invitation; see attributable actions and verified outcomes. No publish availability if authority missing. |
| Merchant/counter staff | Scanner first, nearby manual input, verified response, receipt. Manage real inventory/offers/bookings in separate task view. No oversized header pushing scanner below fold. |
| Host/organizer | Create/manage Moment, tickets/access, attendees/check-in, crew/scene connection, actual outcomes. Distinguish external event listing from operator-owned event. |
| Brand/agency/marketing | Current campaign/demand, approval, creative/distribution, actual budget and commercial outcome. Explicit no-funding/no-data states. |
| Admin/moderator | Exceptions and decision queue; concise status/ownership; inspect/review only with authority, destructive changes explicit; audit details separate. |

Crews are people doing things together; Scenes organize shared interests and local experiences. Moments are real activities; Content connects people and experiences; PromoCard is benefits/access; Vault is personal ownership and memory. Link by real actions, not extra labels. Ask/Post allows useful questions and wants leading to responses or opportunities, not speculative reward promises. Crews give members belonging, coordination and earned access when actually available; members contribute verified participation, not compulsory promotion. Scenes bring related crews, places, content and interests together. Invitations include the object and optional reason; recipient chooses. Never auto-send/intrude on contacts or award unverified referrals. Verified signup, join/create, ticket/claim and other meaningful actions provide a receipt and relevant notification or email only when the actual supported delivery policy is met; never claim an email was sent merely because a UI action succeeded.

## 6. Interaction standards

Standardize existing components first. Introduce missing primitives selectively only when repeated usage demands them. See [source/pattern register](docs/design/design-contract-transition-2026-12-28.md).

| Primitive | Required behavior |
| --- | --- |
| App header/bottom navigation | Single owner, stable state and correct route, safe-area support, focus, press, scoped scroll restore. |
| Bottom sheet/action sheet | Compact contextual choice; native or responsive sheet; dismiss/back, focus return, scroll and keyboard support. One sheet/modal only; no nested dialogs. |
| Floating/sticky primary action | Only for recurring creation or actual next task; accessible label, never overlap nav/keyboard/content. |
| Segmented controls/filter chips | One selection system per dataset; stable sizes, URL or state persistence, reset; horizontal scroll without page overflow. |
| Search overlay/context menus | Search near content; actionable results or explicit empty state. Keyboard, Escape/dismiss, focus return. Visible menu clue; long press never sole way. |
| Swipe actions/carousel | Native-feeling, interruptible, visible alternate controls; semantic position labels and keyboard path. Respect vertical scroll; pause and reduced-motion alternatives; no forced autoplay. |
| Skeleton/loading | One structure-matched skeleton; reserve geometry, no chained placeholders or empty-state flash. Status polite and duplicate actions disabled. |
| Toast/undo/confirmation | Confirmed outcome only; pending/unknown separate. Undo only a supported reversible action. Material changes explicitly confirm consequence/price. |
| Offline/empty/failure | Connection hint not API readiness. Unavailable ≠ empty; safe retry/Home and retain drafts. No automatic reload or confidential/financial/irreversible action replay. |
| QR scanner/system sharing | Explicit camera permission, clean up on close, manual fallback, actual validated record only. Native share or Web Share where supported, copy fallback and consent. |
| Keyboard-aware form | Labels, input modes, accessible errors, focus first error, preserve input on failure, keyboard-safe CTA, real server state. |

Motion communicates state, not decoration. Current web timing tokens 100ms press, 150ms control, 200ms surface, 240ms enter; ease cubic-bezier(.2,.75,.25,1). Native current fast/standard 150/220ms, press scale .97. Prefer opacity/transform, interruptibility, no layout-shifting states or unnecessary loops; animation never delays task. Reduced motion static alternatives; reduced transparency opaque fallback. Celebrate verified completion, never unfunded reward. Test actual tab, scroll and keyboard behavior after animation.

## 7. Truth, trust and economy presentation

Design cannot silently set policy. Canonical data, current verified authority, funding, receipt and reconciliation govern behavior.

- PromoPoints: progression/contribution/reputation, not cash. PromoKeys: earned access/entitlements. Gems: founder denomination intent 1 Gem = US$1, subject to historical-balance, funding and ledger reconciliation. Do not claim that legacy balances are backed or withdrawable. Distinguish verified available, pending, restricted, refunded and withdrawn; no synthetic zero. Preserve actual JMD/USD transaction currency; never invent FX or require Gems on all payments.
- PromoCard is benefits/access credential, not automatically a bank card or stored-value payment rail. PromoShare entries are participation and recorded results, not event tickets or cash; no guaranteed award. Pieces are approved participation-linked interests and defined benefits. Unvalidated exchange/trading/AMM/dividend/withdrawal mechanisms remain held. No speculative yield, ownership, issuance or monetary valuation.
- Paid entry/claim/reservation/validation/redemption/fulfillment/refund/settlement distinct. External listings point to real event source, not fabricated internal tickets. Unconfirmed is never success. Unsupported action gets truthful unavailable copy, not invented balances, records, authority, integration or emails.
- Privacy by default. Public profile is social identity: photo, brief identity, interests, visible crews/scenes, hosted/attended/saved content as permitted, connect/invite; private balances and ticket/account settings remain separate. Public profile showcases consented activity; Vault/ticket QR/credentials private. Invite intent separate from accepted connection. Role-based access and server verification preserved, no UI grants or bypasses. Essential legal, financial, eligibility and transaction disclosures at action point and in details, not repeated walls of copy.

## 8. Definition of ready, review and release

Before redesign code: identify route + role, user job and intended outcome; existing component and API truth; 2–3 specific reference screens or states (capture/source, selected patterns, what not to imitate); annotated mobile/desktop composition as relevant; target tokens/components; loading/empty/failure/denied/expired/pending/success; dependency graph IDs; acceptance and scope. Use Design Lab, local preview or prototype before material redesign. References inform patterns; never copy proprietary assets or buy templates without approval. A brand name alone does not fulfil the reference requirement.

### Acceptance checklist (attach evidence)

1. **Intent and task architecture:** record the proactive role/objective/route/state audit before styling. Independent reviewer identifies task, main action and consequence in five seconds. Action/real inventory in first usable viewport; one dominant filled action, no redundant copy. Prove why any tab/route/disclosure is necessary and how critical errors, pending work and scope remain visible. Verify actual task completion, not only visual polish.
2. **Visual:** actual brand, hierarchy, imagery, measured alignment, equal sibling controls, no overlap/overflow or clipped critical text. Both themes; inspect before/after screenshots, not only compilation.
3. **Accessibility:** WCAG 2.2 AA 4.5:1 normal text, 3:1 large and meaningful controls; keyboard, focus visible and returned, labels, headings, polite status, text enlargement, reduced motion. Touch target sizes above; screen reader/manual checks as relevant.
4. **Device:** browser 320×720, 390×844, tablet ~768, desktop 1366×768/1440×900. React Native actual iOS/Android, safe areas, keyboard, gesture/back, interruption. Installed PWA physical iPhone cold/warm launch, reconnect, tabs, deep link, share/scanner handoff. Browser WebKit emulation is not physical-device/OS verification.
5. **Truth:** synthetic representative state plus genuine empty/error; verify role boundaries, canonical source, status/receipt semantics, no unauthorized write, leakage or replay. No actual live transaction as a UI test.
6. **Continuity/performance:** back/tab/filter restore, intended action after sign-in, no duplicate bars/modals, stable geometry on hover/load/selection, audit expensive assets/GPU. Web performance targets where measurable: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1; report actual context, not invented results. Measure first meaningful action, conversion, completion, return and recovery.
7. **Release:** localized copy EN/ES/PT per supported locale without baseline inflation, normal build/CI/security checks, exact approved scope, hosted and actual production alias/service verification. Mark private, preview, deployed and physical-device verified separately. No skipped gate; no event publication, value movement or authority change implied.

Maintain the Platform Upgrade Control work queue and graph: route → role → job → component/primitive → canonical data and authority → fixture/device journey → release. Examine sibling consumers and affected edges; record evidence, owner and gate. Repeat until confirmed gaps fixed, retired with evidence or explicitly blocked. Prioritize P0 truth/security/revenue, then journey quality, then polish. A mapped route is not a working experience.

**Final human test:** Would someone who has never heard of PROMORANG know what to do, feel it is worth doing and understand what happened? If not, redesign the experience before adding features.

## 9. Music and browsing continuity

Use Spotify as a reference for browsing rhythm and playback continuity across PROMORANG. Keep the existing Poppins hierarchy, paper and obsidian themes, Signal orange actions, original iconography and stable navigation. Use licensed artwork. Keep provider marks, colours and controls inside their official players.

### Apply across discovery surfaces

- **Home and Discover.** Start with a compact heading and immediately visible content. Give horizontal shelves a short, specific reason to exist. Show a partial next item where space permits, support keyboard and touch scrolling, and provide a route to the collection. Keep the unified feed and existing primary tabs. Music is reachable through Discover and Releases.
- **Object identity.** Use square covers for music, portraits for people and contextual photography for Moments and Places. Keep title and creator below artwork. Preserve room for long titles, missing art, text enlargement and translated labels. A typographic fallback conveys no artist verification.
- **Ordering.** Lead with the primary action. Offer quieter follow, playlist, copy and related Moment actions nearby. Keep vote counts distinct from popularity outside PROMORANG. Label paid placements separately. Never manufacture trending, scarcity or featured artists.
- **Return.** Preserve context across search, lists and detail views. Use stable share links into a song or public playlist. A linked Moment should lead to the existing ticket, PromoCard and attendance journey.

- **For You.** Interleave a small set of actual published songs from the canonical music library with existing inventory in the default lens. Prefer publishers the person follows; preserve the ranked inventory order. Do not assign a fabricated recommendation score, local proximity, tonight eligibility or earning value to a song. Music failure must not hide Moments, products or other content; ordinary feed failure must not prevent browsing a healthy music source. Keep native clients on their supported contract until native music parity is verified.
- **Profiles.** Show only actual public releases by that exact publisher. Artist credit is descriptive, not identity verification. A blocked or withdrawn release must disappear from the current signed-in library and player. Empty shelves should not consume space or imply a private music collection.
- **Publication and recovery.** A verified publisher account can draft an original link, attach a public source, explicitly confirm permission to share, then publish. Make incomplete drafts recoverable and give the owner a direct unpublish action, even if their publisher role is removed. Confirmation is self-attestation, not copyright clearance. Publication acts as the personal publisher, not a managed client; hide personal records and actions in managed or unresolved workspaces, and cancel incomplete attempts on identity/workspace change. Until the Release-specific relationship is canonical, describe linking to an originating Ask as unavailable and never auto-submit an ambiguous outcome. Do not expose unverified linked Moment/offer IDs, reward configuration or creator ownership claims as an earning opportunity.

### Listening contract

A song belongs to a published Content Release. The artist credit is supplied by its publisher. Group credits within a publisher and identify whose account a follow affects. A credited name alone grants no account rights.

1. Open a player only on explicit intent. Keep one provider frame mounted across supported browsing routes. A queue captures the visible order at selection time. Previous and next change the selected recording. The provider controls playback, duration, availability, seeking and volume. Never imply a selection is a completed listen.
2. Keep the original link available during consent, regional restrictions and embed errors. Render an external action for unsupported sources. Use official HTTPS embed paths only. Never extract audio, cover provider controls with PROMORANG actions or play hidden video.
3. On phones, dock above navigation and safe areas. Always expose close and keep the last row reachable. Shrink only where supported by the provider. On desktop, reserve space alongside browsing. On native, use equivalent platform controls or open the official source until a supported player is available. End playback before private workflows or account changes.
4. Weekly fan votes start Friday at 00:00 America/Jamaica. Count one authenticated vote per eligible Release per week. Display only voted entries, preserve ranks during search and distinguish total and genre charts. No payments, Points, Gems, PromoShare entries, admission or competition scores follow a music play, open or vote.

### Release checks

Verify both themes, keyboard focus, screen readers, 320px and 390px phones, installed iOS safe areas, landscape and desktop. Exercise blocked embeds, source removal, expired campaigns, duplicate votes, Friday rollover and guest-to-member transitions. Check that following a publisher cannot be mistaken for following a verified artist. Validate Music against staging before enabling production discovery links.

## 10. Public marketing: persuasive, editorial, truthful

Each public acquisition page has a specific audience and conversion job, not a template with roles swapped. Answer who it is for, what the product does, why the audience should care, where and when actual inventory is available, how to participate and what the next action accomplishes. The hero must communicate one valuable outcome and make an existing, working route actionable in the first usable viewport. A two-path router such as Join may present two clearly differentiated decisions; do not make people scroll through a second hero before choosing.

- Lead with relevant human/product imagery, approved brand typography, intentional scale and negative space. Prefer one strong photograph or tangible product to a wall of similar bordered cards. Keep the PromoCard prominent where it is an actual part of the value proposition. Use the actual event flyer or verified event artwork when available; otherwise use a relevant existing branded category fallback and discreetly distinguish it as illustrative, never a real event photo. Caption representative imagery and concept objects as illustrative; avoid suggesting an event, partner, testimonial, scarcity, financial return or physical availability that is not verified.
- Apply the Promotion + Boomerang idea to the actual exchange: discovery/participation produces the access, memories, community connection or verified business action that is actually received. Do not equate claims with attendance, reservations with sales, attention with payment, or interest with guaranteed demand.
- Design for different jobs: What defines the product and its value; How demonstrates an actionable sequence; Join routes people by intent; Solutions makes business outcomes selectable; specific stakeholder pages address their distinct jobs; About establishes identity; Pricing compares actual terms; Help, Contact, careers and business setup prioritize practical completion. A utility, form, policy or operational dashboard should not be converted into a marketing brochure.
- Prefer compact role tabs with one shared detail panel over duplicated long lists; native disclosure for secondary conditions, fees and supporting information; make decision-critical terms and honest loading/error/empty states visible. No buried primary action, automatic carousel, repeating arrows as decoration or redundant generic steps.
- Review the actual entire page at phone and desktop widths in both themes and all supported locales, including keyboard/back/focus/zoom/reduced motion, first-viewport CTA, working destinations, and preserved auth/eligibility. Capture before/after evidence and explain fixture data. Protect signed-in/installed app and operational routes; no new requests or business logic merely for persuasion. Public catalogue, programmes and economic pages require independently verified data and terms before stronger marketing claims or activation.

### Copy discipline for acquisition and handoff

A visitor should not have to read a page to understand what it is for. Use one outcome-level headline, one supporting phrase and one dominant next action. Photography or a real product illustration should communicate part of the promise; do not narrate the same image through paragraphs, numbered text walls and a second callout. Keep related choices in compact tabs/segmented controls or a concise directory with one selected panel. On signup and intake, get the real field or next choice into the first usable viewport; keep the selected role clearly visible, but do not repeat every stakeholder's description when their role is already known.

Material conditions, eligibility, actual state and consequences remain visible at decision time. Put optional demonstrations, explanatory paths, fee details and deeper guides in accessible disclosure when appropriate; never hide a critical price, consent, success/failure state or lack of evidence. Preserve all actual routes, role/return context and secure handling. A short page is not a license to manufacture a claim. Judge full-page desktop/mobile screenshots and task completion, not just word count. The approved Home hero, marketing narrative, inventory and interaction are explicitly preserved until its owner asks otherwise.
