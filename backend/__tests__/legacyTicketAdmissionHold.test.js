const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const express = require('express');

const base = path.resolve(__dirname, '../api');
let touched = [];
const db = {
 from(table) { touched.push(table);
  assert.equal(table,'event_tickets');
  let filters = {};
  const query = {select(){return query},eq(key,value){filters[key]=value;return query},async single(){
    return filters.id==='owned-ticket' && filters.user_id==='owner' ? {data:{id:'owned-ticket',status:'valid'}} : {error:{message:'not found'}};
  }};
  return query;
 }
};
const denyTouch = new Proxy({}, {get(_,k){ return ()=>{touched.push(String(k));throw Error('unexpected service action');};}});
function load(name, production = true) {
 const module = {exports:{}};
 vm.runInNewContext(fs.readFileSync(path.join(base,name+'.js'),'utf8'), {
  module,exports:module.exports,console,process:{env:{NODE_ENV:production?'production':'test'}},
  require:id=>{
   if(id==='express')return express;
   if(id.includes('lib/supabase'))return {supabase:db};
   if(id.includes('middleware/auth'))return {
    requireAuth:(q,s,n)=>q.headers.authorization ? (q.user={id:q.headers.authorization},n()) : s.sendStatus(401),
    optionalAuth:(q,s,n)=>n()
   };
   if(id.includes('momentService')||id.includes('ticketService'))return denyTouch;
   return {};
  }
 });
 return module.exports;
}
async function withApp(fn) {
 const app=express();
 app.use(express.json());
 app.use('/api/events',load('events'));
 app.use('/api/moments',load('moments'));
 const server=app.listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 try {
  await fn((method,p,actor,body)=>fetch('http://127.0.0.1:'+server.address().port+p,{method,headers:{'content-type':'application/json',...(actor?{authorization:actor}:{})},...(method==='POST'?{body:JSON.stringify(body||{})}:{})}));
 } finally {server.closeAllConnections();await new Promise(r=>server.close(r));}
}
const routes=[
 ['/api/events/event-a/tickets/purchase',{tier_id:'tier-other-event'}],
 ['/api/events/event-a/tickets/activate',{activation_code:'other-event-code'}],
 ['/api/moments/moment-a/check-in',{ticket_id:'other-moment-ticket'}],
 ['/api/moments/check-in',{ticketId:'other-moment-ticket',code:'DEMO'}]
];
test('all mounted legacy mutation paths fail closed; no service or database access for any actor/input',async()=>{
 touched=[];
 await withApp(async request=>{
  for(const [route,body] of routes){
   assert.equal((await request('POST',route,null,body)).status,401,route);
   for(const actor of ['participant','owner','organizer','admin']){
    for(const input of [{},body]){
     const r=await request('POST',route,actor,input);
     assert.equal(r.status,503,route);assert.equal((await r.json()).code,'LEGACY_TICKET_ADMISSION_HOLD');
    }
   }
  }
 });
 assert.deepEqual(touched,[]);
});
test('legacy ticket owner read preserved and cross-owner rejected',async()=>{
 touched=[];
 await withApp(async request=>{
  assert.equal((await request('GET','/api/events/tickets/owned-ticket',null)).status,401);
  const own=await request('GET','/api/events/tickets/owned-ticket','owner');
  assert.equal(own.status,200);assert.equal((await own.json()).data.ticket.id,'owned-ticket');
  assert.equal((await request('GET','/api/events/tickets/owned-ticket','other')).status,404);
 });
 assert.deepEqual(touched,['event_tickets','event_tickets']);
});
