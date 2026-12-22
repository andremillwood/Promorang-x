const test = require('node:test');
const assert = require('node:assert/strict');
const { operatingSummary } = require('./adminOperatingSummary');

test('counts preserve zero, distinguish errors, and filter paid and public records', async () => {
  const filters = [];
  const client = { from(table) {
    const query = {
      select(_columns, options) { assert.equal(options.count, 'exact'); assert.equal(options.head, true); return this; },
      eq(...args) { filters.push([table, ...args]); return this; },
      in(...args) { filters.push([table, ...args]); return this; },
      gte(...args) { filters.push([table, ...args]); return this; },
      then(resolve) { return Promise.resolve(table === 'brand_accounts' ? { error: new Error('unavailable') } : { count: 0 }).then(resolve); }
    };
    return query;
  }};
  const output = await operatingSummary(client, '2026-12-22T00:00:00Z');
  assert.deepEqual(output.metrics.merchants, { count: 0, status: 'available' });
  assert.deepEqual(output.metrics.brands, { count: null, status: 'unavailable' });
  assert.ok(filters.some(f => f.join('|') === 'commerce_orders|payment_status|paid'));
  assert.ok(filters.some(f => f.join('|') === 'moments|starts_at|2026-12-22T00:00:00Z'));
  assert.ok(filters.some(f => f.join('|') === 'stripe_webhook_events|processed|false'));
});

test('missing server client is not a successful empty overview', async () => {
  await assert.rejects(() => operatingSummary(null), /Database unavailable/);
});
