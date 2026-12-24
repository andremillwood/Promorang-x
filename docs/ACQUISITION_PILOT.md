# PROMORANG acquisition pilot

See [growth operations](GROWTH_OPERATIONS.md) for the second migration, approved partner links, sponsor reporting and in-app follow-up. Free-form source labels remain unsuitable for compensation.

## Release and rollback

Based on f6e1521. Apply the patch from the repository root with git apply. Apply supabase/migrations/202612220001_acquisition.sql in staging before releasing the web routes. Requires existing organizations, organization_members, Supabase Auth and the browser Supabase client. Regenerate database types after migration. Run the web build and test with two separate signed-in accounts and an unrelated organization. Verify active organization management is restricted to authorized businesses. Do not publish until public offer terms, privacy notice, contact retention, deletion, abuse controls and staff access have been reviewed. To suspend writes revoke execute on public.acquisition_action(text,jsonb) from anon and authenticated and roll back the web changes. Preserve the private tables for reconciliation.

Run tests/acquisition.mjs with Node 24 and @electric-sql/pglite 0.6.4 available. It builds an isolated schema with stubbed auth and organization tables. Check real Supabase policies, session persistence, auth redirects, concurrent final claims and scanner input separately in staging.

## Operating instructions

1. Open /merchant/acquisition as an owner or manager. Choose the organization. Publish one offer for one outlet and one action. Put eligibility, opening times, redemption deadline and exact benefit in terms. The deadline stops claims only. Staff enforce redemption windows and check stock.
2. Enter a short non-personal source for each WhatsApp link. Open /participate/:offer as a customer. Public viewing is available. Claims require sign-in. Source labels are editable and unsuitable for payouts.
3. Find passes and updates via Vault → My tickets, bookings and requests. Keep credentials private. For admission or collection, use a keyboard QR scanner or paste into the matching offer. Only a successful redemption admits the holder. A screenshot can be used by whoever presents it first.
4. Refresh the inbox for new requests. For reservations verify availability and contact the customer before accepting. Capacity counts requests, not guests or rooms. For gate payments confirm collection separately. An RSVP does not issue a ticket. For quotes, record only the product and contact preference. Keep underwriting and identity documents with the provider.
5. Retail staff must match the receipt to the outlet, qualifying SKU, date and amount against the till. Check prior campaigns and returns manually. Receipt numbers are deduplicated within one offer only. Accept verified claims and mark completed after fulfilment. Decline invalid requests. Record actual sale value once in JMD. Never pay based solely on a receipt number.
6. Review completion counts by link. Repeat completions count additional completions by the same account within this offer. Reported value is self-reported gross sales. Reconcile against merchant records. No billing, commissions or rewards are transferred.

## Distribution experiment for four operators

Run for two weeks after staging approval. Proposed targets only. Obtain business agreement before circulating links. Each operator recruits an outside business, secures one specific offer, distributes through two separately labelled channels and asks the business to run a second offer. Report affiliated pilots separately.

| Owner | Pilot | Evidence | Initial target |
| --- | --- | --- | --- |
| Events | One complimentary list, separate gate RSVP | Unique scans and reconciled gate collections | 30 scans |
| Dining and stays | One seating or stay package | Completed visits matched to booking log | 5 visits |
| Retail and FMCG | One brand, SKU and participating store | Till-matched receipts and second purchases | 20 verified purchases including 3 repeats |
| Services | Callback or quote | Accepted contacts and outcomes confirmed by staff | 10 qualified contacts, 2 wins |

Ask each prospect “Which customer action would you pay to repeat next week, how will your staff verify it, and what is the most you would pay for it?” Agree on a fixed cap and evidence before launch. Obtain separate brand and retailer approval for any funded benefit. Keep a manual funding register with agreed cap, reserved value, redeemed value, reversals and balance. Stop before exposure exceeds the approved cap. No automatic spending controls exist here.

Measure new customers against the merchant's own previous customer records with appropriate permission. Compare with a similar untreated period or outlet before claiming sales lift. Calculate operator compensation only on agreed collected fees less refunds, payment costs, direct fulfilment costs and partner incentives. Exclude ticket face value, sponsor pass-through funds and merchant sales. Count each commercial outcome once. Expand only after a business renews and the pilot covers direct costs.

## Paid admission pilot

Choose Reserve a paid ticket and enter a whole JMD price. Accept the booking before asking for payment. The organizer collects directly and checks the actual deposit or till record. Enter its unique non-sensitive reference only after verifying the exact amount. This issues a single QR and records a collection at face value. Reconcile the inbox references against actual deposits. The separate completed total counts scanned admissions. There is no card gateway, automatic settlement, refund or cancellation of an issued pass. Limit the pilot to arrangements with manual exception handling. Decline abandoned unpaid requests to release capacity.

## Card billing update (supersedes direct-only instructions)

Apply 202612220002_ticket_checkout.sql after the initial migration. Configure the API with the production Supabase service role and Stripe secrets. Subscribe /api/payments/webhook/stripe to Checkout completion and expiration, refunds, disputes and reversed transfers. Check GET /api/stripe/ticket-billing and the daily cron. No credential belongs in the web app.

1. An organization owner completes Organizer payouts through Stripe. Verify the correct legal entity and bank account. Country availability depends on Stripe eligibility. The owner's account must have active transfers and payouts enabled.
2. A promoter completes payouts in My requests and gives the resulting recipient ID to the organizer. The organizer authorizes 5% on the offer and distributes that specific link. General tracking labels carry no commission.
3. A signed-in customer reserves one paid ticket and selects Pay by card. A verified paid session issues the pass and records settlement. Open card checkouts lock the reservation. Do not also collect cash. If the buyer closes Checkout they may resume from the same request. On expiry, submit again.
4. Card splits are 97/3 or 92/5/3 of gross, converted proportionally to the charge balance currency. The platform bears Stripe processing costs and rounding. Compare total fees against the 3% before scaling. Manual collections continue to settle outside Stripe.
5. Create a complimentary offer with up to 100 passes. Each additional 100 costs J$1,000 prepaid per offer. Return to the purchased offer and refresh. Do not buy another block until capacity is reconciled.
6. Review payment records. Paid means a transfer may still be pending. Settled records transfers into connected balances, not confirmed bank deposits. Stripe handles bank payout schedules. The daily retry processes up to 25 outstanding records. A refund, reversal or dispute flags review and invalidates an unredeemed ticket. Reconcile transfer reversals, pass capacity and financial adjustments manually. Do not infer successful refunds from a review status.

Run tests/ticket-billing.mjs with PGlite and Stripe SDK installed. It uses simulated provider responses and real local PostgreSQL logic. Validate actual provider authorization, webhooks, settlement and bank arrival in a controlled pilot before scaling.
