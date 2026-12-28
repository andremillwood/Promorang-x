/**
 * Canonical merchant settlement is on an explicit reconciliation hold.
 * A paid order or fulfilled receipt is not proof of a safe available payout.
 * Resume only after durable dispatch claims, provider-bound terminal events,
 * cumulative refund deltas and retry reconciliation have been verified.
 */
const SETTLEMENT_HOLD = 'COMMERCE_SETTLEMENT_RECONCILIATION_REQUIRED';
const REFUND_HOLD = 'COMMERCE_REFUND_RECONCILIATION_REQUIRED';

function heldRefundError() {
    const error = new Error('Commerce refunds require reconciliation. No new refund has been initiated.');
    error.code = REFUND_HOLD;
    return error;
}

async function releaseOrderSettlement(_orderId) {
    // Fulfillment remains separately recorded; never move a ledger row to pending.
    return { success: false, status: 'held', code: SETTLEMENT_HOLD };
}

async function processDueSettlements(_limit = 25) {
    // Explicit job result rather than pretending an empty queue or contacting Stripe.
    return { success: false, status: 'held', code: SETTLEMENT_HOLD, processed: 0, paid: 0 };
}

async function reverseOrderSettlement(_orderId, _amount = null) {
    // A cumulative charge refund is not an incremental merchant reversal amount.
    throw heldRefundError();
}

module.exports = { SETTLEMENT_HOLD, REFUND_HOLD, heldRefundError, releaseOrderSettlement, processDueSettlements, reverseOrderSettlement };
