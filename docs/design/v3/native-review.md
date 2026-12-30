# Expo navigation review

The signed-in tab bar follows the five destinations in DESIGN.md. The existing composer owns Ask / Post. People and Earn retain their route names and can be reached from Discover and Vault. Existing role switching stays in AppHeader.

```mermaid
flowchart LR
  Member --> Home
  Member --> Discover --> People
  Member --> Post["Ask / Post"]
  Member --> Card
  Member --> Vault --> Earn
  Vault --> CheckIn["Check in"]
  People -->|Back| Discover
  Earn -->|Back| Vault
  Export["Export Expo web"] --> Capture["Inspect 390px screenshots"]
  Capture --> Widths["Check 320, 390 and 430px"]
  Widths --> Shortcuts["Open People and Earn"]
  Shortcuts -->|Regression| Repair --> Export
  Shortcuts -->|Pass| Devices["Device review pending"]
```

| Route | Before | After |
| --- | --- | --- |
| Discover | [Earlier tabs](evidence/before-expo-discover.jpg) | [People shortcut](evidence/after-expo-discover.jpg) |
| Vault | [Earlier tabs](evidence/before-expo-vault.jpg) | [Earn and check-in](evidence/after-expo-vault.jpg) |

The captures use Chrome and Expo web with an isolated member fixture and empty responses. The baseline includes Metro resolution fixes so it can render. Check tab labels and shortcut bounds at each width, then click through at 430px. The graph also shows expected returns for device review.

From apps/mobile, export with dummy credentials in a clean environment. Run the preview from the repository root with Playwright and Chrome available.

```sh
EXPO_OFFLINE=1 EXPO_PUBLIC_SUPABASE_URL=https://review.invalid EXPO_PUBLIC_SUPABASE_ANON_KEY=local-review EXPO_PUBLIC_API_URL=https://review.invalid npx expo export --clear --platform web --output-dir /tmp/expo-review
cd ../..
node docs/design/v3/preview-expo.cjs after /tmp/expo-review
```

The shared suite covers guest pass identity matching and month rollover in memory. Mobile TypeScript and platform exports check compilation. Physical safe areas, keyboard behavior, assistive technology, offline recovery, camera scanning, live permissions and store distribution remain unverified. A web and API release does not deliver a new installed app.
