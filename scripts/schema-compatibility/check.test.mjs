import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSourceFile, scanSource, parseProjection, compareCatalog, compareMigrations,
  compareGeneratedTypes, originalFindings, validateRegister, changedContracts, contractKey,
} from './check.mjs';

const path='apps/web/src/demo.ts';
const catalog={
  formatVersion:1,capturedAt:'2026-12-24T14:00:00Z',
  relations:[{schema:'public',name:'orders',columns:['id','member_id','total','metadata']},{name:'users',columns:['id','display_name']}],
  functions:[{name:'pay',args:[{name:'p_order',optional:false},{name:'p_note',optional:true}]},{name:'pay',args:[{name:'p_order',optional:false},{name:'p_amount',optional:false}]}],
  migrations:[],buckets:['media'],edgeFunctions:['notify'],
};
const scan=content=>scanSource(path,content);
const byKind=(records,kind)=>records.filter(x=>x.kind===kind);
test('tracked app source scopes and explicit exclusions',()=>{
  for(const f of ['apps/web/src/a.tsx','apps/web/backend/lib/x.js','apps/mobile/lib/a.ts','apps/legacy-web/src/a.tsx','backend/api/a.js','packages/shared/src/t.ts','src/react-app/a.jsx','supabase/functions/f/index.ts'])assert.equal(isSourceFile(f),true,f);
  for(const f of ['docs/test.ts','apps/web/src/a.test.ts','apps/web/src/__mocks__/a.ts','backend/test/a.js','apps/web/supabase/migrations/x.ts','apps/web/dist/a.js','apps/web/src/integrations/supabase/types.ts'])assert.equal(isSourceFile(f),false,f);
});
test('AST excludes comments, strings and builtin .from but handles casts, bracket notation and multiline chains',()=>{
  const refs=scan(`// supabase.from("fake")
    const docs='db.from("fake2")'; Array.from("str"); Buffer.from("abc");
    const q=(supabase as any)["from"]("orders")
      .select("id,alias:total::numeric,metadata->>status,user:users!member_id(id,display_name)")
      .eq("member_id",id).order("total");`);
  assert.deepEqual(byKind(refs,'relation').map(x=>x.name),['orders']);
  assert.deepEqual([...new Set(byKind(refs,'column').map(x=>x.member))].sort(),['id','member_id','metadata','total']);
  assert.deepEqual(byKind(refs,'embed').map(x=>x.member),['users']);
});
test('select parser preserves aliases, JSON paths, aggregates, casts and embedded ambiguity',()=>{
  const p=parseProjection('count(),order_total:total::numeric,meta:metadata->>city,foo:users!inner(id,display_name),total.sum(),*,"quoted col"');
  assert.deepEqual(p.columns,['total','metadata','quoted col']);
  assert.deepEqual(p.embeds,[{target:'users',projection:'id,display_name'}]);
  assert.equal(p.complete,true);
  assert.equal(parseProjection('bad:users(id').complete,false);
});
test('dynamic targets, schemas, filters, projections, payloads and embedded order are reported not flattened',()=>{
  const r=scan(`supabase.from(tbl).select(s); supabase.schema(schema).from('orders');
   db.from('orders').select(projection).update({id, ...other}).eq("users.id",id).order('display_name',{referencedTable:'users'}).or(expr);
   db.from('orders').insert([{id,total:5},{member_id:id}]); db.from('orders').update(data);`);
  const d=byKind(r,'dynamic').map(x=>x.member);
  for(const n of ['from target','schema','select projection','update payload','filter column','embedded order column','or filter expression'])assert.ok(d.includes(n),n);
  assert.ok(byKind(r,'column').some(x=>x.member==='member_id'));
  assert.ok(!byKind(r,'column').some(x=>x.member==='display_name'));
});
test('explicit schema, storage, edge and realtime are distinct contracts',()=>{
  const r=scan(`supabase.schema("inventory").from("stock").select("id"); supabase.storage.from("media").upload(a,b); supabase.functions.invoke("notify"); supabase.channel("x").on("postgres_changes",{schema:"public",table:"orders"},f);`);
  assert.equal(byKind(r,'relation')[0].schema,'inventory');
  assert.equal(byKind(r,'bucket')[0].name,'media');
  assert.equal(byKind(r,'edge')[0].name,'notify');
  assert.equal(byKind(r,'realtime')[0].name,'orders');
});
test('ambiguous receiver is not treated as a confirmed missing public table',()=>{
  const r=compareCatalog(scan('someOther.from("remote").select("x")'),catalog);
  assert.ok(r.every(x=>x.result==='manual_review'));
});
test('compare catalog identifies missing relation/column/RPC, exact static RPC arg overload and optional default',()=>{
  const refs=scan(`supabase.from("orders").select("id,missing"); db.from("disappeared").select("*"); supabase.rpc("missing_rpc"); db.rpc("pay",{p_order:id}); db.rpc("pay",{p_order:id,p_amount:1}); db.rpc("pay",{p_note:"x"});`);
  const out=compareCatalog(refs,catalog);
  assert.equal(out.find(x=>x.kind==='column'&&x.member==='missing').result,'missing_column');
  assert.equal(out.find(x=>x.kind==='relation'&&x.name==='disappeared').result,'missing_relation');
  assert.equal(out.find(x=>x.kind==='rpc'&&x.name==='missing_rpc').result,'missing_rpc');
  assert.equal(out.find(x=>x.kind==='rpc-args'&&x.name==='pay'&&x.member==='p_order').result,'verified_metadata');
  assert.equal(out.find(x=>x.kind==='rpc-args'&&x.member==='p_amount,p_order').result,'verified_metadata');
  assert.equal(out.find(x=>x.kind==='rpc-args'&&x.member==='p_note').result,'rpc_signature_mismatch');
});
test('unknown catalog or missing optional inventory fails closed or marks unverified',()=>{
  assert.throws(()=>compareCatalog([],{}),/Invalid catalog/);
  assert.throws(()=>compareCatalog([],{...catalog,relations:[]}),/Empty relation/);
  const noInventories={...catalog,buckets:undefined,edgeFunctions:undefined};
  assert.ok(compareCatalog(scan('supabase.storage.from("media");supabase.functions.invoke("notify");'),noInventories).every(x=>x.result==='manual_review'));
});
test('migration comparison reports exact versions, probable namesakes, duplicates and historical directories without replaying',()=>{
  const report=compareMigrations(['supabase/migrations/202612240001_first.sql','supabase/migrations/202612240001_dup.sql','supabase/migrations/202612240002_new.sql','backend/migrations/002_old.sql','database-migrations/legacy.sql'],[
    {version:'202612240001',name:'first'},{version:'20261223123456',name:'new'},{version:'202612240099',name:'external'}
  ]);
  assert.equal(report.canonicalCount,3);assert.equal(report.historicalCount,2);
  assert.equal(report.duplicateVersions.length,1);
  assert.equal(report.repoOnly.length,1);assert.equal(report.ledgerOnly.length,2);
  assert.equal(report.probableRenames.length,1);assert.equal(report.sameVersionDifferentName.length,1);
});
test('generated types audit compares relation/column and RPC presence without claiming complete type parity',()=>{
  const data=compareGeneratedTypes('export type Database={public:{Tables:{orders:{Row:{id:string,old:number}}},Views:{old_view:{Row:{id:string}}},Functions:{pay:{Args:{p_order:string}},gone:{Args:{}}}}}',catalog);
  assert.equal(data.typedRelationCount,2);assert.deepEqual(data.liveUntypedRelations,['users']);assert.deepEqual(data.staleTypedRelations,['old_view']);
  assert.ok(data.missingColumns.some(x=>x.column==='member_id'));assert.ok(data.staleColumns.some(x=>x.column==='old'));assert.deepEqual(data.staleTypedFunctions,['gone']);
});
test('register retains historical rows and requires evidence before disposition',()=>{
  const original=originalFindings('| Relation | Caller |\n| --- | --- |\n| missing_table | backend/api/test.js |');
  const f={id:'DBR-001',original:true,relation:'missing_table',exampleCaller:'backend/api/test.js',status:'pending_investigation'};
  const r={schemaVersion:1,findings:[f],reviewedContracts:[]};
  assert.deepEqual(validateRegister(r,original),[]);
  assert.ok(validateRegister({...r,findings:[]},original).some(x=>x.includes('missing_table')));
  assert.ok(validateRegister({...r,findings:[{...f,status:'resolved'}]},original).some(x=>x.includes('evidence')));
});
test('line shifts and duplicate calls do not inflate exact caller contract delta',()=>{
  const a=scan("db.from('orders').select('id')");
  const b=scan("\n\n"+"db.from('orders').select('id'); db.from('orders').select('id,total')");
  const changes=changedContracts(a,b);
  assert.equal(changes.length,1);assert.equal(changes[0].member,'total');assert.equal(JSON.parse(contractKey(changes[0]))[0],path);
});

test('real Git delta gate passes inherited mismatch; fails new caller and historical audit mutation',async()=>{
  const fs=await import('node:fs');
  const os=await import('node:os');
  const nodePath=await import('node:path');
  const {execFileSync}=await import('node:child_process');
  const {fileURLToPath}=await import('node:url');
  const root=fs.mkdtempSync(nodePath.join(os.tmpdir(),'schema-gate-fixture-'));
  const checker=fileURLToPath(new URL('./check.mjs',import.meta.url));
  const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const write=(name,data)=>{const file=nodePath.join(root,name);fs.mkdirSync(nodePath.dirname(file),{recursive:true});fs.writeFileSync(file,data);};
  const run=base=>{try{return {code:0,out:JSON.parse(execFileSync(process.execPath,[checker,'pr','--root',root,'--base',base],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}))};}catch(err){return {code:err.status,out:err.stdout?JSON.parse(err.stdout):null,stderr:err.stderr};}};
  try{
    git(['init','-q']);git(['config','user.email','fixture@example.invalid']);git(['config','user.name','Fixture']);
    const audit='| Relation | Caller |\n| --- | --- |\n| missing_table | backend/api/a.js |\n';
    const register={schemaVersion:1,findings:[{id:'DBR-001',original:true,relation:'missing_table',exampleCaller:'backend/api/a.js',status:'pending_investigation'}],reviewedContracts:[]};
    write('docs/moment-schema-audit-20261223.md',audit);write('docs/schema-reconciliation-register.json',JSON.stringify(register));
    write('backend/api/a.js',"db.from('missing_table').select('id')");git(['add','.']);git(['commit','-qm','base']);const base=git(['rev-parse','HEAD']).trim();
    write('backend/api/a.js',"\n\n db.from('missing_table').select('id')");git(['add','.']);git(['commit','-qm','line shift']);
    assert.equal(run(base).code,0);
    write('backend/api/b.js',"db.from('missing_table').select('id'); supabase.rpc('new_rpc',{arg:1})");git(['add','.']);git(['commit','-qm','new references']);
    const fail=run(base);assert.equal(fail.code,1);assert.equal(fail.out.historicalBlocked.length,3);assert.equal(fail.out.unreviewed.length,5);
    // A generic review record cannot release an unresolved historical caller.
    register.reviewedContracts=fail.out.unreviewed.map(x=>({key:x.key,method:'live_catalog',reference:'synthetic-fixture',checkedAt:'2026-12-24T14:00:00Z',test:'fixture-only'}));write('docs/schema-reconciliation-register.json',JSON.stringify(register));git(['add','.']);git(['commit','-qm','candidate review']);
    assert.equal(run(base).out.historicalBlocked.length,3);assert.equal(run(base).out.unreviewed.length,0);
    write('docs/moment-schema-audit-20261223.md',audit+'\n');git(['add','.']);git(['commit','-qm','audit mutation']);
    const imm=run(base);assert.equal(imm.code,2);assert.match(imm.stderr,/Historical Moment audit is immutable/);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('write operation is a distinct contract and uncovered explicit schema stays manual',()=>{
  const before=scan("db.from('orders').select('id')");
  const after=scan("db.from('orders').select('id'); db.from('orders').update({id:'same'})");
  assert.ok(changedContracts(before,after).some(x=>x.kind==='operation'&&x.member==='update'));
  const results=compareCatalog(scan("supabase.schema('inventory').from('stock').select('id')"),catalog);
  assert.ok(results.every(x=>x.result==='manual_review'));
  const covered=compareCatalog(scan("supabase.schema('inventory').from('stock').select('id')"),{...catalog,schemas:['public','inventory']});
  assert.ok(covered.some(x=>x.result==='missing_relation'));
});
