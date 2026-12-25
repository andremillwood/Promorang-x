# From invitation to verified outcome

## Product principle

Turn distributed attention into measurable participation and commercial outcomes. Start with the benefit a person came for. Ask for identity when custody, eligibility, fulfilment or recovery requires it. Give the person a useful confirmation, a way back and a relevant next action.

For each product change answer at least one question with a named user, action and measurable result.

1. How does someone discover or enter the product?
2. What immediate value do they receive?
3. What meaningful action becomes easier?
4. How does a transaction reach completion?
5. What outcome can the business verify?
6. Why would someone return?
7. How does the next person arrive?

Deprioritize features without an answer. Preserve accessibility, reliability, privacy and security as prerequisites. Keep commercial vocabulary out of consumer controls. Distinguish saved, requested, accepted, paid, issued, redeemed and credited states. Never infer attendance from a save, revenue from a booking, or payment from a credit.

## Eight release checks and findings

| Area | Finding and change | Acceptance check |
| --- | --- | --- |
| Journey audit | The public Moment previously described saving while linking to registration. Signed-in RSVP, standalone offers and the acquisition desk used separate records. | Inspect both visitor states. Link a public organization-owned Moment explicitly. Never infer a match from venue or title. |
| Distribution | Public listing requires manager opt-in. Direct links work independently of listing. | Open /participate/:offer through WhatsApp or QR. Confirm outlet, terms, price, capacity and deadline. Unlisting removes discovery. Close to stop claims. |
| Progressive identity | /join/participant opens /opportunities. Visitors can choose a date or slot before authentication. | Verify return to the same action, referral and schedule after login, new account, email confirmation and OAuth. Enter personal information only after sign-in. No anonymous pass issuance. |
| Commerce | Reuse the twelve action types in the acquisition pilot. | Run the matrix below. Cash and deposit collection stay with the organizer. |
| Verification | Request history and collections are authoritative. Source labels are editable. | Compare inbox totals to the till and scans. Test declines, full capacity, duplicate scans, expired links and a different organization. |
| Partners | /my-distribution shows approved links, counts and reviewed credits. | Reconcile each credited request once. No default rate, automatic payout or equity. |
| Retention | Follow is optional and scoped to a business. /my-requests shows available unclaimed listings. | Follow, publish a second listing, reopen the wallet, unfollow and refresh. No external messages. |
| Navigation | Home, Join, PromoCard, business landing pages and Moments link to the next task. | Test mobile, keyboard, long titles, empty inventory, missing organization and a returning pass holder. |

## Six operating loops

| Owner | First action | Verification | Repeat |
| --- | --- | --- | --- |
| Participant | Choose a ticket, booking or benefit | Retrieve the correct state through PromoCard | Follow the business or invite a friend with a public link |
| Merchant | Publish terms and prepare staff in /merchant/acquisition | Review the request and record fulfilment | Reconcile value and publish a second offer |
| Organizer | Attach admission to an open Moment owned by the same organization | Confirm collection where applicable, then scan once | Use a separate offer per staging |
| Promoter or community | Request a link on a listed offer and send the link ID to the host independently | Host verifies identity, agrees a rate, and reviews completed requests | Compare results across links and renew terms |
| Brand | Propose a budget and outcome at /sponsor-opportunities | Independent host accepts aggregate reporting | Review eligible completions and negotiate a new staging |
| Retention operator | Review returning participants weekly | Compare repeat completions with new completions | Test one relevant follow-up in the wallet |

A proposal is an expression of interest. Record funding terms, evidence, cap and renewals separately. Sponsor reports count completed requests submitted after acceptance. Multiple sponsors can see the same outcome. Never sum these reports as unique sales or incremental lift. Inventory without a validated benefit stays unlisted.

## Verification matrix

- Complimentary ticket, coupon, sample — issue one credential and verify with a separate staff account. Reject reuse.
- Paid reservation — approve, verify funds externally, enter a unique payment reference, issue and scan. Reconcile collections separately from entries.
- RSVP and gate — review, then complete on arrival. Reconcile gate money externally.
- Restaurant table, hotel stay and appointment — confirm local time, dates, party size and availability before acceptance. Record completion after service.
- Quote and callback — request only necessary contact and product details. Complete on fulfilment of the enquiry. Keep sensitive underwriting data elsewhere.
- Retail purchase — match receipt, SKU, outlet and date, check returns, then record the sale once.

## Weekly review

Use the same Jamaica-local date window for completed actions. Compare submitted cohorts only after their fulfilment window. Exclude staff and tests using the pilot register. Separate unknown traffic from qualified invitations. Monitor external entry, action click, authenticated submission, confirmed collection, completion and a second completion. Check event ingestion before using client counts. Production growth events are best-effort. Use database records for reconciliation.

Run this read-only query as an authorized operator. It returns aggregate measures for the previous complete local week before manual exclusions. Repeat means the same customer completed any earlier request in the network. Recorded value includes ticket face value and merchant sales. Platform revenue requires a separate fees ledger.

```sql
with boundary as (
 select date_trunc('week',now() at time zone 'America/Jamaica') as local_end
), done as (
 select r.*,row_number() over(partition by customer order by updated,id) as sequence
 from acquisition.requests r where state='completed'
)
select count(distinct customer) as participants,count(*) as outcomes,
 count(distinct customer) filter(where sequence>1) as returning,
 count(*) filter(where link_id is not null) as attributed,
 coalesce(sum(value_jmd),0) as recorded_value_jmd
from done cross join boundary
where updated >= ((local_end-interval '7 days') at time zone 'America/Jamaica')
and updated < (local_end at time zone 'America/Jamaica');
```

For the first pilot use one host, one approved benefit, one organizer account, one independent customer and one approved link per partner. Compare the direct and partner channels. Record collected platform fees less refunds, processing and fulfilment costs before approving credits. Confirm budget outside the app and reconcile by request ID. Keep payout receipts and disputes separately. Stop distribution if capacity, staff readiness or budget fails.

## Release and recovery

Apply 202612220001_acquisition.sql first if absent, then 202612220002_ticket_checkout.sql and 202612220003_commercial.sql if absent; apply 20261224152915_acquisition_distribution_growth.sql in staging. Verify UUID ownership mapping, active memberships, grants and schema cache. Run both tests from the repository root with Node 20+, PGlite 0.3.14 (PostgreSQL 17) and the UI test dependencies listed in its header. The UI harness substitutes routing, auth and transport. Exercise real redirects, concurrency on the last slot, browser sessions, analytics, access policies and the production build separately. Check that staff do not see customer credentials. Do not attach an existing event without host approval. Public lists show up to 60 soonest deadlines. Growth labels use the supported English, Latin-American Spanish and Brazilian Portuguese catalogs. Distribution links are separate from paid referral links: the partner credit ledger records reviewed results, not payment transfers.

Release the database before the site. Roll back the site first. To revert the RPC without destroying records, in one transaction drop public.acquisition_action(text,jsonb), move acquisition.acquisition_action(text,jsonb) back to public, and grant execute on public.acquisition_action(text,jsonb) to anon and authenticated. Preserve link, credit and proposal history. Disable distribution during recovery.

### Production migration reconciliation — 2026-12-24

The two release migrations were applied to the production Supabase project and recorded under the deployment ledger versions `20261224152902_public_commerce_merchant_identity.sql` and `20261224152915_acquisition_distribution_growth.sql`. These are the canonical repository filenames (previous development timestamps `20261224145225` and `20261224145835` are superseded; the SQL is unchanged). Do not apply the superseded filenames again.

Production read-only verification: anonymous commerce directory returned six public listing IDs, no restricted listings and no duplicate IDs; private `public.users` SELECT remained denied to `anon` and the directory retained `security_invoker=true`. Acquisition board RPC returned a JSON array (zero listed offers at verification); the four new acquisition tables and the existing payment links remained inaccessible directly to anonymous/authenticated browser roles. Existing billing and commercial RPC permissions remained restricted. No production payment, publishing, credit or settlement action was exercised.
