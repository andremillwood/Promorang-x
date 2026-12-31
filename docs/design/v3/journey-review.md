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

## Culture navigation

```mermaid
flowchart LR
    Music --> Content --> Drops --> Pulse --> Music
    Content -->|Back restores query| Music
    Drops -->|Back| Content
    Pulse -->|Back| Drops
    Music -->|Back| Pulse
```

Each browser page checks the active link, follows one edge and returns. The Pulse fixture has one live Moment and no forming Moments. Only the live anchor should resolve. The Music check searches for Kingston before navigating. Drops must expose the fixture's release detail link. Screenshots before the change use the original credential-free environment. After captures use a simulated library and campaign response. No real playback, publication, redemption or paid action is exercised.

Run Vite in apps/web with dummy settings only, then use Chrome and Playwright from the repository root.

```sh
VITE_SUPABASE_URL=https://unavailable.invalid VITE_SUPABASE_ANON_KEY=review-only npx vite --host 127.0.0.1 --port 5289 --strictPort
# In another shell at the repository root with Playwright available
export REVIEW_PORT=5289 REVIEW_CULTURE=1
for stage in after light; do node docs/design/v3/capture.cjs "$stage" 390 1440; done
for locale in es-419 pt-BR; do REVIEW_LOCALE="$locale" node docs/design/v3/capture.cjs matrix 320 1440; done
```

| Route | Width | Before | Dark | Light |
|---|---|---|---|---|
| music | 390 | [Before](evidence/before-culture-music-390.jpg) | [Dark](evidence/after-culture-music-390.jpg) | [Light](evidence/light-culture-music-390.jpg) |
| music | 1440 | [Before](evidence/before-culture-music-1440.jpg) | [Dark](evidence/after-culture-music-1440.jpg) | [Light](evidence/light-culture-music-1440.jpg) |
| discover-content | 390 | [Before](evidence/before-culture-discover-content-390.jpg) | [Dark](evidence/after-culture-discover-content-390.jpg) | [Light](evidence/light-culture-discover-content-390.jpg) |
| discover-content | 1440 | [Before](evidence/before-culture-discover-content-1440.jpg) | [Dark](evidence/after-culture-discover-content-1440.jpg) | [Light](evidence/light-culture-discover-content-1440.jpg) |
| content-drops | 390 | [Before](evidence/before-culture-content-drops-390.jpg) | [Dark](evidence/after-culture-content-drops-390.jpg) | [Light](evidence/light-culture-content-drops-390.jpg) |
| content-drops | 1440 | [Before](evidence/before-culture-content-drops-1440.jpg) | [Dark](evidence/after-culture-content-drops-1440.jpg) | [Light](evidence/light-culture-content-drops-1440.jpg) |
| pulse | 390 | [Before](evidence/before-culture-pulse-390.jpg) | [Dark](evidence/after-culture-pulse-390.jpg) | [Light](evidence/light-culture-pulse-390.jpg) |
| pulse | 1440 | [Before](evidence/before-culture-pulse-1440.jpg) | [Dark](evidence/after-culture-pulse-1440.jpg) | [Light](evidence/light-culture-pulse-1440.jpg) |

## Scenes, Crews and The Link

```mermaid
flowchart LR
  Scenes --> Crews --> Profile --> Scenes
  Crews -->|Back| Search[Restored Scene search]
  Profile -->|Owner| Link[Public profile URL]
  Link -->|Clipboard denied| Manual[Selectable URL]
  Crews -->|Read failed| Retry --> Crews
  Crews -->|No membership| Forms[Create or join]
```

Use the isolated Vite server described above with the same dummy settings. Leave REVIEW_CULTURE unset. With Playwright available, run these checks from the root.

```sh
export REVIEW_PORT=5289 REVIEW_PEOPLE=1
for stage in after light; do node docs/design/v3/capture.cjs "$stage" 390 1440; done
for locale in es-419 pt-BR; do REVIEW_LOCALE="$locale" node docs/design/v3/capture.cjs matrix 320 1440; done
```

The browser loop covers a synthetic member with no crew, canonical profile URLs, navigation and search restoration. The Crews shell stays dark in both themes. Component tests cover membership errors, invite visibility, clipboard failure and private activity. Service tests distinguish missing membership from failed reads. No live membership changes or external sharing were exercised.

| Page | Width | Before | Dark | Light |
|---|---|---|---|---|
| scenes | 390 | [Before](evidence/before-people-scenes-390.jpg) | [Dark](evidence/after-people-scenes-390.jpg) | [Light](evidence/light-people-scenes-390.jpg) |
| scenes | 1440 | [Before](evidence/before-people-scenes-1440.jpg) | [Dark](evidence/after-people-scenes-1440.jpg) | [Light](evidence/light-people-scenes-1440.jpg) |
| crews | 390 | [Before](evidence/before-people-crews-390.jpg) | [Dark](evidence/after-people-crews-390.jpg) | [Light](evidence/light-people-crews-390.jpg) |
| crews | 1440 | [Before](evidence/before-people-crews-1440.jpg) | [Dark](evidence/after-people-crews-1440.jpg) | [Light](evidence/light-people-crews-1440.jpg) |
| profile | 390 | [Before](evidence/before-people-profile-390.jpg) | [Dark](evidence/after-people-profile-390.jpg) | [Light](evidence/light-people-profile-390.jpg) |
| profile | 1440 | [Before](evidence/before-people-profile-1440.jpg) | [Dark](evidence/after-people-profile-1440.jpg) | [Light](evidence/light-people-profile-1440.jpg) |

## Card and Vault

Keep the primary task visible. Use tabs for sibling views, buttons for actions, dialogs for short tasks that return to the same spot, and disclosures for optional explanations. Keep longer workflows on routes with working Back navigation.

```mermaid
graph LR
  Access -->|Present card| Dialog
  Dialog -->|Escape restores focus| Access
  Access <-->|Tab or Back| Nearby
  Nearby <-->|Tab or Back| Account
  Access --> Vault
  Vault --> Pieces
  Pieces <-->|Tab or Back| Perks
  Perks <-->|Tab or Back| Entries
  Entries <-->|Tab or Back| Backing
  Vault -->|PromoCard| Access
```

Run capture.cjs with REVIEW_ACCESS=1 and a local fixture server. Check one panel at a time, arrow keys and Enter, history, and focus after Escape. Fixtures cannot verify scanning or admission.

| Screen | Before | Dark | Light |
|---|---|---|---|
| card 390 | [before](evidence/before-access-card-390.jpg) | [after](evidence/after-access-card-390.jpg) | [light](evidence/light-access-card-390.jpg) |
| card 1440 | [before](evidence/before-access-card-1440.jpg) | [after](evidence/after-access-card-1440.jpg) | [light](evidence/light-access-card-1440.jpg) |
| vault 390 | [before](evidence/before-access-vault-390.jpg) | [after](evidence/after-access-vault-390.jpg) | [light](evidence/light-access-vault-390.jpg) |
| vault 1440 | [before](evidence/before-access-vault-1440.jpg) | [after](evidence/after-access-vault-1440.jpg) | [light](evidence/light-access-vault-1440.jpg) |

## Participant task views

```mermaid
graph LR
  Today --> Saved
  Today --> Vault
  Today --> Scene
  Profile -->|The Link| Share
  Share -->|Escape| Profile
  Form <-->|Keep draft| Join
  Members <-->|If available| Run
  Members <-->|If available| Places
  Members <--> Network
  Live <-->|Switch view| Forming
  Forming <--> Cooling
```

Run capture.cjs with REVIEW_TASKS=1. The fixture uses an empty crew and synthetic Pulse data. Member controls use component fixtures. Verify real membership, native sharing and populated return visits separately.

| Route | Before | Dark | Light |
|---|---|---|---|
| today 390 | [before](evidence/before-tasks-today-390.jpg) | [after](evidence/after-tasks-today-390.jpg) | [light](evidence/light-tasks-today-390.jpg) |
| today 1440 | [before](evidence/before-tasks-today-1440.jpg) | [after](evidence/after-tasks-today-1440.jpg) | [light](evidence/light-tasks-today-1440.jpg) |
| crews 390 | [before](evidence/before-tasks-crews-390.jpg) | [after](evidence/after-tasks-crews-390.jpg) | [light](evidence/light-tasks-crews-390.jpg) |
| crews 1440 | [before](evidence/before-tasks-crews-1440.jpg) | [after](evidence/after-tasks-crews-1440.jpg) | [light](evidence/light-tasks-crews-1440.jpg) |
| pulse 390 | [before](evidence/before-tasks-pulse-390.jpg) | [after](evidence/after-tasks-pulse-390.jpg) | [light](evidence/light-tasks-pulse-390.jpg) |
| pulse 1440 | [before](evidence/before-tasks-pulse-1440.jpg) | [after](evidence/after-tasks-pulse-1440.jpg) | [light](evidence/light-tasks-pulse-1440.jpg) |
| profile 390 | [before](evidence/before-tasks-profile-390.jpg) | [after](evidence/after-tasks-profile-390.jpg) | [light](evidence/light-tasks-profile-390.jpg) |
| profile 1440 | [before](evidence/before-tasks-profile-1440.jpg) | [after](evidence/after-tasks-profile-1440.jpg) | [light](evidence/light-tasks-profile-1440.jpg) |

### Remaining interaction review

The following checks are open. Use existing view state before adding another control. Test on a populated phone viewport first and repeat at desktop width when the layout changes.

| Surface | Existing behavior to preserve | Next check |
|---|---|---|
| Discover, Moments and Scenes | Search parameters and filters | Open detail, return to the same result and confirm search and scroll position |
| Moment Detail | Arrow-key tabs and distinct signed-in entry | Follow the admission path, cancel checkout and verify the selected ticket |
| Music and Content | Search and selection | Switch lists without losing the player or draft selection |
| Drops | Workspace tabs | Check claim and unavailable states separately from authoring |
| Saved and Vault | Collections and separate access views | Return from details with collection and layout preserved |
| Shop and cart | Category links and cart state | Check item editing and checkout cancellation without submitting payment |
| Studios and admin | Role-specific workspace entry | Review each role with valid grants, especially table actions, editing and recovery |
| Native | Expo navigation | Verify sheet dismissal, device Back, deep links and offline recovery on device |

## Browse controls

Use REVIEW_BROWSE=1 with capture.cjs against the local fixture server. Fourteen synthetic Moments exercise the second page. The category is in the URL and the expanded limit belongs to the history entry. The return target is a link, so a reordered feed cannot focus an unrelated item by index. A fresh visit starts at twelve results.

```mermaid
graph LR
  Search --> Category
  Category --> Results
  Results -->|Show more| Expanded
  Expanded -->|Open item 14| Detail
  Detail -->|Back and restore focus| Expanded
  Scenes --> Explore
  Explore -->|Escape| Scenes
```

| Route | Before | Dark | Light |
|---|---|---|---|
| discover-tab-moments 390 | [before](evidence/before-browse-discover-tab-moments-390.jpg) | [after](evidence/after-browse-discover-tab-moments-390.jpg) | [light](evidence/light-browse-discover-tab-moments-390.jpg) |
| discover-tab-moments 1440 | [before](evidence/before-browse-discover-tab-moments-1440.jpg) | [after](evidence/after-browse-discover-tab-moments-1440.jpg) | [light](evidence/light-browse-discover-tab-moments-1440.jpg) |
| discover-moments 390 | [before](evidence/before-browse-discover-moments-390.jpg) | [after](evidence/after-browse-discover-moments-390.jpg) | [light](evidence/light-browse-discover-moments-390.jpg) |
| discover-moments 1440 | [before](evidence/before-browse-discover-moments-1440.jpg) | [after](evidence/after-browse-discover-moments-1440.jpg) | [light](evidence/light-browse-discover-moments-1440.jpg) |
| scenes 390 | [before](evidence/before-browse-scenes-390.jpg) | [after](evidence/after-browse-scenes-390.jpg) | [light](evidence/light-browse-scenes-390.jpg) |
| scenes 1440 | [before](evidence/before-browse-scenes-1440.jpg) | [after](evidence/after-browse-scenes-1440.jpg) | [light](evidence/light-browse-scenes-1440.jpg) |

## Media controls

Use REVIEW_MEDIA=1 with capture.cjs. With a synthetic member, check all four library choices fit, open a track’s actions, inspect the release destination and press Escape. Verify that the query survives a playlist switch and a round trip to Content. In matrix mode the Content fixture includes two platforms. Verify the filter selects only one. Browse-only Drops should have no solitary tab.

```mermaid
graph LR
  Music -->|Search| Track
  Track --> Actions
  Actions -->|Escape| Track
  Music <-->|Back| Content
  Content <-->|Back| Drops
  Drops <-->|Back| Music
```

| Route | Before | Dark | Light |
|---|---|---|---|
| music 390 | [before](evidence/before-media-music-390.jpg) | [after](evidence/after-media-music-390.jpg) | [light](evidence/light-media-music-390.jpg) |
| music 1440 | [before](evidence/before-media-music-1440.jpg) | [after](evidence/after-media-music-1440.jpg) | [light](evidence/light-media-music-1440.jpg) |
| discover-content 390 | [before](evidence/before-media-discover-content-390.jpg) | [after](evidence/after-media-discover-content-390.jpg) | [light](evidence/light-media-discover-content-390.jpg) |
| discover-content 1440 | [before](evidence/before-media-discover-content-1440.jpg) | [after](evidence/after-media-discover-content-1440.jpg) | [light](evidence/light-media-discover-content-1440.jpg) |
| content-drops 390 | [before](evidence/before-media-content-drops-390.jpg) | [after](evidence/after-media-content-drops-390.jpg) | [light](evidence/light-media-content-drops-390.jpg) |
| content-drops 1440 | [before](evidence/before-media-content-drops-1440.jpg) | [after](evidence/after-media-content-drops-1440.jpg) | [light](evidence/light-media-content-drops-1440.jpg) |
