# Public V3 conversion continuity (private)

Base: exact production source `998931576a471312c1018cb97d4d9e1d74ea8b9c` (independent #268 Scenes/Crews/profile release), rebased from `34412e884b1bdacb635e5bd1e93e2d3bc045eede`. All eight changed web source/test blobs match the previously verified candidate; only tracker overlapped and merged cleanly. The existing ten acquisition routes remain untouched. Scope: /about, /pricing, /contact, /business/start. No new API, financial terms, auth, grants, database, deployment configuration, or dependency.

## Decisions

- About: replaces the legacy overlay editorial with an illustrated, labeled product introduction, real role-specific routes and compact founder/company information. Distinguish participation, purchases and proof in a disclosure; What/How, contact, pricing and actual social links remain reachable.
- Pricing: make the existing commercial tools and disclosed fees visible immediately instead of hiding them below a promotional hero and example receipt. Reuse the exact existing CommercialRoutes group definitions, URLs, fee/currency disclosures and click attribution. Separate the disclosed platform fee, reserved participant value and operator proceeds. Scope and funding remain subject to agreement; no result guarantee.
- Contact: form first, direct support link near the title, compact alternative contact routes. Real form labels and native autocomplete, keyboard target and visible error feedback. Preserves URL-prefilled subject, topic identifiers, existing POST destination, data fields and success/analytics condition. Removes inert social placeholders. The local test stubs all outbound requests; no real email sent.
- Business start: outcomes before optional tool links; keep planning-only boundary and the existing outcome navigator including resume, lead capture and authentication continuity. Shared V3 canvas and controls without mutating the underlying wizard. Optional direct tools remain hidden on outcome/resume links as before.
- New text translated in all three supported locales, no new font or layout owner. Preserve the desktop superheader and public browser shell. No signed-in PWA changes claimed.

## Scope and remaining work

This is conversion/acquisition tranche two, not acceptance of every marketing or operational journey. Next: inspect /promopush/info, /for-developers and /developers, /solutions/:vertical, /for-communities, /for-enterprise, /for-causes, /guides, /academy, /playbooks, /help, /presents and career/campaign/deep link variants. Some use V3 shared components already; verify before redesign. Follow with stakeholder authenticated desktop/PWA paths, actual device and provider callback checks. Preserve regulated/financial disclosure and eligibility. No invented demand, results, price, testimonial, partnerships or external messages.

## Verification (isolated)

- Previous V3 web bundle used for 8 English desktop/mobile dark baseline captures; target routes and common chrome remained unchanged by the subsequent receipt/privacy release (only activation component/hooks and a catalog entry changed).
- Exact candidate Vite production web and Moment demo builds succeeded, with the pre-existing large-chunk warning. The schema check succeeded; CI-equivalent translation audit: zero new/increased groups (6,912 legacy occurrences).
- [Rendered final matrix](evidence/public-conversion/after-results.json): 48 scenarios, both themes, 320/390/768/1440 viewport widths, English, Latin American Spanish and Brazilian Portuguese. No document overflow or JS page errors. Sampled main foreground/background contrast at least 18.08:1; first primary control contrast at least 6.14:1 and height at least 48px. This is sampled, not a complete WCAG or assistive-technology audit.
- [Mobile dark comparisons](evidence/public-conversion/comparison-dark-390.jpg), [desktop dark comparisons](evidence/public-conversion/comparison-dark-1440.jpg). All requests beyond the local build intercepted; no real customer data, charge, campaign or email.
- 22 focused tests passed: unchanged commercial fees/routes, new localized conversion routes, contact prefill/exact mocked payload/retry/success and analytics, deep links/resume and actual business navigator continuation. One full suite run had an obsolete fixed heading assertion; the intended changed title was updated while preserving all deep-link/role assertions. Initial final full web run: 1,249/1,249 across 205 suites after the intended heading assertion update. On latest #268 base, **1,257/1,257 tests across 206 suites**, both builds, 48 browser scenarios and both interactive journeys reverified; browser and interaction result JSON matched byte-for-byte.

- [Built interaction evidence](evidence/public-conversion/interaction-results.json): dark mobile and light desktop, pointer submit after scrolling into view, keyboard retry, exact simulated contact payload, successful recovery, keyboard brief selection/focus and back, and actual tools link. All external requests intercepted.

Reproduce from repo root after isolated local Vite build: `CHROMIUM_PATH=/path/to/chromium python docs/design/v3/public-conversion-capture.py after`. The full public SEO generator was not run against production. No hosted preview. Physical devices and actual provider email/auth/merchant settlement remain unverified.
