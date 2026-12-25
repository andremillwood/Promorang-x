# Commercial clarity — 24 December 2026 (draft UX tranche)

## SHIRO fix-mode evidence and scope
Anonymous live desktop review on promorang.co, followed by source inspection and isolated fixtures. The signed-out /admin route redirected to public home; authenticated account data was not accessed.

| Severity | Evidence before | Targeted change |
|---|---|---|
| P1 | /for-merchants rendered “Bookings, leads & products” black-on-dark because the legacy hero CSS removed its white background. Four competing hero links, two juxtaposed kicker messages. | One visible orange goal action and underlined neutral tools link; contextual demand and English-only Studio links remain elsewhere. Keep original photographic identity and all quote/claim/payment routes. |
| P1 | /business/start placed the actual intake below a 620px-minimum photographic hero; progress showed four unlabeled-in-state steps although there are five. Repeated outcome mini-label plus title plus description. | Compact introduction, accurate five-step progress (aria-current), plain outcome titles and one native full-row action. Focus the next heading after step change. Preserve saved brief, consent/lead capture, measurable-outcome and sign-in routes. |
| P1 | /shop rendered both “Nothing here right now” and “No listings found” simultaneously. Example listings could appear like ordinary product cards and the hero spent substantial space on a generic gradient shell. | One truthful loading/unavailable/no inventory/no search match state. Clearly separated, non-actionable example catalog; do not imply examples are funded inventory. Flat search/filter hierarchy, whole live item anchor, separate nested links, reserved aspect ratio and loading media footprint. |
| P2 | /shop had three links to the same detail (image/title/View button), redundant product/fulfilment tags and an inactive Learn about Access Ranks button. | One native title link with stretched pointer area; a visible title and unchanged price, separate merchant/category links with higher stacking order and keyboard focus. Eligibility/booking remain conditional plain text, sample badge remains meaningful; keep rewards/terms copy, remove inert CTA. |
| Keep | / home photographic hero, real inventory display, actual event art and intentional tactile PromoCard; protected admin redirect. | No generic visual reset or global CSS override. |

## Scope limits and concurrent work
- Review is an isolated UI branch based on current main. Reconciliation PRs #188–195 touch no file in this tranche. Public Discover has stacked filters and empty sections before actual events; defer that surface until #167/#194 and evidence contracts reconcile. Admin source still has 28 deep-linked tabs and "Master Telemetry"/"Trust, Nodes & Treasury" labels; do not edit AdminDashboard while #179/#184 compete. MerchantGrowth's explicit payment, authority, consent and suppression warnings are material controls, not decorative copy; leave them unchanged.
- Older open feature PRs #173/#180/#184 have presentation/SEO edits in ForMerchants, BusinessStart and Marketplace; reconcile this tranche with those before selecting an integration sequence. Preserve PilotPreview, motion metadata, SEO and acquisition desk paths when combining; do not silently replace those proposals.
- Existing direct /shop example details may separately need server and provenance review; this branch never makes an example a purchasable card and does not change checkout, offer/payment logic or production data.
- Preserve English, Spanish (Latin America), Brazilian Portuguese. New scoped catalog is complete for all three without inflating the shared i18n baseline.

## Durable acceptance checklist
1. **One primary task:** a visitor can identify audience, action and next step. Secondary links remain genuine but visually secondary.
2. **No decoration without a purpose:** no colored left borders, gratuitous badges, nested frames or generic decoration. Keep purposeful typography, real images, paper/ink surfaces and tangible PromoCards.
3. **Truth before polish:** distinguish loading, failures, absent inventory, filtered results, illustrative examples and recorded outcomes. Do not remove safety, privacy, eligibility, consent, payment terms or confirmation language.
4. **Use native actions:** one link or button per row/card destination; use a visible name, keyboard access, >=44px target, focus state and independent sibling controls. Never nest generic buttons in links.
5. **No layout jumps from media:** reserve image and asynchronous-space dimensions; no hover lift or image zoom required to understand content. Respect reduced motion.
6. **Human language:** direct real-world actions, no duplicate kicker/heading, no generic slogans as instructions. Use existing locale contracts; maintain canonical API/routes/IDs even if a label changes.
7. **Validate:** run localized intake/continuity and commerce fixture checks, exact Web Build i18n gate, credential-free production build, and real headless browser at mobile/desktop. Review actual authenticated role screens separately using permitted test identities. No release merely because screenshots look improved.
8. **Measure:** compare eligible existing analytics events for visits → goal selection → saved brief, and shop search → detail navigation, without inventing traffic, conversions or revenue. Maintain metrics/price provenance.

This is a first scoped design correction. It is not a review of every surface, a permission change or a production release.
