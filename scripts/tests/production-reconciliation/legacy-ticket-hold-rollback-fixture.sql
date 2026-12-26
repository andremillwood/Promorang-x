-- SYNTHETIC FIXTURE ONLY; never restore the unsafe legacy capability in production.
GRANT EXECUTE ON FUNCTION public.activate_event_ticket(text,uuid)
  TO PUBLIC, anon, authenticated, service_role;
