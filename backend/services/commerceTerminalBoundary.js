// A verified Stripe signature authenticates an event, not its authority over an order.
// Until atomic terminal/settlement reconciliation is implemented, retain potentially
// canonical events for retry rather than mutating stock, receipts, or settlements.
const terminalTypes = new Set([
  'payment_intent.payment_failed', 'payment_intent.canceled',
  'checkout.session.expired', 'checkout.session.async_payment_failed',
  'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed',
]);
const flows = new Set(['merchant_order', 'merchant_direct_order']);

function hold(reason = 'Canonical commerce terminal event requires reconciliation') {
  const err = new Error(reason);
  err.code = 'COMMERCE_TERMINAL_HELD';
  throw err;
}
function providerId(value, prefix) {
  const id = typeof value === 'string' ? value : value?.id;
  return typeof id === 'string' && id.startsWith(prefix) ? id : null;
}
async function hasOrder(db, field, value) {
  if (!db || !value) hold('Commerce terminal identity unavailable');
  const { data, error } = await db.from('commerce_orders')
    .select('id').eq(field, value).limit(1).maybeSingle();
  if (error) hold('Commerce terminal identity unavailable');
  return Boolean(data?.id);
}

async function assertTerminalDispatchSafe(event, db) {
  if (!terminalTypes.has(event?.type)) return;
  const object = event?.data?.object;
  if (!object || typeof object !== 'object') hold('Commerce terminal event malformed');
  const metadata = object.metadata || {};
  // No metadata-derived order mutation, even if the ID is syntactically valid.
  if (metadata.commerce_order_id || flows.has(metadata.commerce_flow)) hold();

  const isIntent = event.type.startsWith('payment_intent.');
  const isSession = event.type.startsWith('checkout.session.');
  const intentId = providerId(isIntent ? object.id : object.payment_intent, 'pi_');
  const sessionId = isSession ? providerId(object.id, 'cs_') : null;
  if ((isIntent && !intentId) || (isSession && !sessionId)) hold('Commerce terminal provider identity unavailable');
  if (intentId && await hasOrder(db, 'stripe_payment_intent_id', intentId)) hold();
  if (sessionId && await hasOrder(db, 'stripe_checkout_session_id', sessionId)) hold();
  // Connected orders persist a session/account but not necessarily a payment
  // intent. A connected event on an account with orders is ambiguous, not
  // proof of a particular order. Do not acknowledge it as reconciled.
  const account = providerId(event.account, 'acct_');
  if (event.account && !account) hold('Commerce terminal account identity unavailable');
  if (account && await hasOrder(db, 'stripe_connected_account_id', account)) hold();
  // Missing reference for charge/dispute cannot establish that no order exists.
  if (!isIntent && !isSession && !intentId) hold('Commerce terminal charge identity unavailable');
}
module.exports = { assertTerminalDispatchSafe };
