# Public landing persuasion and PromoCard — private candidate

## Scope and founder direction

The earlier public landing made actual inventory accessible but led with utility and did not explain why a first-time person should care. The new browser-guest landing deliberately separates acquisition from the signed-in and installed-PWA operating experience. The exact approved live base is `2a6d11f4aeedd0b62bb028167498d14540ef2fa4` (tree `d020d2a9887fd7fd8a727de8eb3870d9e4433829`); the private patch was replayed without conflicts after PR #269. The previous Host live tree `0ec23d581ee6509c12ecd71b4e7a2db8de66a312` was the original design baseline. PR #269 Card/Vault access remains intact.

The founder approved the visual direction and clarified that PROMORANG means promotion + boomerang: participation should lead to a meaningful, truthful return. PromoCard has to be central. `DESIGN.md` now requires both ideas across future marketing and UX rather than simply adding decorative motion, an unsupported reward, or another wallet mechanism.

## Implemented acquisition journey

- **Who and why:** people seeking local experiences, shared interests and more access; cinematic campaign imagery with the direct promise, "Make more of life." Existing PROMORANG logo and bold upright type retained. Campaign photographs are illustrations, not actual event evidence.
- **What and how:** direct Explore and Get your PromoCard actions, digital access product spotlight immediately after the hero, benefit routes, and discover → participate → retain meaningful outcomes. The supplied founding-member physical-card artwork is a design preview, not a current stock, payment or reward claim. Real eligible offer/access terms remain authoritative.
- **Where and when:** selected market and verified existing inventory from current APIs. Up to three actual public events, places and Scenes per preview rail; current/live/upcoming labels, real images where available, links, sharing, retry, search, category navigation and links to full inventory retained. No fabricated reviews, promises, users or commercial figures.
- **Commercial paths:** distinct outcomes and real routes for hosts, merchants, creators, brands, communities and agencies. The interactive illustrative preview remains behind a simple disclosure instead of becoming another stacked page.
- EN, es-419 and pt-BR; mobile, desktop, light/dark; auth hydration, signed-in, installed iOS/standalone PWA exclusion tested in existing focused suite. No new backend, database, payment, permission, commerce or native changes. No production or remote push.

## Evidence

The local Chromium fixture browser uses synthetic Kingston events, no credentials, intercepted API requests and no external requests. Screenshots are UI-only and do not represent verified live inventory. The original before captures are from the previous exact Host tree; current intervening PR #269 touched no landing source. The fixture script tests the current candidate across 320/390/768/1024/1440px, both themes and Spanish/Portuguese mobile. It verifies one H1, no horizontal overflow or page errors, minimum 44px CTA targets, the Explore and PromoCard navigation targets, three sample event cards and the interactive disclosure. Real account creation, offer redemption, physical-device/PWA testing and hosted/production verification are not performed.


### Build and visual result

- Exact-base local production Vite build: exit 0 (35.03s). i18n audit: zero new/increased groups (6833 existing occurrences).
- 12 responsive/theme/locale scenario passes plus Explore and PromoCard navigation and progressive preview disclosure. Both hero actions fit above mobile navigation even at 320 × 720 (second CTA ends at y637; fixed nav begins y655), and all cases have no horizontal overflow or uncaught page errors.
- Before/after screenshots reviewed visually in both desktop and mobile contexts. The card spotlight uses warm ivory and the actual artwork, and the campaign remains composed rather than serving as a dense catalogue. Synthetic event content is not a claim about Jamaica's live inventory.
