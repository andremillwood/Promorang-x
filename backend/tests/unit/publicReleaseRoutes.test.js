const express=require('express');
const request=require('supertest');
const mockRead=jest.fn(),mockAuth=jest.fn(),mockList=jest.fn(),mockRecord=jest.fn(),mockCreate=jest.fn(),mockAsset=jest.fn(),mockStatus=jest.fn();
let mockAccount;
const actor='11111111-1111-4111-8111-111111111111';
const id='22222222-2222-4222-8222-222222222222';
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>mockAuth(req,res,next)}));
jest.mock('../../lib/supabase',()=>({supabase:{fixture:true}}));
jest.mock('../../services/publicReleaseDirectory',()=>({readPublicReleases:(...args)=>mockRead(...args)}));
jest.mock('../../services/contentDistributionService',()=>({listCampaigns:(...args)=>mockList(...args),recordAction:(...args)=>mockRecord(...args),createCampaign:(...args)=>mockCreate(...args),addAsset:(...args)=>mockAsset(...args),updateCampaignStatus:(...args)=>mockStatus(...args)}));
const app=express();
app.use(express.json());
app.use('/content-distribution',require('../../api/content-distribution'));
const root='/content-distribution';
const fixture={id,title:'Public fixture',status:'active',content_distribution_assets:[]};
beforeEach(()=>{
 jest.clearAllMocks();
 mockRead.mockResolvedValue([fixture]);
 mockAccount={id:actor};
 mockCreate.mockResolvedValue({id,status:"draft"});mockAsset.mockResolvedValue({id});mockStatus.mockResolvedValue({id,status:"active"});
 mockList.mockResolvedValue([{id,status:'draft'}]);
 mockAuth.mockImplementation((req,res,next)=>{
   if(req.headers.authorization!=='Bearer synthetic-valid')return res.status(401).json({success:false});
   req.user=mockAccount;next();
 });
});
test('guest reads only the public projection, private caching',async()=>{
 const r=await request(app).get(root+'/campaigns');
 expect(r.status).toBe(200);expect(r.body.data).toEqual([fixture]);
 expect(r.headers['cache-control']).toBe('private, no-store');
 expect(r.headers.vary).toContain('Authorization');
 expect(mockRead).toHaveBeenCalledWith({fixture:true},{actorId:null,limit:undefined});
 expect(mockList).not.toHaveBeenCalled();expect(mockAuth).not.toHaveBeenCalled();
});
test.each(['all','draft','paused','active&status=all'])('public status %s rejected before storage',async status=>{
 expect((await request(app).get(root+'/campaigns?status='+status)).status).toBe(400);
 expect(mockRead).not.toHaveBeenCalled();expect(mockList).not.toHaveBeenCalled();
});
test('verified actor only, ignores caller actor filters',async()=>{
 const r=await request(app).get(root+'/campaigns?actorId=untrusted').set('Authorization','Bearer synthetic-valid');
 expect(r.status).toBe(200);
 expect(mockRead).toHaveBeenCalledWith({fixture:true},{actorId:actor,limit:undefined});
});
test.each(['Bearer invalid','Basic synthetic',''])('invalid explicit auth never downgrades to guest: %s',async authorization=>{
 const r=await request(app).get(root+'/campaigns/'+id).set('Authorization',authorization);
 expect(r.status).toBe(401);expect(mockRead).not.toHaveBeenCalled();
});
test('missing or non-public detail is 404; read failure is unavailable',async()=>{
 mockRead.mockResolvedValueOnce([]);
 expect((await request(app).get(root+'/campaigns/'+id)).status).toBe(404);
 mockRead.mockRejectedValueOnce(new Error('private diagnostic'));
 const r=await request(app).get(root+'/campaigns/'+id);
 expect(r.status).toBe(503);expect(r.body).not.toHaveProperty('data');
 expect(JSON.stringify(r.body)).not.toContain('private diagnostic');
});
test.each(['context','leaderboard'])('%s returns no unverified joined data',async suffix=>{
 const url=root+'/campaigns/'+id+'/'+suffix;
 const r=await request(app).get(url);
 expect(r.status).toBe(503);expect(r.body).not.toHaveProperty('data');
 mockRead.mockResolvedValueOnce([]);
 expect((await request(app).get(url)).status).toBe(404);
});
test('owner draft list still authenticated and scoped',async()=>{
 expect((await request(app).get(root+'/me/campaigns')).status).toBe(401);
 const r=await request(app).get(root+'/me/campaigns?status=all').set('Authorization','Bearer synthetic-valid');
 expect(r.status).toBe(200);expect(mockList).toHaveBeenCalledWith({ownerId:actor,status:'all',limit:undefined});
 expect(mockRead).not.toHaveBeenCalled();
});
test('generic caller-supplied proof/award action does not issue value',async()=>{
 const r=await request(app).post(root+'/campaigns/'+id+'/actions').set('Authorization','Bearer synthetic-valid').send({action_type:'proof_verified',value_amount:500});
 expect(r.status).toBe(503);expect(r.body.code).toBe('CONTENT_ACTION_HELD');
 expect(mockRecord).not.toHaveBeenCalled();
});

test('self-selected role cannot publish or attach asset merely as a category',async()=>{
 mockAccount={id:actor,role:"brand",roles:[],is_verified:true};
 const headers="Bearer synthetic-valid";
 expect((await request(app).post(root+"/campaigns").set("Authorization",headers).send({title:"Fixture"})).status).toBe(403);
 expect((await request(app).post(root+"/campaigns/"+id+"/assets").set("Authorization",headers).send({title:"Fixture"})).status).toBe(403);
 expect((await request(app).patch(root+"/campaigns/"+id+"/status").set("Authorization",headers).send({status:"active",rights_confirmed:true})).status).toBe(403);
 expect(mockCreate).not.toHaveBeenCalled();expect(mockAsset).not.toHaveBeenCalled();expect(mockStatus).not.toHaveBeenCalled();
});
test('verified creator workflow passes true attestation only when asked; pause needs no new privilege',async()=>{
 mockAccount={id:actor,roles:["creator"],is_verified:true};
 const body={title:"Fixture",status:"draft",metadata:{release_kind:"song",source_platform:"external"}};
 const headers="Bearer synthetic-valid";
 expect((await request(app).post(root+"/campaigns").set("Authorization",headers).send(body)).status).toBe(201);
 expect(mockCreate).toHaveBeenCalledWith(actor,body);
 expect((await request(app).patch(root+"/campaigns/"+id+"/status").set("Authorization",headers).send({status:"active",rights_confirmed:true})).status).toBe(200);
 expect(mockStatus).toHaveBeenCalledWith(id,"active",actor,true);
 mockAccount={id:actor,roles:[],is_verified:true};
 expect((await request(app).patch(root+"/campaigns/"+id+"/status").set("Authorization",headers).send({status:"paused"})).status).toBe(200);
 expect(mockStatus).toHaveBeenCalledWith(id,"paused",actor,false);
});
