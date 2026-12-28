// Temporary containment: no provider objects or funded value from unbound legacy flows.
const HOLD_CODE = 'NAMED_PAYMENT_RECONCILIATION_REQUIRED';
function heldPayment() {
  const error = new Error('This payment is currently unavailable while payment verification is being upgraded.');
  error.code = HOLD_CODE;
  error.statusCode = 503;
  return error;
}
function isNamedPayment(event) {
  if (event?.type !== 'payment_intent.succeeded') return false;
  const metadata = event.data?.object?.metadata || {};
  return metadata.type === 'gems_purchase' || metadata.economy_flow === 'moment_economy_v1';
}
function assertNamedPaymentReconciled(event) {
  if (isNamedPayment(event)) throw heldPayment();
}
module.exports = { HOLD_CODE, heldPayment, isNamedPayment, assertNamedPaymentReconciled };
