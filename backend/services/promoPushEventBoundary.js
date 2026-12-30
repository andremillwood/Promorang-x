// Public discovery signals cannot establish participation, verification or money.
const PUBLIC_SIGNAL_TYPES = new Set(['impression', 'click', 'scan', 'geo_interaction']);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isLiveCampaign(campaign, now = Date.now()) {
  const starts = Date.parse(campaign?.start_time);
  const ends = Date.parse(campaign?.end_time);
  return campaign?.status === 'active' && Number.isFinite(starts) &&
    Number.isFinite(ends) && starts <= now && now <= ends;
}
function safeReferrerOrigin(input) {
  if (typeof input !== 'string' || !input || input.length > 4096) return null;
  try {
    const parsed = new URL(input);
    return ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password
      ? parsed.origin : null;
  } catch { return null; }
}
module.exports = { PUBLIC_SIGNAL_TYPES, UUID_PATTERN, isLiveCampaign, safeReferrerOrigin };
