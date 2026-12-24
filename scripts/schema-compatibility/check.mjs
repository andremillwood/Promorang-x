// Metadata-only schema contract scanner. No network access or database writes.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const scopes = /^(?:apps\/[^/]+\/|backend\/|packages\/[^/]+\/|src\/|supabase\/functions\/)/;
const excluded = /(?:^|\/)(?:node_modules|dist|build|coverage|__tests__|__mocks__|fixtures|tests?|migrations|migrations_backup)(?:\/|$)|\.(?:test|spec|d)\.[cm]?[jt]sx?$/;
const scalarFilters = new Set(['eq','neq','gt','gte','lt','lte','like','ilike','is','in','contains','containedBy','rangeGt','rangeGte','rangeLt','rangeLte','rangeAdjacent','overlaps','textSearch','filter','not','order']);
const writes = new Set(['insert','update','upsert','match']);
const operations = new Set(['select','insert','update','upsert','delete']);
const norm = node => {
  while (node && (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node))) node = node.expression;
  return node;
};
const literal = node => {
  node = norm(node);
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;
};
const property = node => {
  node = norm(node);
  if (!node) return null;
  if (ts.isPropertyAccessExpression(node)) return {receiver: norm(node.expression), method: node.name.text};
  if (ts.isElementAccessExpression(node)) {
    const method = literal(node.argumentExpression);
    if (method !== null) return {receiver: norm(node.expression), method};
  }
  return null;
};
const nameOf = n => n && (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) ? n.text : null;

export function isSourceFile(file) {
  return scopes.test(file) && !excluded.test(file) && /\.[cm]?[jt]sx?$/.test(file) && !/(?:^|\/)integrations\/supabase\/types\.ts$/.test(file);
}
const stable = arr => JSON.stringify(arr);
const relationKey = (schema,name) => stable([schema??'public',name]);
export function contractKey(r) {
  return stable([r.file, r.kind, r.schema ?? null, r.name ?? null, r.member ?? null]);
}
const semantic = r => stable([r.kind, r.schema ?? null, r.name ?? null, r.member ?? null]);

function objectKeys(node) {
  node = norm(node);
  if (!node) return {keys: [], dynamic: true};
  if (ts.isArrayLiteralExpression(node)) {
    const results = node.elements.map(objectKeys);
    return {keys: [...new Set(results.flatMap(x=>x.keys))], dynamic: results.some(x=>x.dynamic)};
  }
  if (!ts.isObjectLiteralExpression(node)) return {keys: [], dynamic: true};
  const keys = [], props = new Map(); let dynamic = false;
  for (const p of node.properties) {
    if (ts.isSpreadAssignment(p) || !p.name) { dynamic=true; continue; }
    const n=nameOf(p.name);
    if (n===null) { dynamic=true; continue; }
    keys.push(n);
    if (ts.isPropertyAssignment(p)) props.set(n,p.initializer);
  }
  return {keys:[...new Set(keys)], dynamic, props};
}
// Splits only top-level PostgREST select segments. Parenthesized relationships,
// quoted identifiers, nested shapes, casts and JSON path operators need different treatment.
export function splitProjection(s) {
  const result=[]; let current='',depth=0,quote='',escaped=false;
  for (const c of s) {
    if (escaped) { current+=c; escaped=false; continue; }
    if (quote) { current+=c; if(c==='\\') escaped=true; else if(c===quote) quote=''; continue; }
    if(c==='"' || c==="'") {quote=c;current+=c;}
    else if(c==='(') {depth++;current+=c;}
    else if(c===')') {depth--;current+=c;}
    else if(c===',' && depth===0) {result.push(current.trim());current='';}
    else current+=c;
  }
  result.push(current.trim());
  return {parts:result.filter(Boolean), complete:depth===0 && !quote};
}
function projectionAtom(s) {
  // Strip a single output alias, but not a PostgreSQL ::cast.
  const m=s.match(/^([A-Za-z_][A-Za-z0-9_]*):(?=[^:])(.+)$/);
  return m?m[2].trim():s.trim();
}
export function parseProjection(s) {
  const {parts,complete}=splitProjection(s); const columns=[],embeds=[],unparsed=[];
  for(const part of parts) {
    const atom=projectionAtom(part);
    if(atom==='*' || /^count\(\)$/.test(atom)) continue;
    const embedded=atom.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:![A-Za-z_][A-Za-z0-9_]*)*\s*\((.*)\)$/s);
    if(embedded) {
      // foo.count() / foo.sum() are aggregates, not joins; standard aggregates
      // are not recognized as a relationship target without actual embedded fields.
      embeds.push({target:embedded[1],projection:embedded[2]}); continue;
    }
    const aggregate=atom.match(/^([A-Za-z_][A-Za-z0-9_]*)\.(?:count|sum|avg|min|max)\(\)(?:::.*)?$/);
    if(aggregate) {columns.push(aggregate[1]);continue;}
    const col=atom.match(/^([A-Za-z_][A-Za-z0-9_]*|"[^"]+")(?:(?:->>?|::).*)?$/);
    if(col) columns.push(col[1].replace(/^"|"$/g,''));
    else unparsed.push(part);
  }
  return {columns:[...new Set(columns)],embeds,unparsed,complete};
}
function columnName(s) {
  if(s===null) return null;
  const m=s.match(/^([A-Za-z_][A-Za-z0-9_]*|"[^"]+")(?:(?:->>?).*)?$/);
  return m?m[1].replace(/^"|"$/g,''):null;
}
function receiverInfo(node, sourceFile) {
  const p=property(node); const text=node?.getText(sourceFile)??'';
  // Exclude language/platform primitives only. Other unknown receivers remain visible.
  if(/^(?:Array|Buffer|Uint8Array|Int8Array|Uint16Array|Int16Array|Uint32Array|Int32Array|Float32Array|Float64Array|BigInt64Array|BigUint64Array|URLSearchParams|Object|Set|Map)$/.test(text)) return {kind:'builtin'};
  let schema='public', dynamicSchema=false, original=text;
  if(ts.isCallExpression(norm(node))) {
    const method=property(norm(node).expression);
    if(method?.method==='schema') {schema=literal(norm(node).arguments[0]);dynamicSchema=schema===null;original=method.receiver.getText(sourceFile);}
  }
  if(p?.method==='storage'||/\bstorage\s*$/.test(text)) return {kind:'bucket',confidence:'inferred'};
  if(p?.method==='functions'||/\bfunctions\s*$/.test(text)) return {kind:'edge',confidence:'inferred'};
  const confident=/(?:supabase|\bdb\b|Database|\bdatabase\b|client\b|Client\b|Db\b|DB\b|createClient|\bsb\b)/i.test(original);
  return {kind:'database',schema,dynamicSchema,confidence:confident?'inferred':'ambiguous'};
}
function chainAfter(call) {
  const out=[]; let current=call;
  while(current.parent) {
    const parent=current.parent;
    if((ts.isParenthesizedExpression(parent)||ts.isAsExpression(parent)||ts.isNonNullExpression(parent)) && parent.expression===current){current=parent;continue;}
    if((ts.isPropertyAccessExpression(parent)||ts.isElementAccessExpression(parent))&&parent.expression===current&&ts.isCallExpression(parent.parent)&&parent.parent.expression===parent) {
      out.push({method:property(parent)?.method, args:parent.parent.arguments,node:parent.parent}); current=parent.parent; continue;
    }
    break;
  }
  return out;
}
export function scanSource(file,content) {
  const sf=ts.createSourceFile(file,content,ts.ScriptTarget.Latest,true);
  const records=[]; const seen=new Set();
  function add(node,kind,details={}) {
    const record={file,line:sf.getLineAndCharacterOfPosition(node.getStart(sf)).line+1,kind,...details};
    const occurrence=stable([contractKey(record),record.line]);
    if(!seen.has(occurrence)){seen.add(occurrence);records.push(record);}
  }
  function walk(node) {
    if(ts.isCallExpression(node)) {
      const p=property(node.expression);
      if(p && ['from','rpc','invoke'].includes(p.method)) {
        const info=receiverInfo(p.receiver,sf);
        if(info.kind!=='builtin') {
          const name=literal(node.arguments[0]);
          if(p.method==='from' && info.kind==='bucket') {
            add(node,name===null?'dynamic':'bucket',{name,member:name===null?'bucket name':null,confidence:'inferred'});
          } else if(p.method==='invoke' && info.kind==='edge'){
            add(node,name===null?'dynamic':'edge',{name,member:name===null?'edge function name':null,confidence:'inferred'});
          } else if(p.method==='from'||p.method==='rpc') {
            const scope={schema:info.schema??null,name,confidence:info.confidence??'ambiguous'};
            if(name===null || info.dynamicSchema) add(node,'dynamic',{...scope,member:info.dynamicSchema?'schema':p.method+' target'});
            else if(p.method==='rpc') {
              const a=node.arguments[1]?objectKeys(node.arguments[1]):{keys:[],dynamic:false};
              add(node,'rpc',scope);
              if(a.dynamic) add(node,'dynamic',{...scope,member:'rpc arguments'});
              else add(node,'rpc-args',{...scope,member:a.keys.sort().join(',')});
            } else {
              add(node,'relation',scope);
              for(const c of chainAfter(node)){
                if(operations.has(c.method))add(c.node,'operation',{...scope,member:c.method});
                if(c.method==='select'){
                  if(c.args.length===0)continue;
                  const selected=literal(c.args[0]);
                  if(selected===null){add(c.node,'dynamic',{...scope,member:'select projection'});continue;}
                  const parsed=parseProjection(selected);
                  for(const col of parsed.columns)add(c.node,'column',{...scope,member:col});
                  for(const e of parsed.embeds)add(c.node,'embed',{...scope,member:e.target,projection:e.projection});
                  if(!parsed.complete||parsed.unparsed.length)add(c.node,'dynamic',{...scope,member:'unparsed select projection'});
                } else if(scalarFilters.has(c.method)){
                  // Supabase foreignTable/referencedTable order/filter applies to an embedded table, not base.
                  const remote=c.method==='order'&&c.args[1]&&objectKeys(c.args[1]).keys.some(k=>k==='foreignTable'||k==='referencedTable');
                  const column=columnName(literal(c.args[0]));
                  if(!column||remote)add(c.node,'dynamic',{...scope,member:remote?'embedded order column':'filter column'});
                  else add(c.node,'column',{...scope,member:column});
                } else if(writes.has(c.method)){
                  const w=objectKeys(c.args[0]);
                  for(const col of w.keys)add(c.node,'column',{...scope,member:col});
                  if(w.dynamic)add(c.node,'dynamic',{...scope,member:c.method+' payload'});
                } else if(c.method==='or')add(c.node,'dynamic',{...scope,member:'or filter expression'});
              }
            }
          }
        }
      }
      if(p?.method==='on' && literal(node.arguments[0])==='postgres_changes'){
        const options=objectKeys(node.arguments[1]); const target=literal(options.props?.get('table')), schema=literal(options.props?.get('schema'));
        if(target===null||schema===null||options.dynamic)add(node,'dynamic',{name:target,schema,member:'realtime subscription'});
        else add(node,'realtime',{name:target,schema,confidence:'inferred'});
      }
    }
    ts.forEachChild(node,walk);
  }
  walk(sf);
  return records.sort((a,b)=>a.line-b.line||contractKey(a).localeCompare(contractKey(b)));
}
function git(root,args,opts={}){return execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024,...opts});}
const trackedFiles=root=>git(root,['ls-files','-z']).split('\0').filter(Boolean);
export function scanRepository(root){
  return trackedFiles(root).filter(isSourceFile).sort().flatMap(file=>scanSource(file,fs.readFileSync(path.join(root,file),'utf8')));
}
function schemaData(catalog) {
  if(!catalog || catalog.formatVersion!==1 || !catalog.capturedAt || Number.isNaN(Date.parse(catalog.capturedAt)) || !Array.isArray(catalog.relations)||!Array.isArray(catalog.functions)||!Array.isArray(catalog.migrations))throw new Error('Invalid catalog contract or missing capture time; use catalog-export.sql and authorized metadata.');
  if(!catalog.relations.length)throw new Error('Empty relation inventory is not valid production evidence.');
  const relation=new Map(),rpc=new Map();
  for(const row of catalog.relations){
    if(typeof row.name!=='string'||!Array.isArray(row.columns))throw new Error('Invalid catalog relation record');
    relation.set(stable([row.schema??'public',row.name]),new Set(row.columns.map(c=>typeof c==='string'?c:c.name)));
  }
  for(const row of catalog.functions){
    if(typeof row.name!=='string'||!Array.isArray(row.args))throw new Error('Invalid catalog function record');
    const key=stable([row.schema??'public',row.name]);if(!rpc.has(key))rpc.set(key,[]);rpc.get(key).push(row.args);
  }
  return {relation,rpc,coveredSchemas:new Set(Array.isArray(catalog.schemas)?catalog.schemas:['public']),buckets:Array.isArray(catalog.buckets)?new Set(catalog.buckets):null,edge:Array.isArray(catalog.edgeFunctions)?new Set(catalog.edgeFunctions):null,
    foreignKeys:Array.isArray(catalog.foreignKeys)?catalog.foreignKeys:null,realtime:Array.isArray(catalog.realtimeRelations)?new Set(catalog.realtimeRelations.map(x=>relationKey(x.schema,x.name))):null};
}
export function compareCatalog(records,catalog){
  const {relation,rpc,buckets,edge,foreignKeys,realtime,coveredSchemas}=schemaData(catalog);const findings=[];
  const unique=new Map();
  for(const record of records){
    const key=contractKey(record);
    if(!unique.has(key))unique.set(key,{...record,lines:[record.line]});
    else if(!unique.get(key).lines.includes(record.line))unique.get(key).lines.push(record.line);
  }
  for(const item of unique.values()){
    let result='verified_metadata',reason='';
    const k=stable([item.schema??'public',item.name]);
    if(item.kind==='dynamic'||item.confidence==='ambiguous') {result='manual_review';reason=item.kind==='dynamic'?'Dynamic expression requires route and runtime contract review.':'Receiver type cannot be established by lexical AST.';}
    else if(!['bucket','edge'].includes(item.kind)&&!coveredSchemas.has(item.schema??'public')){result='manual_review';reason='Target schema is outside the declared catalog coverage.';}
    else if(item.kind==='operation'){result='manual_review';reason='Verify actual operation, role permissions, RLS and state transitions; table metadata alone is insufficient.';}
    else if(item.kind==='embed'){
      // Direct FK evidence is useful but does not prove PostgREST relationship selection,
      // alias, disambiguating hint or nested projection columns. Never report a confirmed miss.
      const paths=foreignKeys?.filter(f=>(relationKey(f.schema,f.relation)===k&&f.target===item.member)||(relationKey(f.targetSchema,f.target)===k&&f.relation===item.member))??[];
      result='manual_review';reason=paths.length?'Direct FK candidate exists; validate relationship hint, projected fields and RLS via actual API.':'No direct FK match proven; may be computed/indirect relationship or alias. Verify against real API.';
    }
    else if(item.kind==='relation'||item.kind==='realtime'){
      if(!relation.has(k)){result='missing_relation';reason='No matching relation in supplied catalog.';}
      else if(item.kind==='realtime'){result='manual_review';reason=realtime===null?'Relation exists; Realtime publication membership and RLS must be verified.':realtime.has(k)?'Relation is included in supabase_realtime publication; RLS/subscription not tested.':'Relation not listed in supabase_realtime publication; verify actual subscription configuration.';}
    }else if(item.kind==='column'){
      const cols=relation.get(k);
      if(!cols){result='missing_relation';reason='Parent relation is absent.';}
      else if(!cols.has(item.member)){result='missing_column';reason='Literal root column not found in supplied catalog.';}
    }else if(item.kind==='rpc'||item.kind==='rpc-args'){
      const signatures=rpc.get(k);
      if(!signatures){result='missing_rpc';reason='No matching function in supplied catalog.';}
      else if(item.kind==='rpc-args'){
        const args=new Set(item.member?item.member.split(','):[]);
        if(signatures.some(sig=>sig.every(p=>p.name&&(!p.optional?args.has(p.name):true))&&[...args].every(a=>sig.some(p=>p.name===a)))){}
        else if(signatures.some(sig=>sig.some(p=>!p.name))){result='manual_review';reason='Function has unnamed arguments; named PostgREST argument resolution not proven.';}
        else {result='rpc_signature_mismatch';reason='No named-argument overload matches supplied static keys.';}
      }
    }else if(item.kind==='bucket'||item.kind==='edge'){
      const inventory=item.kind==='bucket'?buckets:edge;
      if(inventory===null){result='manual_review';reason='Optional storage/edge inventory not supplied.';}
      else if(!inventory.has(item.name)){result=item.kind==='bucket'?'missing_bucket':'missing_edge_function';reason='No match in supplied inventory.';}
    }
    findings.push({...item,result,reason});
  }
  return findings.sort((a,b)=>a.result.localeCompare(b.result)||contractKey(a).localeCompare(contractKey(b)));
}
export function compareMigrations(files,migrations){
  const canonical=[],historical=[],invalid=[];
  for(const file of files.filter(f=>f.endsWith('.sql')&&/(^|\/)(migrations|database-migrations)\//.test(f))){
    const match=path.basename(file).match(/^(\d+)_(.+)\.sql$/);
    const entry={file,version:match?.[1]??null,name:match?.[2]??null};
    if(file.startsWith('supabase/migrations/')){canonical.push(entry);if(!entry.version)invalid.push(entry);}
    else historical.push(entry);
  }
  const liveByVersion=new Map(migrations.map(m=>[String(m.version),m]));
  const fileByVersion=new Map();
  for(const f of canonical){if(!f.version)continue;if(!fileByVersion.has(f.version))fileByVersion.set(f.version,[]);fileByVersion.get(f.version).push(f);}
  return {canonicalCount:canonical.length,historicalCount:historical.length,ledgerCount:migrations.length,invalid,
    duplicateVersions:[...fileByVersion.entries()].filter(([,f])=>f.length>1).map(([version,files])=>({version,files})),
    repoOnly:canonical.filter(f=>f.version&&!liveByVersion.has(f.version)),
    ledgerOnly:migrations.filter(m=>!fileByVersion.has(String(m.version))),
    sameVersionDifferentName:canonical.filter(f=>liveByVersion.has(f.version)&&liveByVersion.get(f.version).name!==f.name).map(f=>({...f,ledgerName:liveByVersion.get(f.version).name})),
    probableRenames:canonical.filter(f=>f.version&&!liveByVersion.has(f.version)).flatMap(f=>migrations.filter(m=>m.name===f.name).map(m=>({file:f.file,repoVersion:f.version,ledgerVersion:m.version,name:f.name}))),
    historicalPaths:historical.map(f=>f.file)};
}
function typeProperties(node){return node&&ts.isTypeLiteralNode(node)?new Map(node.members.flatMap(p=>p.name&&nameOf(p.name)!==null?[[nameOf(p.name),p.type]]:[])):new Map();}
export function compareGeneratedTypes(content,catalog){
  const sf=ts.createSourceFile('types.ts',content,ts.ScriptTarget.Latest,true);
  const d=sf.statements.find(n=>ts.isTypeAliasDeclaration(n)&&n.name.text==='Database');
  if(!d)throw new Error('Database type alias missing');
  const pub=typeProperties(typeProperties(d.type).get('public'));
  const typeRelations=new Map([...typeProperties(pub.get('Tables')),...typeProperties(pub.get('Views'))]);
  const typeFunctions=typeProperties(pub.get('Functions'));
  const live=new Map(catalog.relations.filter(x=>(x.schema??'public')==='public').map(x=>[x.name,new Set(x.columns.map(c=>typeof c==='string'?c:c.name))]));
  const liveFns=new Set(catalog.functions.filter(x=>(x.schema??'public')==='public').map(x=>x.name));
  const missingColumns=[],staleColumns=[];
  for(const [name,shape] of typeRelations){
    if(!live.has(name))continue;
    const cols=typeProperties(typeProperties(shape).get('Row'));
    for(const c of live.get(name))if(!cols.has(c))missingColumns.push({relation:name,column:c});
    for(const c of cols.keys())if(!live.get(name).has(c))staleColumns.push({relation:name,column:c});
  }
  return {typedRelationCount:typeRelations.size,typedRpcCount:typeFunctions.size,
    liveUntypedRelations:[...live.keys()].filter(n=>!typeRelations.has(n)).sort(),
    staleTypedRelations:[...typeRelations.keys()].filter(n=>!live.has(n)).sort(),
    liveUntypedFunctions:[...liveFns].filter(n=>!typeFunctions.has(n)).sort(),
    staleTypedFunctions:[...typeFunctions.keys()].filter(n=>!liveFns.has(n)).sort(),missingColumns,staleColumns};
}
export const classifications=['Missing production infrastructure','Unapplied migration','Incorrect application query','Schema or naming mismatch','Obsolete functionality','Duplicate infrastructure','Intentional external dependency','Incomplete product implementation','Security or data integrity issue','Verified operational'];
const statuses=['pending_investigation','resolved','verified_operational','retired','intentional_external','external_blocker'];
export function originalFindings(markdown){
  return markdown.split('\n').flatMap(line=>{const m=line.match(/^\|\s*([a-z][a-z0-9_]+)\s*\|\s*([^|]+)\s*\|$/);return m?[{relation:m[1],exampleCaller:m[2].trim()}]:[];});
}
export function validateRegister(register,originals){
  const errors=[];
  if(register?.schemaVersion!==1||!Array.isArray(register.findings)||!Array.isArray(register.reviewedContracts))return ['Invalid register format'];
  const historical=new Map(originals.map(o=>[o.relation,o.exampleCaller])),seen=new Set();
  for(const f of register.findings){
    if(!f.id||seen.has(f.id))errors.push('Missing/duplicate finding id: '+f.id);seen.add(f.id);
    if(!statuses.includes(f.status))errors.push('Invalid finding status: '+f.id);
    if(f.original===true){
      if(!historical.has(f.relation)||historical.get(f.relation)!==f.exampleCaller)errors.push('Altered original audit identity: '+f.id);
      else historical.delete(f.relation);
    }
    if(f.status!=='pending_investigation'){
      if(!classifications.includes(f.classification)||!f.evidence?.reference||!f.evidence?.verifiedAt||Number.isNaN(Date.parse(f.evidence.verifiedAt))||!f.evidence?.method||!f.verification)errors.push('Non-pending disposition lacks classification, dated evidence and verification: '+f.id);
    }
  }
  if(historical.size)errors.push('Original findings missing: '+[...historical.keys()].join(', '));
  const reviews=new Set();
  for(const r of register.reviewedContracts){
    if(!r.key||reviews.has(r.key))errors.push('Missing/duplicate review key: '+r.key);reviews.add(r.key);
    try { const parts=JSON.parse(r.key);if(!Array.isArray(parts)||parts.length!==5||!isSourceFile(parts[0])||typeof parts[1]!=='string')throw new Error('malformed'); } catch { errors.push('Review key must be an exact scanner caller-contract key: '+r.key); }
    if(!['live_catalog','tested_migration','manual_contract'].includes(r.method)||!r.reference||!r.checkedAt||Number.isNaN(Date.parse(r.checkedAt))||!r.test)errors.push('Contract review lacks dated evidence and test: '+r.key);
  }
  return errors;
}
export function changedContracts(oldRecords,newRecords){
  const old=new Set(oldRecords.map(contractKey)),out=new Map();
  for(const n of newRecords)if(!old.has(contractKey(n)))out.set(contractKey(n),n);
  return [...out.values()];
}
function runPrGate(root,base,register){
  if(!/^[a-fA-F0-9]{40,64}$/.test(base))throw new Error('PR base must be exact full SHA');
  const auditPath='docs/moment-schema-audit-20261223.md';
  const baseAudit=git(root,['show',base+':'+auditPath]);
  if(baseAudit!==fs.readFileSync(path.join(root,auditPath),'utf8'))throw new Error('Historical Moment audit is immutable; add evidence to the reconciliation register instead.');
  const paths=git(root,['diff','--name-only','--diff-filter=ACMR','-z',base,'HEAD']).split('\0').filter(isSourceFile);
  const old=[],next=[];
  for(const file of paths){
    try{old.push(...scanSource(file,git(root,['show',base+':'+file])));}catch(err){if(!/does not exist|exists on disk|not in/i.test(String(err.stderr??err.message)))throw err;}
    if(fs.existsSync(path.join(root,file)))next.push(...scanSource(file,fs.readFileSync(path.join(root,file),'utf8')));
  }
  const changed=changedContracts(old,next),reviews=new Set(register.reviewedContracts.map(r=>r.key));
  const unresolved=new Set(register.findings.filter(f=>f.original===true&&!['resolved','verified_operational','retired','intentional_external'].includes(f.status)).map(f=>f.relation));
  const historicalBlocked=changed.filter(r=>['relation','column','realtime','operation'].includes(r.kind)&&r.schema==='public'&&r.confidence!=='ambiguous'&&unresolved.has(r.name));
  const unreviewed=changed.filter(r=>!reviews.has(contractKey(r)));
  return {newContracts:changed.length,historicalBlocked:historicalBlocked.map(r=>({...r,key:contractKey(r)})),unreviewed:unreviewed.map(r=>({...r,key:contractKey(r)}))};
}
function countBy(items,key){return Object.fromEntries([...new Set(items.map(x=>x[key]))].sort().map(k=>[k,items.filter(x=>x[key]===k).length]));}
function usage(){return 'Usage: node scripts/schema-compatibility/check.mjs scan|audit|pr|register [--root PATH] [--catalog FILE] [--out FILE] [--base FULL_SHA] [--strict]';}
function run(){
  const [cmd,...args]=process.argv.slice(2);
  const arg={};for(let i=0;i<args.length;i++){const k=args[i];if(k==='--strict')arg.strict=true;else if(['--root','--catalog','--out','--base'].includes(k)&&args[i+1])arg[k.slice(2)]=args[++i];else throw new Error('Unknown or incomplete flag '+k);}
  const root=path.resolve(arg.root??'.');const regPath=path.join(root,'docs/schema-reconciliation-register.json');
  const register=JSON.parse(fs.readFileSync(regPath,'utf8'));
  const original=originalFindings(fs.readFileSync(path.join(root,'docs/moment-schema-audit-20261223.md'),'utf8'));
  const errors=validateRegister(register,original);
  if(errors.length)throw new Error(errors.join('\n'));
  let output,fail=false;
  if(cmd==='register'){output={originalFindings:original.length,statuses:countBy(register.findings,'status')};}
  else if(cmd==='pr'){
    if(!arg.base)throw new Error('--base is required');
    output=runPrGate(root,arg.base,register);fail=output.unreviewed.length>0||output.historicalBlocked.length>0;
  }else if(cmd==='scan'){
    const records=scanRepository(root);output={scope:'tracked application source only',records:records.length,byKind:countBy(records,'kind'),references:records};
  }else if(cmd==='audit'){
    if(!arg.catalog)throw new Error('--catalog must be an authorized metadata snapshot (never use a service key as a file)');
    const catalog=JSON.parse(fs.readFileSync(arg.catalog,'utf8'));
    const records=scanRepository(root),findings=compareCatalog(records,catalog);
    const byResult=countBy(findings,'result');
    const structural=findings.filter(f=>!['verified_metadata','manual_review'].includes(f.result));
    // Group unique structural keys; caller findings remain separate evidence, not distinct defects.
    const uniqueStructural=new Set(structural.map(semantic));
    const drift=compareMigrations(trackedFiles(root),catalog.migrations);
    const types=compareGeneratedTypes(fs.readFileSync(path.join(root,'apps/web/src/integrations/supabase/types.ts'),'utf8'),catalog);
    output={capturedAt:catalog.capturedAt,relationCount:catalog.relations.length,functionSignatureCount:catalog.functions.length,sourceOccurrences:records.length,distinctCallerContracts:findings.length,byResult,distinctStructuralContracts:uniqueStructural.size,
      originalPresence:original.map(o=>({...o,present:catalog.relations.some(r=>(r.schema??'public')==='public'&&r.name===o.relation)})),
      migrationDrift:drift,generatedTypeDrift:types,findings};
    const age=Date.now()-Date.parse(catalog.capturedAt);
    output.catalogFreshForStrict=age>=-300_000&&age<=86_400_000;
    fail=arg.strict&&(structural.length>0||!output.catalogFreshForStrict);
  }else throw new Error(usage());
  if(arg.out){fs.writeFileSync(path.resolve(arg.out),JSON.stringify(output,null,2)+'\n',{mode:0o600});fs.chmodSync(path.resolve(arg.out),0o600);const summary={...output};delete summary.references;delete summary.findings;if(summary.migrationDrift)summary.migrationDrift={canonicalCount:summary.migrationDrift.canonicalCount,historicalCount:summary.migrationDrift.historicalCount,ledgerCount:summary.migrationDrift.ledgerCount,repoOnly:summary.migrationDrift.repoOnly.length,ledgerOnly:summary.migrationDrift.ledgerOnly.length,probableRenames:summary.migrationDrift.probableRenames.length,duplicateVersions:summary.migrationDrift.duplicateVersions.length};if(summary.generatedTypeDrift)for(const k of Object.keys(summary.generatedTypeDrift))if(Array.isArray(summary.generatedTypeDrift[k]))summary.generatedTypeDrift[k]=summary.generatedTypeDrift[k].length;delete summary.originalPresence;console.log(JSON.stringify(summary,null,2));}else console.log(JSON.stringify(output,null,2));
  if(fail)process.exitCode=1;
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){try{run();}catch(err){console.error(err.message);process.exitCode=2;}}
