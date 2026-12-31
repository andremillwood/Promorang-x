# Superseding private public acquisition candidate — superhero and navigation

The founder reviewed the earlier private landing and identified a missing capability: the previous interactive hero card that made the first impression immediately actionable. This candidate restores that capability **inside** the cinematic acquisition hero, while preserving the PromoCard-first commercial proposition and marketing narrative. It supersedes the earlier private commit `79a9e0817aea97b30e5dd5ed35b9fc177582f5ea`, not production. Exact live base was checked against remote main: `2a6d11f4aeedd0b62bb028167498d14540ef2fa4`, tree `d020d2a9887fd7fd8a727de8eb3870d9e4433829`.

## Changes

- Reuse existing `HomeOpportunities` and canonical opportunity builder; a browser-guest hero category selects one actual record. Direct verified lifecycle/market Moment selection, existing direct-offer eligibility and mission-to-active-Moment linkage retained. No invented artwork, listings, stock, urgency, or participation reward. Date-only preview respects source timezone. Each available highlight has one real detail action. Loading/error/empty are distinct, manual category keyboard/touch selection is supported, no carousel or autoplay.
- The original separate paginated opportunities carousel is not duplicated on this acquisition path. "Your next offer" uses a direct anchor to the original request workflow, and discovery/search, locations, full local listing rails, share, product spotlight, benefits and stakeholder paths remain available. Signed-in/installed app paths retain the existing operational presentation, including carousel behavior where previously supported.
- Desktop guest acquisition: Discover, Offers and For business are purposeful grouped menus, retaining direct destinations, Shop compact dropdown, Events direct, locale/market/sign-in. Existing Radix menu semantics, focus restoration and collision handling. Outcome cues clarify the stakeholder destinations; PromoCard is featured in Offers. This is not an indiscriminate full-width menu: only groups with meaningful destinations expand. Phone remains on existing five direct task links and business destination directory, rather than adding an extra desktop-style overlay; tablet uses existing compact nav.
- `DESIGN.md` records the acquisition superhero and restrained menu doctrine.

## Verification

Existing data sources are mocked and intercepted locally; browser test labels all sample listings as review fixtures, no real accounts or production changes. Source changes are web-only; no DB, API, native, payments, permission or email changes. Recheck exact remote main and independently reconcile before any release. Physical phone and hosted/production checks remain separate.

- Full offline package build passes, including Moment schema, Vite web + demo, and SEO offline fallback; no locally generated fallback dist is intended for deployment. i18n audit zero new/increased occurrences.
- 12/12 built-browser checks: 320, 390, 768, 1024 and 1440px in both themes, Spanish and Portuguese at 390. Both conversion CTAs and the complete event highlight fit the usable viewport even at 320×720; all cases have one H1, no horizontal overflow, no uncaught page errors. Tabs change manually and through ArrowLeft/Right, Home and End with one valid event, offer or mission fixture, plus original request destination. At desktop, Discover/Offers/For business menus open by keyboard, remain within viewport at 1024/1440 and close with Escape restoring focus. Mobile retains direct navigation and no additional menu occupying space. Actual screenshots are fixture-based, not public inventory verification.

## Rebasing on approved Moment entry reliability release

The independent P0 Moment change subsequently became main at `405af3662f1782467bdf057ae675f7ef26f4d15f` (tree `245173b36f4c6e21d739bf00c00bca25d60f27aa`). GitHub compare confirmed all 14 intervening paths are disjoint from this landing candidate. The exact current tree is available locally as P0 equivalent commit `a06e4049c0ff7ba8bf4631f61e2f94ddf5573bc6`; its tree matches the verified remote tree. The complete landing-only binary patch applied cleanly against it, leaving all P0 sources intact. Earlier private base 209 files/1325 tests passed. Current exact-tree revalidation is separately recorded.

Current exact-tree full package build exit 0; i18n audit 0 new/increased (6813 existing). Fresh local browser matrix again 12/12, all highlight bounds and CTAs unchanged from prior exact-build screenshots. Additional actual desktop menu-route check passed: Business → For Merchants, Back to home with no stale menu, Offers → Get your PromoCard → signup with `next=/card`, Back to home with no stale menu. All request/response fixtures remain local and synthetic.

Current exact-tree full web Vitest 3.2.4: **1340/1340 tests, 212/212 files, offline exit 0** (108.43s).
