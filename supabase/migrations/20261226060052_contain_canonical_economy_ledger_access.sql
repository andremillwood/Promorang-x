-- Keep the canonical ledger's existing owner-read policy and server write path.
REVOKE ALL PRIVILEGES ON TABLE public.economy_wallets, public.economy_transactions
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.economy_wallets, public.economy_transactions TO authenticated;

-- Reconciliation is an internal operations view, not a customer balance API.
REVOKE ALL PRIVILEGES ON TABLE public.economy_reconciliation
  FROM PUBLIC, anon, authenticated;

-- Restore the original service-only primitive contract; no routine logic or rates change.
REVOKE ALL PRIVILEGES ON FUNCTION public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb),
  public.convert_points_to_promokeys(uuid,integer,text)
  FROM PUBLIC, anon, authenticated;
