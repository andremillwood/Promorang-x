# Web build pre-PR verification

Use Node 20 (the Web Build runtime) and Chrome or Chromium. The pre-PR script rejects a different Node major to prevent environment-only failures. From the repository root:

```sh
npm ci --legacy-peer-deps
npm run verify:pre-pr --workspace apps/web
```

Run this after reconciling with current main and before pushing a web branch.
It stops on the first failing gate: audit, mobile/PWA, localization,
continuity, Find-or-Ask, the full web test suite, production build and browser verification.
Use `PROMORANG_PREVIEW_PORT` if port 4173 is occupied.
Fix failures locally before opening or updating a PR.

Resolve new user-facing text through the existing locale catalog in English,
Latin-American Spanish and Brazilian Portuguese; preserve interpolation,
pluralization, assistive text and SEO metadata. Use
`npm run i18n:report --workspace apps/web` to inspect inherited debt. Never
write a new baseline to pass a change. Audit changes require positive and
negative regression cases. The baseline is a migration backlog, not a
certification of full localization.

When mocking localization, preserve module exports and resolve new text through
the real catalog for the fixture locale. Do not replace missing translations
with passing placeholder assertions.

The public commerce regression runs the actual view migration on PostgreSQL 17 via PGlite. It checks the original anonymous permission failure, output contract, invoker security, and private inventory/identity isolation. Run it with `npm run test:db:commerce`. Do not widen table grants to repair public view failures. Migration application is a separately authorized release step.

The acquisition UI fixture initializes browser globals from its own JSDOM window, including navigator, so Node 20 and newer Node runtimes exercise the same browser contract.
