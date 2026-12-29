/**
 * FEATURED MARKETPLACE SERVICE
 * 
 * Manages paid featured placements for:
 * - Content pieces (homepage, category pages)
 * - Moments (sponsor promotions)
 * - PromoShare pools (sponsored pools)
 * 
 * Pricing models:
 * - Fixed daily rates
 * - Auction-based bidding
 * - Performance-based (CPC/CPM)
 */

const { supabase: serviceSupabase } = require('../lib/supabase');
const supabase = serviceSupabase || null;

class PlacementUnavailable extends Error {
    constructor(){super('Paid placement unavailable');this.status=503;this.code='FEATURED_PLACEMENT_HELD';}
}
const ownerFields='id,user_id,placement_type,entity_id,entity_type,start_date,end_date,duration_days,status,created_at';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const statuses=new Set(['pending_payment','active','completed','cancelled']);

// Featured placement pricing tiers
const FEATURED_PLACEMENT_PRICING = {
    // Content placements
    homepage_hero: {
        name: 'Homepage Hero Banner',
        description: 'Premium placement at top of homepage',
        pricing_type: 'fixed_daily',
        base_price_per_day: 150, // $150/day
        min_duration_days: 1,
        max_duration_days: 30,
        available_slots: 3,
        priority: 1
    },
    homepage_featured: {
        name: 'Homepage Featured Section',
        description: 'Featured section on homepage below hero',
        pricing_type: 'fixed_daily',
        base_price_per_day: 75, // $75/day
        min_duration_days: 1,
        max_duration_days: 30,
        available_slots: 6,
        priority: 2
    },
    category_featured: {
        name: 'Category Featured',
        description: 'Featured placement within specific category',
        pricing_type: 'fixed_daily',
        base_price_per_day: 50, // $50/day
        min_duration_days: 1,
        max_duration_days: 14,
        available_slots: 4,
        priority: 3
    },
    
    // Moment placements
    moment_featured: {
        name: 'Featured Moment',
        description: 'Prominent placement in Moments discovery',
        pricing_type: 'fixed_daily',
        base_price_per_day: 100, // $100/day
        min_duration_days: 1,
        max_duration_days: 14,
        available_slots: 5,
        priority: 2
    },
    moment_category_boost: {
        name: 'Moment Category Boost',
        description: 'Boost visibility within specific Moment category',
        pricing_type: 'cpc',
        cost_per_click: 0.50, // $0.50 per click
        min_budget: 25,
        max_budget: 500,
        priority: 3
    },
    
    // PromoShare placements
    promoshare_homepage_banner: {
        name: 'PromoShare Homepage Banner',
        description: 'Banner on PromoShare section of homepage',
        pricing_type: 'fixed_daily',
        base_price_per_day: 200, // $200/day
        min_duration_days: 1,
        max_duration_days: 30,
        available_slots: 2,
        priority: 1
    },
    promoshare_sponsored_badge: {
        name: 'PromoShare Sponsored Badge',
        description: 'Premium sponsored badge on pool listing',
        pricing_type: 'one_time',
        base_price: 100, // $100 flat fee
        priority: 2
    },
    promoshare_push_notification: {
        name: 'PromoShare Push Notification',
        description: 'Send push notification to users about pool',
        pricing_type: 'per_send',
        base_price_per_send: 200, // $200 per notification
        min_sends: 1,
        max_sends: 5,
        priority: 1
    }
};

// Volume discounts for bulk purchases
const VOLUME_DISCOUNTS = {
    7: 0.10,   // 10% off for 7+ days
    14: 0.15,  // 15% off for 14+ days
    30: 0.25   // 25% off for 30 days
};

const featuredMarketplaceService = {
    /**
     * Get all available placement types with pricing
     */
    getPlacementTypes() {
        return Object.entries(FEATURED_PLACEMENT_PRICING).map(([key, config]) => ({
            placement_type: key,
            ...config
        }));
    },

    /**
     * Get pricing for a specific placement type
     */
    getPlacementPricing(placementType, options = {}) {
        const config = FEATURED_PLACEMENT_PRICING[placementType];
        if (!config) {
            throw new Error(`Invalid placement type: ${placementType}`);
        }

        const { duration_days = 1, budget = null } = options;
        
        let pricing = {
            placement_type: placementType,
            name: config.name,
            pricing_type: config.pricing_type,
            base_price: 0,
            discount_applied: 0,
            final_price: 0,
            duration_days: config.pricing_type === 'fixed_daily' ? duration_days : null
        };

        // Calculate base price
        switch (config.pricing_type) {
            case 'fixed_daily':
                pricing.base_price = config.base_price_per_day * duration_days;
                
                // Apply volume discount
                for (const [days, discount] of Object.entries(VOLUME_DISCOUNTS).sort((a, b) => b[0] - a[0])) {
                    if (duration_days >= parseInt(days)) {
                        pricing.discount_applied = discount;
                        break;
                    }
                }
                break;
                
            case 'cpc':
                pricing.base_price = budget || config.min_budget;
                pricing.estimated_clicks = Math.floor(pricing.base_price / config.cost_per_click);
                break;
                
            case 'one_time':
                pricing.base_price = config.base_price;
                break;
                
            case 'per_send':
                pricing.base_price = config.base_price_per_send * (options.send_count || 1);
                break;
        }

        // Apply discount
        if (pricing.discount_applied > 0) {
            pricing.discount_amount = pricing.base_price * pricing.discount_applied;
            pricing.final_price = pricing.base_price - pricing.discount_amount;
        } else {
            pricing.final_price = pricing.base_price;
        }

        // Platform fee (15% on featured placements)
        pricing.platform_fee = Number((pricing.final_price * 0.15).toFixed(2));
        pricing.merchant_revenue = pricing.final_price - pricing.platform_fee;

        return pricing;
    },

    /**
     * Create a featured placement booking
     */
    async createBooking() { throw new PlacementUnavailable(); },
    async checkAvailability() { throw new PlacementUnavailable(); },
    async getActivePlacements() { throw new PlacementUnavailable(); },
    async recordImpression() { throw new PlacementUnavailable(); },
    async recordClick() { throw new PlacementUnavailable(); },
    async getRevenueStats() { throw new PlacementUnavailable(); },
    async activateBooking() { throw new PlacementUnavailable(); },
    async createCheckoutSession() { throw new PlacementUnavailable(); },
    async handlePaymentSuccess() { throw new PlacementUnavailable(); },

    // Historical owner records are readable, not proof of settled payment.
    async getUserBookings(userId, status = null) {
        if(!supabase||!uuid(userId))throw new PlacementUnavailable();
        if(status&&!statuses.has(status))throw Object.assign(new Error('Invalid status'),{status:400});
        let q=supabase.from('featured_placements').select(ownerFields).eq('user_id',userId)
            .order('created_at',{ascending:false}).limit(100);
        if(status)q=q.eq('status',status);
        const {data,error}=await q;
        if(error||!Array.isArray(data))throw new PlacementUnavailable();
        return data.filter(row=>row.user_id===userId).map(row=>Object.fromEntries(
            ownerFields.split(',').filter(field=>Object.hasOwn(row,field)&&field!=='user_id').map(field=>[field,row[field]])
        ));
    },

    async getPaymentStatus(userId,bookingId) {
        if(!supabase||!uuid(userId))throw new PlacementUnavailable();
        if(!uuid(bookingId))return null;
        const {data,error}=await supabase.from('featured_placements').select('id,user_id,status')
            .eq('id',bookingId).eq('user_id',userId).maybeSingle();
        if(error)throw new PlacementUnavailable();
        if(!data||data.id!==bookingId||data.user_id!==userId)return null;
        return {success:true,status:data.status,isPaid:null,paymentVerification:'unavailable'};
    }
};

module.exports = featuredMarketplaceService;
