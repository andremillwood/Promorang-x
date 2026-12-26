-- Isolated synthetic legacy ticket schema; no actual ticket, event or customer.
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE TABLE public.users(id uuid PRIMARY KEY);
CREATE TABLE public.events(id uuid PRIMARY KEY, creator_id uuid REFERENCES public.users(id) ON DELETE SET NULL);
CREATE TABLE public.event_ticket_tiers(id uuid PRIMARY KEY,event_id uuid REFERENCES public.events(id) ON DELETE CASCADE);
CREATE TABLE public.event_tickets(id uuid PRIMARY KEY,tier_id uuid REFERENCES public.event_ticket_tiers(id) ON DELETE CASCADE,user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,activation_code varchar UNIQUE,status varchar CHECK(status IN ('valid','used','expired')),activated_at timestamptz,updated_at timestamptz DEFAULT now());
CREATE TABLE public.event_rsvps(id uuid PRIMARY KEY,event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,checked_in_at timestamptz,checked_in_by uuid REFERENCES public.users(id),UNIQUE(event_id,user_id));
GRANT ALL ON public.events,public.event_rsvps,public.event_ticket_tiers,public.event_tickets TO anon,authenticated,service_role;
ALTER TABLE public.event_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ticket_tiers ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.activate_event_ticket(ticket_code text, check_in_by uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_ticket_id UUID;
    v_event_id UUID;
BEGIN
    SELECT et.id, ett.event_id INTO v_ticket_id, v_event_id
    FROM event_tickets et
    JOIN event_ticket_tiers ett ON et.tier_id = ett.id
    WHERE et.activation_code = ticket_code AND et.status = 'valid';

    IF v_ticket_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid or already used ticket');
    END IF;

    UPDATE event_tickets
    SET status = 'used', activated_at = NOW(), updated_at = NOW()
    WHERE id = v_ticket_id;

    -- Optional: Logic to automatically check-in user to event_rsvps if exists
    UPDATE event_rsvps
    SET checked_in_at = NOW(), checked_in_by = check_in_by
    WHERE event_id = v_event_id AND user_id = (SELECT user_id FROM event_tickets WHERE id = v_ticket_id);

    RETURN jsonb_build_object('success', true, 'ticket_id', v_ticket_id, 'event_id', v_event_id);
END;
$function$
;
GRANT EXECUTE ON FUNCTION public.activate_event_ticket(text,uuid) TO PUBLIC,anon,authenticated,service_role;
-- Structural sentinel only. Real canonical scanner's catalog fingerprint/ACL is independently checked; no reconstructed scan logic.
CREATE SCHEMA acquisition;
CREATE FUNCTION acquisition.acquisition_action(op text,d jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER AS $$ SELECT '{"fixture":true}'::jsonb $$;
CREATE FUNCTION public.acquisition_action(op text,d jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER AS $$ SELECT acquisition.acquisition_action(op,d) $$;
REVOKE EXECUTE ON FUNCTION acquisition.acquisition_action(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION acquisition.acquisition_action(text,jsonb) TO service_role;
REVOKE EXECUTE ON FUNCTION public.acquisition_action(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acquisition_action(text,jsonb) TO anon,authenticated,service_role;
