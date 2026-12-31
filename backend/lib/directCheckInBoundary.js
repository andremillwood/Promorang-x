// The direct self-check-in path verifies attendance immediately and may issue
// consequences. It must not create an RSVP, infer payment from a participant
// row, consume an entitlement, or accept a caller's proof/attribution fields.
// Live moment_participants_status_check permits only these four states.
const JOINED = new Set(['joined']);
const CHECKED_IN = new Set(['checked_in', 'completed']);
const MONEY_SOURCES = new Set(['entry', 'hybrid', 'host', 'event', 'platform', 'content']);
const ADMISSION_KINDS = new Set(['paid', 'gate', 'ticket', 'rsvp']);
const OFFER_KINDS = new Set([...ADMISSION_KINDS, 'table', 'hotel', 'appointment', 'quote', 'callback', 'purchase', 'sample', 'coupon']);

function denied(code, message) {
  return Object.assign(new Error(message), { statusCode: 409, code });
}

function exactParticipation(row, momentId, userId) {
  return Boolean(row?.id && row.moment_id === momentId && row.user_id === userId);
}

function recordedAttendance(row, momentId, userId) {
  return exactParticipation(row, momentId, userId)
    && CHECKED_IN.has(row.status)
    && typeof row.checked_in_at === 'string'
    && Number.isFinite(Date.parse(row.checked_in_at));
}

function requireJoined(row, momentId, userId) {
  if (!exactParticipation(row, momentId, userId)) {
    throw denied('RSVP_REQUIRED', 'Join this Moment before checking in.');
  }
  if (!JOINED.has(row.status) || row.checked_in_at != null) {
    throw denied('PARTICIPATION_NOT_ELIGIBLE', 'This RSVP cannot be checked in. Ask the organizer to review it.');
  }
}

function admissionReview() {
  return denied('CHECKIN_ADMISSION_REVIEW_REQUIRED', 'This Moment requires confirmed admission. Ask the organizer to verify your access.');
}

function nonnegativeNumber(value) {
  return (typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))
    && Number.isFinite(Number(value)) && Number(value) >= 0;
}

async function authorizeDirectCheckIn({ db, accessRulesService, moment, momentId, userId, fallbackKeyCost }) {
  if (!moment || moment.id !== momentId || moment.is_active === false || ['draft', 'cancelled'].includes(moment.status)
    || (moment.paid_admission_jmd != null && (!nonnegativeNumber(moment.paid_admission_jmd) || Number(moment.paid_admission_jmd) > 0))) {
    throw admissionReview();
  }

  // Re-use the same read-only economy/offer/access sources as the real entry
  // flow. No historical participant amount/reference or consumed unlock is
  // trusted as proof of payment: named cash entry is currently held, and
  // legacy unlock receipts were writable through a permissive RPC.
  try {
    const [{ data: economy, error: economyError }, { data: offers, error: offersError }, quote] = await Promise.all([
      db.from('moment_economics').select('moment_id,money_source,entry_fee_jmd,reward_pool_jmd,funding_status')
        .eq('moment_id', momentId).maybeSingle(),
      db.rpc('acquisition_action', { op: 'moment_actions', d: { moment: momentId } }),
      accessRulesService.getAccessQuote({ userId, objectType: 'moment', objectId: momentId, accessType: 'join', fallbackKeyCost }),
    ]);
    if (economyError || offersError || !Array.isArray(offers)) throw admissionReview();
    if (economy && (
      economy.moment_id !== momentId || !MONEY_SOURCES.has(economy.money_source)
      || !(economy.entry_fee_jmd === null || nonnegativeNumber(economy.entry_fee_jmd))
      || !nonnegativeNumber(economy.reward_pool_jmd)
      || Number(economy.entry_fee_jmd) > 0
      || economy.money_source === 'entry'
      || (Number(economy.reward_pool_jmd) > 0 && economy.funding_status !== 'locked')
    )) throw admissionReview();

    // A listed paid/pay-at-gate admission, even closed or full, is not an
    // invitation to substitute a legacy free self-check-in. Ordinary product/
    // food/service offers do not become admission requirements.
    if (offers.some(offer => !offer || !OFFER_KINDS.has(offer.kind)
      || !Object.prototype.hasOwnProperty.call(offer, 'price_jmd')
      || !(offer.price_jmd === null || nonnegativeNumber(offer.price_jmd))
      || ['paid', 'gate'].includes(offer.kind)
      || (ADMISSION_KINDS.has(offer.kind) && Number(offer.price_jmd) > 0))) {
      throw admissionReview();
    }

    if (!nonnegativeNumber(fallbackKeyCost) || !quote || quote.object_type !== 'moment'
      || quote.object_id !== momentId || quote.access_type !== 'join' || quote.allowed !== true
      || !nonnegativeNumber(quote.raw_key_cost) || !nonnegativeNumber(quote.final_key_cost)
      || Number(quote.raw_key_cost) > 0 || Number(quote.final_key_cost) > 0) {
      throw admissionReview();
    }
    // Current source-backed zero-cost tier/sponsor rules remain eligible.
    // Do not call consumeAccess or write a new receipt during a check-in.
  } catch (error) {
    if (error?.code === 'CHECKIN_ADMISSION_REVIEW_REQUIRED') throw error;
    throw admissionReview();
  }
}

module.exports = { requireJoined, recordedAttendance, authorizeDirectCheckIn };
