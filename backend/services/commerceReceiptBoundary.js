// A checkout hint is not proof of a commercial relationship. Only the
// server-recorded buyer, seller, listing, sale and immutable participation
// marker can support attribution. Never expose private receipts by attaching
// a caller-selected proposal; sharing and settlement are separate concerns.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = value => typeof value === 'string' && UUID.test(value);
const zero = value => value !== null && value !== undefined && value !== '' && Number(value)===0;
const sources = new Set(['commerce_detail','mobile_product']);
function reservationMetadata(input) {
  return { source: sources.has(input?.source) ? input.source : 'merchant_reservation' };
}

async function one(query) {
  const {data,error} = await query.maybeSingle();
  if (error) throw error;
  return data || null;
}
async function canonicalReceipt(db,id) {
  if (!isId(id)) return null;
  const row=await one(db.from('commerce_receipts')
    .select('id,user_id,merchant_id,listing_id,sale_id,moment_id,proposal_id,promopush_campaign_id,promopush_channel_id,receipt_type,status,amount,currency,occurred_at')
    .eq('id',id));
  return row?.id===id ? row : null;
}
async function verifiedSellerMoment(db,receipt) {
  if (![receipt.user_id,receipt.merchant_id,receipt.listing_id,receipt.sale_id,receipt.moment_id].every(isId)) return false;
  const listing=await one(db.from('merchant_products').select('id,merchant_id,linked_moment_id').eq('id',receipt.listing_id));
  if (listing?.id!==receipt.listing_id || listing.merchant_id!==receipt.merchant_id || listing.linked_moment_id!==receipt.moment_id) return false;
  if (!['issued','fulfilled'].includes(receipt.status)) return false;
  if (receipt.receipt_type==='reservation') {
    const sale=await one(db.from('product_sales').select('id,product_id,user_id,merchant_id,sale_type,amount_paid,points_paid,status').eq('id',receipt.sale_id));
    return sale?.id===receipt.sale_id && sale.product_id===receipt.listing_id &&
      sale.user_id===receipt.user_id && sale.merchant_id===receipt.merchant_id &&
      sale.sale_type==='reservation' && ['pending','validated'].includes(sale.status) &&
      zero(sale.amount_paid) && zero(sale.points_paid) && zero(receipt.amount);
  }
  if (receipt.receipt_type!=='purchase' || !Number.isFinite(Number(receipt.amount)) || Number(receipt.amount)<=0) return false;
  const order=await one(db.from('commerce_orders').select('id,buyer_id,merchant_id,payment_status,total_amount,currency').eq('id',receipt.sale_id));
  if (order?.id!==receipt.sale_id || order.buyer_id!==receipt.user_id || order.merchant_id!==receipt.merchant_id ||
      order.payment_status!=='paid' || Number(order.total_amount)!==Number(receipt.amount) || order.currency!==receipt.currency) return false;
  const {data:items,error}=await db.from('commerce_order_items').select('product_id').eq('order_id',order.id).limit(2);
  if (error) throw error;
  // A receipt for the first item must not attribute an entire mixed cart.
  return Array.isArray(items) && items.length===1 && items[0].product_id===receipt.listing_id;
}
async function verifiedActivation(db,receipt) {
  if (!await verifiedSellerMoment(db,receipt)) return null;
  const participant=await one(db.from('moment_participants').select('id,user_id,moment_id,status')
    .eq('moment_id',receipt.moment_id).eq('user_id',receipt.user_id));
  if (!participant || participant.user_id!==receipt.user_id || participant.moment_id!==receipt.moment_id ||
      !['joined','checked_in','completed'].includes(participant.status)) return null;
  const {data:joins,error}=await db.from('promopush_events')
    .select('id,campaign_id,channel_id,user_id,moment_id,event_type,created_at,metadata')
    .eq('event_type','join').eq('moment_id',receipt.moment_id).eq('user_id',receipt.user_id)
    .contains('metadata',{source:'server_participation',participant_id:participant.id}).limit(2);
  if(error)throw error;
  if(!Array.isArray(joins)||joins.length!==1)return null;
  const join=joins[0];
  const joinedAt=Date.parse(join.created_at),occurredAt=Date.parse(receipt.occurred_at);
  if(join.user_id!==receipt.user_id || join.moment_id!==receipt.moment_id || join.event_type!=='join' ||
      join.metadata?.source!=='server_participation'||join.metadata.participant_id!==participant.id ||
      !Number.isFinite(joinedAt)||!Number.isFinite(occurredAt)||joinedAt>occurredAt||!isId(join.campaign_id))return null;
  const campaign=await one(db.from('promopush_campaigns').select('id,proposal_id,host_id,linked_moment_id,start_time,end_time').eq('id',join.campaign_id));
  if(campaign?.id!==join.campaign_id || campaign.host_id!==receipt.merchant_id || campaign.linked_moment_id!==receipt.moment_id ||
      !isId(campaign.proposal_id) || !(Date.parse(campaign.start_time)<=joinedAt && joinedAt<Date.parse(campaign.end_time)))return null;
  if(join.channel_id!=null){
    if(!isId(join.channel_id))return null;
    const channel=await one(db.from('promopush_channels').select('id,campaign_id,owner_user_id').eq('id',join.channel_id));
    if(channel?.id!==join.channel_id || channel.campaign_id!==campaign.id || channel.owner_user_id===receipt.user_id)return null;
  }
  const proposal=await one(db.from('proposals').select('id,planner_id,target_moment_id').eq('id',campaign.proposal_id));
  if(proposal?.id!==campaign.proposal_id || proposal.planner_id!==receipt.merchant_id || proposal.target_moment_id!==receipt.moment_id)return null;
  if((receipt.proposal_id!=null&&receipt.proposal_id!==proposal.id) ||
      (receipt.promopush_campaign_id!=null&&receipt.promopush_campaign_id!==campaign.id) ||
      (receipt.promopush_channel_id!=null&&receipt.promopush_channel_id!==join.channel_id))return null;
  return {proposalId:proposal.id,promoPushCampaignId:campaign.id,promoPushChannelId:join.channel_id||null};
}
module.exports={reservationMetadata,canonicalReceipt,verifiedActivation};
