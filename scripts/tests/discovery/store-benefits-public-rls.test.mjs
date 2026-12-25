import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
test('existing public offer policies bound the anonymous direct storefront query', async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;grant usage on schema auth to anon,authenticated;create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table offers(id int primary key,owner_user_id uuid,status text,starts_at timestamptz,ends_at timestamptz,reward_type text);create table offer_distributions(offer_id int references offers(id) on delete cascade,channel text,is_active boolean);
 alter table offers enable row level security;alter table offer_distributions enable row level security;grant select on offers,offer_distributions to anon,authenticated;
 create policy "Owners manage offers" on offers for all to public using (auth.uid()=owner_user_id) with check (auth.uid()=owner_user_id);
 create policy "Public can view active offers" on offers for select to public using (((status='active') and (starts_at<=now()) and ((ends_at is null) or (ends_at>now()))) or auth.uid()=owner_user_id);
 create policy "Owners view offer distributions" on offer_distributions for select to public using (exists(select 1 from offers o where o.id=offer_distributions.offer_id and (o.status='active' or o.owner_user_id=auth.uid())));
 insert into offers values (1,'11111111-1111-4111-8111-111111111111','active',now()-interval '1 day',null,'coupon'),(2,'11111111-1111-4111-8111-111111111111','draft',now()-interval '1 day',null,'coupon'),(3,'11111111-1111-4111-8111-111111111111','active',now()+interval '1 day',null,'coupon'),(4,'11111111-1111-4111-8111-111111111111','active',now()-interval '2 day',now()-interval '1 day','coupon'),(5,'11111111-1111-4111-8111-111111111111','active',now()-interval '1 day',null,'coupon'),(6,'22222222-2222-4222-8222-222222222222','active',now()-interval '1 day',null,'coupon');
 insert into offer_distributions values (1,'direct',true),(2,'direct',true),(3,'direct',true),(4,'direct',true),(5,'private',true),(6,'direct',true);set role anon;`);
  const result=await db.query(`select o.id from offers o join offer_distributions d on d.offer_id=o.id where o.owner_user_id='11111111-1111-4111-8111-111111111111' and o.status='active' and d.channel='direct' and d.is_active=true and o.starts_at<=now() and (o.ends_at is null or o.ends_at>now()) order by o.id`);
  assert.deepEqual(result.rows,[{id:1}]);
 }finally{await db.close()}
});
