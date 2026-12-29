const express = require('express');
const router = express.Router();
const { supabase: supabaseAdmin } = require('../lib/supabase'); // Service-role client for feed assembly
const { requireAuth } = require('../middleware/auth');
const { listPublicMoments } = require('../services/publicMomentRead');
const { buildMomentFeed } = require('../services/momentFeedService');

// Demo feed content for unauthenticated users or when database is unavailable
const DEMO_FEED = [
    {
        id: 'demo-event-1',
        type: 'event',
        title: '🎉 Welcome to Promorang!',
        description: 'Join thousands of creators monetizing their content. This is your first step to earning rewards.',
        image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Virtual Event',
        attendees: 1247,
        score: 100
    },
    {
        id: 'demo-drop-1',
        type: 'drop',
        title: 'Share Your First Post',
        description: 'Complete this drop to earn 50 gems. Simply share any content and submit proof.',
        gem_reward_base: 50,
        key_cost: 1,
        category: 'Getting Started',
        difficulty: 'easy',
        current_participants: 89,
        max_participants: 500,
        score: 95
    },
    {
        id: 'demo-prediction-1',
        type: 'prediction',
        creator_name: 'TrendSpotter',
        platform: 'instagram',
        content_title: 'Viral Dance Challenge',
        forecast_type: 'views',
        target_value: 100000,
        current_value: 67500,
        odds: 1.8,
        pool_size: 350.00,
        expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        score: 90
    },
    {
        id: 'demo-content-1',
        type: 'content',
        title: 'How Creators Earn on Promorang',
        description: 'Learn the basics of the Promorang economy and start earning today.',
        media_url: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=800&q=80',
        posted_at: new Date().toISOString(),
        score: 85
    }
];

// ============================================
// PUBLIC DEMO FEED (no auth required)
// ============================================
router.get('/demo', async (req, res) => {
    res.json({
        status: 'success',
        data: {
            feed: DEMO_FEED,
            meta: {
                user_interests: [],
                is_demo: true
            }
        }
    });
});
// HELPER: SCORING + FEED NORMALIZATION
// ============================================
const PROFILE_WEIGHTS = {
    participant: {
        recency: 1.0,
        intent: 1.4,
        relevance: 1.2,
        proximity: 1.2,
        urgency: 1.1,
        social: 0.9,
        value: 0.8,
        quality: 0.7,
        behavior: 1.25,
    },
    creator: {
        recency: 0.7,
        intent: 1.3,
        relevance: 1.3,
        proximity: 0.8,
        urgency: 0.9,
        social: 0.8,
        value: 1.2,
        quality: 1.0,
        behavior: 1.35,
    },
};

const INTENT_MULTIPLIERS = {
    default: {
        recency: 1,
        intent: 1,
        relevance: 1,
        proximity: 1,
        urgency: 1,
        social: 1,
        value: 1,
        quality: 1,
        behavior: 1,
    },
    nearby: {
        recency: 1,
        intent: 1.1,
        relevance: 1,
        proximity: 1.5,
        urgency: 1.2,
        social: 1,
        value: 1,
        quality: 1,
        behavior: 1,
    },
    tonight: {
        recency: 1.1,
        intent: 1.2,
        relevance: 1,
        proximity: 1.1,
        urgency: 1.6,
        social: 1,
        value: 1,
        quality: 1,
        behavior: 1,
    },
    earn: {
        recency: 1,
        intent: 1.2,
        relevance: 1,
        proximity: 1,
        urgency: 1.2,
        social: 1,
        value: 1.7,
        quality: 1.1,
        behavior: 1.15,
    },
};

const isValidDate = (value) => value instanceof Date && !Number.isNaN(value.getTime());

const getItemDate = (item) => {
    const dateValue = item.posted_at || item.created_at || item.start_date || item.starts_at || item.assigned_at || item.date || item.expires_at;
    const date = dateValue ? new Date(dateValue) : null;
    return isValidDate(date) ? date : null;
};

const getDaysOld = (itemDate) => {
    if (!itemDate) return 0;
    return (Date.now() - itemDate.getTime()) / (1000 * 60 * 60 * 24);
};

const scoreRecency = (item) => {
    const itemDate = getItemDate(item);
    if (!itemDate) return 0;
    return Math.max(0, 25 - (getDaysOld(itemDate) * 1.25));
};

const scoreInterestMatch = (item, userPrefs) => {
    if (!userPrefs?.interests || !Array.isArray(item.tags)) return 0;
    const matches = userPrefs.interests.filter((interest) => item.tags.includes(interest));
    return Math.min(matches.length * 8, 24);
};

const normalizedPlace = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const isSavedArea = (item, prefs) => {
    const city = normalizedPlace(prefs?.location_data?.city);
    const country = normalizedPlace(prefs?.location_data?.country);
    return Boolean(city && country && city === normalizedPlace(item.city || item.location_city)
        && country === normalizedPlace(item.country));
};
const scoreGeography = (item, prefs) => isSavedArea(item, prefs) ? 22 : 0;

// Evening means a start at or after 18:00 on the event's recorded local date.
// Missing/invalid timezone, an already-ended event or a different date do not qualify.
function isTonight(item, now = Date.now()) {
    if (item.type !== 'event' || typeof item.timezone !== 'string' || !item.timezone.includes('/')) return false;
    const start = Date.parse(item.starts_at);
    const end = Date.parse(item.ends_at);
    if (!Number.isFinite(start) || (start < now && (!Number.isFinite(end) || end <= now || item.end_time_inferred))) return false;
    try {
        const fmt = new Intl.DateTimeFormat('en-CA', {timeZone:item.timezone, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
        const parts = d => Object.fromEntries(fmt.formatToParts(new Date(d)).map(x=>[x.type,x.value]));
        const a=parts(start), b=parts(now);
        return a.year===b.year && a.month===b.month && a.day===b.day && Number(a.hour)>=18;
    } catch { return false; }
}

const scoreDemographics = (item, userContext = {}) => {
    let score = 0;
    const demographics = userContext?.demographics;
    if (!demographics) return score;

    if (item.target_age_min && userContext.age) {
        score += userContext.age >= item.target_age_min ? 6 : -8;
    }
    if (item.target_age_max && userContext.age) {
        score += userContext.age <= item.target_age_max ? 6 : -8;
    }

    if (item.target_gender && demographics.gender && item.target_gender === demographics.gender) {
        score += 4;
    }

    if (item.family_friendly && demographics.has_children) score += 6;
    if (item.parenting_focused && demographics.has_children) score += 8;
    if (item.child_age_range && demographics.children_ages) {
        const [min, max] = String(item.child_age_range).split('-').map(Number);
        const hasMatchingChild = demographics.children_ages.some((age) => age >= min && age <= max);
        if (hasMatchingChild) score += 8;
    }

    if (item.couples_focused && ['married', 'partnership', 'dating', 'engaged'].includes(demographics.marital_status)) {
        score += 6;
    }
    if (item.singles_focused && demographics.marital_status === 'single') {
        score += 5;
    }

    if (item.fitness_level && demographics.fitness_level === item.fitness_level) {
        score += 5;
    }

    if (Array.isArray(item.dietary_preferences) && Array.isArray(demographics.dietary_preferences)) {
        const dietMatches = item.dietary_preferences.filter((preference) => demographics.dietary_preferences.includes(preference));
        score += Math.min(dietMatches.length * 3, 6);
    }

    if (item.pet_friendly && demographics.has_pets) score += 4;
    if (Array.isArray(item.pet_types) && Array.isArray(demographics.pet_types)) {
        const petMatches = item.pet_types.filter((petType) => demographics.pet_types.includes(petType));
        if (petMatches.length > 0) score += 5;
    }

    return score;
};

const scoreLifeEvents = (item, userContext = {}) => {
    let score = 0;
    const upcomingEvents = userContext?.upcoming_personal_events || [];

    for (const event of upcomingEvents) {
        if (event.type === 'my_birthday' && item.birthday_relevant) score += 8;
        if (event.type === 'partner_birthday' && item.gift_ideas) score += 7;
        if (event.type === 'anniversary' && (item.couples_focused || item.romantic)) score += 7;
        if (event.type === 'child_birthday' && item.family_friendly) score += 6;
    }

    return score;
};

const scoreGlobalContext = (item, userContext = {}) => {
    let score = 0;
    const globalContext = userContext?.global_context;
    if (!globalContext) return score;

    if (item.seasonal_tag === globalContext.current_season) score += 4;
    if (item.outdoor_activity && globalContext.outdoor_boost) score += 6;
    if (item.indoor_activity && globalContext.indoor_boost) score += 5;

    if (globalContext.next_holiday && item.holiday_tag === globalContext.next_holiday.name) {
        if (globalContext.days_until_holiday <= 14) score += 5;
        if (globalContext.days_until_holiday <= 7) score += 6;
    }

    for (const sportEvent of globalContext.active_sports_events || []) {
        if (item.tags?.includes(sportEvent.sport_type) || item.sports_related) score += 4;
    }

    for (const musicEvent of globalContext.active_music_events || []) {
        if (item.genres?.some((genre) => musicEvent.genres?.includes(genre)) || item.music_related) score += 3;
    }

    return score;
};

const scoreWeather = (item, userContext = {}) => {
    let score = 0;
    const weatherContext = userContext?.weather;
    if (!weatherContext) return score;

    if (['rainy', 'stormy', 'snowy'].includes(weatherContext.condition) && item.indoor_activity) score += 5;
    if (['sunny', 'clear', 'perfect'].includes(weatherContext.condition) && item.outdoor_activity) score += 6;
    if (weatherContext.temperature > 80 && item.summer_activity) score += 3;
    if (weatherContext.temperature < 40 && item.winter_activity) score += 3;

    return score;
};

const scoreAffinity = (item, interactions = []) => {
    if (!item.creator_id || interactions.length === 0) return 0;
    const creatorInteractions = interactions.filter((interaction) => interaction.meta_data?.creator_id === item.creator_id);
    return Math.min(creatorInteractions.length * 3, 12);
};

const INTERACTION_SIGNAL = {
    view: 0.35,
    impression: 0.35,
    click: 3,
    like: 5,
    share: 7,
    rsvp: 9,
    save: 10,
    purchase: 14,
    dismiss: -18,
};

const normalizeInteractionItemType = (item = {}) => {
    const type = item.type || item.object_type;
    if (type === 'event' || type === 'moment') return 'event';
    if (type === 'offer' || type === 'coupon') return 'campaign';
    if (type === 'piece' || type === 'movement') return 'content';
    if (type === 'drop') return 'drop';
    return type || 'content';
};

const scoreBehavior = (item, interactions = []) => {
    if (!interactions.length) return { score: 0, reason: null };

    const itemType = normalizeInteractionItemType(item);
    const itemId = String(item.entity_id || item.id || '');
    let score = 0;
    let strongestPositive = null;
    let strongestPositiveValue = 0;
    let directViews = 0;

    for (const interaction of interactions) {
        const ageDays = Math.max(0, (Date.now() - new Date(interaction.created_at || Date.now()).getTime()) / 86400000);
        const decay = Math.max(0.2, 1 - (ageDays / 45));
        const signal = INTERACTION_SIGNAL[interaction.interaction_type] ?? Number(interaction.weight || 0);
        const sameType = interaction.item_type === itemType;
        const sameItem = sameType && String(interaction.item_id) === itemId;

        if (sameType) score += signal * decay * 0.35;
        if (sameItem) {
            score += signal * decay * 0.85;
            if (['view', 'impression'].includes(interaction.interaction_type)) directViews += 1;
        }

        if (sameType && signal > strongestPositiveValue) {
            strongestPositiveValue = signal;
            strongestPositive = interaction.interaction_type;
        }
    }

    if (directViews > 2) score -= Math.min((directViews - 2) * 2.5, 10);

    let reason = null;
    if (strongestPositive === 'purchase') reason = 'Based on what you buy';
    else if (strongestPositive === 'save') reason = 'Based on what you save';
    else if (['share', 'like', 'rsvp'].includes(strongestPositive)) reason = 'Inspired by your activity';
    else if (strongestPositive === 'click') reason = 'More like what you explore';

    return { score: Number(Math.max(-40, Math.min(score, 28)).toFixed(2)), reason };
};

const scoreNicheAlignment = (item, userContext = {}) => {
    const demographics = userContext?.demographics;
    if (!Array.isArray(demographics?.content_niches) || !Array.isArray(item.target_content_niches)) return 0;
    const nicheMatches = demographics.content_niches.filter((niche) => item.target_content_niches.includes(niche));
    return Math.min(nicheMatches.length * 4, 12);
};

const scoreIntentMatch = (item, intent) => {
    if (!intent) return 0;

    if (intent === 'nearby' && (item.location_city || item.location || item.country)) {
        return 12;
    }

    if (intent === 'tonight' && (item.start_date || item.starts_at || item.date)) {
        const itemDate = getItemDate(item);
        if (!itemDate) return 6;

        const hoursUntil = (itemDate.getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursUntil >= -6 && hoursUntil <= 12) return 18;
        if (hoursUntil <= 24) return 12;
        return 6;
    }

    if (intent === 'earn' && (item.gem_reward_base || item.value || item.reward_type || item.type === 'coupon')) {
        return 15;
    }

    return 0;
};

const scoreUrgency = (item) => {
    let score = 0;
    const itemDate = getItemDate(item);
    if (itemDate) {
        const hoursUntil = (itemDate.getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursUntil >= -4 && hoursUntil <= 8) score += 12;
        else if (hoursUntil <= 24) score += 8;
        else if (hoursUntil <= 72) score += 4;
    }

    if (item.expires_at) score += 4;
    if (item.status === 'active') score += 2;

    return score;
};

const scoreValue = (item) => {
    let score = 0;
    const rewardValue = Number(item.value || item.gem_reward_base || 0);
    if (rewardValue > 0) {
        score += Math.min(rewardValue / 10, 12);
    }

    if (item.type === 'coupon' || item.reward_type) score += 4;
    if (item.key_cost === 0) score += 2;

    return score;
};

const scoreQuality = (item) => {
    let score = 0;
    if (item.type === 'event' && item.status === 'published') score += 5;
    if (item.type === 'drop' && item.status === 'active') score += 5;
    if (item.type === 'coupon') score += 6;
    if (item.attendees || item.current_participants || item.participant_count) {
        score += Math.min(Number(item.attendees || item.current_participants || item.participant_count) / 20, 4);
    }
    if (item.quality_boost) score += item.quality_boost;

    return score;
};

const calculateScoreBreakdown = (item, userPrefs, userContext = {}, interactions = [], intent = null) => ({
    recency: scoreRecency(item),
    intent: scoreIntentMatch(item, intent),
    relevance: scoreInterestMatch(item, userPrefs)
        + scoreDemographics(item, userContext)
        + scoreLifeEvents(item, userContext)
        + scoreGlobalContext(item, userContext)
        + scoreWeather(item, userContext)
        + scoreNicheAlignment(item, userContext),
    proximity: scoreGeography(item, userPrefs),
    urgency: scoreUrgency(item),
    social: scoreAffinity(item, interactions),
    value: scoreValue(item),
    quality: scoreQuality(item),
    behavior: scoreBehavior(item, interactions).score,
    diversity_adjustment: 0,
});

const applyProfileWeights = (scoreBreakdown, profile = 'participant', intent = null) => {
    const profileWeights = PROFILE_WEIGHTS[profile] || PROFILE_WEIGHTS.participant;
    const intentWeights = INTENT_MULTIPLIERS[intent] || INTENT_MULTIPLIERS.default;

    const weightedScore = (
        (scoreBreakdown.recency * profileWeights.recency * intentWeights.recency) +
        (scoreBreakdown.intent * profileWeights.intent * intentWeights.intent) +
        (scoreBreakdown.relevance * profileWeights.relevance * intentWeights.relevance) +
        (scoreBreakdown.proximity * profileWeights.proximity * intentWeights.proximity) +
        (scoreBreakdown.urgency * profileWeights.urgency * intentWeights.urgency) +
        (scoreBreakdown.social * profileWeights.social * intentWeights.social) +
        (scoreBreakdown.value * profileWeights.value * intentWeights.value) +
        (scoreBreakdown.quality * profileWeights.quality * intentWeights.quality) +
        (scoreBreakdown.behavior * profileWeights.behavior * intentWeights.behavior) +
        scoreBreakdown.diversity_adjustment
    );

    return Number(weightedScore.toFixed(2));
};

const normalizeObjectType = (item) => {
    if (item.object_type) return item.object_type;
    if (item.type === 'event') return 'moment';
    if (item.type === 'drop') return 'drop';
    if (item.type === 'coupon') return 'offer';
    if (['content', 'product', 'offer', 'piece', 'promoshare_draw', 'promoshare_receipt'].includes(item.type)) return item.type;
    return 'content';
};

const buildReasonLabels = (item, intent, scoreBreakdown = null) => {
    const labels = [];

    if (item.is_sponsored) labels.push('Sponsored');
    if (item.in_saved_area === true) labels.push('In saved area');
    // A ranking score is not evidence that an event happens tonight in the user's timezone.
    // Never turn an unverified reward hint or score into a payment promise.
    if ((scoreBreakdown?.relevance || 0) >= 18) labels.push('Matches your interests');
    if ((scoreBreakdown?.behavior || 0) >= 4 && item.behavior_reason) labels.push(item.behavior_reason);
    if (item.type === 'coupon') labels.push('Brand-funded');
    if (item.type === 'drop') labels.push('Release');
    if ((item.score || 0) >= 70) labels.push('High match');

    return Array.from(new Set(labels)).slice(0, 3);
};

const buildPrimaryAction = (item, objectType) => {
    if (objectType === 'moment') {
        return {
            label: 'View Moment',
            action: 'view',
            href: `/moments/${encodeURIComponent(item.id)}`,
        };
    }

    if (objectType === 'drop') {
        return {
            label: 'Open Release',
            action: 'open_release',
            href: `/content-drops/${item.entity_id || item.id}`,
        };
    }

    if (objectType === 'offer') {
        return {
            label: 'See offer',
            action: 'view',
            href: `/offers/${item.entity_id || item.id}`,
        };
    }

    if (objectType === 'product') return { label: 'Shop', action: 'view', href: `/shop/${encodeURIComponent(item.entity_id || item.id)}` };
    if (objectType === 'content') return { label: 'Open', action: 'view', href: `/discover/content?content=${encodeURIComponent(item.id)}` };
    if (objectType === 'piece') return { label: 'View Piece', action: 'view', href: `/pieces/${item.piece_type || 'content'}/${item.entity_id || item.id}` };
    if (objectType === 'promoshare_draw' || objectType === 'promoshare_receipt') {
        return { label: 'Open PromoShare', action: 'view', href: '/promoshare' };
    }

    return {
        label: 'Open',
        action: 'view',
        href: '/discover',
    };
};

const serializeFeedItem = (item, intent) => {
    const objectType = normalizeObjectType(item);

    return {
        ...item,
        object_type: objectType,
        entity_id: item.entity_id || item.id,
        title: item.title || item.content_title || 'Recommended for you',
        subtitle: item.creator_name || item.sponsor_name || item.platform || null,
        image_url: item.image_url || item.thumbnail_url || item.media_url || null,
        reason_labels: buildReasonLabels(item, intent, item.score_breakdown),
        primary_cta: buildPrimaryAction(item, objectType),
        context: {
            starts_at: objectType === 'moment' ? item.starts_at : null,
            location_name: item.location || item.location_name || item.location_city || null,
            city: item.location_city || item.city || null,
            reward_value: null,
            reward_label: null,
            participants_count: null,
            host_name: item.host_name || null,
            venue_name: item.venue_name || null,
            brand_name: item.sponsor_name || null,
            merchant_name: item.merchant_name || null,
            moment_id: item.linked_moment_id || item.moment_id || null,
            content_id: item.content_id || null,
            venue_id: item.venue_id || null,
            merchant_id: item.merchant_user_id || item.merchant_id || null,
            sponsored: item.type === 'coupon' || !!item.is_sponsored,
            expires_soon: false,
            available_here_now: !!item.available_here_now || !!item.moment_exclusive,
        },
        piece: item.type === 'piece' ? {
            piece_type: item.piece_type || 'content',
            asset_id: String(item.entity_id || item.content_id || item.id),
            current_price: item.current_price == null ? undefined : Number(item.current_price),
            change_24h: item.change_24h == null ? undefined : Number(item.change_24h),
            volume_24h: item.volume_24h == null ? undefined : Number(item.volume_24h),
            can_buy: item.available_pieces == null ? undefined : Number(item.available_pieces) > 0,
        } : undefined,
        promoshare: item.type === 'promoshare_draw' || item.type === 'promoshare_receipt' ? item.promoshare : undefined,
    };
};

const feedOwnerIds = (item) => [
    item.creator_id,
    item.owner_user_id,
    item.user_id,
    item.host_id,
    item.organizer_id,
    item.merchant_user_id,
    item.relayer_user_id,
    item.content_items?.creator_id,
].filter(Boolean);

const isUuid = (value) => typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const resolveRankingProfile = (user) => {
    const rawRole = (user?.user_type || user?.role || '').toLowerCase();
    if (rawRole === 'creator') return 'creator';
    return 'participant';
};

const diversifyFeedItems = (items) => {
    const hostCounts = new Map();
    const typeCounts = new Map();
    let sponsoredCount = 0;

    const remaining = [...items];
    const ordered = [];

    while (remaining.length > 0) {
        let bestIndex = 0;
        let bestScore = -Infinity;

        for (let index = 0; index < remaining.length; index += 1) {
            const item = remaining[index];
            const hostKey = item.host_id || item.creator_id || item.sponsor_name || 'none';
            const typeKey = item.type || 'unknown';
            const hostPenalty = (hostCounts.get(hostKey) || 0) * 6;
            const typePenalty = (typeCounts.get(typeKey) || 0) * 3;
            const sponsoredPenalty = item.is_sponsored ? sponsoredCount * 7 : 0;
            const diversityAdjustment = -(hostPenalty + typePenalty + sponsoredPenalty);
            const adjustedScore = (item.score || 0) + diversityAdjustment;

            if (adjustedScore > bestScore) {
                bestScore = adjustedScore;
                bestIndex = index;
            }
        }

        const [selectedItem] = remaining.splice(bestIndex, 1);
        const hostKey = selectedItem.host_id || selectedItem.creator_id || selectedItem.sponsor_name || 'none';
        const typeKey = selectedItem.type || 'unknown';
        const hostPenalty = (hostCounts.get(hostKey) || 0) * 6;
        const typePenalty = (typeCounts.get(typeKey) || 0) * 3;
        const sponsoredPenalty = selectedItem.is_sponsored ? sponsoredCount * 7 : 0;
        const diversityAdjustment = -(hostPenalty + typePenalty + sponsoredPenalty);

        selectedItem.score_breakdown = {
            ...(selectedItem.score_breakdown || {}),
            diversity_adjustment: diversityAdjustment,
        };
        selectedItem.score = Number(((selectedItem.base_score || selectedItem.score || 0) + diversityAdjustment).toFixed(2));

        hostCounts.set(hostKey, (hostCounts.get(hostKey) || 0) + 1);
        typeCounts.set(typeKey, (typeCounts.get(typeKey) || 0) + 1);
        if (selectedItem.is_sponsored) sponsoredCount += 1;
        ordered.push(selectedItem);
    }

    return ordered;
};

// Use only the current member's explicit preferences while legacy contextual
// sources are reconciled. No demographic, calendar or cross-account profile reads.
const buildUserContext = async (userId) => {
    const userContext = { demographics: null, age: null, upcoming_personal_events: [], global_context: null, weather: null };
    const userPrefs = { interests: [], location_data: {} };
    if (!userId) return { userPrefs, userContext, userInteractions: [], unavailable: true };
    try {
        const result = await supabaseAdmin.from('user_preferences')
            .select('user_id,interests,location_data').eq('user_id', userId).maybeSingle();
        if (result.error || (result.data && result.data.user_id !== userId)) {
            return { userPrefs, userContext, userInteractions: [], unavailable: true };
        }
        const data = result.data;
        if (Array.isArray(data?.interests)) userPrefs.interests = data.interests.filter(v => typeof v === 'string').slice(0, 50);
        for (const key of ['city', 'country']) {
            if (typeof data?.location_data?.[key] === 'string') userPrefs.location_data[key] = data.location_data[key];
        }
        return { userPrefs, userContext, userInteractions: [] };
    } catch {
        return { userPrefs, userContext, userInteractions: [], unavailable: true };
    }
};

// Personalized ranking is not publication authority. Read the same
// published directory as public discovery and keep only presentation fields.
const MOMENT_FEED_FIELDS = [
    'id','slug','title','description','category','city','country','location','venue_name','image_url',
    'starts_at','ends_at','host_id','organizer_id','timezone','content_origin','status','visibility','is_active',
    'lifecycle','end_time_inferred',
];
async function fetchPublicMomentCandidates(db) {
    try {
        const listed = await listPublicMoments(db);
        const records = listed.map(row=>({...row,timezone:row.timezone||row.recurrence_timezone||null}));
        // Reuse the public occurrence/lifecycle service, without taking inferred
        // durations as evidence that a live event is still accepting people.
        const moments = buildMomentFeed(records).moments.filter(row =>
            ['starting_soon','upcoming'].includes(row.lifecycle) || (row.lifecycle==='live' && !row.end_time_inferred));
        return {data:moments.slice(0,60).map(row=>Object.fromEntries(MOMENT_FEED_FIELDS.filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]])))};
    } catch { return {data:[],unavailable:true}; }
}

// PostgREST query builders are thenables; await inside an isolated try/catch,
// not a chained .catch that can abort the entire candidate assembly.
async function readPublicCandidates(makeQuery, fields, eligible) {
    try {
        const result = await makeQuery();
        if (result.error || !Array.isArray(result.data)) return { data: [], unavailable: true };
        return { data: result.data.filter(eligible).map(row => Object.fromEntries(
            fields.filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]])
        )) };
    } catch {
        return { data: [], unavailable: true };
    }
}
const PUBLIC_CONTENT_FIELDS = [
    'id', 'creator_id', 'title', 'description', 'media_url', 'thumbnail_url',
    'platform', 'status', 'posted_at', 'city', 'country', 'content_origin',
];
const PUBLIC_CATALOG_FIELDS = [
    'listing_id', 'source_id', 'source_table', 'listing_kind', 'name', 'description',
    'category', 'price', 'currency', 'image_url', 'merchant_user_id', 'merchant_name',
    'city', 'country', 'visibility', 'moment_exclusive', 'is_active', 'created_at', 'expires_at',
];
const fetchFeedCandidates = async () => {
    const [moments, content, commerce] = await Promise.all([
        fetchPublicMomentCandidates(supabaseAdmin),
        readPublicCandidates(() => supabaseAdmin.from('content_items')
            .select(PUBLIC_CONTENT_FIELDS.join(',')).eq('status','published')
            .eq('content_origin','stakeholder_created').lte('posted_at',new Date().toISOString()).order('posted_at',{ascending:false}).limit(30),
        PUBLIC_CONTENT_FIELDS, row => row?.id && row.title?.trim() && row.status === 'published' && row.content_origin === 'stakeholder_created' && Number.isFinite(Date.parse(row.posted_at)) && Date.parse(row.posted_at) <= Date.now()),
        readPublicCandidates(() => supabaseAdmin.from('view_public_commerce_directory')
            .select(PUBLIC_CATALOG_FIELDS.join(',')).eq('is_active',true).eq('visibility','public')
            .eq('moment_exclusive',false).order('created_at',{ascending:false}).limit(30),
        PUBLIC_CATALOG_FIELDS, row => row?.listing_id && row.is_active === true && row.visibility === 'public'
            && row.moment_exclusive === false && ['merchant_products','products'].includes(row.source_table)
            && (!row.expires_at || (Number.isFinite(Date.parse(row.expires_at)) && Date.parse(row.expires_at) >= Date.now()))),
    ]);
    return { moments, content, commerce };
};

const scoreFeedItem = (item, rankingProfile, intent, userPrefs, userContext, userInteractions) => {
    const scoreBreakdown = calculateScoreBreakdown(item, userPrefs, userContext, userInteractions, intent);
    const score = applyProfileWeights(scoreBreakdown, rankingProfile, intent);
    const behavior = scoreBehavior(item, userInteractions);

    return {
        ...item,
        behavior_reason: behavior.reason,
        base_score: score,
        score,
        score_breakdown: scoreBreakdown,
    };
};

// ============================================
// GET FOR YOU FEED (Enhanced with Contextual Targeting)
// ============================================
router.get('/for-you', requireAuth, async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    try {
        const userId = req.user?.id;
        const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
        const intent = ['nearby','tonight','earn'].includes(req.query.intent) ? req.query.intent : null;
        const rankingProfile = resolveRankingProfile(req.user);
        const [{ userPrefs, userContext, userInteractions, unavailable: preferencesUnavailable }, candidates, blocksResult] = await Promise.all([
            buildUserContext(userId),
            fetchFeedCandidates(userId),
            supabaseAdmin.from('user_blocks').select('blocked_id').eq('blocker_id', userId),
        ]);

        // Safety-critical: never show the personalized feed unfiltered when
        // the member's block list could not be read.
        if (blocksResult.error || !Array.isArray(blocksResult.data)) {
            throw new Error('Personalized feed block list unavailable');
        }

        const feedItems = [
            ...candidates.moments.data.map(item => scoreFeedItem({...item, type:'event',in_saved_area:isSavedArea(item,userPrefs)},
                rankingProfile,intent,userPrefs,userContext,userInteractions)),
            ...candidates.content.data.map(item => scoreFeedItem({...item,type:'content',in_saved_area:isSavedArea(item,userPrefs)},
                rankingProfile,intent,userPrefs,userContext,userInteractions)),
            ...candidates.commerce.data.map(item => scoreFeedItem({...item, id:item.listing_id,
                entity_id:item.listing_id, title:item.name, type:'product',in_saved_area:isSavedArea(item,userPrefs)},
                rankingProfile,intent,userPrefs,userContext,userInteractions)),
        ];
        const partialSources = Object.entries(candidates).filter(([,value]) => value.unavailable).map(([key]) => key);
        if (Object.values(candidates).every(value=>value.unavailable)) throw new Error('All feed sources unavailable');
        if (preferencesUnavailable) partialSources.push('preferences');
        // No direct legacy event, raw placement, unvalidated Piece market or draw/receipt rows.
        // This does not remove their canonical independent experiences or recorded holdings.
        const heldSources = ['legacy_events','drops','pieces','promoshare','authored_placements','offers'];

        const blockedUserIds = new Set(blocksResult.data.map((row) => String(row.blocked_id)));
        const visibleItems = feedItems.filter((item) =>
            !feedOwnerIds(item).some((ownerId) => blockedUserIds.has(String(ownerId)))
        );
        const intentItems = intent === 'nearby' ? visibleItems.filter(item=>item.in_saved_area)
            : intent === 'tonight' ? visibleItems.filter(item=>isTonight(item))
                : intent === 'earn' ? [] : visibleItems;
        const diversifiedItems = diversifyFeedItems(intentItems);
        const numericOffset = parseInt(offset, 10);
        const numericLimit = parseInt(limit, 10);
        const pagedItems = diversifiedItems
            .slice(numericOffset, numericOffset + numericLimit)
            .map((item) => serializeFeedItem(item, intent));

        res.json({
            status: 'success',
            ...(partialSources.length ? { warning: 'Some feed sources could not be loaded' } : {}),
            data: {
                feed: pagedItems,
                meta: {
                    user_interests: userPrefs.interests || [],
                    partial_sources: partialSources,
                    held_sources: heldSources,
                    next_offset: numericOffset + pagedItems.length,
                    has_more: diversifiedItems.length > numericOffset + pagedItems.length,
                    active_intent: intent,
                    ranking_profile: rankingProfile,
                }
            }
        });

    } catch (error) {
        console.error('Error fetching feed:', error);
        // Do not represent a safety boundary or backend outage as a valid empty feed.
        res.status(503).json({
            status: 'error',
            data: {
                feed: [],
                meta: {
                    user_interests: [],
                    next_offset: Math.max(0, Number.parseInt(req.query?.offset, 10) || 0),
                    has_more: false,
                    active_intent: ['nearby','tonight','earn'].includes(req.query?.intent) ? req.query.intent : null,
                    ranking_profile: resolveRankingProfile(req.user),
                }
            },
            warning: 'Feed could not be fully loaded'
        });
    }
});

router.post('/report', requireAuth, async (req, res) => {
    try {
        const { target_type, target_id, reported_user_id = null, reason, details = null } = req.body || {};
        const allowedTypes = new Set(['moment', 'content', 'product', 'offer', 'piece', 'user']);
        const allowedReasons = new Set(['spam', 'harassment', 'hate', 'nudity', 'violence', 'dangerous', 'fraud', 'intellectual_property', 'other']);
        if (!allowedTypes.has(target_type)
            || typeof target_id !== 'string' || !target_id.trim() || target_id.length > 300
            || !allowedReasons.has(reason)
            || (reported_user_id !== null && !isUuid(reported_user_id))) {
            return res.status(422).json({ error: 'Choose a valid report target and reason' });
        }
        const { error } = await supabaseAdmin.from('content_reports').insert({
            reporter_user_id: req.user.id,
            target_type,
            target_id: String(target_id),
            reported_user_id,
            reason,
            details: details ? String(details).slice(0, 1000) : null,
            source: 'mobile_feed',
        });
        if (error) throw error;
        return res.status(201).json({ success: true });
    } catch (error) {
        console.error('Content report failed:', error);
        return res.status(500).json({ error: 'Could not submit this report' });
    }
});

router.post('/block', requireAuth, async (req, res) => {
    try {
        const blockedUserId = req.body?.blocked_user_id;
        if (!isUuid(blockedUserId) || blockedUserId.toLowerCase() === req.user.id.toLowerCase()) {
            return res.status(422).json({ error: 'Choose another user to block' });
        }
        const { error } = await supabaseAdmin.from('user_blocks').upsert({
            blocker_id: req.user.id,
            blocked_id: blockedUserId,
        }, { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true });
        if (error) throw error;
        return res.status(201).json({ success: true });
    } catch (error) {
        console.error('User block failed:', error);
        return res.status(500).json({ error: 'Could not block this user' });
    }
});

// ============================================
// LOG INTERACTION
// ============================================
router.post('/interaction', requireAuth, async (req, res) => {
    try {
        const userId = req.user?.id;
        const { item_type, item_id, interaction_type, meta_data } = req.body;

        if (!item_type || !item_id || !interaction_type) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        const normalizedType = item_type === 'moment'
            ? 'event'
            : item_type === 'offer' || item_type === 'coupon'
                ? 'campaign'
                : item_type === 'piece'
                    ? 'content'
                    : item_type;
        const normalizedInteraction = interaction_type === 'impression' ? 'view' : interaction_type;
        const allowedTypes = new Set(['content', 'drop', 'event', 'product', 'campaign']);
        const weights = { view: 1, click: 4, like: 6, share: 8, rsvp: 10, purchase: 14, save: 10, dismiss: -18 };

        if (!allowedTypes.has(normalizedType) || weights[normalizedInteraction] === undefined) {
            return res.status(422).json({ success: false, error: 'Unsupported feed interaction' });
        }

        const { error } = await supabaseAdmin
            .from('user_interactions')
            .insert({
                user_id: userId,
                item_type: normalizedType,
                item_id,
                interaction_type: normalizedInteraction,
                meta_data: { ...(meta_data || {}), original_interaction: interaction_type },
                weight: weights[normalizedInteraction]
            });

        if (error) {
            console.error('Error logging interaction:', error);
            // Don't block client on logging error, just log it
            return res.status(200).json({ success: false, warning: 'Failed to save interaction' });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Error in POST /interaction:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// ============================================
// MANAGE PREFERENCES
// ============================================
router.get('/preferences', requireAuth, async (req, res) => {
    try {
        const userId = req.user?.id;
        const { data, error } = await supabaseAdmin
            .from('user_preferences')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "No rows found"
            console.error('Error fetching preferences:', error);
            return res.status(500).json({ success: false, error: 'Failed to fetch preferences' });
        }

        res.json({
            status: 'success',
            data: data || { interests: [], location_data: {}, demographics: {} }
        });
    } catch (error) {
        console.error('Error in GET /preferences:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

router.put('/preferences', requireAuth, async (req, res) => {
    try {
        const userId = req.user?.id;
        const { interests, location_data, demographics } = req.body;

        // Upsert
        const { data, error } = await supabaseAdmin
            .from('user_preferences')
            .upsert({
                user_id: userId,
                interests,
                location_data,
                demographics,
                updated_at: new Date()
            })
            .select()
            .single();

        if (error) {
            console.error('Error updating preferences:', error);
            return res.status(500).json({ success: false, error: 'Failed to update preferences' });
        }

        res.json({
            status: 'success',
            data,
            message: 'Preferences updated'
        });
    } catch (error) {
        console.error('Error in PUT /preferences:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

module.exports = router;
