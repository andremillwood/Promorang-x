import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const tables=['wallets','user_wallets','transaction_history','transactions'];
const u='11111111-1111-4111-8111-111111111111',v='22222222-2222-4222-8222-222222222222';
test('legacy financial direct access closed; existing rows and server DML unchanged',async()=>{const db=new PGlite();try{
await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
for(const t of tables){await db.exec(`create table public.${t}(id int primary key,user_id uuid, amount numeric); insert into public.${t} values (1,'${u}',7),(2,'${v}',0); grant all on public.${t} to anon,authenticated,service_role;`);}
const before={};for(const t of tables)before[t]=(await db.query(`select * from public.${t} order by id`)).rows;
await db.exec(await readFile(new URL('../../../supabase/migrations/20261225211302_contain_legacy_financial_table_access.sql',import.meta.url),'utf8'));
for(const user of ['anon','authenticated']){await db.exec(`reset role;set role ${user}`);for(const t of tables){for(const q of [`select * from public.${t}`,`insert into public.${t} values(3,'${u}',100)`,`update public.${t} set amount=100 where id=1`,`delete from public.${t} where id=2`,`truncate public.${t}`])await assert.rejects(db.query(q),/permission denied/);}}
await db.exec('reset role;set role service_role');for(const t of tables){assert.deepEqual((await db.query(`select * from public.${t} order by id`)).rows,before[t]); await db.exec(`insert into public.${t} values(3,'${u}',0);update public.${t} set amount=2 where id=3;delete from public.${t} where id=3;`);assert.deepEqual((await db.query(`select * from public.${t} order by id`)).rows,before[t]);}
await db.exec('reset role');const catalog=(await db.query(`select relname,relrowsecurity from pg_class where relnamespace='public'::regnamespace and relname=any($1)`,[tables])).rows;assert.equal(catalog.length,4);assert.ok(catalog.every(r=>r.relrowsecurity));
}finally{await db.close()}});
