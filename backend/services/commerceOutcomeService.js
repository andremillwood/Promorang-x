const { supabase: serviceSupabase } = require('../lib/supabase');
const promoShareService = require('./promoShareService');
const pieceEarningService = require('./pieceEarningService');
const commercialAttributionService = require('./commercialAttributionService');

const supabase = global.supabase || serviceSupabase || null;

async function processReceipt(receipt) {
  if (!supabase || !receipt?.id || !receipt?.user_id) return { processed: false };
  // Free reservations and coupon claims are not completed purchases.
  if (receipt.receipt_type !== 'purchase' || !['issued','fulfilled'].includes(receipt.status) || !(Number(receipt.amount)>0)) {
    let commercial = null;
    try { commercial = await commercialAttributionService.processCommerceReceipt(receipt); }
    catch { console.warn('[Commerce Outcome] Non-purchase attribution skipped'); }
    return { processed: false, reason: 'not_paid_purchase', commercial };
  }
  const attribution = receipt.attribution || {};
  if (attribution.outcomes_processed_at) {
    let commercial = null;
    try { commercial = await commercialAttributionService.processCommerceReceipt(receipt); }
    catch (error) { console.warn('[Commerce Outcome] Commercial attribution refresh skipped:', error.message); }
    return { processed: true, idempotent: true, commercial };
  }
  const momentId = receipt.moment_id || null;
  const contentId = receipt.content_id || null;
  const outcomes = { ticket: null, moment_piece: null, content_piece: null };

  try { outcomes.ticket = await promoShareService.awardTicket(receipt.user_id, 'purchase', receipt.id, 1); } catch (error) { console.warn('[Commerce Outcome] Ticket skipped:', error.message); }
  if (momentId) {
    try { outcomes.moment_piece = await pieceEarningService.recordEarning({ userId: receipt.user_id, pieceType: 'moment', assetId: momentId, quantity: 1, reason: 'moment_purchase', sourceType: 'commerce_receipt', sourceId: receipt.id, metadata: { listing_id: receipt.listing_id, amount: receipt.amount } }); } catch (error) { console.warn('[Commerce Outcome] Moment Piece skipped:', error.message); }
  }
  if (contentId) {
    try { outcomes.content_piece = await pieceEarningService.recordEarning({ userId: receipt.user_id, pieceType: 'content', assetId: contentId, quantity: 1, reason: 'content_attributed_purchase', sourceType: 'commerce_receipt', sourceId: receipt.id, metadata: { moment_id: momentId, listing_id: receipt.listing_id } }); } catch (error) { console.warn('[Commerce Outcome] Content Piece skipped:', error.message); }
  }

  const commerceOutcomes = {
    promoshare_ticket: outcomes.ticket ? { awarded: true, id: outcomes.ticket.id || null, quantity: 1 } : { awarded: false },
    moment_piece: outcomes.moment_piece ? { awarded: true, event_id: outcomes.moment_piece.event?.id || null, quantity: 1, asset_id: momentId } : { awarded: false },
    content_piece: outcomes.content_piece ? { awarded: true, event_id: outcomes.content_piece.event?.id || null, quantity: 1, asset_id: contentId } : { awarded: false },
  };
  await supabase.from('commerce_receipts').update({ attribution: { ...attribution, moment_id: momentId, content_id: contentId, outcomes_processed_at: new Date().toISOString(), promoshare_ticket_id: outcomes.ticket?.id || null, commerce_outcomes: commerceOutcomes } }).eq('id', receipt.id);
  // Raw campaign IDs do not prove verified purchase distribution. Canonical
  // receipt-linked demand reporting awaits a scoped, privacy-safe adapter.
  try {
    outcomes.commercial = await commercialAttributionService.processCommerceReceipt(receipt);
  } catch (error) {
    console.warn('[Commerce Outcome] Commercial attribution skipped:', error.message);
  }
  return { processed: true, outcomes };
}

module.exports = { processReceipt };
