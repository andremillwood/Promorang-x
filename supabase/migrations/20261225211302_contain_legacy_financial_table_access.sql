-- Existing legacy financial tables are accessed through server-side authenticated routes.
-- Preserve service_role privileges and existing rows. No balance, settlement or pricing change.
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.wallets, public.user_wallets, public.transaction_history, public.transactions FROM PUBLIC, anon, authenticated;
