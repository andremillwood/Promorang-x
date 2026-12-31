// Legacy self-join must not substitute for independently configured admission
// or turn a historical nominal unlock into proof of a debit. No new payment or
// key mechanics here; existing canonical sources are read and reconciled only.
const MONEY_SOURCES = new Set(['entry', 'hybrid', 'host', 'event', 'platform', 'content']);
const ADMISSION_KINDS = new Set(['paid', 'gate', 'ticket', 'rsvp']);
const OFFER_KINDS = new Set([...ADMISSION_KINDS, 'table', 'hotel', 'appointment', 'quote', 'callback', 'purchase', 'sample', 'coupon']);
const isNumber = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
const nonnegative = value => isNumber(value) && Number(value) >= 0;
const integer = value => nonnegative(value) && Number.isSafeInteger(Number(value));

function admissionReview() {
  return Object.assign(new Error('This Moment needs confirmed admission. Use the listed access option or ask the organizer to verify your access.'), {
    statusCode: 409, code: 'MOMENT_ADMISSION_REVIEW_REQUIRED',
  });
}

async function requireMomentEntrySource({ db, moment, momentId, existing = false }) {
  if (!moment || moment.id !== momentId || moment.is_active === false || ['draft', 'cancelled'].includes(moment.status)
    || (moment.paid_admission_jmd != null && (!nonnegative(moment.paid_admission_jmd) || Number(moment.paid_admission_jmd) > 0))) {
    throw admissionReview();
  }
  try {
    const [{ data: economy, error: economyError }, { data: offers, error: offersError }] = await Promise.all([
      db.from('moment_economics').select('*').eq('moment_id', momentId).maybeSingle(),
      db.rpc('acquisition_action', { op: 'moment_actions', d: { moment: momentId } }),
    ]);
    if (economyError || offersError || !Array.isArray(offers)) throw admissionReview();
    // The legacy named cash payment mechanism is held. Neither the amount nor
    // a payment reference in a caller body establishes a captured admission.
    if (economy && (
      economy.moment_id !== momentId || !MONEY_SOURCES.has(economy.money_source)
      || !(economy.entry_fee_jmd === null || nonnegative(economy.entry_fee_jmd))
      || !nonnegative(economy.reward_pool_jmd)
      || Number(economy.entry_fee_jmd) > 0 || economy.money_source === 'entry'
      || (Number(economy.reward_pool_jmd) > 0 && economy.funding_status !== 'locked')
    )) throw admissionReview();
    if (offers.some(offer => !offer || !OFFER_KINDS.has(offer.kind)
      || !Object.prototype.hasOwnProperty.call(offer, 'price_jmd')
      || !(offer.price_jmd === null || nonnegative(offer.price_jmd))
      || ['paid', 'gate'].includes(offer.kind)
      || (ADMISSION_KINDS.has(offer.kind) && Number(offer.price_jmd) > 0)
      // A new generic /join cannot bypass complimentary ticket/RSVP capacity
      // either. Preserve an existing zero-cost RSVP; its claim/guest route is
      // administered separately, and no extra seat or rewards are issued here.
      || (!existing && ['ticket', 'rsvp'].includes(offer.kind)))) throw admissionReview();
    return economy || null;
  } catch (error) {
    if (error?.code === 'MOMENT_ADMISSION_REVIEW_REQUIRED') throw error;
    throw admissionReview();
  }
}

function exactUnlock(row, userId, momentId) {
  return Boolean(row?.id && row.user_id === userId && row.object_type === 'moment'
    && row.object_id === momentId && row.access_type === 'join' && row.status === 'consumed'
    && integer(row.keys_spent));
}

function exactQuote(quote, momentId) {
  return Boolean(quote && quote.object_type === 'moment' && quote.object_id === momentId
    && quote.access_type === 'join' && quote.allowed === true
    && typeof quote.already_unlocked === 'boolean' && integer(quote.raw_key_cost) && integer(quote.final_key_cost)
    && nonnegative(quote.key_cost_multiplier));
}

async function readUnlock(db, userId, momentId) {
  const { data, error } = await db.from('access_unlocks')
    .select('id,user_id,object_type,object_id,access_type,access_rule_id,status,keys_spent,created_at')
    .eq('user_id', userId).eq('object_type','moment').eq('object_id',momentId)
    .eq('access_type','join').eq('status','consumed').maybeSingle();
  if (error || !exactUnlock(data,userId,momentId)) throw admissionReview();
  return data;
}

// A scoped, server-written immutable debit is evidence only when it matches
// the exact same actor, source, currency, Moment UUID, amount and current
// consumed access receipt. Never rely on caller-authored unlock metadata,
// nor fetch unscoped ledger/customer rows. This is NOT a new debit mechanism.
async function reconcileExistingKeyDebit({ db, userId, momentId, quote, unlock }) {
  if (!quote.already_unlocked || !exactUnlock(unlock,userId,momentId)
    || !nonnegative(quote.key_cost_multiplier)
    || (quote.rule_id || null) !== (unlock.access_rule_id || null)) throw admissionReview();

  const required = Math.ceil(Number(quote.raw_key_cost) * Number(quote.key_cost_multiplier));
  const paid = Number(unlock.keys_spent);
  if (!Number.isSafeInteger(required) || required <= 0 || paid < required || Number(quote.final_key_cost) !== 0) throw admissionReview();

  const { data, error } = await db.from('economy_transactions')
    .select('id,user_id,currency,source,reference_id,transaction_type,amount,idempotency_key')
    .eq('user_id',userId).eq('currency','promokeys').eq('reference_id',momentId).limit(50);
  if (error || !Array.isArray(data) || data.length >= 50
    || data.some(row => row.user_id !== userId || row.currency !== 'promokeys' || row.reference_id !== momentId || !isNumber(row.amount))) throw admissionReview();

  // A refunded/ambiguous receipt is not authority to reuse the access.
  if (data.some(row => row.transaction_type === 'refund'
    || (row.source === 'access_unlock_refund' && Number(row.amount) > 0))) throw admissionReview();
  const debits = data.filter(row => row.source === 'moment_join' && row.transaction_type === 'spend' && Number(row.amount) < 0);
  if (debits.length !== 1 || !debits[0].id || Number(debits[0].amount) !== -paid
    || debits[0].idempotency_key !== `moment_join:spend:${momentId}:promokeys`) throw admissionReview();
  return unlock;
}

async function verifyMomentJoinQuote({db,userId,momentId,quote}) {
  if (!exactQuote(quote,momentId)) throw admissionReview();
  try {
    const authorizedZeroMultiplier = Boolean(quote.rule_id && Number(quote.key_cost_multiplier) === 0 && Number(quote.final_key_cost) === 0);
    if ((Number(quote.raw_key_cost) > 0 && !authorizedZeroMultiplier) || Number(quote.final_key_cost) > 0) {
      // The current legacy spend helper passes a non-UUID reference to the UUID
      // ledger RPC, and its stable key is not actor-scoped. Do not repair it by
      // synthesizing payment. Only already-paid, reconciled access may be reused.
      if (!quote.already_unlocked) throw admissionReview();
      return {
        unlock: await reconcileExistingKeyDebit({
          db,userId,momentId,quote,unlock:await readUnlock(db,userId,momentId),
        }),
        reusedVerifiedAdmission:true,
      };
    }
    if (quote.already_unlocked) {
      // A historical zero-cost unlock may indicate a previous attempt; it is
      // useful solely to suppress repeat side effects, not proof of payment.
      return { unlock:await readUnlock(db,userId,momentId), reusedVerifiedAdmission:false };
    }
    return { unlock:null,reusedVerifiedAdmission:false };
  } catch (error) {
    if (error?.code === 'MOMENT_ADMISSION_REVIEW_REQUIRED') throw error;
    throw admissionReview();
  }
}

module.exports = { requireMomentEntrySource, verifyMomentJoinQuote, exactUnlock, admissionReview };
