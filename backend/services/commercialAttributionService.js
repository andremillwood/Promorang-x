const { supabase: serviceSupabase } = require('../lib/supabase');

const EVIDENCE_ORDER = ['view', 'vote', 'want', 'share', 'rsvp', 'reservation', 'purchase', 'attendance', 'redemption', 'repeat_purchase'];
const { canonicalReceipt, verifiedActivation } = require('./commerceReceiptBoundary');

function evidenceAtLeast(actual, required) {
  return EVIDENCE_ORDER.indexOf(actual) >= EVIDENCE_ORDER.indexOf(required);
}

function evidenceFromReceipt(receipt = {}) {
  if (receipt.receipt_type === 'redemption' || receipt.status === 'fulfilled') return 'redemption';
  if (receipt.receipt_type === 'purchase') return 'purchase';
  if (receipt.receipt_type === 'reservation') return 'reservation';
  return receipt.receipt_type === 'refund' ? 'purchase' : 'view';
}

function ruleAmount(rule, grossAmount) {
  if (rule.amount != null) return Number(rule.amount);
  if (rule.percentage != null) return Number((Number(grossAmount) * Number(rule.percentage) / 100).toFixed(2));
  return 0;
}

function planAllocations({ receipt, rules = [] }) {
  const evidence = evidenceFromReceipt(receipt);
  const gross = Number(receipt.amount || 0);
  if (receipt.receipt_type === 'refund') return [];

  const allocations = rules
    .filter((rule) => rule.active !== false && rule.funded === true)
    .filter((rule) => evidenceAtLeast(evidence, rule.required_evidence || 'purchase'))
    .map((rule) => ({
      rule_id: rule.id,
      bucket: rule.bucket,
      recipient_user_id: rule.recipient_user_id || null,
      amount: ruleAmount(rule, gross),
      currency: receipt.currency,
      evidence_level: evidence,
      status: 'earned',
    }))
    .filter((allocation) => allocation.amount > 0);

  const allocated = allocations.reduce((sum, allocation) => sum + allocation.amount, 0);
  if (allocated > gross + 0.0001) throw new Error('Configured commercial allocations exceed the transaction amount');
  return allocations;
}

// The existing funded rule is a plan, not an atomically reserved obligation.
// Do not attach raw receipts to an activation manager or mutate allocation,
// payout, or reversal state until scoped reporting and settlement are verified.
async function processCommerceReceipt(input, options = {}) {
  const db = options.db || global.supabase || serviceSupabase;
  if (!db || !input?.id) return { processed: false };
  const receipt=await canonicalReceipt(db,input.id);
  if(!receipt)return {processed:false,reason:'receipt_unverified'};
  if(receipt.receipt_type==='refund'||receipt.status==='refunded'){
    return {processed:false,reason:'refund_reconciliation_held'};
  }
  const verified=await verifiedActivation(db,receipt);
  if(!verified)return {processed:false,reason:'no_verified_activation'};
  return {processed:false,reason:'commercial_allocation_reconciliation_held',...verified};
}
module.exports = { evidenceAtLeast, evidenceFromReceipt, planAllocations, processCommerceReceipt };
