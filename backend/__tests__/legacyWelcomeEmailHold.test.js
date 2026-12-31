const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const express = require('express');
const normalizeEmail = value => typeof value === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) ? value.toLowerCase() : null;

function harness() {
  const effects = [];
  const query = { select(){effects.push('select');return this}, eq(){return this}, async maybeSingle(){return {data:null,error:null}},
    upsert(row){effects.push(['upsert',row]);return this}, async single(){return {data:{id:'fixture-profile',user_type:'merchant'},error:null}} };
  const fakeDb = {from(table){effects.push(['table',table]);return query}};
  const module = {exports:{}};
  const source = process.env.WELCOME_TEST_SOURCE || path.resolve(__dirname,'../api/email.js');
  vm.runInNewContext(fs.readFileSync(source,'utf8'), {module,exports:module.exports,console,process:{env:{SUPPORT_EMAIL:'support@example.invalid',RESEND_API_KEY:'synthetic-provider-key'}},require(id){
    if(id==='express') return express;
    if(id==='node:url') return require('node:url');
    if(id==='../lib/supabase') return {supabase:fakeDb};
    if(id==='../services/demoEmailRouting') return {normalizeEmail};
    if(id==='../services/emailI18n') return {localeFromRequest:()=> 'en'};
    if(id==='../services/emailCampaignService') return {startOnboardingSequence:async()=>effects.push('sequence')};
    if(id==='../services/resendService') return {
      sendWelcomeEmail:async(...args)=>{effects.push(['welcome',...args]);return {success:true}},
      getBaseTemplate:()=>'<html></html>',
      sendEmail:async(input)=>{effects.push(['contact',input.to]);return {success:true,messageId:'synthetic-provider-receipt'}}
    };
    throw Error('Unexpected dependency '+id);
  }}, {filename:source});
  const app=express();app.use(express.json());app.use('/api/email',module.exports);
  return {app,effects};
}
async function withServer(run) {
  const {app,effects}=harness();
  const server=app.listen(0,'127.0.0.1');
  try {
    if(!server.listening) await new Promise(resolve=>server.once('listening',resolve));
    async function post(path,body,headers={}) {
      const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/email'+path,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});
      return {status:response.status,body:await response.json()};
    }
    await run(post,effects);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
}
test('legacy welcome is held without DB, profile, campaign or email effects for any input or actor',async()=>{
  await withServer(async(post,effects)=>{
    const inputs=[{}, {email:'third@example.invalid'}, {email:'other@example.invalid',user_id:'fixture-profile',user_type:'admin'}, {email:'person@example.invalid',user_id:'fixture-profile',name:'Fake Name',role:'merchant'}];
    const observed=[];
    for(const [index,body] of inputs.entries()) for(const headers of [{},{authorization:'Bearer fixture-only'}]) {
      effects.length=0;
      const r=await post('/welcome',body,headers);
      observed.push({index,status:r.status,code:r.body.code||null,success:r.body.success,effects:effects.map(x=>Array.isArray(x)?x[0]:x)});
    }
    assert.deepEqual(observed,inputs.flatMap((_,index)=>[0,1].map(()=>({index,status:503,code:'LEGACY_WELCOME_EMAIL_HOLD',success:false,effects:[]}))));
  });
});
test('unrelated valid contact route remains available in mocked transport',async()=>{
  await withServer(async(post,effects)=>{
    const r=await post('/contact',{first_name:'Test',email:'person@example.invalid',subject:'Contact',message:'Fixture only'});
    assert.equal(r.status,200);assert.deepEqual(effects,[['contact','support@example.invalid']]);
    assert.deepEqual(r.body,{success:true,result:{success:true,messageId:'synthetic-provider-receipt'}});
  });
});
