# Operations review for draft PR #261

Compared cf1844a1b with ae6ef58ea in local Chromium using intercepted responses. Membership, event data and account roles are fixtures. Screenshots show the initial viewport. The events tab has component coverage only.

The host ticket inbox requires selecting the offer before validating a credential. Paid and complimentary links enter separate existing creation modes. Participation totals describe records in the available feed and cannot establish attendance. The merchant counter retains manual entry, camera access and fulfillment. A change of account or workspace clears the displayed scanner session.

| Screen | Width | Baseline | Updated | Light |
|---|---:|---|---|---|
| merchant-scan | 390 | [before](evidence/before-ops-merchant-scan-390.jpg) | [after](evidence/after-ops-merchant-scan-390.jpg) | [light](evidence/light-ops-merchant-scan-390.jpg) |
| merchant-scan | 1440 | [before](evidence/before-ops-merchant-scan-1440.jpg) | [after](evidence/after-ops-merchant-scan-1440.jpg) | [light](evidence/light-ops-merchant-scan-1440.jpg) |
| organizer-tickets | 390 | [before](evidence/before-ops-organizer-tickets-390.jpg) | [after](evidence/after-ops-organizer-tickets-390.jpg) | [light](evidence/light-ops-organizer-tickets-390.jpg) |
| organizer-tickets | 1440 | [before](evidence/before-ops-organizer-tickets-1440.jpg) | [after](evidence/after-ops-organizer-tickets-1440.jpg) | [light](evidence/light-ops-organizer-tickets-1440.jpg) |
| organizer-check-ins | 390 | [before](evidence/before-ops-organizer-check-ins-390.jpg) | [after](evidence/after-ops-organizer-check-ins-390.jpg) | [light](evidence/light-ops-organizer-check-ins-390.jpg) |
| organizer-check-ins | 1440 | [before](evidence/before-ops-organizer-check-ins-1440.jpg) | [after](evidence/after-ops-organizer-check-ins-1440.jpg) | [light](evidence/light-ops-organizer-check-ins-1440.jpg) |
| discover | 390 | [before](evidence/before-ops-discover-390.jpg) | [after](evidence/after-ops-discover-390.jpg) | [light](evidence/light-ops-discover-390.jpg) |
| discover | 1440 | [before](evidence/before-ops-discover-1440.jpg) | [after](evidence/after-ops-discover-1440.jpg) | [light](evidence/light-ops-discover-1440.jpg) |
| auth | 390 | [before](evidence/before-ops-auth-390.jpg) | [after](evidence/after-ops-auth-390.jpg) | [light](evidence/light-ops-auth-390.jpg) |
| auth | 1440 | [before](evidence/before-ops-auth-1440.jpg) | [after](evidence/after-ops-auth-1440.jpg) | [light](evidence/light-ops-auth-1440.jpg) |

## Verification

All 45 browser checks reported zero horizontal page overflow across the five routes and the configurations below. This checks layout only.
Vite production build passed with chunk size warnings. Eight Vitest suites passed 66 tests covering organizer routes and states, merchant station, QR scanner, guest discovery, signup, contextual invitations and post-auth destinations.

Use the preview setup in the tracker and run from the repository root.

```sh
export REVIEW_OPERATIONS=1
node docs/design/v3/capture.cjs after 390 1440
node docs/design/v3/capture.cjs light 390 1440
node docs/design/v3/capture.cjs matrix 320 768 1024
REVIEW_LOCALE=es-419 node docs/design/v3/capture.cjs matrix 390
REVIEW_LOCALE=pt-BR node docs/design/v3/capture.cjs matrix 390
```

## Continue here

1. With isolated organizer and guest accounts, open /organizer/events and confirm ownership against a populated feed. Issue a complimentary pass from /organizer/tickets, select its offer in the inbox and validate once from /organizer/check-ins. Verify duplicate and wrong-event rejection and recorded attendance. Test paid inventory separately in a payment sandbox.
2. On installed iOS and Android PWAs test /merchant/scan with camera denied, manual entry, offline recovery, a workspace switch and a pending fulfillment. Check focus order and screen reader announcements on hardware.
3. Follow a signed-out Moment invitation through signup and onboarding back to the original detail. Check signed-in discovery filters and paid inventory, then capture the remaining states before expanding the studios.
