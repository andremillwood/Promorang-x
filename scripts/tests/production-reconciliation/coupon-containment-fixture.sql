create role anon;
create role authenticated;
create role service_role bypassrls;
grant usage on schema public to anon,authenticated,service_role;
create table public.users(id uuid primary key, username text,email text);
create table public.coupons(id uuid primary key default gen_random_uuid(),code varchar not null,name varchar not null,description text,store_id uuid,created_by uuid,discount_type varchar not null,discount_value numeric not null,applies_to varchar default 'all',max_uses int,max_uses_per_user int default 1,current_uses int default 0,starts_at timestamptz default now(),expires_at timestamptz,is_active bool default true,metadata jsonb default '{}',created_at timestamptz default now(),updated_at timestamptz default now(),campaign_id uuid,drop_id uuid,source_type varchar default 'merchant');
create table public.coupon_usage(id uuid primary key default gen_random_uuid(),coupon_id uuid not null,user_id uuid not null,discount_amount_usd numeric,discount_amount_gems int,used_at timestamptz default now());
create table public.advertiser_coupons(id uuid primary key default gen_random_uuid(),advertiser_id uuid not null,title text not null,description text,reward_type text not null,value numeric not null,value_unit text not null,quantity_total int not null,quantity_remaining int not null,start_date timestamptz not null default now(),end_date timestamptz,status text not null,conditions jsonb not null default '{}',created_at timestamptz not null default now(),updated_at timestamptz not null default now(),marketplace_coupon_id uuid);
create table public.advertiser_coupon_assignments(id uuid primary key default gen_random_uuid(),coupon_id uuid not null,target_type text not null,target_id text not null,target_label text,assigned_at timestamptz not null default now(),status text not null,user_id uuid,drop_id uuid,content_id uuid,leaderboard_rank int,metadata jsonb,is_redeemed bool default false,redeemed_at timestamptz);
create table public.advertiser_coupon_redemptions(id uuid primary key default gen_random_uuid(),coupon_id uuid not null,user_id uuid,user_name text,redeemed_at timestamptz not null default now(),reward_value numeric,reward_unit text,status text not null);
create table public.coupon_cron_logs(id uuid primary key default gen_random_uuid(),job_name text not null,executed_at timestamptz not null default now(),coupons_assigned int,success bool,error_message text);
create table public.drop_applications(id uuid primary key,creator_id uuid,drop_id uuid,status text);
create table public.content_engagement_events(id uuid primary key default gen_random_uuid(),user_id uuid,content_id uuid,event_type text,metadata jsonb,created_at timestamptz default now());
create table public.leaderboard_entries(id uuid primary key,user_id uuid,rank int,created_at timestamptz default now());
create table public.user_notifications(id uuid primary key default gen_random_uuid(),user_id uuid,notification_type text,title text,message text,data jsonb);
create table public.email_notification_queue(id uuid primary key default gen_random_uuid(),user_id uuid,email_type text,recipient_email text,subject text,template_data jsonb,created_at timestamptz default now());
CREATE VIEW public.coupon_analytics AS SELECT c.id AS coupon_id,
    c.code,
    c.name,
    c.source_type,
    c.campaign_id,
    c.drop_id,
    count(DISTINCT cu.user_id) AS unique_users,
    count(cu.id) AS total_redemptions,
    sum(cu.discount_amount_usd) AS total_discount_usd,
    sum(cu.discount_amount_gems) AS total_discount_gems,
    avg(cu.discount_amount_usd) AS avg_discount_usd,
    min(cu.used_at) AS first_redemption,
    max(cu.used_at) AS last_redemption
   FROM coupons c
     LEFT JOIN coupon_usage cu ON c.id = cu.coupon_id
  GROUP BY c.id, c.code, c.name, c.source_type, c.campaign_id, c.drop_id;
CREATE VIEW public.unified_coupons AS SELECT c.id,
    c.code,
    c.name,
    c.description,
    c.discount_type,
    c.discount_value,
    c.max_uses,
    c.current_uses,
    c.expires_at,
    c.is_active,
    c.source_type,
    c.campaign_id,
    c.drop_id,
    c.created_at,
    'marketplace'::text AS system,
    NULL::uuid AS advertiser_id,
    c.store_id
   FROM coupons c
  WHERE c.source_type::text = ANY (ARRAY['merchant'::character varying, 'platform'::character varying]::text[])
UNION ALL
 SELECT c.id,
    c.code,
    c.name,
    c.description,
    c.discount_type,
    c.discount_value,
    c.max_uses,
    c.current_uses,
    c.expires_at,
    c.is_active,
    c.source_type,
    c.campaign_id,
    c.drop_id,
    c.created_at,
    'advertiser'::text AS system,
    ac.advertiser_id,
    NULL::uuid AS store_id
   FROM coupons c
     JOIN advertiser_coupons ac ON c.id = ac.marketplace_coupon_id
  WHERE c.source_type::text = 'advertiser'::text;
CREATE OR REPLACE FUNCTION public.assign_drop_coupons()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
      declare
        assignment_record record;
      begin
        -- When a drop application is approved/completed, check for coupon assignments
        if NEW.status in ('approved', 'completed') and OLD.status != NEW.status then
          -- Find all active coupon assignments for this drop
          for assignment_record in
            select 
              aca.id,
              aca.coupon_id,
              ac.title,
              ac.description,
              ac.value,
              ac.value_unit,
              ac.quantity_remaining
            from public.advertiser_coupon_assignments aca
            join public.advertiser_coupons ac on ac.id = aca.coupon_id
            where (aca.drop_id is null or aca.drop_id::uuid = NEW.drop_id)
              and aca.status = 'active'
              and aca.user_id is null  -- Only template assignments, not user-specific
              and ac.status = 'active'
              and ac.quantity_remaining > 0
              and ac.end_date > now()
          loop
            -- Create user-specific assignment
            insert into public.advertiser_coupon_assignments (
              coupon_id,
              target_type,
              target_id,
              target_label,
              user_id,
              drop_id,
              status,
              metadata
            ) values (
              assignment_record.coupon_id,
              'user_drop_completion',
              NEW.creator_id::text,
              'Drop completion reward',
              NEW.creator_id::uuid,
              NEW.drop_id,
              'active',
              jsonb_build_object(
                'drop_id', NEW.drop_id,
                'application_id', NEW.id,
                'earned_at', now()
              )
            );

            -- Create notification
            insert into public.user_notifications (
              user_id,
              notification_type,
              title,
              message,
              data
            ) values (
              NEW.creator_id::uuid,
              'coupon_earned',
              'Reward Unlocked! 🎁',
              format('You earned: %s - %s %s', 
                assignment_record.title, 
                assignment_record.value, 
                assignment_record.value_unit
              ),
              jsonb_build_object(
                'coupon_id', assignment_record.coupon_id,
                'coupon_title', assignment_record.title,
                'source', 'drop_completion',
                'drop_id', NEW.drop_id
              )
            );
          end loop;
        end if;

        return NEW;
      end;
      $function$;
CREATE OR REPLACE FUNCTION public.assign_leaderboard_coupons(p_period text DEFAULT 'weekly'::text, p_limit integer DEFAULT 10)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare
  assignment_record record;
  leaderboard_record record;
  assigned_count integer := 0;
begin
  -- Find all active leaderboard coupon assignments
  for assignment_record in
    select 
      aca.id,
      aca.coupon_id,
      aca.leaderboard_rank,
      ac.title,
      ac.description,
      ac.value,
      ac.value_unit,
      ac.quantity_remaining
    from public.advertiser_coupon_assignments aca
    join public.advertiser_coupons ac on ac.id = aca.coupon_id
    where aca.target_type = 'leaderboard'
      and aca.status = 'active'
      and aca.user_id is null
      and ac.status = 'active'
      and ac.quantity_remaining > 0
      and ac.end_date > now()
  loop
    -- Get top N users from leaderboard
    for leaderboard_record in
      select 
        user_id,
        rank
      from public.leaderboard_entries
      where period = p_period
      order by rank asc
      limit coalesce(assignment_record.leaderboard_rank, p_limit)
    loop
      -- Check if user already has this coupon
      if not exists (
        select 1 from public.advertiser_coupon_assignments
        where coupon_id = assignment_record.coupon_id
          and user_id = leaderboard_record.user_id
          and status = 'active'
      ) then
        -- Create user-specific assignment
        insert into public.advertiser_coupon_assignments (
          coupon_id,
          target_type,
          target_id,
          target_label,
          user_id,
          leaderboard_rank,
          status,
          metadata
        ) values (
          assignment_record.coupon_id,
          'user_leaderboard',
          leaderboard_record.user_id::text,
          format('Leaderboard Rank #%s', leaderboard_record.rank),
          leaderboard_record.user_id,
          leaderboard_record.rank,
          'active',
          jsonb_build_object(
            'period', p_period,
            'rank', leaderboard_record.rank,
            'earned_at', now()
          )
        );

        -- Create notification
        insert into public.user_notifications (
          user_id,
          notification_type,
          title,
          message,
          data
        ) values (
          leaderboard_record.user_id,
          'coupon_earned',
          'Leaderboard Reward! 🏆',
          format('Congratulations! You earned: %s for ranking #%s', 
            assignment_record.title,
            leaderboard_record.rank
          ),
          jsonb_build_object(
            'coupon_id', assignment_record.coupon_id,
            'coupon_title', assignment_record.title,
            'source', 'leaderboard',
            'rank', leaderboard_record.rank,
            'period', p_period
          )
        );

        assigned_count := assigned_count + 1;
      end if;
    end loop;
  end loop;

  return assigned_count;
end;
$function$;
CREATE OR REPLACE FUNCTION public.assign_leaderboard_coupons_with_logging(p_period text DEFAULT 'weekly'::text, p_limit integer DEFAULT 10)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare
  v_assigned_count integer;
  v_error_message text;
begin
  -- Call the main assignment function
  v_assigned_count := public.assign_leaderboard_coupons(p_period, p_limit);
  
  -- Log successful execution
  insert into public.coupon_cron_logs (job_name, coupons_assigned, success)
  values (format('leaderboard_%s', p_period), v_assigned_count, true);
  
  return v_assigned_count;
  
exception when others then
  v_error_message := SQLERRM;
  
  -- Log error
  insert into public.coupon_cron_logs (job_name, coupons_assigned, success, error_message)
  values (format('leaderboard_%s', p_period), 0, false, v_error_message);
  
  raise notice 'Error in assign_leaderboard_coupons: %', v_error_message;
  return 0;
end;
$function$;
CREATE OR REPLACE FUNCTION public.check_content_engagement_coupons(p_user_id uuid, p_content_id uuid, p_event_type text)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare
  assignment_record record;
  engagement_count integer;
  assigned_count integer := 0;
  user_record record;
begin
  -- Get user info for notifications
  select username, email into user_record
  from public.users
  where id = p_user_id;

  -- Find all active content-based coupon assignments for this content
  for assignment_record in
    select 
      aca.id,
      aca.coupon_id,
      aca.conditions,
      ac.title,
      ac.description,
      ac.value,
      ac.value_unit,
      ac.quantity_remaining
    from public.advertiser_coupon_assignments aca
    join public.advertiser_coupons ac on ac.id = aca.coupon_id
    where aca.content_id = p_content_id
      and aca.target_type = 'content'
      and aca.status = 'active'
      and aca.user_id is null  -- Template assignment, not user-specific
      and ac.status = 'active'
      and ac.quantity_remaining > 0
      and ac.end_date > now()
  loop
    -- Check if user already has this coupon
    if exists (
      select 1 from public.advertiser_coupon_assignments
      where coupon_id = assignment_record.coupon_id
        and user_id = p_user_id
        and status = 'active'
    ) then
      continue;
    end if;

    -- Check engagement conditions
    if assignment_record.conditions ? 'required_events' then
      -- Count user's engagement events for this content
      select count(*) into engagement_count
      from public.content_engagement_events
      where user_id = p_user_id
        and content_id = p_content_id
        and event_type = any(
          array(select jsonb_array_elements_text(assignment_record.conditions->'required_events'))
        );

      -- Check if threshold met
      if engagement_count >= coalesce(
        (assignment_record.conditions->>'min_engagement_count')::integer,
        1
      ) then
        -- Assign coupon to user
        insert into public.advertiser_coupon_assignments (
          coupon_id,
          target_type,
          target_id,
          target_label,
          user_id,
          content_id,
          status,
          metadata
        ) values (
          assignment_record.coupon_id,
          'user_content_engagement',
          p_user_id::text,
          'Content engagement reward',
          p_user_id,
          p_content_id,
          'active',
          jsonb_build_object(
            'content_id', p_content_id,
            'trigger_event', p_event_type,
            'engagement_count', engagement_count,
            'earned_at', now()
          )
        );

        -- Create notification
        insert into public.user_notifications (
          user_id,
          notification_type,
          title,
          message,
          data
        ) values (
          p_user_id,
          'coupon_earned',
          'Engagement Reward! 🎁',
          format('You earned: %s - %s %s for engaging with sponsored content!', 
            assignment_record.title, 
            assignment_record.value, 
            assignment_record.value_unit
          ),
          jsonb_build_object(
            'coupon_id', assignment_record.coupon_id,
            'coupon_title', assignment_record.title,
            'source', 'content_engagement',
            'content_id', p_content_id
          )
        );

        assigned_count := assigned_count + 1;
      end if;
    end if;
  end loop;

  return assigned_count;
end;
$function$;
CREATE OR REPLACE FUNCTION public.create_marketplace_coupon_from_advertiser()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  new_coupon_id UUID;
  coupon_code VARCHAR(50);
BEGIN
  -- Generate unique code from advertiser coupon title
  coupon_code := UPPER(REGEXP_REPLACE(NEW.title, '[^a-zA-Z0-9]', '', 'g'));
  coupon_code := SUBSTRING(coupon_code FROM 1 FOR 20) || SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 6);
  
  -- Only create marketplace coupon if reward type is 'coupon' or 'discount'
  IF NEW.reward_type IN ('coupon', 'discount') THEN
    -- Determine discount type based on value_unit
    INSERT INTO coupons (
      code,
      name,
      description,
      created_by,
      discount_type,
      discount_value,
      applies_to,
      max_uses,
      max_uses_per_user,
      starts_at,
      expires_at,
      is_active,
      source_type,
      metadata
    ) VALUES (
      coupon_code,
      NEW.title,
      NEW.description,
      NEW.advertiser_id,
      CASE 
        WHEN NEW.value_unit = 'percentage' THEN 'percentage'
        WHEN NEW.value_unit = 'usd' THEN 'fixed_usd'
        WHEN NEW.value_unit = 'gems' THEN 'fixed_gems'
        ELSE 'percentage'
      END,
      NEW.value,
      'all',
      NEW.quantity_total,
      1, -- max uses per user
      NEW.start_date,
      NEW.end_date,
      NEW.status = 'active',
      'advertiser',
      jsonb_build_object(
        'advertiser_coupon_id', NEW.id,
        'original_reward_type', NEW.reward_type,
        'conditions', NEW.conditions
      )
    )
    RETURNING id INTO new_coupon_id;
    
    -- Link back to advertiser coupon
    UPDATE advertiser_coupons 
    SET marketplace_coupon_id = new_coupon_id 
    WHERE id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$function$;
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
$function$;
CREATE OR REPLACE FUNCTION public.queue_expiry_warning_emails()
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare
  assignment_record record;
  user_record record;
  coupon_record record;
  queued_count integer := 0;
begin
  -- Find coupons expiring in 3 days that haven't been redeemed
  for assignment_record in
    select 
      aca.id,
      aca.user_id,
      aca.coupon_id
    from public.advertiser_coupon_assignments aca
    join public.advertiser_coupons ac on ac.id = aca.coupon_id
    where aca.user_id is not null
      and aca.is_redeemed = false
      and aca.status = 'active'
      and ac.end_date between now() and now() + interval '3 days'
      -- Don't send duplicate warnings
      and not exists (
        select 1 from public.email_notification_queue
        where user_id = aca.user_id
          and email_type = 'expiry_warning'
          and template_data->>'assignment_id' = aca.id::text
          and created_at > now() - interval '7 days'
      )
  loop
    -- Get user and coupon info
    select email, username into user_record
    from public.users
    where id = assignment_record.user_id;

    select title, value, value_unit, end_date
    into coupon_record
    from public.advertiser_coupons
    where id = assignment_record.coupon_id;

    -- Queue warning email
    insert into public.email_notification_queue (
      user_id,
      email_type,
      recipient_email,
      subject,
      template_data
    ) values (
      assignment_record.user_id,
      'expiry_warning',
      user_record.email,
      format('⚠️ Your %s Reward Expires Soon!', coupon_record.title),
      jsonb_build_object(
        'user_name', user_record.username,
        'coupon_title', coupon_record.title,
        'value', coupon_record.value,
        'value_unit', coupon_record.value_unit,
        'expires_at', coupon_record.end_date,
        'assignment_id', assignment_record.id,
        'days_until_expiry', extract(day from (coupon_record.end_date - now()))
      )
    );

    queued_count := queued_count + 1;
  end loop;

  return queued_count;
end;
$function$;
CREATE OR REPLACE FUNCTION public.sync_advertiser_coupon_updates()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Update linked marketplace coupon if it exists
  IF NEW.marketplace_coupon_id IS NOT NULL THEN
    UPDATE coupons
    SET
      name = NEW.title,
      description = NEW.description,
      discount_value = NEW.value,
      max_uses = NEW.quantity_total,
      expires_at = NEW.end_date,
      is_active = (NEW.status = 'active'),
      updated_at = NOW()
    WHERE id = NEW.marketplace_coupon_id;
  END IF;
  
  RETURN NEW;
END;
$function$;
CREATE OR REPLACE FUNCTION public.track_content_engagement(p_user_id uuid, p_content_id uuid, p_event_type text, p_metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_event_id uuid;
  v_coupons_assigned integer;
begin
  -- Insert engagement event
  insert into public.content_engagement_events (
    user_id,
    content_id,
    event_type,
    metadata
  ) values (
    p_user_id,
    p_content_id,
    p_event_type,
    p_metadata
  ) returning id into v_event_id;

  -- Check for coupon assignments (trigger handles this, but we can also return count)
  select count(*) into v_coupons_assigned
  from public.advertiser_coupon_assignments
  where user_id = p_user_id
    and content_id = p_content_id
    and created_at > now() - interval '1 second';

  return jsonb_build_object(
    'event_id', v_event_id,
    'coupons_assigned', v_coupons_assigned,
    'success', true
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.track_cross_system_redemption()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  advertiser_coupon_rec RECORD;
BEGIN
  -- Check if this is an advertiser-sourced coupon
  SELECT ac.id, ac.quantity_remaining
  INTO advertiser_coupon_rec
  FROM coupons c
  JOIN advertiser_coupons ac ON c.id = ac.marketplace_coupon_id
  WHERE c.id = NEW.coupon_id;
  
  -- If found, also record in advertiser redemption table
  IF FOUND THEN
    INSERT INTO advertiser_coupon_redemptions (
      coupon_id,
      user_id,
      redeemed_at,
      reward_value,
      reward_unit,
      status
    ) VALUES (
      advertiser_coupon_rec.id,
      NEW.user_id,
      NEW.used_at,
      NEW.discount_amount_usd,
      'usd',
      'completed'
    );
    
    -- Decrement advertiser coupon quantity
    UPDATE advertiser_coupons
    SET quantity_remaining = GREATEST(0, quantity_remaining - 1)
    WHERE id = advertiser_coupon_rec.id;
  END IF;
  
  RETURN NEW;
END;
$function$;
CREATE OR REPLACE FUNCTION public.trigger_content_engagement_coupons() RETURNS trigger LANGUAGE plpgsql AS $$begin perform public.check_content_engagement_coupons(NEW.user_id, NEW.content_id, NEW.event_type);return NEW;end;$$;
CREATE TRIGGER trigger_check_content_coupons AFTER INSERT ON public.content_engagement_events FOR EACH ROW EXECUTE FUNCTION public.trigger_content_engagement_coupons();
CREATE TRIGGER trigger_assign_drop_coupons AFTER UPDATE ON public.drop_applications FOR EACH ROW EXECUTE FUNCTION public.assign_drop_coupons();
CREATE TRIGGER trigger_create_marketplace_coupon AFTER INSERT ON public.advertiser_coupons FOR EACH ROW EXECUTE FUNCTION public.create_marketplace_coupon_from_advertiser();
CREATE TRIGGER trigger_sync_advertiser_coupon AFTER UPDATE ON public.advertiser_coupons FOR EACH ROW WHEN(old.marketplace_coupon_id IS NOT NULL) EXECUTE FUNCTION public.sync_advertiser_coupon_updates();
CREATE TRIGGER trigger_track_cross_redemption AFTER INSERT ON public.coupon_usage FOR EACH ROW EXECUTE FUNCTION public.track_cross_system_redemption();
CREATE TRIGGER trigger_queue_coupon_email AFTER INSERT ON public.advertiser_coupon_assignments FOR EACH ROW EXECUTE FUNCTION public.queue_coupon_earned_email();
grant all on all tables in schema public to anon,authenticated,service_role;
grant execute on all functions in schema public to anon,authenticated,service_role;
