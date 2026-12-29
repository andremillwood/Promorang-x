-- Offline candidate; requires approval before use on production.
CREATE OR REPLACE FUNCTION public.publish_discovered_event_candidate(p_candidate_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c public.inventory_candidates%ROWTYPE; s public.inventory_sources%ROWTYPE;
  p public.event_publication_policies%ROWTYPE; d jsonb; v_exact_scope jsonb;
  v_start timestamptz; v_end timestamptz; v_venue_id uuid; v_moment_id uuid;
  v_existing public.moments%ROWTYPE; v_venue public.venues%ROWTYPE;
  v_pre public.pre_populated_venues%ROWTYPE; v_profile public.venue_profiles%ROWTYPE;
  v_matches uuid[]; v_event_key text; v_venue_key text; v_slug text; v_event_evidence boolean; v_venue_evidence boolean;
BEGIN
  SELECT * INTO c FROM public.inventory_candidates WHERE id=p_candidate_id FOR UPDATE;
  IF NOT FOUND OR c.entity_type<>'moment' THEN RAISE EXCEPTION 'Event candidate not found' USING ERRCODE='22023'; END IF;
  IF c.review_status NOT IN ('approved','published') OR c.lifecycle_status<>'current' OR c.duplicate_of IS NOT NULL THEN
    RAISE EXCEPTION 'Candidate must be approved, current, and free of unresolved duplicates' USING ERRCODE='22023';
  END IF;
  SELECT * INTO s FROM public.inventory_sources WHERE id=c.source_id AND enabled;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event source is disabled' USING ERRCODE='22023'; END IF;
  d := c.normalized_data;
  -- Only the five expressly approved event-scoped source keys opt into this exact allowlist.
  -- A missing or altered scope must never downgrade an event-specific source to the legacy route.
  SELECT x.scope INTO v_exact_scope FROM (VALUES
      ('asaj-negril-wave-runners-2027', '{"mode":"exact_event_v1","source_url":"https://www.asaj.com.jm/events/2027-negril-wave-runners-open-water-swim","source_record_id":"2027-negril-wave-runners-open-water-swim","title":"2027 Negril Wave Runners Open Water Swim","starts_at":"2027-01-10T07:30:00-05:00","venue_source_url":"https://www.wavzevents.com/services.html","venue_name":"Wavz Beach","venue_address":"Norman Manley Boulevard, Negril, Westmoreland, Jamaica","city":"Negril","state":"Westmoreland","ends_at":null}'::jsonb),
      ('holding-on-kiddies-village-2027', '{"mode":"exact_event_v1","source_url":"https://holdingonbenefitconcert.com/","source_record_id":"holding-on-kiddies-village-2027-01-17","title":"Holding On Benefit Concert – Kiddies Village","starts_at":"2027-01-17T09:00:00-05:00","venue_source_url":"https://www.wavzevents.com/services.html","venue_name":"Wavz Beach","venue_address":"Norman Manley Boulevard, Negril, Westmoreland, Jamaica","city":"Negril","state":"Westmoreland","ends_at":"2027-01-17T18:00:00-05:00"}'::jsonb),
      ('omicron-xi-nu-talent-hunt-2027-eventbrite', '{"mode":"exact_event_v1","source_url":"https://www.eventbrite.com/e/omicron-xi-nu-2027-talent-hunt-youth-performing-visual-arts-showcase-tickets-2005486995590","source_record_id":"eventbrite-2005486995590","title":"Omicron Xi Nu 2027 Talent Hunt: Youth Performing & Visual Arts Showcase","starts_at":"2027-01-09T10:00:00-05:00","venue_source_url":"https://www.eventbrite.com/e/omicron-xi-nu-2027-talent-hunt-youth-performing-visual-arts-showcase-tickets-2005486995590","venue_name":"First Dance Studios","venue_address":"Shop 25, ATL Plaza, Bogue Road, Montego Bay, St James, Jamaica","city":"Montego Bay","state":"St James","ends_at":"2027-01-09T16:00:00-05:00"}'::jsonb),
      ('genesis-praise-fest-2027-spurropen', '{"mode":"exact_event_v1","source_url":"https://spurropen.com/prm.php?eid=19577&vu=event","source_record_id":"spurropen-19577","title":"GENESIS Praise Fest 2027","starts_at":"2027-01-01T17:00:00-05:00","venue_source_url":"https://www.jcdc.gov.jm/ranny-williams-entertainment-centre-rental","venue_name":"Ranny Williams Entertainment Centre","venue_address":"36 Hope Road, Kingston 10, Jamaica","city":"Kingston","state":"St. Andrew","ends_at":"2027-01-01T23:00:00-05:00"}'::jsonb),
      ('chug-it-portmore-2027-ticketgateway', '{"mode":"exact_event_v1","source_url":"https://www.ticketgateway.com/event/view/chugitjan2","source_record_id":"ticketgateway-chugitjan2","title":"CHUG IT: Malie Donn & Friends","starts_at":"2027-01-02T14:00:00-05:00","venue_source_url":"https://ran-s3.s3.amazonaws.com/localauthorities.gov.jm/s3fs-public/resources/portmore_branding_and_marketing_public.pdf#page=12","venue_name":"Sugarman’s Beach","venue_address":"Hellshire, Portmore, St. Catherine, Jamaica","city":"Portmore","state":"St. Catherine","ends_at":"2027-01-02T22:00:00-05:00"}'::jsonb)
    ) AS x(source_key,scope) WHERE x.source_key=s.source_key;
  -- The exact approved event URL and record ID are reserved to the matching source key.
  -- Reject misattribution to another enrolled source before legacy policy checks.
  IF EXISTS (SELECT 1 FROM (VALUES
      ('asaj-negril-wave-runners-2027','https://www.asaj.com.jm/events/2027-negril-wave-runners-open-water-swim','2027-negril-wave-runners-open-water-swim'),
      ('holding-on-kiddies-village-2027','https://holdingonbenefitconcert.com/','holding-on-kiddies-village-2027-01-17'),
      ('omicron-xi-nu-talent-hunt-2027-eventbrite','https://www.eventbrite.com/e/omicron-xi-nu-2027-talent-hunt-youth-performing-visual-arts-showcase-tickets-2005486995590','eventbrite-2005486995590'),
      ('genesis-praise-fest-2027-spurropen','https://spurropen.com/prm.php?eid=19577&vu=event','spurropen-19577'),
      ('chug-it-portmore-2027-ticketgateway','https://www.ticketgateway.com/event/view/chugitjan2','ticketgateway-chugitjan2')
    ) AS reserved(source_key,source_url,source_record_id)
    WHERE (c.source_url=reserved.source_url OR c.source_record_id=reserved.source_record_id)
      AND s.source_key IS DISTINCT FROM reserved.source_key) THEN
    RAISE EXCEPTION 'Candidate is outside the exact authorized event scope' USING ERRCODE='22023';
  END IF;
  IF v_exact_scope IS NULL AND s.metadata ? 'event_publication_scope' THEN
    RAISE EXCEPTION 'Unrecognized event-specific publication scope' USING ERRCODE='22023';
  ELSIF v_exact_scope IS NOT NULL THEN
    IF (s.metadata->'event_publication_scope') IS DISTINCT FROM v_exact_scope
      OR s.base_url IS DISTINCT FROM v_exact_scope->>'source_url'
      OR c.source_url IS DISTINCT FROM v_exact_scope->>'source_url'
      OR c.source_record_id IS DISTINCT FROM v_exact_scope->>'source_record_id'
      OR d->>'market_key' IS DISTINCT FROM 'jamaica'
      OR d->>'country_code' IS DISTINCT FROM 'JM'
      OR d->>'country' IS DISTINCT FROM 'Jamaica'
      OR d->>'timezone' IS DISTINCT FROM 'America/Jamaica'
      OR d->>'title' IS DISTINCT FROM v_exact_scope->>'title'
      OR d->>'starts_at' IS DISTINCT FROM v_exact_scope->>'starts_at'
      OR nullif(d->>'ends_at','') IS DISTINCT FROM v_exact_scope->>'ends_at'
      OR d->>'venue_source_url' IS DISTINCT FROM v_exact_scope->>'venue_source_url'
      OR d->>'venue_name' IS DISTINCT FROM v_exact_scope->>'venue_name'
      OR d->>'venue_address' IS DISTINCT FROM v_exact_scope->>'venue_address'
      OR d->>'city' IS DISTINCT FROM v_exact_scope->>'city'
      OR d->>'state' IS DISTINCT FROM v_exact_scope->>'state' THEN
      RAISE EXCEPTION 'Candidate is outside the exact authorized event scope' USING ERRCODE='22023';
    END IF;
  END IF;
  SELECT * INTO p FROM public.event_publication_policies
    WHERE source_id=c.source_id AND market_key=d->>'market_key' AND enabled;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event publication is not enabled for this source and market' USING ERRCODE='22023'; END IF;
  IF c.confidence<p.minimum_confidence OR c.source_last_checked_at<now()-make_interval(hours=>p.max_evidence_age_hours)
      OR c.source_last_checked_at>now()+interval '5 minutes' THEN
    RAISE EXCEPTION 'Event needs recent high-confidence verification' USING ERRCODE='22023';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(ARRAY['title','city','country','country_code','timezone','venue_name','venue_address','venue_source_url']) k
      WHERE nullif(trim(d->>k),'') IS NULL)
    OR (d->>'event_status') IS DISTINCT FROM 'scheduled'
    OR (d->>'schedule_precision') IS DISTINCT FROM 'exact'
    OR coalesce(d->>'recurrence_enabled','false')<>'false'
    OR coalesce(c.source_url,'') !~ '^https://[^[:space:]]+$'
    OR coalesce(d->>'venue_source_url','') !~ '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION 'Exact source-confirmed event and physical venue details are required' USING ERRCODE='22023';
  END IF;
  IF upper(d->>'country_code')<>p.country_code
    OR app_private.country_key(d->>'country')<>app_private.country_key(p.country_name)
    OR c.country_code IS DISTINCT FROM p.country_code
    OR (p.state IS NOT NULL AND app_private.region_key(d->>'state',p.country_code)<>app_private.region_key(p.state,p.country_code))
    OR (p.country_code IN ('US','GB') AND nullif(trim(d->>'state'),'') IS NULL)
    OR NOT ((d->>'timezone')=ANY(p.allowed_timezones))
    OR NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=d->>'timezone') THEN
    RAISE EXCEPTION 'Event geography and timezone do not match its authorized market' USING ERRCODE='22023';
  END IF;
  IF coalesce(d->>'starts_at','') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$'
    OR (nullif(d->>'ends_at','') IS NOT NULL AND d->>'ends_at' !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$') THEN
    RAISE EXCEPTION 'Use source-confirmed timestamps with explicit UTC offsets' USING ERRCODE='22023';
  END IF;
  v_start := (d->>'starts_at')::timestamptz;
  v_end := nullif(d->>'ends_at','')::timestamptz;
  IF (v_end IS NOT NULL AND v_end<=v_start) OR coalesce(v_end,v_start+interval '24 hours')<=now() THEN
    RAISE EXCEPTION 'Event is past or its end precedes its start' USING ERRCODE='22023';
  END IF;
  -- Check wall-clock/offset agreement against the IANA zone, including DST.
  IF (v_start AT TIME ZONE (d->>'timezone')) IS DISTINCT FROM (d->>'starts_at')::timestamp
    OR (v_end IS NOT NULL AND (v_end AT TIME ZONE (d->>'timezone')) IS DISTINCT FROM (d->>'ends_at')::timestamp) THEN
    RAISE EXCEPTION 'Timestamp offset conflicts with the event timezone' USING ERRCODE='22023';
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.event_candidate_evidence e
    WHERE e.inventory_candidate_id=c.id AND e.is_authoritative
      AND e.evidence_type IN ('official_calendar','organizer_page','venue_page','ticket_page')
      AND e.checked_at BETWEEN now()-make_interval(hours=>p.max_evidence_age_hours) AND now()+interval '5 minutes'
      AND e.source_url=c.source_url
      AND app_private.listing_key(e.observed_facts->>'title')=app_private.listing_key(d->>'title')
      AND e.observed_facts->>'starts_at'=d->>'starts_at'
      AND nullif(e.observed_facts->>'ends_at','') IS NOT DISTINCT FROM nullif(d->>'ends_at','')
      AND e.observed_facts->>'timezone'=d->>'timezone'
      AND e.observed_facts->>'event_status'='scheduled'
      AND app_private.listing_key(e.observed_facts->>'city')=app_private.listing_key(d->>'city')
      AND app_private.listing_key(e.observed_facts->>'state')=app_private.listing_key(d->>'state')
      AND upper(e.observed_facts->>'country_code')=p.country_code)
    INTO v_event_evidence;
  SELECT EXISTS (SELECT 1 FROM public.event_candidate_evidence e
    WHERE e.inventory_candidate_id=c.id AND e.is_authoritative
      AND e.evidence_type IN ('official_calendar','organizer_page','venue_page','ticket_page')
      AND e.checked_at BETWEEN now()-make_interval(hours=>p.max_evidence_age_hours) AND now()+interval '5 minutes'
      AND e.source_url=d->>'venue_source_url'
      AND app_private.listing_key(e.observed_facts->>'venue_name')=app_private.listing_key(d->>'venue_name')
      AND app_private.address_key(e.observed_facts->>'venue_address')=app_private.address_key(d->>'venue_address')
      AND app_private.listing_key(e.observed_facts->>'city')=app_private.listing_key(d->>'city')
      AND app_private.listing_key(e.observed_facts->>'state')=app_private.listing_key(d->>'state')
      AND upper(e.observed_facts->>'country_code')=p.country_code)
    INTO v_venue_evidence;
  IF NOT v_event_evidence OR NOT v_venue_evidence THEN
    RAISE EXCEPTION 'Authoritative evidence must confirm both the event schedule and the actual venue address' USING ERRCODE='22023';
  END IF;

  -- Serialize equivalent events from separate candidate/source IDs. A stable
  -- candidate ID remains the primary match when its date legitimately changes.
  v_event_key := concat_ws('|',app_private.listing_key(d->>'title'),p.country_code,
    app_private.region_key(d->>'state',p.country_code),app_private.listing_key(d->>'city'),extract(epoch FROM v_start)::text,
    app_private.listing_key(d->>'venue_name'),app_private.address_key(d->>'venue_address'));
  PERFORM pg_advisory_xact_lock(hashtextextended('discovered-event:'||v_event_key,0));
  SELECT array_agg(m.id) INTO v_matches FROM public.moments m
    LEFT JOIN public.venues mv ON mv.id=m.venue_id
    LEFT JOIN public.inventory_candidates mic ON mic.id=m.inventory_candidate_id
    WHERE m.inventory_candidate_id=c.id OR m.id::text=c.published_record_id
      OR (m.starts_at=v_start AND app_private.country_key(m.country)=p.country_code
        AND app_private.listing_key(m.city)=app_private.listing_key(d->>'city')
        AND app_private.region_key(coalesce(mic.normalized_data->>'state',mv.state),p.country_code)=app_private.region_key(d->>'state',p.country_code)
        AND app_private.listing_key(m.venue_name)=app_private.listing_key(d->>'venue_name')
        AND app_private.address_key(m.location)=app_private.address_key(d->>'venue_address')
        AND (app_private.listing_key(m.title)=app_private.listing_key(d->>'title')
          OR m.external_source_url=c.source_url));
  IF coalesce(cardinality(v_matches),0)>1 THEN
    RAISE EXCEPTION 'Multiple event matches require review' USING ERRCODE='22023';
  END IF;
  IF cardinality(v_matches)=1 THEN
    SELECT * INTO v_existing FROM public.moments WHERE id=v_matches[1] FOR UPDATE;
    IF NOT v_existing.is_active OR v_existing.status::text IN ('cancelled','archived','closed')
      OR v_existing.closed_at IS NOT NULL OR v_existing.content_origin::text<>'imported'
      OR v_existing.ownership_status<>'unclaimed' OR v_existing.claim_status<>'unclaimed'
      OR v_existing.host_id IS NOT NULL OR v_existing.organizer_id IS NOT NULL OR v_existing.claimed_by IS NOT NULL
      OR v_existing.organization_id IS NOT NULL OR v_existing.creative_owner_id IS NOT NULL
      OR EXISTS (SELECT 1 FROM public.page_ownership_claims pc WHERE pc.entity_type='moment'
        AND pc.entity_id=v_existing.id AND pc.status IN ('available','requested','approved','claimed')) THEN
      RAISE EXCEPTION 'Existing event is owned, reserved, inactive, or retired; automatic updates are blocked' USING ERRCODE='22023';
    END IF;
    IF v_existing.inventory_candidate_id IS DISTINCT FROM c.id THEN
      -- Confirmed duplicate: record the link without replacing the primary source.
      UPDATE public.inventory_candidates SET published_record_id=v_existing.id::text,review_status='published',
        expires_at=coalesce(v_end,v_start+interval '24 hours'),updated_at=now() WHERE id=c.id;
      RETURN v_existing.id;
    END IF;
  END IF;

  v_venue_key := concat_ws('|',app_private.listing_key(d->>'venue_name'),p.country_code,
    app_private.region_key(d->>'state',p.country_code),app_private.listing_key(d->>'city'),app_private.address_key(d->>'venue_address'));
  PERFORM pg_advisory_xact_lock(hashtextextended('discovered-venue:'||v_venue_key,0));
  IF nullif(d->>'venue_id','') IS NOT NULL THEN
    v_venue_id := (d->>'venue_id')::uuid;
    IF NOT EXISTS (SELECT 1 FROM public.venues WHERE id=v_venue_id)
      AND NOT EXISTS (SELECT 1 FROM public.pre_populated_venues WHERE id=v_venue_id)
      AND NOT EXISTS (SELECT 1 FROM public.venue_profiles WHERE id=v_venue_id) THEN
      RAISE EXCEPTION 'Explicit venue ID does not identify an existing venue' USING ERRCODE='22023';
    END IF;
  ELSE
    SELECT array_agg(DISTINCT q.id) INTO v_matches FROM (
      SELECT id,venue_name AS name,address,city,country,state FROM public.venues
      UNION ALL SELECT id,venue_name,address,city,country,state FROM public.pre_populated_venues
      UNION ALL SELECT vp.id,vp.name,vp.address,vp.city,vp.country,cv.state FROM public.venue_profiles vp LEFT JOIN public.venues cv ON cv.id=vp.id
    ) q WHERE app_private.listing_key(q.name)=app_private.listing_key(d->>'venue_name')
      AND app_private.address_key(q.address)=app_private.address_key(d->>'venue_address')
      AND app_private.listing_key(q.city)=app_private.listing_key(d->>'city')
      AND app_private.country_key(q.country)=p.country_code
      AND (q.state IS NULL OR app_private.region_key(q.state,p.country_code)=app_private.region_key(d->>'state',p.country_code));
    IF coalesce(cardinality(v_matches),0)>1 THEN RAISE EXCEPTION 'Ambiguous venue identity requires review' USING ERRCODE='22023'; END IF;
    v_venue_id := coalesce(v_matches[1],gen_random_uuid());
  END IF;
  -- An ID matched in one representation must agree in every representation.
  IF EXISTS (SELECT 1 FROM (
      SELECT id,venue_name AS name,address,city,country,state FROM public.venues
      UNION ALL SELECT id,venue_name,address,city,country,state FROM public.pre_populated_venues
      UNION ALL SELECT vp.id,vp.name,vp.address,vp.city,vp.country,cv.state FROM public.venue_profiles vp LEFT JOIN public.venues cv ON cv.id=vp.id
    ) q WHERE q.id=v_venue_id AND (
      app_private.listing_key(q.name)<>app_private.listing_key(d->>'venue_name')
      OR app_private.address_key(q.address)<>app_private.address_key(d->>'venue_address')
      OR app_private.listing_key(q.city)<>app_private.listing_key(d->>'city')
      OR app_private.country_key(q.country)<>p.country_code
      OR (q.state IS NOT NULL AND app_private.region_key(q.state,p.country_code)<>app_private.region_key(d->>'state',p.country_code)))) THEN
    RAISE EXCEPTION 'Venue ID conflicts with the verified venue identity or address' USING ERRCODE='22023';
  END IF;
  SELECT * INTO v_venue FROM public.venues WHERE id=v_venue_id FOR UPDATE;
  SELECT * INTO v_pre FROM public.pre_populated_venues WHERE id=v_venue_id FOR UPDATE;
  SELECT * INTO v_profile FROM public.venue_profiles WHERE id=v_venue_id FOR UPDATE;
  IF v_venue.id IS NOT NULL AND p.country_code='US' AND nullif(trim(v_venue.state),'') IS NULL THEN
    RAISE EXCEPTION 'Existing US venue lacks a verified state; resolve its identity first' USING ERRCODE='22023';
  END IF;
  IF (v_venue.id IS NOT NULL AND (v_venue.status<>'active' OR NOT coalesce(v_venue.is_active,true)))
    OR (v_profile.id IS NOT NULL AND NOT coalesce(v_profile.is_active,true)) THEN
    RAISE EXCEPTION 'Venue is inactive; automatic publication cannot reactivate it' USING ERRCODE='22023';
  END IF;
  IF v_venue.id IS NOT NULL AND v_venue.claim_status<>'unclaimed' AND v_venue.owner_id IS NULL
      AND v_venue.claimed_by IS NULL AND v_venue.organization_id IS NULL THEN
    RAISE EXCEPTION 'Legacy venue claim state is ambiguous; reconcile its identity before publishing' USING ERRCODE='22023';
  END IF;
  IF v_pre.id IS NOT NULL AND NOT v_pre.is_claimed AND v_venue.id IS NOT NULL
      AND (v_venue.owner_id IS NOT NULL OR v_venue.claimed_by IS NOT NULL OR v_venue.organization_id IS NOT NULL
        OR v_venue.claim_status<>'unclaimed') THEN
    RAISE EXCEPTION 'Conflicting venue claim representations require review' USING ERRCODE='22023';
  END IF;
  v_slug := coalesce(v_pre.venue_slug,v_profile.slug,v_venue.venue_slug,
    public.slugify(d->>'venue_name')||'-'||replace(v_venue_id::text,'-',''));
  IF v_venue.id IS NULL THEN
    IF (v_pre.id IS NOT NULL AND (v_pre.is_claimed OR v_pre.claimed_by IS NOT NULL)) OR v_profile.id IS NOT NULL THEN
      RAISE EXCEPTION 'Existing venue ownership must be reconciled before creating its canonical row' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.venues(id,venue_name,name,venue_slug,slug,address,location,city,state,country,
      source,source_url,claim_status,status,is_active)
    VALUES (v_venue_id,d->>'venue_name',d->>'venue_name',v_slug,v_slug,d->>'venue_address',d->>'venue_address',
      d->>'city',nullif(d->>'state',''),p.country_name,'scraped',d->>'venue_source_url','unclaimed','active',true)
    RETURNING * INTO v_venue;
  END IF;
  IF v_venue.owner_id IS NULL AND v_venue.claimed_by IS NULL AND v_venue.organization_id IS NULL AND v_venue.claim_status='unclaimed' THEN
    IF v_profile.id IS NOT NULL OR (v_pre.id IS NOT NULL AND (v_pre.is_claimed OR v_pre.claimed_by IS NOT NULL)) THEN
      RAISE EXCEPTION 'Conflicting venue claim representations require review' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.pre_populated_venues(id,venue_name,venue_slug,address,city,state,country,
      data_source,source_url,attribution_text,is_claimed,verification_status,enrichment_status)
    VALUES (v_venue_id,d->>'venue_name',v_slug,d->>'venue_address',d->>'city',nullif(d->>'state',''),p.country_name,
      s.source_key,d->>'venue_source_url',coalesce(s.attribution_text,s.name),false,'unverified','completed')
    ON CONFLICT (id) DO NOTHING;
  ELSIF v_profile.id IS NULL THEN
    -- Existing ownership is preserved; the matching canonical venue becomes
    -- visible in the public directory without an unclaimed shadow listing.
    INSERT INTO public.venue_profiles(id,name,slug,description,address,location,city,country,venue_type,
      verification_status,is_active)
    VALUES (v_venue.id,v_venue.venue_name,v_slug,v_venue.description,v_venue.address,v_venue.location,v_venue.city,
      v_venue.country,'other',CASE WHEN v_venue.is_verified THEN 'verified' ELSE 'unverified' END,true);
  END IF;
  IF v_existing.id IS NULL THEN
    INSERT INTO public.moments(title,slug,description,category,location,venue_id,venue_name,city,country,country_code,
      starts_at,ends_at,recurrence_timezone,recurrence_enabled,is_active,status,visibility,content_origin,
      inventory_candidate_id,external_source_url,external_attribution,external_last_checked_at,
      source,source_url,ownership_status,claim_status,source_confidence,schedule_precision,seo_title,seo_description)
    VALUES (d->>'title',public.slugify(d->>'title')||'-'||replace(c.id::text,'-',''),d->>'description',
      coalesce(nullif(d->>'category',''),'general'),d->>'venue_address',v_venue_id,d->>'venue_name',d->>'city',p.country_name,p.country_code,
      v_start,v_end,d->>'timezone',false,true,'scheduled','open','imported',c.id,c.source_url,
      coalesce(s.attribution_text,s.name),c.source_last_checked_at,'scraped',c.source_url,'unclaimed','unclaimed',c.confidence,'exact',
      d->>'title',left(coalesce(d->>'description',''),155)) RETURNING id INTO v_moment_id;
  ELSE
    -- No ownership, activation, visibility, status, rewards, ticketing or payment
    -- fields are reset during a factual source refresh.
    UPDATE public.moments SET title=d->>'title',description=d->>'description',
      category=coalesce(nullif(d->>'category',''),'general'),location=d->>'venue_address',venue_id=v_venue_id,
      venue_name=d->>'venue_name',city=d->>'city',country=p.country_name,country_code=p.country_code,
      starts_at=v_start,ends_at=v_end,recurrence_timezone=d->>'timezone',
      external_source_url=c.source_url,external_attribution=coalesce(s.attribution_text,s.name),
      external_last_checked_at=c.source_last_checked_at,source_url=c.source_url,source_confidence=c.confidence,
      seo_title=d->>'title',seo_description=left(coalesce(d->>'description',''),155),updated_at=now()
    WHERE id=v_existing.id RETURNING id INTO v_moment_id;
  END IF;
  UPDATE public.inventory_candidates SET review_status='published',published_record_id=v_moment_id::text,
    expires_at=coalesce(v_end,v_start+interval '24 hours'),updated_at=now() WHERE id=c.id;
  RETURN v_moment_id;
END $function$
;
