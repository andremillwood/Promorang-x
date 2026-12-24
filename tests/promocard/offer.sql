begin;
do $$
declare
 merchant uuid := (select r.user_id from public.user_roles r join public.users u on u.id=r.user_id where r.role='merchant' and r.revoked_at is null limit 1);
 buyer uuid := (select id from public.users where id<>merchant limit 1);
 other_id uuid := (select id from public.users where id not in (merchant,buyer) limit 1);
 oid_ uuid; ticket public.offer_issuances;
begin
 insert into public.offers(owner_user_id,owner_type,title,terms,quantity_total,ends_at,reward_type,fulfillment_type,status,metadata)
 values(merchant,'merchant','Test perk','On return',1,now()+interval '7 days','product','merchant_validation','draft','{"promocard_design":{"merchant":"QA","finish":"Forest"}}') returning id into oid_;
 begin
 update public.offers set status='active' where id=oid_;
 raise exception 'missing distribution accepted';
 exception when others then if sqlerrm <> 'Direct claims must be enabled' then raise; end if; end;
 insert into public.offer_distributions(offer_id,channel,trigger_event) values(oid_,'direct','claim');
 update public.offers set status='active' where id=oid_;
 update public.offers set status='paused' where id=oid_;
 begin
 perform public.claim_offer_atomic(buyer,oid_,'qa1','{}');
 raise exception 'paused claim accepted';
 exception when others then if sqlerrm <> 'Offer unavailable' then raise; end if; end;
 update public.offers set status='active' where id=oid_;
 ticket:=public.claim_offer_atomic(buyer,oid_,'qa1','{}');
 begin
 perform public.claim_offer_atomic(buyer,oid_,'qa2','{}');
 raise exception 'duplicate claim accepted';
 exception when others then if sqlerrm <> 'Offer already claimed' then raise; end if; end;
 begin
 perform public.claim_offer_atomic(other_id,oid_,'qa3','{}');
 raise exception 'stock overrun';
 exception when others then if sqlerrm <> 'Offer out of stock' then raise; end if; end;
 begin
 perform public.redeem_offer_atomic(other_id,ticket.redemption_code,null,null);
 raise exception 'unauthorized redemption';
 exception when others then if sqlerrm <> 'Only the issuing business can validate this offer' then raise; end if; end;
 perform public.redeem_offer_atomic(merchant,ticket.redemption_code,null,null);
 begin
 perform public.redeem_offer_atomic(merchant,ticket.redemption_code,null,null);
 raise exception 'duplicate redemption accepted';
 exception when others then if sqlerrm <> 'Offer is not redeemable' then raise; end if; end;
 if not exists(select from public.offers where id=oid_ and quantity_reserved=0 and quantity_redeemed=1) then raise exception 'count mismatch'; end if;
end $$;
rollback;
