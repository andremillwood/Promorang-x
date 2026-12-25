const express = require('express');
const router = express.Router();
const { supabase } = require('../lib/supabase');
const { requireAuth } = require('../middleware/auth');

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Database error details can contain account identifiers and request text.
const safeErrorCode = (error) => typeof error?.code === 'string' && /^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(error.code)
  ? error.code
  : 'UNKNOWN';

async function createDeletionRequest({ userId = null, email, source, reason = null }) {
  const { data, error } = await supabase.rpc('submit_account_deletion_request', {
    p_user_id: userId,
    p_email: normalizeEmail(email),
    p_source: source,
    p_reason: reason ? String(reason).trim().slice(0, 1000) : null,
  }).single();

  if (error) throw error;
  if (!data?.id) throw new Error('No deletion request receipt returned');
  return data;
}

router.post('/account-deletion-requests/authenticated', requireAuth, async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ error: 'Privacy service unavailable' });
    const email = normalizeEmail(req.user?.email);
    if (!req.user?.is_verified || !validEmail(email)) return res.status(400).json({ error: 'A verified account email is required' });

    const request = await createDeletionRequest({
      userId: req.user.id,
      email,
      source: 'mobile',
      reason: req.body?.reason,
    });
    return res.status(202).json({
      success: true,
      request,
      message: 'Your deletion request has been received for review. Your account has not yet been deleted. Our published guidance says verified requests are normally completed within 30 days, subject to legal retention requirements.',
    });
  } catch (error) {
    console.error('Authenticated deletion request failed:', { code: safeErrorCode(error) });
    return res.status(500).json({ error: 'Could not submit the deletion request' });
  }
});

router.post('/account-deletion-requests', async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ error: 'Privacy service unavailable' });
    const email = normalizeEmail(req.body?.email);
    if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (req.body?.company) return res.status(202).json({ success: true });

    await createDeletionRequest({ email, source: 'web', reason: req.body?.reason });
    return res.status(202).json({
      success: true,
      message: 'Your request has been received. We may contact you at this address to verify account ownership.',
    });
  } catch (error) {
    console.error('Public deletion request failed:', { code: safeErrorCode(error) });
    return res.status(500).json({ error: 'Could not submit the deletion request' });
  }
});

module.exports = router;
