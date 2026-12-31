const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const experience = require('../services/peopleExperienceService');
const { placeFromQuery } = require('../services/offerAvailability');
const worldCrewService = require('../services/worldCrewService');
const worldPlayerService = require('../services/worldPlayerService');
const worldGuildService = require('../services/worldGuildService');

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const fail = (res, error, status = 400) => res.status(status).json({
  success: false,
  error: error.message || String(error),
});

router.get('/drops/:slug', optionalAuth, async (req, res) => {
  try {
    const drop = await experience.getDrop(req.params.slug);
    if (!drop) return fail(res, new Error('Drop not found'), 404);
    return ok(res, drop);
  } catch (error) {
    return fail(res, error, 500);
  }
});

router.get('/hubs/:slug', optionalAuth, async (req, res) => {
  try {
    const hub = await experience.getHub(req.params.slug, req.user?.id || null);
    if (!hub) return fail(res, new Error('Community not found'), 404);
    return ok(res, hub);
  } catch (error) {
    return fail(res, error, 500);
  }
});

router.get('/nearby', optionalAuth, async (req, res) => {
  try { return ok(res, await experience.getNearbyBenefits(placeFromQuery(req.query))); } catch (error) { return fail(res, error, 500); }
});

router.get('/found', optionalAuth, async (req, res) => {
  try { return ok(res, await experience.listFound(req.user?.id || null, req.query.city || null)); } catch (error) { return fail(res, error, 500); }
});

router.use(requireAuth);

const identityFrom = (user) => ({
  displayName: user?.display_name,
  fullName: user?.full_name,
  username: user?.username,
  email: user?.email,
});

router.get('/home', async (req, res) => {
  try { return ok(res, await experience.getHome(req.user.id, identityFrom(req.user))); } catch (error) { return fail(res, error, 500); }
});

router.get('/network', async (req, res) => {
  try { return ok(res, await experience.getNetwork(req.user.id, req.query.sceneId || null)); } catch (error) { return fail(res, error, 500); }
});

router.get('/perks', async (req, res) => {
  try { return ok(res, await experience.getGiveablePerks(req.user.id)); } catch (error) { return fail(res, error, 500); }
});

router.get('/opportunities', async (req, res) => {
  try { return ok(res, await experience.getOpportunities(req.user.id, req.query.sceneId || null)); } catch (error) { return fail(res, error, 500); }
});

router.get('/happened', async (req, res) => {
  try { return ok(res, await experience.getHappened(req.user.id, { sceneId: req.query.sceneId || null })); } catch (error) { return fail(res, error, 500); }
});

router.get('/progress', async (req, res) => {
  try { return ok(res, await experience.getProgress(req.user.id)); } catch (error) { return fail(res, error, 500); }
});

router.get('/faction', async (req, res) => {
  try { return ok(res, await worldPlayerService.getPlayerState(req.user.id)); } catch (error) { return fail(res, error, 500); }
});

router.post('/faction', async (req, res) => {
  try { return ok(res, await worldPlayerService.setFaction(req.user.id, req.body?.faction || req.body?.factionKey || null)); } catch (error) { return fail(res, error); }
});

router.get('/card', async (req, res) => {
  try { return ok(res, await experience.getCard(req.user.id, identityFrom(req.user), { aim: req.query.aim, place: placeFromQuery(req.query) })); } catch (error) { return fail(res, error, 500); }
});

router.post('/card/aim', async (req, res) => {
  try { return ok(res, await experience.setCardAim(req.user.id, req.body?.aim || req.body?.id)); } catch (error) { return fail(res, error); }
});

router.post('/drops', async (req, res) => {
  try { return ok(res, await experience.createDrop(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/drops/:slug/claim', async (req, res) => {
  try { return ok(res, await experience.claimDrop(req.user.id, req.params.slug), 201); } catch (error) { return fail(res, error); }
});

router.post('/inventory', async (req, res) => {
  try { return ok(res, await experience.provideInventory(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/opportunities/:id/take', async (req, res) => {
  try {
    return ok(res, await experience.takeOpportunity(req.user.id, req.params.id, req.body?.sceneId || req.query.sceneId || null), 201);
  } catch (error) {
    return fail(res, error);
  }
});

router.post('/hubs/:slug/contribute', async (req, res) => {
  try { return ok(res, await experience.contributeToHub(req.user.id, req.params.slug, req.body?.kind || 'contributor')); } catch (error) { return fail(res, error); }
});

router.post('/hubs/:slug/invite', async (req, res) => {
  try { return ok(res, await experience.inviteToHub(req.user.id, req.params.slug)); } catch (error) { return fail(res, error); }
});

router.post('/start', async (req, res) => {
  try { return ok(res, await experience.startCommunity(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/ask', async (req, res) => {
  try { return ok(res, await experience.createAsk(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/discover/unlock', async (req, res) => {
  try { return ok(res, await experience.unlockDiscover(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/found', async (req, res) => {
  try { return ok(res, await experience.putUpFound(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/found/:id/claim', async (req, res) => {
  try { return ok(res, await experience.claimFound(req.user.id, req.params.id), 201); } catch (error) { return fail(res, error); }
});

router.get('/crew', async (req, res) => {
  try { return ok(res, await worldCrewService.getMyCrew(req.user.id, undefined, { strictRead: true })); }
  catch { return fail(res, new Error('Crew unavailable'), 503); }
});

router.post('/crew', async (req, res) => {
  try { return ok(res, await worldCrewService.createCrew(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/crew/join', async (req, res) => {
  try { return ok(res, await worldCrewService.joinCrewByCode(req.user.id, req.body?.code || req.body?.inviteCode), 201); } catch (error) { return fail(res, error); }
});

router.post('/crew/role', async (req, res) => {
  try {
    return ok(res, await worldCrewService.setRunRole(req.user.id, req.body?.role || req.body?.runRole, req.body?.userId || req.user.id));
  } catch (error) {
    return fail(res, error);
  }
});

router.get('/guild', async (req, res) => {
  try { return ok(res, await worldGuildService.getMyGuild(req.user.id)); } catch (error) { return fail(res, error, 500); }
});

router.post('/guild', async (req, res) => {
  try { return ok(res, await worldGuildService.createGuild(req.user.id, req.body || {}), 201); } catch (error) { return fail(res, error); }
});

router.post('/guild/join', async (req, res) => {
  try { return ok(res, await worldGuildService.joinGuildByCode(req.user.id, req.body?.code || req.body?.inviteCode), 201); } catch (error) { return fail(res, error); }
});

module.exports = router;
