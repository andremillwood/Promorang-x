const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { supabase } = require('../lib/supabase');
const contentDistributionService = require('../services/contentDistributionService');
const { readPublicReleases } = require('../services/publicReleaseDirectory');
const { canPublish, ReleaseInputError } = require('../services/releasePublicationAuthority');

// An explicitly supplied credential must be verified, not downgraded to guest.
// Public reads can differ by account block list and must never be shared cached.
function releaseReadAuth(req, res, next) {
  res.set('Cache-Control', 'private, no-store');
  res.vary('Authorization');
  return req.headers.authorization !== undefined ? requireAuth(req, res, next) : next();
}
const unavailable = res => res.status(503).json({ success: false, error: 'Release source unavailable' });
const notFound = res => res.status(404).json({ success: false, error: 'Content drop not found' });
const actor = req => req.user?.id || null;

router.get('/campaigns', releaseReadAuth, async (req, res) => {
  // Non-public status reads belong exclusively to the authenticated owner route.
  if (req.query.status !== undefined && req.query.status !== 'active')
    return res.status(400).json({ success: false, error: 'Only active public releases are available here' });
  try {
    const data = await readPublicReleases(supabase, { actorId: actor(req), limit: req.query.limit });
    return res.json({ success: true, data });
  } catch {
    return unavailable(res);
  }
});

router.get('/campaigns/:campaignId', releaseReadAuth, async (req, res) => {
  try {
    const [data] = await readPublicReleases(supabase, { actorId: actor(req), id: req.params.campaignId });
    return data ? res.json({ success: true, data }) : notFound(res);
  } catch {
    return unavailable(res);
  }
});

// Related records and contributor identity require their own public/consent
// projections. Do not substitute zero stats, expose raw records or infer access.
async function heldReleaseContext(req, res) {
  try {
    const [visible] = await readPublicReleases(supabase, { actorId: actor(req), id: req.params.campaignId });
    return visible ? unavailable(res) : notFound(res);
  } catch {
    return unavailable(res);
  }
}
router.get('/campaigns/:campaignId/context', releaseReadAuth, heldReleaseContext);
router.get('/campaigns/:campaignId/leaderboard', releaseReadAuth, heldReleaseContext);

router.use(requireAuth);

router.get('/me/campaigns', async (req, res) => {
  try {
    const campaigns = await contentDistributionService.listCampaigns({
      ownerId: req.user.id,
      status: req.query.status || 'all',
      limit: req.query.limit
    });

    res.json({ success: true, data: campaigns });
  } catch (error) {
    console.error('[Content Distribution] list my campaigns failed:', error);
    res.status(500).json({ success: false, error: 'Failed to list your content distribution campaigns' });
  }
});

router.post('/campaigns', async (req, res) => {
  try {
    if (!canPublish(req.user)) {
      return res.status(403).json({ success: false, error: 'A verified release publisher account is required' });
    }

    if (!req.body?.title) {
      return res.status(400).json({ success: false, error: 'title is required' });
    }

    const campaign = await contentDistributionService.createCampaign(req.user.id, req.body);
    res.status(201).json({ success: true, data: campaign });
  } catch (error) {
    if (error instanceof ReleaseInputError) return res.status(error.status).json({success:false,error:error.message});
    console.error('[Content Distribution] create campaign failed:', error);
    res.status(500).json({ success: false, error: 'Failed to create content distribution campaign' });
  }
});

router.patch('/campaigns/:campaignId/status', async (req, res) => {
  try {
    const status = req.body?.status;
    const allowedStatuses = new Set(['draft', 'active', 'paused', 'completed', 'cancelled']);
    if (!allowedStatuses.has(status)) {
      return res.status(400).json({ success: false, error: 'valid status is required' });
    }

    if (status === 'active' && !canPublish(req.user)) return res.status(403).json({success:false,error:'A verified release publisher account is required'});
    const campaign = await contentDistributionService.updateCampaignStatus(
      req.params.campaignId,
      status,
      req.user.id,
      req.body?.rights_confirmed === true
    );
    res.json({ success: true, data: campaign });
  } catch (error) {
    if (error instanceof ReleaseInputError) return res.status(error.status).json({success:false,error:error.message});
    console.error('[Content Distribution] update campaign status failed:', error);
    const status = error.message === 'Content distribution campaign not found'
      ? 404
      : error.message === 'Not authorized to manage this campaign'
        ? 403
        : 500;
    res.status(status).json({ success: false, error: error.message || 'Failed to update content distribution campaign' });
  }
});

router.post('/campaigns/:campaignId/assets', async (req, res) => {
  try {
    if (!req.body?.title) {
      return res.status(400).json({ success: false, error: 'title is required' });
    }

    if (!canPublish(req.user)) return res.status(403).json({success:false,error:'A verified release publisher account is required'});
    const asset = await contentDistributionService.addAsset(req.params.campaignId, req.body, req.user.id);
    res.status(201).json({ success: true, data: asset });
  } catch (error) {
    if (error instanceof ReleaseInputError) return res.status(error.status).json({success:false,error:error.message});
    console.error('[Content Distribution] add asset failed:', error);
    res.status(500).json({ success: false, error: 'Failed to add content distribution asset' });
  }
});

// Client declarations are not authoritative proof or a funded award. Until
// eligibility, idempotency and server-owned verification are reconciled,
// this legacy producer must not write actions, Points, or PromoShare entries.
router.post('/campaigns/:campaignId/actions', (_req, res) =>
  res.status(503).json({ success: false, error: 'Contribution recording is temporarily unavailable', code: 'CONTENT_ACTION_HELD' })
);

module.exports = router;
