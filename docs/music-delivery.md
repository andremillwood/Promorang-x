# Music delivery

PromorangVerc recorded 20261229052645_music and 20261229053114_music_mail on December 29, 2026. The initial draft filename 20261229093000_music.sql was reconciled to the actual migration version. Do not reapply it.

## Release controls

Music email is opt-in. The Music view saves the account's choice in an isolated subscription. Existing global and social settings, verified account status, exclusions for disabled accounts and demo recipients, and digest preferences are checked before claiming jobs. Release and Friday voting reminders also require marketing permission. The switch never grants general marketing consent.

The authenticated API daily cron processes the previous Jamaica calendar day. It includes publisher votes, playlist additions by others, and followed publishers' releases that are still available. Friday reminders require votes for a still-active Release in the previous week. A digest contains up to ten links. A Friday reminder opens current voting. There is no archived ranking claim.

Keep MUSIC_MAIL_ENABLED unset until production delivery is approved. Both this flag set to true and VERCEL_ENV set to production are required. Use an approved Resend sender, API key and backend service credentials. No credentials belong in this repository.

The pilot worker attempts up to 15 requests per daily invocation within a time budget. Repeating the authenticated daily route also repeats unrelated jobs. Never use it as a mail-only retry. Monitor queue volume before expansion. Stale jobs expire after 23 hours. An idempotency key follows each job through up to three attempts. Provider acceptance records an ID and does not prove inbox delivery. A GET to unsubscribe only presents confirmation. POST removes the private subscription and dependent queue history. No user email addresses appear in the queue payload.

## Verification

Run node --test tests/music/worker.cjs. With @electric-sql/pglite available in an isolated test environment run node tests/music/library.mjs and node tests/music/mail.mjs. Only use synthetic data. Before outbound launch verify the public unsubscribe URL, an authorized test mailbox, Resend sender domain, suppression, and handling of provider bounces. Check mobile player clearance and provider playback using an authorized song. To pause email remove the flag and redeploy the API. Preserve subscriptions and chart records.
