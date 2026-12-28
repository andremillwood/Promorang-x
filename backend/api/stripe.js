const express = require('express');
const router = express.Router();
const stripeService = require('../services/stripeService');
const { requireAuth } = require('../middleware/auth');

/**
 * Stripe API Routes
 * Handles payment intents, Stripe Connect onboarding, and webhooks
 */

// ============================================
// PAYMENT INTENT ROUTES
// ============================================

/**
 * POST /api/stripe/payment-intent
 * Create a payment intent for marketplace purchase
 */
// No canonical consumer uses this arbitrary-amount/metadata endpoint. It
// may not create a provider intent without a server-owned checkout contract.
router.post('/payment-intent', requireAuth, async (_req, res) =>
    res.status(503).json({
        code: 'UNBOUND_PAYMENT_INTENT_HELD',
        error: 'This payment option is temporarily unavailable.',
    })
);

/**
 * POST /api/stripe/commerce/payment-intent
 * Create a payment intent for a merchant product. Fulfillment happens only via Stripe webhook.
 */
router.post('/commerce/payment-intent', requireAuth, async (req, res) => {
    try {
        const { product_id, quantity = 1, items, currency = 'USD' } = req.body || {};
        if (!product_id && (!Array.isArray(items) || !items.length)) {
            return res.status(422).json({ error: 'product_id or items is required' });
        }

        const marketplaceService = require('../services/marketplaceService');
        const intent = await marketplaceService.createStripeCommerceIntent({
            userId: req.user.id,
            productId: product_id,
            quantity,
            items,
            currency,
        });

        res.json(intent);
    } catch (error) {
        console.error('Error creating commerce payment intent:', error);
        res.status(400).json({ error: error.message });
    }
});

router.post('/commerce/checkout', requireAuth, async (req, res) => {
    try {
        const { product_id, quantity = 1, items, success_url, cancel_url, issuance_id, referral_code } = req.body || {};
        if (!product_id && (!Array.isArray(items) || !items.length)) {
            return res.status(422).json({ error: 'product_id or items is required' });
        }
        const marketplaceService = require('../services/marketplaceService');
        const checkout = await marketplaceService.createStripeCommerceCheckout({
            userId: req.user.id,
            productId: product_id,
            quantity,
            items,
            issuanceId: issuance_id || null,
            referralCode: referral_code || null,
            successUrl: success_url,
            cancelUrl: cancel_url,
        });
        res.json(checkout);
    } catch (error) {
        console.error('Error creating merchant direct checkout:', error);
        res.status(400).json({ error: error.message });
    }
});

/**
 * GET /api/stripe/payment-intent/:id
 * Get payment intent details
 */
router.get('/payment-intent/:id', requireAuth, async (req, res) => {
    // An intent ID is not an authorization credential. Read only the caller's
    // recorded status; never return a raw provider object or client secret.
    try {
        const { getAuthenticatedSupabaseClient } = require('../lib/publicSupabase');
        const db = getAuthenticatedSupabaseClient(req.headers.authorization);
        if (!db || !req.user?.id) return res.status(503).json({ code: 'INTENT_READ_UNAVAILABLE', error: 'Payment status is temporarily unavailable.' });
        const { data, error } = await db.from('stripe_payment_intents')
            .select('stripe_payment_intent_id,amount,currency,status,updated_at')
            .eq('stripe_payment_intent_id', req.params.id)
            .eq('user_id', req.user.id)
            .maybeSingle();
        if (error || data === undefined) return res.status(503).json({ code: 'INTENT_READ_UNAVAILABLE', error: 'Payment status is temporarily unavailable.' });
        if (!data) return res.status(404).json({error: 'Payment not found'});
        return res.json({
            id: data.stripe_payment_intent_id,
            recorded_amount: data.amount,
            currency: data.currency,
            recorded_status: data.status,
            updated_at: data.updated_at,
            source: 'recorded',
        });
    } catch {
        return res.status(503).json({ code: 'INTENT_READ_UNAVAILABLE', error: 'Payment status is temporarily unavailable.' });
    }
});

/**
 * GET /api/stripe/config
 * Get Stripe publishable key for frontend
 */
router.get('/config', (req, res) => {
    const publishableKey = stripeService.getPublishableKey();

    if (!publishableKey) {
        return res.status(503).json({
            error: 'Stripe is not configured',
            configured: false,
        });
    }

    res.json({
        publishableKey,
        configured: true,
    });
});

// ============================================
// STRIPE CONNECT ROUTES (Host Payouts)
// ============================================

/**
 * POST /api/stripe/connect/account
 * Create a Stripe Connect account for host payouts
 */
router.post('/connect/account', requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        const email = req.user.email;

        if (!stripeService.isStripeConfigured()) {
            return res.status(503).json({
                error: 'Stripe Connect is not configured.'
            });
        }

        const account = await stripeService.createConnectAccount(userId, email);
        res.json(account);
    } catch (error) {
        console.error('Error creating Connect account:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/stripe/connect/account-link
 * Create an account link for Stripe Connect onboarding
 */
router.post('/connect/account-link', requireAuth, async (req, res) => {
    try {
        const { accountId } = req.body;
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        if (!accountId) {
            return res.status(400).json({ error: 'Account ID is required' });
        }

        if (!stripeService.isStripeConfigured()) {
            return res.status(503).json({
                error: 'Stripe Connect is not configured.'
            });
        }

        const returnUrl = `${frontendUrl}/dashboard/settings?stripe_onboarding=success`;
        const refreshUrl = `${frontendUrl}/dashboard/settings?stripe_onboarding=refresh`;

        const accountLink = await stripeService.createAccountLink(
            accountId,
            returnUrl,
            refreshUrl
        );

        res.json(accountLink);
    } catch (error) {
        console.error('Error creating account link:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/stripe/connect/account/:accountId
 * Get Stripe Connect account details
 */
router.get('/connect/account/:accountId', requireAuth, async (req, res) => {
    try {
        const { accountId } = req.params;

        if (!stripeService.isStripeConfigured()) {
            return res.status(503).json({
                error: 'Stripe Connect is not configured.'
            });
        }

        const account = await stripeService.getConnectAccount(accountId);
        res.json(account);
    } catch (error) {
        console.error('Error retrieving Connect account:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// WEBHOOK ROUTE
// ============================================

/**
 * POST /api/stripe/webhook
 * Handle Stripe webhook events
 * NOTE: This route should NOT use authenticateUser middleware
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const signature = req.headers['stripe-signature'];

    if (!signature) {
        return res.status(400).json({ error: 'Missing Stripe signature' });
    }

    let event;
    try {
        // The app-level JSON parser preserves the original bytes in rawBody.
        event = stripeService.verifyWebhookSignature(req.rawBody ?? req.body, signature);
    } catch (error) {
        return res.status(400).json({ error: error.message });
    }

    try {
        await require('../services/commerceTerminalBoundary').assertTerminalDispatchSafe(event, require('../lib/supabase').supabase);
        require('../services/namedPaymentHold').assertNamedPaymentReconciled(event);
        if (await require('../services/commercialJm').live().event(event)) return res.json({received:true});
    if (await require('../services/ticketBilling').live().event(event)) return res.json({received:true});
    await stripeService.logWebhookEvent(event);
        await stripeService.processWebhookEvent(event);
        res.json({ received: true });
    } catch (error) {
        console.error('Webhook processing failed:', error);
        // Keep delivery retryable until processing completes.
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});

router.get('/ticket-billing', async (_req,res)=>{
    try {
        const {live,rates}=require('../services/ticketBilling');
        const ready=await live().status();
        res.set('Cache-Control','public, s-maxage=120');
        res.json({currency:'JMD',platformBps:rates.fee,promoterBps:rates.commission,packJmd:rates.pack/100,...ready});
    } catch {
        res.status(503).json({error:'Stripe status unavailable'});
    }
});
router.post('/ticket-billing', requireAuth, async (req,res)=>{
    res.set('Cache-Control','no-store');
    try {
        const result=await require('../services/ticketBilling').live().action(req.user.id,req.body);
        res.json(result);
    } catch(e) {
        console.warn('Ticket billing',e.code || e.type || 'unavailable');
        res.status(409).json({error:e.message==='Recipient not ready'||e.message==='Organizer onboarding required'
          ? 'Payout setup is incomplete. Contact the organizer before paying.'
          : 'Billing unavailable. Check account eligibility and refresh before retrying.'});
    }
});
router.post('/commercial-jm', requireAuth, async (req,res)=>{
    res.set('Cache-Control','no-store');
    try {
        res.json(await require('../services/commercialJm').live().action(req.user.id,req.body));
    } catch(e) {
        const forbidden = ['Forbidden','Owner required'].includes(e.message);
        res.status(forbidden ? 403 : 409).json({error:forbidden ? 'access' : 'unconfirmed'});
    }
});
module.exports = router;

