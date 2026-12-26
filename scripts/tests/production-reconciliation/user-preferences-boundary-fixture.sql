-- Synthetic schema and records only; production rows are not represented.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 select nullif(current_setting('qa.actor',true),'')::uuid
$$;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE TABLE public.profiles (id uuid PRIMARY KEY, user_id uuid UNIQUE, country_code char(2), country_source text, updated_at timestamptz DEFAULT now());
CREATE TABLE public.user_preferences (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 location_data jsonb DEFAULT '{}'::jsonb,
 demographics jsonb DEFAULT '{}'::jsonb,
 interests text[] DEFAULT '{}'::text[],
 psychographics jsonb DEFAULT '{}'::jsonb,
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz DEFAULT now(),
 age_range text,gender text,city text,state text,country text DEFAULT 'US',
 latitude numeric,longitude numeric,location_radius_km numeric DEFAULT 50,
 location_sharing_enabled boolean DEFAULT false,lifestyle_tags text[] DEFAULT '{}'::text[],
 preferred_categories text[] DEFAULT '{}'::text[],preferred_times text[] DEFAULT '{}'::text[],
 notification_enabled boolean DEFAULT true,email_digest_frequency text DEFAULT 'daily'
);
GRANT ALL ON public.user_preferences TO anon,authenticated,service_role;
CREATE SCHEMA promorang_internal;
CREATE TABLE promorang_internal.stakeholder_activation_intents(user_id uuid,role text,objective text,source text,started_at timestamptz,resumed_at timestamptz);
-- Minimal synthetic dependency stub; actual first/repeat work is not tested here.
CREATE FUNCTION promorang_internal.stakeholder_activation_progress(uuid,text,text,timestamptz)
RETURNS TABLE(first_at timestamptz,repeat_at timestamptz) LANGUAGE sql AS $$ SELECT null::timestamptz,null::timestamptz $$;
CREATE OR REPLACE FUNCTION public.is_iso_country_code(p_code text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select upper(btrim(coalesce(p_code, ''))) in (
    'AD','AE','AF','AG','AI','AL','AM','AO','AQ','AR','AS','AT','AU','AW','AX','AZ',
    'BA','BB','BD','BE','BF','BG','BH','BI','BJ','BL','BM','BN','BO','BQ','BR','BS','BT','BV','BW','BY','BZ',
    'CA','CC','CD','CF','CG','CH','CI','CK','CL','CM','CN','CO','CR','CU','CV','CW','CX','CY','CZ',
    'DE','DJ','DK','DM','DO','DZ','EC','EE','EG','EH','ER','ES','ET','FI','FJ','FK','FM','FO','FR',
    'GA','GB','GD','GE','GF','GG','GH','GI','GL','GM','GN','GP','GQ','GR','GS','GT','GU','GW','GY',
    'HK','HM','HN','HR','HT','HU','ID','IE','IL','IM','IN','IO','IQ','IR','IS','IT','JE','JM','JO','JP',
    'KE','KG','KH','KI','KM','KN','KP','KR','KW','KY','KZ','LA','LB','LC','LI','LK','LR','LS','LT','LU','LV','LY',
    'MA','MC','MD','ME','MF','MG','MH','MK','ML','MM','MN','MO','MP','MQ','MR','MS','MT','MU','MV','MW','MX','MY','MZ',
    'NA','NC','NE','NF','NG','NI','NL','NO','NP','NR','NU','NZ','OM','PA','PE','PF','PG','PH','PK','PL','PM','PN','PR','PS','PT','PW','PY',
    'QA','RE','RO','RS','RU','RW','SA','SB','SC','SD','SE','SG','SH','SI','SJ','SK','SL','SM','SN','SO','SR','SS','ST','SV','SX','SY','SZ',
    'TC','TD','TF','TG','TH','TJ','TK','TL','TM','TN','TO','TR','TT','TV','TW','TZ','UA','UG','UM','US','UY','UZ',
    'VA','VC','VE','VG','VI','VN','VU','WF','WS','YE','YT','ZA','ZM','ZW'
  );
$function$
;
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.my_stakeholder_activation()
 RETURNS TABLE(role text, objective text, source text, started_at timestamp with time zone, setup boolean, first_at timestamp with time zone, repeat_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 select i.role,i.objective,i.source,i.started_at,exists(select 1 from public.user_preferences p where p.user_id=i.user_id),p.first_at,p.repeat_at
 from promorang_internal.stakeholder_activation_intents i
 cross join lateral promorang_internal.stakeholder_activation_progress(i.user_id,i.role,i.objective,i.started_at)p
 where i.user_id=auth.uid() order by i.resumed_at desc;
$function$
;
CREATE OR REPLACE FUNCTION public.stakeholder_activation_summary()
 RETURNS TABLE(role text, objective text, source text, started bigint, setup bigint, converted bigint, inactive bigint, repeated bigint, median_hours numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 select i.role,i.objective,i.source,count(*),count(*) filter(where exists(select 1 from public.user_preferences pr where pr.user_id=i.user_id)),
 count(p.first_at),count(*) filter(where p.first_at is null and i.started_at<=now()-interval '24 hours'),count(p.repeat_at),
 round((percentile_cont(0.5) within group(order by extract(epoch from (p.first_at-i.started_at))/3600))::numeric,1)
 from promorang_internal.stakeholder_activation_intents i
 cross join lateral promorang_internal.stakeholder_activation_progress(i.user_id,i.role,i.objective,i.started_at)p
 where i.started_at>=now()-interval '28 days' group by i.role,i.objective,i.source order by i.role,i.objective,i.source;
$function$
;
CREATE OR REPLACE FUNCTION public.upsert_user_preferences(p_user_id uuid, p_age_range text DEFAULT NULL::text, p_gender text DEFAULT NULL::text, p_city text DEFAULT NULL::text, p_state text DEFAULT NULL::text, p_country text DEFAULT NULL::text, p_latitude numeric DEFAULT NULL::numeric, p_longitude numeric DEFAULT NULL::numeric, p_location_radius_km integer DEFAULT 25, p_location_sharing_enabled boolean DEFAULT false, p_lifestyle_tags text[] DEFAULT '{}'::text[], p_preferred_categories text[] DEFAULT '{}'::text[], p_preferred_times text[] DEFAULT '{}'::text[], p_notification_enabled boolean DEFAULT true, p_email_digest_frequency text DEFAULT 'weekly'::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  result json;
  v_country text := nullif(btrim(coalesce(p_country, '')), '');
begin
  if auth.uid() is distinct from p_user_id then
    raise exception 'Not authorized';
  end if;

  insert into public.profiles (id, user_id)
  values (p_user_id, p_user_id)
  on conflict do nothing;

  if v_country is not null and public.is_iso_country_code(v_country) then
    update public.profiles
    set country_code = upper(v_country)::char(2),
        user_id = coalesce(user_id, p_user_id),
        country_source = case
          when country_code is null or country_code = upper(v_country)::char(2) then coalesce(country_source, 'signup')
          else 'user_confirmed'
        end,
        updated_at = now()
    where user_id = p_user_id
       or (
         id = p_user_id
         and not exists (select 1 from public.profiles existing where existing.user_id = p_user_id)
       );
  end if;

  insert into public.user_preferences (
    user_id, age_range, gender, city, state, country,
    latitude, longitude, location_radius_km, location_sharing_enabled,
    lifestyle_tags, preferred_categories, preferred_times,
    notification_enabled, email_digest_frequency
  ) values (
    p_user_id, p_age_range, p_gender, p_city, p_state, v_country,
    p_latitude, p_longitude, p_location_radius_km, p_location_sharing_enabled,
    p_lifestyle_tags, p_preferred_categories, p_preferred_times,
    p_notification_enabled, p_email_digest_frequency
  )
  on conflict (user_id) do update set
    age_range = coalesce(excluded.age_range, user_preferences.age_range),
    gender = coalesce(excluded.gender, user_preferences.gender),
    city = coalesce(excluded.city, user_preferences.city),
    state = coalesce(excluded.state, user_preferences.state),
    country = coalesce(excluded.country, user_preferences.country),
    latitude = coalesce(excluded.latitude, user_preferences.latitude),
    longitude = coalesce(excluded.longitude, user_preferences.longitude),
    location_radius_km = coalesce(excluded.location_radius_km, user_preferences.location_radius_km),
    location_sharing_enabled = coalesce(excluded.location_sharing_enabled, user_preferences.location_sharing_enabled),
    lifestyle_tags = coalesce(excluded.lifestyle_tags, user_preferences.lifestyle_tags),
    preferred_categories = coalesce(excluded.preferred_categories, user_preferences.preferred_categories),
    preferred_times = coalesce(excluded.preferred_times, user_preferences.preferred_times),
    notification_enabled = coalesce(excluded.notification_enabled, user_preferences.notification_enabled),
    email_digest_frequency = coalesce(excluded.email_digest_frequency, user_preferences.email_digest_frequency),
    updated_at = now()
  returning row_to_json(user_preferences.*) into result;

  return result;
end;
$function$
;
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
GRANT EXECUTE ON FUNCTION public.upsert_user_preferences(uuid,text,text,text,text,text,numeric,numeric,integer,boolean,text[],text[],text[],boolean,text) TO PUBLIC,anon,authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.my_stakeholder_activation() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_stakeholder_activation() TO authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.stakeholder_activation_summary() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.stakeholder_activation_summary() TO service_role;
