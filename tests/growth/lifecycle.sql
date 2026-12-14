begin;
do $test$
declare
 op uuid:=(select user_id from public.user_roles where role='master_admin' and revoked_at is null limit 1);
 merchant uuid:=gen_random_uuid(); customer uuid:=gen_random_uuid(); lead uuid; org uuid; ticket public.offer_issuances; oid_ uuid; summary jsonb;
begin
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data,created_at,updated_at)
 values(merchant,'mgowner@example.invalid',now(),'{}',now(),now()),(customer,'mgvisitor@example.invalid',now(),'{}',now(),now());
 insert into public.users(id,email,username) values (merchant,'mgowner@example.invalid','mgowner'),(customer,'mgvisitor@example.invalid','mgvisitor') on conflict(id) do nothing;
 perform set_config('request.jwt.claim.sub',op::text,true);
 lead:=public.external_action(null,'add','{"name":"Sandbox Bakery","addr":"Kingston","city":"Kingston","phone":"+18765550123","sector":"Dining","url":"https://example.invalid","goal":"Repeat visits","perk":"Return treat","terms":"One per person"}');
 perform public.external_action(lead,'qualify','{"note":"Test listing"}');
 perform public.external_action(lead,'contact','{"note":"Test consent"}');
 perform public.external_action(lead,'invite','{"note":"Permission granted","email":"mgowner@example.invalid"}');
 perform set_config('request.jwt.claim.sub',customer::text,true);
 begin perform public.external_pipeline();raise exception 'Access leaked';exception when others then if sqlerrm<>'Operator access required' then raise;end if;end;
 begin perform public.external_partner(lead);raise exception 'Wrong recipient';exception when others then if sqlerrm not like 'Use the confirmed%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',merchant::text,true);
 perform public.external_partner(lead,'request','Authorized store manager');
 perform set_config('request.jwt.claim.sub',op::text,true);
 perform public.external_action(lead,'approve','{"note":"Independent confirmation in test"}');
 select p.org into org from merchant_growth.prospects p where p.id=lead;
 perform set_config('request.jwt.claim.sub',merchant::text,true);
 for i in 1..2 loop
 insert into public.offers(organization_id,owner_user_id,owner_type,title,terms,quantity_total,ends_at,reward_type,fulfillment_type,status,metadata)
 values(org,merchant,'merchant','Return treat','On return',1,now()+interval '7 days','product','merchant_validation','draft','{"promocard_design":{"merchant":"Sandbox Bakery","finish":"Forest"}}') returning id into oid_;
 insert into public.offer_distributions(offer_id,channel,trigger_event) values(oid_,'direct','claim');
 if i=1 then
 begin update public.offers set status='active' where id=oid_;raise exception 'Premature activation';exception when others then if sqlerrm not like 'The reviewed owner%' then raise;end if;end;
 perform public.external_partner(lead,'accept');
 end if;
 update public.offers set status='active' where id=oid_;
 ticket:=public.claim_offer_atomic(customer,oid_,'growth-'||oid_::text,'{"growth_source":"community"}');
 perform public.redeem_offer_atomic(merchant,ticket.redemption_code,null,null);
 end loop;
 summary:=public.external_partner(lead)->'outcomes';
 if summary->>'repeaters'<>'1' or summary->>'redeemed'<>'2' or summary->'channels'->0->>'redeemed'<>'2' then raise exception 'Attribution failed %',summary;end if;
 perform set_config('request.jwt.claim.sub',op::text,true);
 perform public.external_action(lead,'review','{"note":"Pilot reviewed"}');
 perform public.external_action(lead,'payment','{"note":"Test reconciliation","receipt":"sandbox-001","amount":15000}');
 perform public.external_pipeline();
 if not exists(select from merchant_growth.outcomes where id=lead and paid=15000) then raise exception 'Receipt missing';end if;
 perform public.external_action(lead,'renew','{"note":"Second term","receipt":"sandbox-002","amount":15000}');
 if not exists(select from merchant_growth.outcomes where id=lead and paid=30000) then raise exception 'Renewal missing'; end if;
 perform public.external_action(lead,'suppress','{"note":"Stop contact"}');
 perform merchant_growth.refresh_queue();
 if exists(select from merchant_growth.tasks where prospect=lead) then raise exception 'Stop failed';end if;
end $test$;
select 'passed' as lifecycle;
rollback;
