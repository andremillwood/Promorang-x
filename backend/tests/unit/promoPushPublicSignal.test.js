const express = require('express');
const request = require('supertest');
jest.mock('../../lib/supabase', () => ({supabase:{from:jest.fn(),rpc:jest.fn(), auth:{getUser:jest.fn()}}}));
jest.mock('../../services/roleService',()=>({}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>next(),requirePlatformAdmin:(req,res,next)=>next()}));
jest.mock('../../services/publicMomentRead',()=>({readPublicMoment:jest.fn()}));
const {supabase}=require('../../lib/supabase');
const {readPublicMoment}=require('../../services/publicMomentRead');
const {safeReferrerOrigin}=require('../../services/promoPushEventBoundary');
const app=express();app.use(express.json());app.use(require('../../api/promopush'));
const campaignId='11111111-1111-1111-1111-111111111111', channelId='22222222-2222-2222-2222-222222222222', momentId='33333333-3333-3333-3333-333333333333', otherId='44444444-4444-4444-4444-444444444444';
let campaign,channel,inserted;
beforeEach(()=>{
 jest.clearAllMocks();
 campaign={id:campaignId,linked_moment_id:momentId,status:'active',start_time:'2020-01-01',end_time:'2099-01-01',geo_center_lat:18,geo_center_lng:-76,geo_radius_meters:100};
 channel={id:channelId,campaign_id:campaignId,campaign,tracking_code:'test-code',is_active:true,owner_user_id:otherId,reward_per_verified_action:50,moment_entry_endpoint:'/moments/'+momentId};
 inserted=[];
 readPublicMoment.mockResolvedValue({id:momentId});
 supabase.auth.getUser.mockResolvedValue({data:{user:{id:otherId}}});
 supabase.rpc.mockResolvedValue({data:50,error:null});
 supabase.from.mockImplementation(table=>{
  if(table==='promopush_channels'||table==='promopush_campaigns')return {select:()=>({eq:()=>({maybeSingle:async()=>({data:table==='promopush_channels'?channel:campaign,error:null})})})};
  if(table==='promopush_events')return {insert:payload=>{inserted.push(payload);return {select:()=>({single:async()=>({data:{id:'synthetic',event_type:payload.event_type,campaign_id:payload.campaign_id},error:null})}),then:resolve=>resolve({error:null})}}};
  throw Error('Unexpected table '+table);
 });
});
const post=(body)=>request(app).post('/events').send(body);
test.each(['join','move_completed','proof_submitted','proof_verified','reward_issued','garbage',null])('rejects public authoritative/unknown event %s before DB access',async event_type=>{
 expect((await post({event_type,tracking_code:'test-code'})).status).toBe(400);
 expect(supabase.from).not.toHaveBeenCalled();
});
test('records only a bounded public signal, no caller identity or proof metadata',async()=>{
 const r=await request(app).post('/events').set('Referer','https://example.com/private?token=secret#proof').send({tracking_code:'test-code',event_type:'click',user_id:otherId,metadata:{proof_submission_id:otherId,reward_id:otherId,moment_id:otherId,private:'secret'}});
 expect(r.status).toBe(201);
 expect(inserted).toHaveLength(1);
 expect(inserted[0]).toMatchObject({campaign_id:campaignId,channel_id:channelId,user_id:null,moment_id:momentId,referrer:'https://example.com',metadata:{source:'public_signal'}});
 expect(inserted[0]).not.toHaveProperty('proof_submission_id'); expect(inserted[0]).not.toHaveProperty('reward_id');
 expect(supabase.from).not.toHaveBeenCalledWith('promopush_creator_earnings');
});
test.each([{campaign_id:otherId},{channel_id:otherId},{tracking_code:'not-the-code'}])('rejects conflicting references %j',async patch=>{
 expect((await post({tracking_code:'test-code',event_type:'click',...patch})).status).toBe(400);
 expect(inserted).toHaveLength(0);
});
test.each(['draft','paused'])('rejects %s campaign',async status=>{campaign.status=status; expect((await post({event_type:'click',tracking_code:'test-code'})).status).toBe(409);expect(inserted).toHaveLength(0)});
test('rejects expired campaign and independent inactive channel',async()=>{
 campaign.end_time='2021-01-01';expect((await post({event_type:'click',tracking_code:'test-code'})).status).toBe(409);
 campaign.end_time='2099-01-01';channel.is_active=false;expect((await post({event_type:'scan',tracking_code:'test-code'})).status).toBe(409);expect(inserted).toHaveLength(0);
});
test('campaign-only public signal must resolve actual campaign and public parent',async()=>{
 readPublicMoment.mockResolvedValueOnce(null);expect((await post({event_type:'impression',campaign_id:campaignId})).status).toBe(409);
 expect(inserted).toHaveLength(0);
 expect((await post({event_type:'impression',campaign_id:campaignId})).status).toBe(201);
 expect(inserted[0].channel_id).toBeNull();expect(inserted[0].moment_id).toBe(momentId);
});
test('anonymous invalid bearer cannot impersonate or downgrade',async()=>{
 supabase.auth.getUser.mockResolvedValue({error:Error('invalid'),data:{user:null}});
 expect((await request(app).post('/events').set('Authorization','Bearer invalid').send({event_type:'click',campaign_id:campaignId})).status).toBe(401);
 expect(inserted).toHaveLength(0);
});
test('valid bearer is only trusted identity',async()=>{
 expect((await request(app).post('/events').set('Authorization','Bearer test').send({event_type:'click',campaign_id:campaignId,user_id:'forged'})).status).toBe(201);
 expect(inserted[0].user_id).toBe(otherId);
});
test('geo signal stores only bounded radius decision not precise coordinates',async()=>{
 expect((await post({event_type:'geo_interaction',tracking_code:'test-code',latitude:18,longitude:-76})).status).toBe(201);
 expect(inserted[0].within_radius).toBe(true);expect(inserted[0]).not.toHaveProperty('latitude');expect(inserted[0]).not.toHaveProperty('longitude');expect(inserted[0]).not.toHaveProperty('distance_meters');
 expect((await post({event_type:'geo_interaction',tracking_code:'test-code',latitude:181,longitude:0})).status).toBe(400);
});
test('entry uses canonical public parent and strips sensitive referrer',async()=>{
 readPublicMoment.mockResolvedValueOnce(null);expect((await request(app).get('/entry/test-code')).status).toBe(409);
 expect((await request(app).get('/entry/test-code?event=scan').set('Referer','https://example.com/?token=test')).status).toBe(200);
 expect(inserted[0]).toMatchObject({event_type:'scan',referrer:'https://example.com',moment_id:momentId});
});
test.each(['javascript:alert(1)','https://user:password@example.com/private','bad',null])('drops unsafe referrer %s',ref=>expect(safeReferrerOrigin(ref)).toBeNull());
