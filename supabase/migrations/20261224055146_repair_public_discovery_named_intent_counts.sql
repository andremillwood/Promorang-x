-- Restore the missing public named-intent RPC without exposing free-text asks.
-- Existing data remains intact; every exposed label is an explicit public category.
-- Only distinct signed-in accounts in the last 30 days count. Seed rows and
-- unauthenticated identifiers are excluded. Suppress groups of fewer than five.
CREATE SCHEMA IF NOT EXISTS promorang_discovery_aggregate;
REVOKE ALL ON SCHEMA promorang_discovery_aggregate FROM PUBLIC;
GRANT USAGE ON SCHEMA promorang_discovery_aggregate TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION promorang_discovery_aggregate.safe_named_intent_counts(p_city text)
RETURNS TABLE (city text, query_key text, query_raw text, ask_count integer, last_asked_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH approved(key, label) AS (
    VALUES ('friday jerk', 'jerk on friday'),
           ('after cocktails work', 'cocktails after work'),
           ('live music', 'live music'),
           ('hiking kids', 'hiking with kids')
  )
  SELECT i.city, a.key, a.label, count(DISTINCT i.user_id)::integer,
         date_trunc('day', max(i.created_at))
  FROM public.discovery_named_intents i
  JOIN approved a ON a.key = i.query_key
  WHERE i.city = coalesce(nullif(trim(both FROM coalesce(p_city, '')), ''), 'Kingston & St. Andrew')
    AND i.user_id IS NOT NULL
    AND i.created_at > now() - interval '30 days'
  GROUP BY i.city, a.key, a.label
  HAVING count(DISTINCT i.user_id) >= 5
  ORDER BY count(DISTINCT i.user_id) DESC, a.key
  LIMIT 40;
$$;
REVOKE ALL ON FUNCTION promorang_discovery_aggregate.safe_named_intent_counts(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION promorang_discovery_aggregate.safe_named_intent_counts(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.list_public_discovery_named_intent_counts(p_city text)
RETURNS TABLE (city text, query_key text, query_raw text, ask_count integer, last_asked_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM promorang_discovery_aggregate.safe_named_intent_counts(p_city); $$;
REVOKE ALL ON FUNCTION public.list_public_discovery_named_intent_counts(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_discovery_named_intent_counts(text) TO anon, authenticated, service_role;

-- The legacy signed-in path previously exposed arbitrary raw terms and had an
-- anonymous EXECUTE grant. Keep the client signature but return the same safe
-- public aggregates; prevent anonymous direct use of the legacy function.
CREATE OR REPLACE FUNCTION public.list_discovery_named_intent_counts(p_city text)
RETURNS TABLE (city text, query_key text, query_raw text, ask_count integer, last_asked_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM promorang_discovery_aggregate.safe_named_intent_counts(p_city); $$;
REVOKE ALL ON FUNCTION public.list_discovery_named_intent_counts(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_discovery_named_intent_counts(text) TO authenticated, service_role;
COMMENT ON FUNCTION public.list_public_discovery_named_intent_counts(text) IS 'Privacy-safe public demand counts: fixed labels only, distinct signed-in accounts, minimum five, 30-day window; no seeds or raw asks.';
COMMENT ON FUNCTION public.list_discovery_named_intent_counts(text) IS 'Legacy signed-in client compatibility reader returning the same privacy-safe aggregate.';
NOTIFY pgrst, 'reload schema';
