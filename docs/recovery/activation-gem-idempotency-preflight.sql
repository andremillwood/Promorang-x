-- Read-only catalog only. Do not run any actual transaction/RPC or select user rows.
select p.proname,pg_get_function_identity_arguments(p.oid) as signature,
       md5(p.prosrc) as body_md5,p.proacl::text as acl,p.prosecdef,p.proconfig
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in
('post_economy_transaction','secure_activation_gems','purchase_activation_access_with_gems',
 'release_activation_payout_gems','refund_activation_gem_reservation','can_manage_activation')
order by p.proname;
select c.relname,c.relrowsecurity,c.relacl::text as acl,
       has_table_privilege('authenticated',c.oid,'INSERT') auth_insert,
       has_table_privilege('authenticated',c.oid,'UPDATE') auth_update,
       has_table_privilege('authenticated',c.oid,'DELETE') auth_delete,
       has_table_privilege('anon',c.oid,'INSERT') anon_insert,
       has_table_privilege('anon',c.oid,'UPDATE') anon_update
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in
('economy_transactions','economy_wallets','activation_gem_reservations','activation_gem_reserves',
 'activation_access_passes','activation_access_tiers','activation_payout_allocations','activation_funding_events')
order by c.relname;
select tablename,policyname,cmd,roles,qual,with_check from pg_policies
where schemaname='public' and tablename in
('activation_access_passes','activation_access_tiers','activation_gem_reservations','activation_gem_reserves')
order by tablename,policyname;
