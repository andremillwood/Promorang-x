const express = require('express');
const router = express.Router();
const momentService = require('../services/momentService');
const { requireAuth } = require('../middleware/auth');
const { supabase } = require('../lib/supabase');
const { buildMomentFeed } = require('../services/momentFeedService');
const { listPublicMoments, readPublicMoment } = require('../services/publicMomentRead');

// GET /api/moments/feed - Canonical, time-aware public inventory for every surface
router.get('/feed', async (req, res) => {
    try {
        const moments = await listPublicMoments(supabase);

        const momentIds = (moments || []).map((moment) => moment.id);
        const venueIds = [...new Set((moments || []).map((moment) => moment.venue_id).filter(Boolean))];
        const sceneIdsOnMoment = [...new Set((moments || []).map((moment) => moment.scene_id).filter(Boolean))];

        const [{ data: venues }, { data: sceneLinks }] = await Promise.all([
            venueIds.length
                ? supabase.from('view_public_venue_directory').select('id,slug,name,state,market_key,timezone').in('id', venueIds)
                : Promise.resolve({ data: [] }),
            momentIds.length
                ? supabase.from('moment_scene_links').select('moment_id,scene_id').in('moment_id', momentIds)
                : Promise.resolve({ data: [] }),
        ]);

        const linkedSceneIds = (sceneLinks || []).map((link) => link.scene_id).filter(Boolean);
        const allSceneIds = [...new Set([...sceneIdsOnMoment, ...linkedSceneIds])];
        const { data: scenes } = allSceneIds.length
            ? await supabase.from('scenes').select('id,slug,title').in('id', allSceneIds)
            : { data: [] };

        const venueById = Object.fromEntries((venues || []).map((venue) => [venue.id, venue]));
        const sceneById = Object.fromEntries((scenes || []).map((scene) => [scene.id, scene]));
        const linkedSceneByMoment = {};
        (sceneLinks || []).forEach((link) => {
            if (!linkedSceneByMoment[link.moment_id] && link.scene_id) linkedSceneByMoment[link.moment_id] = link.scene_id;
        });

        const enrichedMoments = (moments || []).map((moment) => {
            const venue = moment.venue_id ? venueById[moment.venue_id] : null;
            const sceneId = moment.scene_id || linkedSceneByMoment[moment.id] || null;
            const scene = sceneId ? sceneById[sceneId] : null;
            return {
                ...moment,
                venue_name: moment.venue_name || venue?.name || null,
                venue_slug: moment.venue_slug || venue?.slug || null,
                state: moment.state || venue?.state || null,
                market_key: moment.market_key || venue?.market_key || null,
                timezone: moment.timezone || moment.recurrence_timezone || venue?.timezone || null,
                scene_id: sceneId,
                scene_slug: scene?.slug || null,
                scene_title: scene?.title || null,
            };
        });

        const brandsByMoment = {};
        const offersByMoment = {};
        if (momentIds.length > 0) {
            const [{ data: associations }, { data: offerDistributions }] = await Promise.all([
                supabase
                    .from('view_moment_brand_associations')
                    .select('moment_id,brand_id')
                    .in('moment_id', momentIds),
                supabase
                    .from('offer_distributions')
                    .select('offer_id,source_id,source_label,offers!inner(id,title,description,image_url,reward_type,value_amount,value_currency,ends_at,status)')
                    .eq('channel', 'moment')
                    .eq('is_active', true)
                    .in('source_id', momentIds)
                    .eq('offers.status', 'active'),
            ]);

            const brandIds = [...new Set((associations || []).map((association) => association.brand_id).filter(Boolean))];
            const { data: brands } = brandIds.length
                ? await supabase.from('organizations').select('id,name,slug').in('id', brandIds)
                : { data: [] };
            const brandById = Object.fromEntries((brands || []).map((brand) => [brand.id, brand]));

            (associations || []).forEach((association) => {
                const brand = brandById[association.brand_id];
                if (!brand) return;
                brandsByMoment[association.moment_id] ||= [];
                if (!brandsByMoment[association.moment_id].some((item) => item.id === brand.id)) {
                    brandsByMoment[association.moment_id].push(brand);
                }
            });

            (offerDistributions || []).forEach((distribution) => {
                const offer = Array.isArray(distribution.offers) ? distribution.offers[0] : distribution.offers;
                if (!distribution.source_id || !offer || (offer.ends_at && new Date(offer.ends_at).getTime() <= Date.now())) return;
                offersByMoment[distribution.source_id] ||= [];
                if (!offersByMoment[distribution.source_id].some((item) => item.id === offer.id)) {
                    offersByMoment[distribution.source_id].push({
                        id: offer.id,
                        title: offer.title,
                        description: offer.description || null,
                        image_url: offer.image_url || null,
                        reward_type: offer.reward_type,
                        value_amount: offer.value_amount,
                        value_currency: offer.value_currency,
                        source_label: distribution.source_label || null,
                    });
                }
            });
        }

        const feed = buildMomentFeed(enrichedMoments, brandsByMoment, new Date(), offersByMoment);
        res.set('Cache-Control', 'no-store');
        res.json({ success: true, data: feed });
    } catch (err) {
        console.error('Canonical moment feed error:', err);
        res.status(500).json({ success: false, error: 'Failed to load current moment inventory' });
    }
});

// GET /api/moments/me/history - User's verified moment history
router.get('/me/history', requireAuth, async (req, res) => {
    try {
        const history = await momentService.getUserMomentHistory(req.user.id);
        res.json(history);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/moments/:id - Get a specific moment by UUID, slug, or title search
router.get('/:id', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const moment = await readPublicMoment(supabase, req.params.id);

        if (!moment) {
            return res.status(404).json({ error: 'Moment not found' });
        }

        res.json(moment);
    } catch (err) {
        res.status(500).json({ error: 'Moment inventory unavailable' });
    }
});

// GET /api/moments - List active moments
router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const data = await listPublicMoments(supabase);
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'Moment inventory unavailable' });
    }
});

// POST /api/moments - Create (Organizer Only)
router.post('/', requireAuth, async (req, res) => {
    try {
        // Basic role check
        // if (req.user.user_type !== 'advertiser') ...

        const moment = await momentService.createMoment(req.user.id, req.body);
        res.json(moment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/moments/:id/close - Seal the moment
router.post('/:id/close', requireAuth, async (req, res) => {
    try {
        const result = await momentService.closeMoment(req.params.id, req.user.id);
        res.json(result);
    } catch (err) {
        console.error('Close Moment Error:', err);
        res.status(403).json({ error: err.message });
    }
});

// POST /api/moments/:id/check-in - Verify and Check-in User
router.post('/:id/check-in', requireAuth, (_req, res) => {
    // Entitlement-based legacy scan lacks event/operator binding; preserve guest RSVP and commercial routes.
    return res.status(503).json({ success: false, code: 'LEGACY_TICKET_ADMISSION_HOLD', error: 'This legacy ticket action is unavailable.' });
});

// GET /api/moments/managed/list - List moments created by the authenticated user
router.get('/managed/list', requireAuth, async (req, res) => {
    try {
        // Use Supabase directly here for listing
        // Note: Joining entitlements count is complex in Supabase JS without rpc or view
        // We'll just fetch moments first
        const { data: moments, error } = await supabase
            .from('moments')
            .select('*') // rsvps_count would need a view or separate query
            .eq('organizer_id', req.user.id)
            .order('starts_at', { ascending: false });

        if (error) throw error;

        // Basic stats
        const activeMoments = moments ? moments.filter(m => m.status === 'live' || m.status === 'scheduled').length : 0;

        res.json({
            moments: moments || [],
            stats: {
                activeMoments,
                totalParticipants: 0, // Placeholder
                avgReliability: 98
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Check-in / Join a Moment
router.post('/check-in', requireAuth, (_req, res) => {
    // Entitlement-based legacy scan lacks event/operator binding; preserve guest RSVP and commercial routes.
    return res.status(503).json({ success: false, code: 'LEGACY_TICKET_ADMISSION_HOLD', error: 'This legacy ticket action is unavailable.' });
});

module.exports = router;
