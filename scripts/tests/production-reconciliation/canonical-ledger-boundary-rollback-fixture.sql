-- SYNTHETIC FIXTURE ONLY: never restore the historical unsafe production privileges.
GRANT ALL ON public.economy_wallets, public.economy_transactions, public.economy_reconciliation TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb),
  public.convert_points_to_promokeys(uuid,integer,text) TO anon,authenticated;
