jest.mock('../../services/offerService',()=>({createOffer:jest.fn(),directClaim:jest.fn()}));
jest.mock('../../lib/supabase',()=>({supabase:null}));
const offerService=require('../../services/offerService');
const {createPeopleExperienceService}=require('../../services/peopleExperienceService');
const offerId='00000000-0000-0000-0002-000000000011',momentId='00000000-0000-0000-0002-000000000012',missionId='00000000-0000-4000-8000-000000000013',campaignId='00000000-0000-4000-8000-000000000014';
const publicMoment={id:momentId,status:'scheduled',is_active:true,visibility:'open',content_origin:'stakeholder_created'};
function fixture(){
 const reads=[],writes=[];
 const rows={offers:[{id:offerId,owner_user_id:'issuer',owner_type:'merchant',title:'Stored offer',description:'Issuer terms',status:'active',quantity_total:5,quantity_reserved:1,quantity_redeemed:1,per_user_limit:1,starts_at:'2020-01-01',ends_at:null,reward_type:'voucher'}],offer_distributions:[{id:'distribution',offer_id:offerId,channel:'direct',is_active:true,source_id:null,qualification_rules:{},allocation_limit:null,allocation_count:0}],content_missions:[{id:missionId,moment_id:momentId,title:'Real public mission',action_text:'Do the mission',status:'live',metadata:{},reward_points:10}],view_public_moment_directory:[publicMoment],moments:[publicMoment],community_drops:[],verified_actions:[]};
 const db={reads,writes,rows,from(table){
  reads.push(table);
  if(table==='campaigns')throw Error('Legacy campaign listing must not be used');
  let current=rows[table]||[],created=null;
  const b={select(){return b},eq(k,v){current=current.filter(x=>x[k]===v);return b},in(k,v){current=current.filter(x=>v.includes(x[k]));return b},order(){return b},limit(){return b},maybeSingle(){return Promise.resolve({data:current[0]||null,error:null})},insert(v){writes.push({table,value:v});created={...v,id:'record',slug:v.slug||'fixture'};return b},single(){return Promise.resolve({data:created||current[0]||null,error:null})},then(resolve){return resolve({data:created?[created]:current,error:null})}};return b;
 }};return db;
}
beforeEach(()=>jest.resetAllMocks());
test('no unsupported campaign query; published mission remains discoverable but cannot represent a shareable benefit',async()=>{
 const db=fixture();const rows=await createPeopleExperienceService(db).getOpportunities('participant');
 expect(db.reads).not.toContain('campaigns');expect(rows.map(x=>x.sourceKind)).toEqual(['offer','mission']);
 expect(rows[0]).toMatchObject({id:'offer:'+offerId,title:'Stored offer',remaining:3,shareable:true});
 expect(rows[1]).toMatchObject({id:'mission:'+missionId,momentId,shareable:false});
 expect(db.writes).toEqual([]);
});
test.each(['campaign:'+campaignId,'mission:'+missionId,'offer:'+offerId+':spoof','offer:malformed',null])('legacy take route cannot create a custom offer for %s',async id=>{
 const db=fixture();await expect(createPeopleExperienceService(db).takeOpportunity('actor',id)).rejects.toThrow('Only a direct offer can be shared');
 expect(offerService.createOffer).not.toHaveBeenCalled();expect(db.reads).toEqual([]);expect(db.writes).toEqual([]);
});
test.each([
 {sourceKind:'campaign',sourceId:campaignId},{sourceKind:'MISSION',sourceId:missionId,offerId},
 {sourceOpportunityId:'campaign:'+campaignId},{sourceOpportunityId:'mission:'+missionId},
 {sourceOpportunityId:'offer:'+offerId,sourceKind:'offer',sourceId:campaignId,offerId},
 {sourceKind:'offer',sourceId:offerId},{sourceKind:'offer',sourceId:campaignId,offerId},
])('direct drop create cannot bypass opportunity authority using source metadata',async input=>{
 const db=fixture();await expect(createPeopleExperienceService(db).createDrop('actor',{title:'Fake funded work',kind:'custom',...input})).rejects.toThrow();
 expect(offerService.createOffer).not.toHaveBeenCalled();expect(db.writes).toEqual([]);
});
test('valid direct offer take links the existing offer and never creates a new offer',async()=>{
 const db=fixture();const svc=createPeopleExperienceService(db);const r=await svc.takeOpportunity('actor','offer:'+offerId);
 expect(r.drop.offer_id).toBe(offerId);expect(r.drop.title).toBe('Stored offer');
 expect(db.writes.find(x=>x.table==='community_drops').value.attribution).toMatchObject({source_kind:'offer',source_id:offerId,source_opportunity_id:'offer:'+offerId});
 expect(offerService.createOffer).not.toHaveBeenCalled();
});

test('linked share respects the actual issuer title, first direct allocation and bounded stock',async()=>{
 const db=fixture();db.rows.offer_distributions[0].allocation_limit=2;db.rows.offer_distributions[0].allocation_count=1;
 const service=createPeopleExperienceService(db);
 await expect(service.createDrop('actor',{offerId,title:'Spoofed title',audience:'first_x',audienceLimit:2})).rejects.toThrow('Not enough');
 expect(db.writes).toEqual([]);
 const drop=await service.createDrop('actor',{offerId,title:'Spoofed title',audience:'everyone'});
 expect(drop.title).toBe('Stored offer');expect(drop.remaining).toBe(1);
});
test('expired or constrained first allocation cannot be replaced by a later one',async()=>{
 const db=fixture();db.rows.offer_distributions[0].qualification_rules={proof_required:true};
 db.rows.offer_distributions.push({...db.rows.offer_distributions[0],id:'second',qualification_rules:{},allocation_count:0});
 await expect(createPeopleExperienceService(db).createDrop('actor',{offerId,title:'Fake',audience:'everyone'})).rejects.toThrow('not available');
 expect(db.writes).toEqual([]);
});
test('existing public Drop presentation reads current canonical title and depleted inventory',async()=>{
 const db=fixture();db.rows.community_drops.push({id:'drop',slug:'fixture',creator_id:'sharer',offer_id:offerId,title:'stale label',status:'active',remaining:5,perk_kind:'custom'});
 db.rows.offers[0].quantity_reserved=5;db.rows.offers[0].quantity_redeemed=0;
 const data=await createPeopleExperienceService(db).getDrop('fixture');
 expect(data.title).toBe('Stored offer');expect(data.available).toBe(false);expect(data.remaining).toBe(0);
});
test.each([{kind:'points'},{kind:'promokey'},{kind:'unknown'},{kind:'merchant',audience:'specific'},{kind:'custom',audience:'first_x',audienceLimit:0}])('invalid offerless/financial/audience input creates no offer or Drop',async options=>{
 const db=fixture();await expect(createPeopleExperienceService(db).createDrop('actor',{title:'Unbacked item',...options})).rejects.toThrow();
 expect(offerService.createOffer).not.toHaveBeenCalled();expect(db.writes).toEqual([]);
});
