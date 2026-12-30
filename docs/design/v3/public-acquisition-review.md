# V3 public acquisition continuity (private candidate)

Base: main `0b50bcc8422ea383d4a66446e199ce9a62daa4b7`. No deployment, database, pricing, permissions, payment, authentication, event-publication, or new dependency changes.

## Reconciliation

The current V3 reference describes an inventory-first public entry, native-like installed app, authentic category imagery, upright typography, purposeful orange action and honest access states. The current product has working shared discovery shortcuts, canonical Moments, places, Music, Scenes, contextual offers, and role-specific creation journeys. The public Home had a cinematic desktop feature but still ended in text-heavy account/shop sections and partner copy. Stakeholder acquisition used separate V2 palettes and educational blocks; What/How were large legacy editorial templates.

| Surface | Candidate |
|---|---|
| Public Home | Keep desktop superheader/hero, mobile inventory-first search, honest inventory and attribution; reuse the actual signed-in DiscoveryShortcuts for Moments, Music, Scenes, Places; compact shop/card entry cards and business paths. Move account explanation into disclosure. |
| What and How | Shared product-native visual entry, one account action, direct authenticated card return, real discovery/opportunity routes and guest-only clearly labelled existing interactive example. Preserve distinction between interest, reservation and purchase; localize new copy in all three supported locales. |
| Host, creator, agency, community, enterprise and cause | One dominant pathway plus context photo labeled illustrative, same V3 semantic canvas as product. Put real public local requests before the instructional example. Keep permission CTA and eligibility text and distinct unavailable/loading/quiet states. |
| Merchants, brands and solutions | Existing outcome tools and accurate fee/role routes, V3 palette, wide responsive composition, readable compact mobile CTA and illustrations. |
| Join | Preserve keyboard-accessible role tabs and exact entry paths; compact the legacy page and align its canvas/spacing. |

Already existing authentication, AppLayout and installed PWA modes are not rewritten. No made-up reviews, participation counts, balances, tickets, or merchant endorsements displayed. No copy from the inspiration brands reused; reuse PROMORANG assets/components.

Remaining: validate physical installed iPhone/Android, 320–1920 widths and translated all routes; confirm signed-in and real role authorization flows with isolated accounts; review About, contact, pricing and any remaining specialized acquisition routes for the same contract. Actual commercial outcomes, conversion, and production behavior are not inferred from mock screenshots. No direct preview host created to avoid spend.

## Local verification

- Final Vite production build succeeded. Existing large-chunk warning remains. No new package or hosting changes.
- 72 focused tests across five suites passed; additions verify localized product entry destinations, account routing, absence of guest walkthrough for returning users, and actual market requests preceding the host walkthrough.
- Web i18n audit: zero new or increased groups.
- 40 Chromium scenarios (10 routes × mobile 390×844 and desktop 1440×900 × dark/light) rendered without document overflow or JavaScript page errors. All browser requests outside the local bundle were intercepted. Synthetic fixture cards explicitly use “review” titles and locations; no live inventory or customer account was queried. Baseline capture used the same fixtures but its earlier interceptor returned JSON for external scripts, causing an extraneous page error; this was corrected in the committed harness.
- [Browser matrix](evidence/public-acquisition/after-results.json), [desktop before/after](evidence/public-acquisition/comparison-dark-1440.jpg), [mobile before/after](evidence/public-acquisition/comparison-dark-390.jpg).

Reproduce from repo root after isolated local Vite build: `CHROMIUM_PATH=/path/to/chromium python docs/design/v3/public-acquisition-capture.py after`. Python Playwright is required; without CHROMIUM_PATH it uses Playwright's installed Chromium.
