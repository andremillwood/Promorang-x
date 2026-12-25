# Typography refinement — December 25, 2026

Reference: [Cuvii, Typography](https://cuvii.dev/notes/typography/). Apply FlashCreate Design Quality & Release Standard v1.1, section 02A, within the existing Promorang design doctrine; this is not a global rebrand.

## Roles and constraints

- Retain DM Sans for working/public detail text, Anton for the merchant's brand headline, and Fraunces for intentional editorial headings. Keep the existing font-loading and WebKit space-glyph treatment unchanged.
- Headline scale and line-height are distinct from prose (1.08–1.12 vs 1.6). Balance short headings, allow long words to wrap, and allow a natural ragged edge in paragraphs. Readable prose uses roughly 54–60ch where the viewport permits, never forces a fixed width.
- Use proximity for label/heading/body grouping. Keep text closer to the heading it belongs to than to unrelated sections. Category labels use 12px, modest tracking and medium weight; important source/plan/payment notices use at least 14px. Preserve critical notices verbatim and all localizations.
- Event source links, plan/login and share actions stay distinct. No title/description edits, fabricated ticket access, inventory, payments, attendance, reward or role changes. Source-authored content remains unchanged.
- Number roles use tabular numerals for comparable values; unavailable/loading labels use the smaller readable status role, not KPI prominence. Real zero retains the numeric role. Preserve actual role authorization, query behavior, and failure state.
- Representative scope: public discovery, public Moment detail/imported source, merchant entry/pilot, admin command/verification. Progressive implementation; other screens remain outside this tranche.

## Release verification

Compare desktop 1440, mobile 390 and narrow 320; test long source titles, ES and PT locale labels, overflow and readable measures, real zero versus missing data, keyboard navigation and unchanged localization/baseline. Use isolated synthetic fixture only for protected admin surfaces, no live account or transaction. Production visual sign-off remains a separate gate.

### Local verification, source candidate
A warmed isolated Chrome fixture mounted actual discovery, public Moment, merchant and admin components with synthetic read-only records at 320, 390 and 1440px: 18/18 cases rendered without visible text overflow, page overflow or JavaScript exceptions. English/Portuguese long event title, Spanish merchant and unavailable admin state, Portuguese discovery and numeric admin state all checked. Long Moment title at 390px was 32px / 34.56px leading, 138px tall (four lines); before the legacy mobile selector was scoped out, the same fixture measured 50.7px / 45.63px leading and 319px tall. Desktop long title is 44px / 47.52px, prose is 16px / 25.6px, merchant headline is 36px mobile / 64px desktop. Admin unavailable is 14px; genuine zero and synthetic 1.234.567 are 28px with tabular numeric role. The source link received keyboard focus at all three widths without a click. No production credentials or real administrative records were used. The fixture blocks external font requests, so host-rendered font metrics and 200% browser zoom require hosted review. Local installed Vitest differs from web lock version; focused test suite passed, and exact locked CI remains required.
