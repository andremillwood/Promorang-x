const express = require('express');
const request = require('supertest');
const mockActor='11111111-1111-4111-8111-111111111111';
jest.mock('../../lib/supabase',()=>({supabase:{rpc:jest.fn()}}));
jest.mock('../../middleware/auth',()=>({
  requireAuth:(req,res,next)=>{
    if(!req.headers.authorization)return res.sendStatus(401);
    req.user={id:mockActor,email:' Member@example.invalid ',is_verified:req.headers.authorization==='verified'};
    next();
  }
}));
const {supabase}=require('../../lib/supabase');
const app=express();app.use(express.json());app.use(require('../../api/privacy'));
const receipt={id:'receipt',status:'pending',requested_at:'2026-12-24T00:00:00Z'};
beforeEach(()=>{supabase.rpc.mockReset();supabase.rpc.mockReturnValue({single:jest.fn().mockResolvedValue({data:receipt,error:null})});});
test('public submission returns generic acknowledgement and never exposes receipt or accepts actor override',async()=>{
 const result=await request(app).post('/account-deletion-requests').send({email:' Example@EXAMPLE.invalid ',reason:'r',user_id:mockActor,status:'completed'});
 expect(result.status).toBe(202); expect(result.body.request).toBeUndefined();
 expect(supabase.rpc).toHaveBeenCalledWith('submit_account_deletion_request',{p_user_id:null,p_email:'example@example.invalid',p_source:'web',p_reason:'r'});
});
test('public honeypot does not write or reveal request state',async()=>{
 const result=await request(app).post('/account-deletion-requests').send({email:'a@example.invalid',company:'bot'});
 expect(result.status).toBe(202); expect(supabase.rpc).not.toHaveBeenCalled();
});
test('authenticated request requires verified auth account and only maps actor from authorization',async()=>{
 expect((await request(app).post('/account-deletion-requests/authenticated').send({})).status).toBe(401);
 expect((await request(app).post('/account-deletion-requests/authenticated').set('Authorization','unverified').send({})).status).toBe(400);
 expect(supabase.rpc).not.toHaveBeenCalled();
 const result=await request(app).post('/account-deletion-requests/authenticated').set('Authorization','verified').send({email:'other@example.invalid',user_id:'someoneElse',status:'completed',reason:'r'});
 expect(result.status).toBe(202); expect(result.body.request).toEqual(receipt);
 expect(result.body.message).toContain('has not yet been deleted');
 expect(result.body.message).toContain('published guidance');
 expect(result.body.message).not.toContain('We will complete');
 expect(supabase.rpc).toHaveBeenCalledWith('submit_account_deletion_request',{p_user_id:mockActor,p_email:'member@example.invalid',p_source:'mobile',p_reason:'r'});
});
test('persistence failure is never acknowledged or exposes details in public route logs',async()=>{
 const log=jest.spyOn(console,'error').mockImplementation(()=>{});
 const privateError={code:'XX001',message:'synthetic-person@example.invalid',details:'sensitive reason',hint:'sensitive hint'};
 supabase.rpc.mockReturnValue({single:jest.fn().mockResolvedValue({data:null,error:privateError})});
 const result=await request(app).post('/account-deletion-requests').send({email:'a@example.invalid'});
 expect(result.status).toBe(500); expect(result.body.success).toBeUndefined();
 expect(log).toHaveBeenCalledWith('Public deletion request failed:',{code:'XX001'});
 expect(JSON.stringify(log.mock.calls)).not.toContain('synthetic-person');
 expect(JSON.stringify(log.mock.calls)).not.toContain('sensitive');
 log.mockRestore();
});
test('authenticated failure never logs an arbitrary error code, email or reason',async()=>{
 const log=jest.spyOn(console,'error').mockImplementation(()=>{});
 const privateError={code:'member@example.invalid',message:'private reason'};
 supabase.rpc.mockReturnValue({single:jest.fn().mockResolvedValue({data:null,error:privateError})});
 const result=await request(app).post('/account-deletion-requests/authenticated').set('Authorization','verified').send({reason:'private reason'});
 expect(result.status).toBe(500); expect(result.body.success).toBeUndefined();
 expect(log).toHaveBeenCalledWith('Authenticated deletion request failed:',{code:'UNKNOWN'});
 expect(JSON.stringify(log.mock.calls)).not.toContain('example.invalid');
 expect(JSON.stringify(log.mock.calls)).not.toContain('private reason');
 log.mockRestore();
});
