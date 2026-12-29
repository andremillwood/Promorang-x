const mockFrom=jest.fn();
jest.mock('../../lib/supabase',()=>({supabase:{from:(...args)=>mockFrom(...args)}}));
jest.mock('../../services/promoShareService',()=>({}));
const svc=require('../../services/contentDistributionService');
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333',aid='44444444-4444-4444-8444-444444444444';
const draft={title:'Fixture',metadata:{release_kind:'song',source_platform:'external'},status:'draft'};
const asset={id:aid,campaign_id:id,title:'Fixture asset',asset_type:'link',status:'active',target_url:'https://example.invalid/song'};
const record={id,owner_id:owner,title:'Fixture',description:null,status:'draft',objective_type:'content_launch',metadata:draft.metadata,budget_amount:0,budget_currency:'USD',gems_budget_spent:0,reward_config:{base_points:0,points_by_action:{}},promoshare_config:{enabled:false,actions:[],entries_per_action:0},attribution_config:{}};
let calls, row, assets;
beforeEach(()=>{
 calls=[];row={...record};assets=[asset];mockFrom.mockReset();
 mockFrom.mockImplementation(table=>{
  const call={table,filters:[],insert:null,update:null};calls.push(call);
  const q={select:()=>q,eq:(...args)=>{call.filters.push(args);return q},limit:()=>q,insert:data=>{call.insert=data;return q},update:data=>{call.update=data;return q},
   maybeSingle:async()=>({data:row,error:null}),
   single:async()=>({data:{...row,...call.insert,...call.update},error:null}),
   then:(resolve,reject)=>Promise.resolve({data:assets,error:null}).then(resolve,reject)};
  return q;
 });
});
test('create draft payload contains authenticated actor and no caller-controlled authority',async()=>{
 const out=await svc.createCampaign(owner,draft);
 expect(out.status).toBe('draft');
 expect(calls[0].insert).toMatchObject({owner_id:owner,status:'draft',budget_amount:0,promoshare_config:{enabled:false}});
 expect(calls[0].insert.metadata).not.toHaveProperty('publication_authority');
});
test('protected draft fields rejected before persistence',async()=>{
 await expect(svc.createCampaign(owner,{...draft,linked_moment_id:other})).rejects.toThrow();
 expect(calls).toHaveLength(0);
});
test('only actual draft owner can attach a safe link; real relation and safe record inserted',async()=>{
 await expect(svc.addAsset(id,{title:'Fixture asset',asset_type:'link',target_url:asset.target_url},other)).rejects.toThrow('Not authorized');
 expect(calls).toHaveLength(1);calls=[];
 await svc.addAsset(id,{title:'Fixture asset',asset_type:'link',target_url:asset.target_url},owner);
 expect(calls[1].insert).toMatchObject({campaign_id:id,target_url:asset.target_url,status:'active'});
 expect(calls[1].insert).not.toHaveProperty('creator_id');
 row.status='active';calls=[];
 await expect(svc.addAsset(id,{title:'Fixture asset',asset_type:'link',target_url:asset.target_url},owner)).rejects.toThrow('draft');
 expect(calls).toHaveLength(1);
});
test('activation checks owner, active child, explicit rights, and updates only same owner record',async()=>{
 await expect(svc.updateCampaignStatus(id,'active',other,true)).rejects.toThrow('Not authorized');expect(calls).toHaveLength(1);calls=[];
 await expect(svc.updateCampaignStatus(id,'active',owner,false)).rejects.toThrow('Confirm');expect(calls.every(c=>!c.update)).toBe(true);calls=[];
 assets=[];await expect(svc.updateCampaignStatus(id,'active',owner,true)).rejects.toThrow('Attach');expect(calls.every(c=>!c.update)).toBe(true);calls=[];
 assets=[asset];await svc.updateCampaignStatus(id,'active',owner,true);
 expect(calls[1].filters).toContainEqual(['campaign_id',id]);expect(calls[1].filters).toContainEqual(['status','active']);
 expect(calls[2].filters).toContainEqual(['owner_id',owner]);expect(calls[2].filters).toContainEqual(['id',id]);
 expect(calls[2].update).toMatchObject({status:'active',metadata:{publication_authority:'owner_attested_v1'}});
});
test('unpublish remains owner-scoped, does not need a new rights attestation',async()=>{
 row.status='active';await svc.updateCampaignStatus(id,'paused',owner,false);
 expect(calls[1].update).toMatchObject({status:'paused'});
 expect(calls[1].update).not.toHaveProperty('metadata');
 expect(calls[1].filters).toEqual([['id',id],['owner_id',owner]]);
});
