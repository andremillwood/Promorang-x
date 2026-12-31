jest.mock('../../lib/supabase',()=>({supabase:{from:jest.fn()}}));
jest.mock('../../services/publicMomentRead',()=>({readPublicMoment:jest.fn()}));
jest.mock('../../services/demandEventService',()=>({recordEvent:jest.fn()}));
const {supabase}=require('../../lib/supabase');
const {readPublicMoment}=require('../../services/publicMomentRead');
const {recordEvent}=require('../../services/demandEventService');
const {trackPromoPushEvent}=require('../../services/promoPushTrackingService');
const ids={
 user:'11111111-1111-1111-1111-111111111111',moment:'22222222-2222-2222-2222-222222222222',
 participant:'33333333-3333-3333-3333-333333333333',campaign:'44444444-4444-4444-4444-444444444444',
 channel:'55555555-5555-5555-5555-555555555555',creator:'66666666-6666-6666-6666-666666666666',
 proof:'77777777-7777-7777-7777-777777777777',reviewer:'88888888-8888-8888-8888-888888888888',
 move:'99999999-9999-9999-9999-999999999999',reward:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
 other:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',join:'cccccccc-cccc-cccc-cccc-cccccccccccc'
};
const {user,moment,participant,campaign,channel,creator,proof,reviewer,move,reward,other,join}=ids;
let tables, inserts, duplicateNext;
beforeEach(()=>{
 jest.clearAllMocks();
 const c={id:campaign,linked_moment_id:moment,status:'active',start_time:'2020-01-01',end_time:'2099-01-01'};
 tables={
  moment_participants:[{id:participant,moment_id:moment,user_id:user,status:'joined'}],
  promopush_campaigns:[c],
  promopush_channels:[{id:channel,campaign_id:campaign,tracking_code:'creator-code',campaign:c,channel_type:'creator_link',owner_user_id:creator,is_active:true,reward_per_verified_action:20}],
  promopush_events:[],
  proof_submissions:[{id:proof,moment_id:moment,user_id:user,submission_state:'verified',reviewed_by:reviewer,reviewed_at:'2026-12-30T14:00:00Z',created_at:'2026-12-30T12:00:00Z',moment_move_id:move}],
  rewards:[{id:reward,moment_id:moment,user_id:user,status:'earned'}],
 };
 inserts=[]; duplicateNext=false;
 const canonicalRows=(table,filters)=>tables[table].filter(r=>filters.every(fn=>fn(r)));
 supabase.from.mockImplementation(table=>{
  if(!tables[table])throw Error('unexpected table '+table);
  let filters=[],limit=Infinity,payload=null;
  const q={select(){return q},eq(k,v){filters.push(r=>r[k]===v);return q},is(k,v){filters.push(r=>r[k]===v);return q},
    contains(k,v){filters.push(r=>Object.entries(v).every(([a,b])=>r[k]?.[a]===b));return q},limit(v){limit=v;return q},
    insert(v){payload=v;inserts.push({table,payload});return q},
    async maybeSingle(){const data=canonicalRows(table,filters).slice(0,limit);return {data:data.length===1?data[0]:null,error:data.length>1?Error('ambiguous'):null}},
    async single(){if(duplicateNext){duplicateNext=false;return {data:null,error:{code:'23505'}}}
      const data={...payload,id:payload.event_type==='join'?join:other,created_at:payload.event_type==='join'?'2026-12-30T10:00:00Z':'2026-12-30T15:00:00Z'};
      tables[table].push(data);return {data,error:null}},
    then(resolve){return resolve({data:canonicalRows(table,filters).slice(0,limit),error:null})},
  };
  return q;
 });
 readPublicMoment.mockResolvedValue({id:moment});
 recordEvent.mockResolvedValue({id:'synthetic'});
});
const joinInput={eventType:'join',momentId:moment,userId:user,metadata:{promopush_campaign_id:campaign,promopush_channel_id:channel,promopush_tracking_code:'creator-code'}};
const verifiedInput={eventType:'proof_verified',momentId:moment,userId:user,proofSubmissionId:proof};
async function establish(){const row=await trackPromoPushEvent(joinInput);expect(row?.id).toBe(join);return row}
test('canonical join stores only server participant association and strips referrer/proof metadata',async()=>{
 const row=await trackPromoPushEvent({...joinInput,metadata:{...joinInput.metadata,raw_private:'private',evidence_url:'secret',reward_id:other},request:{headers:{referer:'https://example.com/private?token=secret','user-agent':'test'},ip:'127.0.0.1'}});
 expect(row.id).toBe(join);
 expect(inserts[0].payload).toMatchObject({campaign_id:campaign,channel_id:channel,moment_id:moment,user_id:user,metadata:{source:'server_participation',participant_id:participant},referrer:'https://example.com',proof_submission_id:null,reward_id:null});
 expect(inserts[0].payload.metadata).not.toHaveProperty('raw_private');
 expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({verified:true,promoPushCampaignId:campaign,eventType:'joined'}));
});
test.each([
 {promopush_campaign_id:other,promopush_channel_id:channel,promopush_tracking_code:'creator-code'},
 {promopush_campaign_id:campaign,promopush_channel_id:other,promopush_tracking_code:'creator-code'},
 {promopush_tracking_code:'missing'},
 {promopush_channel_id:channel},
 {campaign_id:campaign}
])('rejects mismatched or unsupported join attribution %j',async metadata=>{
 expect(await trackPromoPushEvent({...joinInput,metadata})).toBeNull();expect(inserts).toHaveLength(0);
});
test('rejects private, expired, wrong moment, self and cancelled participation',async()=>{
 readPublicMoment.mockResolvedValueOnce(null);expect(await trackPromoPushEvent(joinInput)).toBeNull();
 const c=tables.promopush_campaigns[0];c.end_time='2020-01-02';expect(await trackPromoPushEvent(joinInput)).toBeNull();
 c.end_time='2099-01-01';c.linked_moment_id=other;expect(await trackPromoPushEvent(joinInput)).toBeNull();
 c.linked_moment_id=moment;tables.promopush_channels[0].owner_user_id=user;expect(await trackPromoPushEvent(joinInput)).toBeNull();
 tables.promopush_channels[0].owner_user_id=creator;tables.moment_participants[0].status='cancelled';expect(await trackPromoPushEvent(joinInput)).toBeNull();
 expect(inserts).toHaveLength(0);
});
test('proof without trusted join, historical unmarked join, ambiguous trusted joins denied',async()=>{
 expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 tables.promopush_events.push({id:join,event_type:'join',moment_id:moment,user_id:user,campaign_id:campaign,channel_id:channel,metadata:{source:'public'},created_at:'2026-12-30T10:00:00Z'});
 expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 await establish();
 tables.promopush_events.push({...tables.promopush_events[1],id:other});
 expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
});
test('proof uses immutable original join despite malicious later links; late verified review allowed; no earnings writer',async()=>{
 await establish();
 tables.promopush_campaigns[0].status='completed';
 tables.promopush_channels[0].is_active=false;
 const row=await trackPromoPushEvent({...verifiedInput,metadata:{promopush_campaign_id:other,promopush_channel_id:other,proof:'private'},rewardId:other});
 expect(row).toMatchObject({campaign_id:campaign,channel_id:channel,moment_id:moment,user_id:user,proof_submission_id:proof,reward_id:null,move_id:move,metadata:{source:'server_participation',participant_id:participant,join_event_id:join}});
 expect(supabase.from).not.toHaveBeenCalledWith('promopush_creator_earnings');
 expect(recordEvent).toHaveBeenLastCalledWith(expect.objectContaining({verified:true,eventType:'proof_verified',promoPushCampaignId:campaign}));
});
test('pending, fake, wrong actor, wrong moment, backdated and unreviewed proof cannot verify',async()=>{
 await establish();
 const p=tables.proof_submissions[0];
 p.submission_state='pending';expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 expect(await trackPromoPushEvent({...verifiedInput,eventType:'move_completed',moveId:move})).toBeNull();
 p.submission_state='verified';p.reviewed_by=null;expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 p.reviewed_by=reviewer;p.user_id=other;expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 p.user_id=user;p.moment_id=other;expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 p.moment_id=moment;p.created_at='2026-12-29T12:00:00Z';expect(await trackPromoPushEvent(verifiedInput)).toBeNull();
 expect(inserts).toHaveLength(1);
});
test('pending proof submission is informational; verified move and matching reward require actual evidence',async()=>{
 await establish();const p=tables.proof_submissions[0];p.submission_state='pending';
 const submitted=await trackPromoPushEvent({...verifiedInput,eventType:'proof_submitted',moveId:move});
 expect(submitted?.event_type).toBe('proof_submitted');expect(recordEvent).toHaveBeenLastCalledWith(expect.objectContaining({verified:false}));
 p.submission_state='verified';
 expect(await trackPromoPushEvent({...verifiedInput,eventType:'move_completed',moveId:other})).toBeNull();
 expect((await trackPromoPushEvent({...verifiedInput,eventType:'move_completed',moveId:move}))?.move_id).toBe(move);
 expect(await trackPromoPushEvent({...verifiedInput,eventType:'reward_issued',rewardId:other})).toBeNull();
 expect((await trackPromoPushEvent({...verifiedInput,eventType:'reward_issued',rewardId:reward}))?.reward_id).toBe(reward);
 expect(supabase.from).not.toHaveBeenCalledWith('promopush_creator_earnings');
});
test('first join attribution is immutable and duplicate outcome returns only matching persisted record',async()=>{
 await establish();
 const retry=await trackPromoPushEvent({...joinInput,metadata:{promopush_campaign_id:other}});
 expect(retry?.campaign_id).toBe(campaign);expect(inserts).toHaveLength(1);
 const first=await trackPromoPushEvent(verifiedInput);duplicateNext=true;
 const second=await trackPromoPushEvent(verifiedInput);expect(second).toEqual(first);
 expect(tables.promopush_events).toHaveLength(2);
});
