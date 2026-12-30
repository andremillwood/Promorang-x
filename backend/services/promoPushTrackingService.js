const { supabase: serviceSupabase } = require('../lib/supabase');
const crypto = require('crypto');
const supabase = global.supabase || serviceSupabase || null;
const demandEventService = require('./demandEventService');
const { UUID_PATTERN, isLiveCampaign, safeReferrerOrigin } = require('./promoPushEventBoundary');
const { readPublicMoment } = require('./publicMomentRead');

const SERVER_EVENTS = new Set(['join', 'move_completed', 'proof_submitted', 'proof_verified', 'reward_issued']);
const isUuid = value => typeof value === 'string' && UUID_PATTERN.test(value);
const FIELD_LIST = 'id,campaign_id,channel_id,user_id,moment_id,event_type,move_id,proof_submission_id,reward_id,created_at,metadata';
const validParticipant = row => row && ['joined','checked_in','completed'].includes(row.status);

function getAttribution(input = {}) {
  const metadata = input.metadata || {};
  // Generic campaign_id/channel_id refer to other products too. Only explicit
  // PromoPush identifiers and the actual tracking code are accepted at join.
  return {
    campaignId: input.promopush_campaign_id ?? metadata.promopush_campaign_id ?? null,
    channelId: input.promopush_channel_id ?? metadata.promopush_channel_id ?? null,
    trackingCode: input.promopush_tracking_code ?? metadata.promopush_tracking_code ?? null,
  };
}

async function one(query) {
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data || null;
}
async function resolveCampaignChannel({ campaignId, channelId, trackingCode }, momentId, { join = false } = {}) {
  if ((campaignId != null && !isUuid(campaignId)) || (channelId != null && !isUuid(channelId)) ||
      (trackingCode != null && (typeof trackingCode !== 'string' || !trackingCode || trackingCode.length > 128))) return null;
  let channel = null;
  let campaign = null;
  if (channelId || trackingCode) {
    // A new link attribution uses the real tracking code; a stored trusted join
    // later supplies the immutable channel ID without caller input.
    if (join && !trackingCode) return null;
    const query = supabase.from('promopush_channels').select('id,campaign_id,tracking_code,channel_type,owner_user_id,is_active,campaign:promopush_campaigns(id,linked_moment_id,status,start_time,end_time)');
    channel = await one(trackingCode ? query.eq('tracking_code',trackingCode) : query.eq('id',channelId));
    campaign = channel?.campaign;
    if (!campaign || channel.campaign_id!==campaign.id ||
        (channelId && channelId!==channel.id) || (campaignId && campaignId!==campaign.id) ||
        (trackingCode && trackingCode!==channel.tracking_code)) return null;
    if (join && channel.is_active!==true) return null;
  } else if (campaignId) {
    campaign = await one(supabase.from('promopush_campaigns').select('id,linked_moment_id,status,start_time,end_time').eq('id',campaignId));
    if (campaign?.id!==campaignId) return null;
  }
  if (!campaign || campaign.linked_moment_id!==momentId) return null;
  if (join && (!isLiveCampaign(campaign) || !await readPublicMoment(supabase,momentId))) return null;
  return { campaign, channel };
}
async function canonicalParticipation(momentId,userId) {
  const row=await one(supabase.from('moment_participants').select('id,moment_id,user_id,status')
    .eq('moment_id',momentId).eq('user_id',userId));
  return validParticipant(row) && row.moment_id===momentId && row.user_id===userId ? row : null;
}
async function storedJoin(participant) {
  const {data,error}=await supabase.from('promopush_events').select(FIELD_LIST)
    .eq('event_type','join').eq('moment_id',participant.moment_id).eq('user_id',participant.user_id)
    .contains('metadata',{source:'server_participation',participant_id:participant.id}).limit(2);
  if (error) throw error;
  if (!Array.isArray(data) || data.length!==1) return null;
  const entry=data[0];
  return entry?.metadata?.source==='server_participation' && entry.metadata.participant_id===participant.id &&
    entry.moment_id===participant.moment_id && entry.user_id===participant.user_id ? entry : null;
}
async function canonicalProof(proofSubmissionId,momentId,userId,join,eventType,moveId) {
  if (!isUuid(proofSubmissionId)) return null;
  const proof=await one(supabase.from('proof_submissions').select('id,moment_id,user_id,submission_state,reviewed_by,reviewed_at,created_at,moment_move_id')
    .eq('id',proofSubmissionId).eq('moment_id',momentId).eq('user_id',userId));
  const joinedAt=Date.parse(join.created_at), submittedAt=Date.parse(proof?.created_at);
  if (!proof || proof.id!==proofSubmissionId || proof.moment_id!==momentId || proof.user_id!==userId ||
      !Number.isFinite(joinedAt) || !Number.isFinite(submittedAt) || submittedAt<joinedAt) return null;
  if (eventType==='proof_submitted') {
    if (!['pending','verified'].includes(proof.submission_state)) return null;
  } else if (proof.submission_state!=='verified' || !isUuid(proof.reviewed_by) ||
      !Number.isFinite(Date.parse(proof.reviewed_at)) || Date.parse(proof.reviewed_at)<submittedAt) return null;
  if (moveId != null && moveId!==proof.moment_move_id) return null;
  if (eventType==='move_completed' && !isUuid(proof.moment_move_id)) return null;
  return proof;
}

function duplicate(error) { return error?.code==='23505' || /duplicate key/i.test(error?.message || ''); }
async function existingOutcome(payload) {
  let q=supabase.from('promopush_events').select(FIELD_LIST).eq('campaign_id',payload.campaign_id)
    .eq('moment_id',payload.moment_id).eq('user_id',payload.user_id).eq('event_type',payload.event_type);
  q=q.contains('metadata',{source:'server_participation',participant_id:payload.metadata.participant_id,join_event_id:payload.metadata.join_event_id});
  q=payload.channel_id?q.eq('channel_id',payload.channel_id):q.is('channel_id',null);
  if(payload.event_type==='move_completed')q=q.eq('move_id',payload.move_id);
  else if(['proof_submitted','proof_verified'].includes(payload.event_type))q=q.eq('proof_submission_id',payload.proof_submission_id);
  else if(payload.event_type==='reward_issued')q=q.eq('reward_id',payload.reward_id);
  else return null;
  return one(q.limit(1));
}
function safeIpHash(request) {
  const secret=process.env.PROMOPILOT_SIGNING_SECRET || process.env.JWT_SECRET;
  return request && secret ? crypto.createHmac('sha256',secret)
    .update(`promopush:${request.ip || ''}:${new Date().toISOString().slice(0,10)}`).digest('hex').slice(0,32) : null;
}

// This is telemetry, not a financial issuance service. Keep all historical
// creator-earning rows untouched. New per-action monetary obligations must
// originate in the canonical funded, atomically reserved settlement path.
async function trackPromoPushEvent({ eventType, momentId=null,userId=null,moveId=null,proofSubmissionId=null,
  rewardId=null, metadata={},request=null,attribution={} }) {
  if (!supabase || !SERVER_EVENTS.has(eventType) || !isUuid(momentId) || !isUuid(userId)) return null;
  try {
    const participant=await canonicalParticipation(momentId,userId);
    if(!participant)return null;
    const priorJoin=await storedJoin(participant);
    let resolved, proof=null;
    if(eventType==='join'){
      // First recorded attribution wins. No backdating or reassignment.
      if(priorJoin)return priorJoin;
      const incoming={...getAttribution({metadata})};
      for(const key of ['campaignId','channelId','trackingCode']){
        if(attribution[key]!=null && incoming[key]!=null && attribution[key]!==incoming[key])return null;
        if(attribution[key]!=null)incoming[key]=attribution[key];
      }
      resolved=await resolveCampaignChannel(incoming,momentId,{join:true});
      // Self promotion is not attributed as customer acquisition.
      if(resolved?.channel?.owner_user_id===userId)return null;
    }else{
      if(!priorJoin)return null;
      // Later caller-supplied campaign, channel, source and proof-bundle
      // attribution cannot redirect a verified outcome to another channel.
      resolved=await resolveCampaignChannel({campaignId:priorJoin.campaign_id,channelId:priorJoin.channel_id},momentId);
      if(!resolved || resolved.channel?.owner_user_id===userId)return null;
      proof=await canonicalProof(proofSubmissionId,momentId,userId,priorJoin,eventType,moveId);
      if(!proof)return null;
      if(eventType==='reward_issued'){
        if(!isUuid(rewardId))return null;
        const reward=await one(supabase.from('rewards').select('id,moment_id,user_id,status').eq('id',rewardId).eq('moment_id',momentId).eq('user_id',userId));
        if(!reward || reward.id!==rewardId || reward.moment_id!==momentId || reward.user_id!==userId || !['earned','claimed','redeemed'].includes(reward.status))return null;
      }
    }
    if(!resolved)return null;
    const {campaign,channel}=resolved;
    const payload={
      campaign_id:campaign.id, channel_id:channel?.id||null,user_id:userId,event_type:eventType,moment_id:momentId,
      move_id:proof?.moment_move_id||null,proof_submission_id:proof?.id||null,
      reward_id:eventType==='reward_issued'?rewardId:null,
      user_agent:String(request?.headers?.['user-agent']||'').slice(0,500)||null,
      referrer:safeReferrerOrigin(request?.headers?.referer),ip_hash:safeIpHash(request),
      metadata:{source:'server_participation',participant_id:participant.id,...(priorJoin?{join_event_id:priorJoin.id}:{})},
    };
    let {data,error}=await supabase.from('promopush_events').insert(payload).select(FIELD_LIST).single();
    if(error && duplicate(error))data=eventType==='join'?await storedJoin(participant):await existingOutcome(payload);
    if(error&&!data)throw error;
    if(!data)return null;
    const demandType={join:'joined',proof_submitted:'proof_submitted',proof_verified:'proof_verified'}[eventType];
    if(demandType){
      try{
        await demandEventService.recordEvent({
          idempotencyKey:eventType==='join'?`demand:joined:${momentId}:${userId}`:`demand:${eventType==='proof_submitted'?'proof-submitted':'proof-verified'}:${proof.id}`,
          promoPushCampaignId:data.campaign_id,momentId,actorUserId:userId,eventType:demandType,
          sourceSystem:'promopush_events',sourceReference:data.id,channel:'promopush',
          verified:eventType!=='proof_submitted',properties:{channel_id:data.channel_id},
        });
      }catch(e){console.warn('[PromoPushTracking] demand mirror skipped');}
    }
    return data;
  } catch(error) {
    console.warn('[PromoPushTracking] event skipped');
    return null;
  }
}

module.exports={getAttribution,trackPromoPushEvent};
