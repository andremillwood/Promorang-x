// Read-only aggregate counts for platform operators. No personal data or mixed-currency totals.
const countSpecifications = {
  merchants: ['merchant_accounts'],
  brands: ['brand_accounts'],
  advertisers: ['advertiser_accounts'],
  sponsorshipRequests: ['sponsorship_requests'],
  sponsorships: ['campaign_sponsorships'],
  moments: ['moments'],
  futurePublicMoments: ['moments', (query, now) => query.eq('is_active', true).eq('visibility', 'public').gte('starts_at', now)],
  guestRsvps: ['guest_moment_rsvps'],
  checkins: ['moment_checkins'],
  promoPushCampaigns: ['promopush_campaigns'],
  commerceOrders: ['commerce_orders'],
  paidOrders: ['commerce_orders', query => query.eq('payment_status', 'paid')],
  receiptRecords: ['commerce_receipts'],
  pendingReceipts: ['commerce_receipts', query => query.in('status', ['issued', 'pending'])],
  issuedTickets: ['issued_tickets'],
  fundingEvents: ['activation_funding_events'],
  allocations: ['activation_commercial_allocations'],
  unprocessedWebhooks: ['stripe_webhook_events', query => query.eq('processed', false)],
};

async function operatingSummary(client, now = new Date().toISOString()) {
  if (!client) throw new Error('Database unavailable');
  const entries = await Promise.all(Object.entries(countSpecifications).map(async ([key, [table, filter]]) => {
    try {
      let query = client.from(table).select('id', { count: 'exact', head: true });
      if (filter) query = filter(query, now);
      const { count, error } = await query;
      if (error || !Number.isSafeInteger(count) || count < 0) throw new Error('Count unavailable');
      return [key, { count, status: 'available' }];
    } catch {
      return [key, { count: null, status: 'unavailable' }];
    }
  }));
  return { asOf: now, metrics: Object.fromEntries(entries) };
}

module.exports = { operatingSummary };
