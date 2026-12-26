-- Hold legacy ticket activation until event ownership and check-in authority are verified.
-- This does not affect the distinct acquisition scanner.
REVOKE ALL PRIVILEGES ON FUNCTION public.activate_event_ticket(text,uuid)
  FROM PUBLIC, anon, authenticated, service_role;
