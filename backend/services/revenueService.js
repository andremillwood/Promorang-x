/**
 * PROMOSHARE REVENUE SERVICE
 * Legacy gross allocation is held until cleared net revenue is authoritative.
 */

const { supabase: serviceSupabase } = require('../lib/supabase');
const supabase = serviceSupabase || null;

const { normalizeCreatorTier, getCreatorTier } = require('../constants/pricing');


function normalizeParticipantTier(tier) {
    if (!tier) return null;
    const normalized = normalizeCreatorTier(tier);
    const paid = getCreatorTier(normalized);
    return paid?.price > 0 ? paid.id : null;
}

const revenueService = {
    /**
     * Track a revenue event (purchase, subscription, etc.)
     * @param {number} amount - Total transaction amount (in main currency unit, e.g. USD)
     * @param {string} sourceId - Transaction ID (e.g. Stripe Payment Intent ID)
     * @param {string} sourceType - Type of revenue ('subscription', 'ad_spend', 'purchase')
     */
    async trackRevenue() {
        // A provider receipt, booking or gross transaction amount is not net
        // platform income. Do not create an unfunded PromoShare liability or
        // credit a cycle until cleared fees/costs/refund/tax evidence is bound.
        return null;
    },

    normalizeParticipantTier,

    /**
     * Track a paid participant tier and allocate configured percentages to
     * PromoShare, liquidity reserve, local impact, and platform pools.
     */
    async trackParticipantSubscriptionRevenue({
        userId,
        tierKey,
        amount,
        currency = 'USD',
        provider = 'stripe',
        providerPaymentId = null,
        providerSubscriptionId = null,
        metadata = {}
    }) {
        if (!supabase) return null;
        if (!userId || !amount || amount <= 0) return null;

        const normalizedTier = normalizeParticipantTier(tierKey);
        if (!normalizedTier) return null;

        try {
            const { data, error } = await supabase.rpc('apply_participant_subscription_payment', {
                p_user_id: userId,
                p_tier_key: normalizedTier,
                p_amount: amount,
                p_currency: currency,
                p_provider: provider,
                p_provider_payment_id: providerPaymentId,
                p_provider_subscription_id: providerSubscriptionId,
                p_metadata: metadata
            });

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('[Revenue Service] Error tracking participant subscription allocation:', error);
            return null;
        }
    },

    /**
     * Add amount to cycle jackpot
     */
    async addToJackpot() {
        // Legacy read/modify/write is neither atomic nor evidence-bound.
        return false;
    },

    /**
     * Calculate settlement fee for a redemption
     * @param {number} amount - Redemption amount in USD
     * @returns {number} - Calculated fee
     */
    calculateSettlementFee(amount) {
        // Platform fee of 2.5% on settlements (increased from 1% for optimal revenue capture)
        const FEE_PERCENTAGE = 0.025;
        return Number((amount * FEE_PERCENTAGE).toFixed(2));
    },

    /**
     * Record revenue specifically from a settlement event
     * @param {number} redemptionAmount - Total redemption value
     * @param {string} momentId - The moment being settled
     * @param {string} userId - The user settling
     */
    async recordRevenueFromRedemption() {
        // A calculated fee is not proof that the platform collected it.
        return null;
    },

    /**
     * Track revenue from a Moment (SKU-based)
     */
    async trackMomentRevenue() {
        return { success: false, error: 'Net platform revenue recognition unavailable' };
    },

    /**
     * Get revenue breakdown by SKU type
     */
    async getRevenueBySKU() {
        // The legacy revenue_transactions source is not provisioned in the
        // current deployment. Do not substitute an apparent zero.
        return { success: false, error: 'Verified revenue source unavailable' };
    }

};

module.exports = revenueService;
