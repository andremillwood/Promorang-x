CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public.users(id uuid PRIMARY KEY,email text,username text);
CREATE TABLE public.advertiser_coupons(id uuid PRIMARY KEY,title text,description text,value int,value_unit text,end_date timestamptz);
CREATE TABLE public.advertiser_coupon_assignments(id uuid PRIMARY KEY,user_id uuid,coupon_id uuid,target_label text);
CREATE TABLE public.email_notification_queue (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES users(id), email_type text NOT NULL CHECK(email_type IN ('coupon_earned','weekly_digest','expiry_warning')),recipient_email text NOT NULL,subject text NOT NULL,template_data jsonb NOT NULL DEFAULT '{}',status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','failed')),sent_at timestamptz,error_message text,retry_count integer DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.email_notification_queue TO anon,authenticated,service_role;
GRANT ALL ON public.users,public.advertiser_coupons,public.advertiser_coupon_assignments TO service_role;
CREATE OR REPLACE FUNCTION public.get_pending_email_notifications(p_limit integer DEFAULT 50)
 RETURNS TABLE(id uuid, user_id uuid, email_type text, recipient_email text, subject text, template_data jsonb, retry_count integer)
 LANGUAGE plpgsql
AS $function$
begin
  return query
  select 
    enq.id,
    enq.user_id,
    enq.email_type,
    enq.recipient_email,
    enq.subject,
    enq.template_data,
    enq.retry_count
  from public.email_notification_queue enq
  where enq.status = 'pending'
    and enq.retry_count < 3
  order by enq.created_at asc
  limit p_limit;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.mark_email_failed(p_email_id uuid, p_error_message text)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  update public.email_notification_queue
  set 
    status = case when retry_count >= 2 then 'failed' else 'pending' end,
    retry_count = retry_count + 1,
    error_message = p_error_message,
    updated_at = now()
  where id = p_email_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.mark_email_sent(p_email_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  update public.email_notification_queue
  set 
    status = 'sent',
    sent_at = now(),
    updated_at = now()
  where id = p_email_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.queue_coupon_earned_email()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
declare
  user_record record;
  coupon_record record;
begin
  -- Only queue email for user-specific assignments that were just created
  if NEW.user_id is not null and OLD is null then
    -- Get user info
    select email, username into user_record
    from public.users
    where id = NEW.user_id;

    -- Get coupon info
    select title, description, value, value_unit, end_date
    into coupon_record
    from public.advertiser_coupons
    where id = NEW.coupon_id;

    -- Queue email notification
    insert into public.email_notification_queue (
      user_id,
      email_type,
      recipient_email,
      subject,
      template_data
    ) values (
      NEW.user_id,
      'coupon_earned',
      user_record.email,
      format('🎁 You Earned: %s', coupon_record.title),
      jsonb_build_object(
        'user_name', user_record.username,
        'coupon_title', coupon_record.title,
        'coupon_description', coupon_record.description,
        'value', coupon_record.value,
        'value_unit', coupon_record.value_unit,
        'source_label', NEW.target_label,
        'expires_at', coupon_record.end_date,
        'assignment_id', NEW.id
      )
    );
  end if;

  return NEW;
end;
$function$
;
GRANT EXECUTE ON FUNCTION public.get_pending_email_notifications(integer), public.mark_email_sent(uuid), public.mark_email_failed(uuid,text), public.queue_coupon_earned_email() TO anon,authenticated,service_role;
CREATE TRIGGER trigger_queue_coupon_email AFTER INSERT ON public.advertiser_coupon_assignments FOR EACH ROW EXECUTE FUNCTION public.queue_coupon_earned_email();
INSERT INTO public.users VALUES ('00000000-0000-0000-0000-000000000001','synthetic@example.invalid','fixture');
INSERT INTO public.advertiser_coupons VALUES ('00000000-0000-0000-0000-000000000002','fixture coupon','fixture',1,'gems',now()+interval '3 days');
