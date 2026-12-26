-- Record the already-applied Piece market containment; replay guard supports pristine all-false controls.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- Serialize this exact control update, abort rather than partially contain.
LOCK TABLE public.piece_market_controls IN SHARE ROW EXCLUSIVE MODE;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.piece_market_controls WHERE singleton IS TRUE) <> 1 THEN
    RAISE EXCEPTION 'Expected one Piece market singleton';
  END IF;
  -- Replay-safe source parity: the historical 202607010005 migration defaults
  -- all flags false. The live approved migration required all flags true.
  -- Accept either uniform state on replay; fail closed on mixed or NULL flags.
  IF NOT EXISTS (SELECT 1 FROM public.piece_market_controls WHERE singleton IS TRUE
    AND ((trading_enabled IS TRUE AND amm_enabled IS TRUE AND dividends_enabled IS TRUE)
      OR (trading_enabled IS FALSE AND amm_enabled IS FALSE AND dividends_enabled IS FALSE))) THEN
    RAISE EXCEPTION 'Piece market control precondition changed; inspect and reapprove';
  END IF;
END $$;

-- All seven audited mutations now server-only; retain existing service_role grants.
REVOKE EXECUTE ON FUNCTION
  public.adjust_piece_position(public.piece_type,uuid,uuid,numeric,numeric),
  public.create_escrowed_piece_listing(public.piece_type,uuid,uuid,numeric,numeric,timestamptz),
  public.buy_piece_listing(uuid,uuid,numeric,text),
  public.cancel_piece_listing(uuid,uuid),
  public.swap_gems_for_pieces(uuid,uuid,numeric,numeric,text),
  public.swap_pieces_for_gems(uuid,uuid,numeric,numeric,text),
  public.claim_piece_dividends(uuid,uuid[])
FROM PUBLIC, anon, authenticated;

-- No new permissions. Seven client write-enabled economic relations only.
-- TRUNCATE is not constrained by RLS; direct clients have this grant too.
-- Preserve SELECT, service_role, table owners, and all RLS rules.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
  public.piece_amm_swaps,
  public.piece_liquidity_pools,
  public.piece_listings,
  public.piece_lp_positions,
  public.piece_dividend_claims,
  public.piece_governance_proposals,
  public.piece_governance_votes
FROM PUBLIC, anon, authenticated;

UPDATE public.piece_market_controls
SET trading_enabled = false, amm_enabled = false, dividends_enabled = false,
    suspension_reason = 'Founder release hold: economic, security and legal reconciliation pending',
    updated_at = now()
WHERE singleton IS TRUE;

-- Metadata assertions, no mutation RPCs invoked.
DO $$
DECLARE
  sig text;
  relation text;
  role_name text;
  privilege text;
BEGIN
  FOREACH sig IN ARRAY ARRAY[
    'public.adjust_piece_position(public.piece_type,uuid,uuid,numeric,numeric)',
    'public.create_escrowed_piece_listing(public.piece_type,uuid,uuid,numeric,numeric,timestamptz)',
    'public.buy_piece_listing(uuid,uuid,numeric,text)',
    'public.cancel_piece_listing(uuid,uuid)',
    'public.swap_gems_for_pieces(uuid,uuid,numeric,numeric,text)',
    'public.swap_pieces_for_gems(uuid,uuid,numeric,numeric,text)',
    'public.claim_piece_dividends(uuid,uuid[])'
  ] LOOP
    IF to_regprocedure(sig) IS NULL OR NOT has_function_privilege('service_role',to_regprocedure(sig),'EXECUTE') THEN
      RAISE EXCEPTION 'Expected service role function unavailable: %',sig;
    END IF;
    FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF has_function_privilege(role_name,to_regprocedure(sig),'EXECUTE') THEN
        RAISE EXCEPTION 'Effective client EXECUTE remains: % %',role_name,sig;
      END IF;
    END LOOP;
  END LOOP;
  FOREACH relation IN ARRAY ARRAY[
    'public.piece_amm_swaps','public.piece_liquidity_pools','public.piece_listings',
    'public.piece_lp_positions','public.piece_dividend_claims',
    'public.piece_governance_proposals','public.piece_governance_votes'
  ] LOOP
    FOREACH privilege IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE'] LOOP
      IF NOT has_table_privilege('service_role',relation,privilege) THEN
        RAISE EXCEPTION 'Expected service-role % unavailable: %',privilege,relation;
      END IF;
      FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF has_table_privilege(role_name,relation,privilege) <> (privilege='SELECT') THEN
          RAISE EXCEPTION 'Unexpected effective client permission: % % %',role_name,privilege,relation;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM public.piece_market_controls WHERE singleton IS TRUE
    AND trading_enabled IS FALSE AND amm_enabled IS FALSE AND dividends_enabled IS FALSE) THEN
    RAISE EXCEPTION 'Piece hold not confirmed';
  END IF;
END $$;

-- Source parity of the founder-approved live containment applied 20261226212836.
-- Only replay guard differs; no economic rows or settlement records are changed.
COMMIT;
