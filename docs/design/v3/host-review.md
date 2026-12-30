# Host guest arrival review

The existing host and organizer IDs determine which active events appear. The guest list still requires server authorization. A guest pass uses the event ID and guest RSVP service. Ticket offers use the merchant acquisition inbox. PromoCard benefits use the redemption service. Each path remains separate.

The host board uses the shared API base, validates the current account before requests, checks the returned Moment and partitions the in-memory query by account and event. On a failed read it shows an unavailable state. A board already open offline cannot submit a new arrival. A subsequent failed refresh requires a retry. No database or permission changes.

Vite built successfully. The translation audit reported no new or increased groups. All 33 tests in four files passed, including role dispatch, mismatched account and event, denied access and repeated Enter with a pending mock receipt. A fixture supplied an empty guest list. No real passes were redeemed or messages retried.

| Route | Width | Before | Dark | Light |
|---|---:|---|---|---|
| /organizer/check-ins | 390 | [before](evidence/before-journey-organizer-check-ins-390.jpg) | [after](evidence/after-journey-organizer-check-ins-390.jpg) | [light](evidence/light-journey-organizer-check-ins-390.jpg) |
| /organizer/events | 390 | [before](evidence/before-journey-organizer-events-390.jpg) | [after](evidence/after-journey-organizer-events-390.jpg) | [light](evidence/light-journey-organizer-events-390.jpg) |
| /host/moments/11111111-1111-4111-8111-111111111111/guests | 390 | [before](evidence/before-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-390.jpg) | [after](evidence/after-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-390.jpg) | [light](evidence/light-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-390.jpg) |
| /organizer/events | 1440 | [before](evidence/before-journey-organizer-events-1440.jpg) | [after](evidence/after-journey-organizer-events-1440.jpg) | [light](evidence/light-journey-organizer-events-1440.jpg) |
| /organizer/check-ins | 1440 | [before](evidence/before-journey-organizer-check-ins-1440.jpg) | [after](evidence/after-journey-organizer-check-ins-1440.jpg) | [light](evidence/light-journey-organizer-check-ins-1440.jpg) |
| /host/moments/11111111-1111-4111-8111-111111111111/guests | 1440 | [before](evidence/before-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-1440.jpg) | [after](evidence/after-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-1440.jpg) | [light](evidence/light-journey-host-moments-11111111-1111-4111-8111-111111111111-guests-1440.jpg) |

The capture loop followed the guest link and returned to its originating page. All 27 checks reported no document overflow. With the credential-free preview running and Playwright on NODE_PATH, run from the root.

```sh
export REVIEW_HOST=1
node docs/design/v3/capture.cjs after 390 1440
node docs/design/v3/capture.cjs light 390 1440
node docs/design/v3/capture.cjs matrix 320 768 1024
for locale in es-419 pt-BR; do
  REVIEW_LOCALE=$locale node docs/design/v3/capture.cjs matrix 390
done
```

Next use isolated host accounts and test passes to verify scan, wrong-event rejection, retry after disconnect and session changes. Validate remaining English copy and screen reader announcements manually. No production transactions.
