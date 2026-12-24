# External merchants

Open /admin/merchants from Leads & CRM as an active admin or master admin. The outbound list is private. Keep raw lists, invitations, receipts and personal details out of Git.

## Audit and boundaries

Inbound crm_leads tracks submissions and consent. Marketplace leads, public venue ownership and team invitations have different purposes. An outbound listing alone proves neither permission nor ownership. Keep the original inbound lead ID if known. Compare candidate venue matches and use the existing venue claim process separately. Exclude affiliated companies and staff from commercial reporting.

The private merchant_growth schema holds prospects, action history and one current task per open record. The external_pipeline and external_action RPCs enforce staff access. Only the invited account can access its proposal via external_partner. The Studio reads external_memberships. Schedule refresh runs hourly at minute 17 and on opening the desk. It sends no messages. The queue can be reviewed manually even when cron is down.

## Operating sequence

1. Filter Priority 1. Assign, verify the business, branch, decision maker and contact route. Close duplicates. Check consent before sharing anything. Edit the concept and phone, log evidence and the next conversation. A private concept is a proposal only.
2. Once invited by the business, record permission and the owner's email. Share the prepared link privately. The confirmed matching account has seven days to request access. Withdraw stale requests and reconfirm. Verify the requester with a separately sourced business contact. Record minimal evidence. Never paste credentials or ID scans.
3. Approval establishes ownership for a new organization. Check existing accounts before creating one. The owner accepts the proposal, reviews stock, dates and final terms in Studio and activates explicitly. Confirm staff can validate a test code before distributing. Never count internal transactions toward the pilot.
4. Compare channel claims with completed redemptions. If reach is weak, change one channel. If claims stall at checkout, inspect staff instructions. Review before closure and agree a second offer. Record the merchant's decision, next review and any referral with consent. Respect opt-outs using Do not contact. Handle live campaign cancellation separately.
5. Reconcile received JMD against a unique receipt. Record instalments as payments and only a new paid term as renewal. Review at day 23. These records do not process payments. No automatic email, external agent or billing integration.

## Measurement

```mermaid
flowchart TD
  A[Verified prospect] --> B[Owner invitation]
  B --> C[Ownership review]
  C --> D[Pilot acceptance]
  D --> E[PromoCard]
  E --> F[Channel claims]
  F --> G[Redemptions]
  G --> H[Merchant review]
  H --> E
  H --> I[Paid term]
  I --> J[Renewal review]
  J --> I
  H --> K[Referral]
  K --> A
```

Referral edges use referred_by. City and sector suggestions are hypotheses. Compare with actual introductions before acting. Channel tags are self-reported link attribution. Direct includes missing tags. Repeaters count customers redeeming distinct offers for the same partner. Counts exclude the owner. A redemption alone proves neither a sale nor incremental profit. Reconcile purchase values separately.

Run tests/growth/lifecycle.sql with a privileged test connection after migration. It rolls back synthetic accounts and transactions. Check cron.job for external-merchant-queue. To pause scheduling use cron.unschedule for that job and retain history. Roll back app code before removing any RPCs. Preserve launch protection while pending owners exist.
