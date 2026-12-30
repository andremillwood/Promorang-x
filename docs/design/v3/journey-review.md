# Consumer directory review

## Dependency graph

Each batch returns to its own implementation when a gate fails. A passing preview does not authorize a transaction or establish device behavior.

```mermaid
flowchart TD
  Identity["Invitation and onboarding · #262"] --> Browse["Moments, Content, Places"]
  Browse --> Engagement["Scenes, Crews, Music, Profile, The Link, Drops, Pulse and Vault"]
  Browse --> Admission["Ticket inventory and admission"]
  Admission --> Counter["Merchant, bookings, POS and fulfillment"]
  Engagement --> Publishing["Creation and publishing"]
  Publishing --> Studios["Creator, artist, community, place, publisher, brand, agency and operations"]
  Counter --> Studios
  Counter --> Promoter["Promoter and referral attribution"]
  Engagement --> Native["Expo navigation, tokens and native interactions"]
  Studios --> QA["Role, language, accessibility and device checks"]
  Native --> QA
  Promoter --> QA
  QA -->|Defect| Repair["Fix responsible surface and repeat affected journey"]
  Repair --> QA
  QA -->|Verified batch| CI["GitHub checks and both previews"]
  CI -->|Failure| Repair
  CI -->|Success| Release["Merge reviewed SHA and verify both production aliases"]
```

## Route graph

Generated with `node docs/design/v3/journeys.cjs`. The browser checks visible links with names. It follows the two search routes, uses Back to check restored search values, clears a venue filter and visits Vault access before returning to Pieces. Music exercises the unavailable catalogue and retry with no credentials. The graph does not traverse commercial actions.

```mermaid
flowchart LR
  discover_moments["/discover/moments"] --> discover_content["/discover/content"]
  discover_moments["/discover/moments"] --> discover_venues["/discover/venues"]
  discover_moments["/discover/moments"] --> discover_rewards["/discover/rewards"]
  discover_moments["/discover/moments"] --> create_moment["/create/moment"]
  discover_content["/discover/content"] --> for_you["/for-you"]
  discover_content["/discover/content"] --> discover_moments["/discover/moments"]
  discover_venues["/discover/venues"] --> discover_moments["/discover/moments"]
  discover_venues["/discover/venues"] --> scenes["/scenes"]
  discover_venues["/discover/venues"] --> discover_rewards["/discover/rewards"]
  scenes["/scenes"] --> start["/start"]
  scenes["/scenes"] --> crews["/crews"]
  scenes["/scenes"] --> discover_moments["/discover/moments"]
  scenes["/scenes"] --> discover_venues["/discover/venues"]
  scenes["/scenes"] --> creators["/creators"]
  vault["/vault"] --> my_requests["/my-requests"]
  vault["/vault"] --> card["/card"]
  music["/music"]
```

## Evidence

Review uses the production build with intercepted local responses. The home city, member and event are fixtures. Cover photography comes from existing app assets. No new remote image calls, database queries, schema changes or reference screenshots in the app bundle. Venue filters use the existing public directory. Content search stays local and the focused content ID restrictions remain intact. No permission or publishing checks changed.

| Route | Width | Before | Dark | Light |
|---|---:|---|---|---|
| /discover/moments | 390 | [before](evidence/before-journey-discover-moments-390.jpg) | [after](evidence/after-journey-discover-moments-390.jpg) | [light](evidence/light-journey-discover-moments-390.jpg) |
| /discover/moments | 1440 | [before](evidence/before-journey-discover-moments-1440.jpg) | [after](evidence/after-journey-discover-moments-1440.jpg) | [light](evidence/light-journey-discover-moments-1440.jpg) |
| /discover/content | 390 | [before](evidence/before-journey-discover-content-390.jpg) | [after](evidence/after-journey-discover-content-390.jpg) | [light](evidence/light-journey-discover-content-390.jpg) |
| /discover/content | 1440 | [before](evidence/before-journey-discover-content-1440.jpg) | [after](evidence/after-journey-discover-content-1440.jpg) | [light](evidence/light-journey-discover-content-1440.jpg) |
| /discover/venues | 390 | [before](evidence/before-journey-discover-venues-390.jpg) | [after](evidence/after-journey-discover-venues-390.jpg) | [light](evidence/light-journey-discover-venues-390.jpg) |
| /discover/venues | 1440 | [before](evidence/before-journey-discover-venues-1440.jpg) | [after](evidence/after-journey-discover-venues-1440.jpg) | [light](evidence/light-journey-discover-venues-1440.jpg) |
| /scenes | 390 | [before](evidence/before-journey-scenes-390.jpg) | [after](evidence/after-journey-scenes-390.jpg) | [light](evidence/light-journey-scenes-390.jpg) |
| /scenes | 1440 | [before](evidence/before-journey-scenes-1440.jpg) | [after](evidence/after-journey-scenes-1440.jpg) | [light](evidence/light-journey-scenes-1440.jpg) |
| /vault | 390 | [before](evidence/before-journey-vault-390.jpg) | [after](evidence/after-journey-vault-390.jpg) | [light](evidence/light-journey-vault-390.jpg) |
| /vault | 1440 | [before](evidence/before-journey-vault-1440.jpg) | [after](evidence/after-journey-vault-1440.jpg) | [light](evidence/light-journey-vault-1440.jpg) |
| /music | 390 | [before](evidence/before-journey-music-390.jpg) | [after](evidence/after-journey-music-390.jpg) | [light](evidence/light-journey-music-390.jpg) |
| /music | 1440 | [before](evidence/before-journey-music-1440.jpg) | [after](evidence/after-journey-music-1440.jpg) | [light](evidence/light-journey-music-1440.jpg) |

## Checks and limits

The first light run revealed low contrast in Content and Music. Explicit theme colors fixed both. The final light and dark builds passed 390 and 1440 px route checks, including 4.5:1 minimum contrast on the sampled Content and Places headings and Music alert. Additional dark checks at 320, 768, 1024, 1440 and Spanish and Portuguese at 390 reported no document overflow. These are local Chrome layouts, not installed app or physical device validation.

The web build passed with chunk warnings. The translation audit reported 7,089 existing occurrences and zero increased groups. Of 1,218 Vitest cases, one admin case timed out under concurrent browser load. The retry passed all 29 cases in five files including the entire admin quality suite. Reproduce the broader layout matrix with a credential-free preview on port 5287 and Playwright in NODE_PATH by running `bash docs/design/v3/review-loop.sh` from the root. REVIEW_PORT selects another local port.

Next, check populated catalogue, playlist and playback states with an authorized account. Verify venue pagination, creator attribution, invitation ownership, role transitions and claimed tickets on real devices. The cover is decorative and does not identify the event or imply access. Artwork keeps its full aspect ratio. The Vault retains its dark treatment. Native navigation still exposes People and Earn while Discover and Vault are hidden in the Expo tab layout. Preserve those destinations when migrating.

## Saved Moments

```mermaid
flowchart LR
  Saved --> Collection --> List --> Detail
  Detail -->|Browser Back| List
  List --> Grid --> Collection
  Saved -->|No saved Moments| Discover
  Saved -->|Read failed| Retry --> Saved
```

Run `REVIEW_ROUTES=saved node docs/design/v3/capture.cjs after 390 1440` against the credential-free review server with Playwright available. The fixture places one Moment in a named collection. The loop checks the unique count, opens that collection, switches to list view, opens the Moment and checks the collection and layout after browser Back. Empty, error and label removal paths require separate checks.

| Width | Before | Dark | Light |
|---|---|---|---|
| 390 | [Before](evidence/before-journey-saved-390.jpg) | [Dark](evidence/after-journey-saved-390.jpg) | [Light](evidence/light-journey-saved-390.jpg) |
| 1440 | [Before](evidence/before-journey-saved-1440.jpg) | [Dark](evidence/after-journey-saved-1440.jpg) | [Light](evidence/light-journey-saved-1440.jpg) |
