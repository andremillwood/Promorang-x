// Unclaimed imported/scraped Moments are informational listings. A claim
// request alone cannot authorize reservations, check-ins, or proof completion.
function isUnclaimedImportedMoment(moment) {
  const external = moment?.content_origin === 'imported' || moment?.content_origin === 'scraped';
  const authorized = moment?.ownership_status === 'owned'
    && ['claimed', 'verified'].includes(moment?.claim_status)
    && Boolean(moment?.host_id || moment?.organizer_id);
  return external && !authorized;
}

function requireExternalMomentAuthority(supabase) {
  return async function externalMomentAuthority(req, res, next) {
    if (req.method !== 'POST') return next();
    const action = req.path.match(/^\/moments\/([^/]+)\/(join|complete|checkin)\/?$/);
    if (!action) return next();
    try {
      if (!supabase) return res.status(503).json({ success: false, code: 'MOMENT_SOURCE_UNAVAILABLE', error: 'Moment source unavailable' });
      // Exact columns verified live. No new database objects or grants.
      const { data, error } = await supabase.from('moments')
        .select('id,content_origin,ownership_status,claim_status,host_id,organizer_id')
        .eq('id', action[1]).maybeSingle();
      if (error) throw error;
      if (!data) return next(); // Preserve existing not-found contract.
      if (isUnclaimedImportedMoment(data)) {
        return res.status(409).json({
          success: false, code: 'EXTERNAL_MOMENT_NOT_AUTHORIZED',
          error: 'This imported event is not authorized for PROMORANG reservations, check-ins or proof. Use the event source for access.'
        });
      }
      // Preserve all existing host participation and proof boundary behavior.
      return next();
    } catch {
      return res.status(503).json({ success: false, code: 'MOMENT_AUTHORITY_UNAVAILABLE', error: 'Unable to verify Moment participation authority' });
    }
  };
}
module.exports = { isUnclaimedImportedMoment, requireExternalMomentAuthority };
