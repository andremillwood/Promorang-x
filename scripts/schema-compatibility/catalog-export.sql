-- Read-only metadata only. Execute through an authorized records channel.
-- This output is PRIVATE; do not commit, attach to public issues, or log credentials.
-- No customer/business records, user IDs, grants to individual users, function
-- bodies, cron command text, API keys, row counts or environment values are read.
SELECT jsonb_build_object(
  'formatVersion', 1,
  'schemas', jsonb_build_array('public'),
  'capturedAt', to_jsonb(clock_timestamp()),
  'relations', coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'schema', n.nspname, 'name', c.relname, 'kind', c.relkind,
      'columns', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'name', a.attname, 'type', format_type(a.atttypid, a.atttypmod),
          'nullable', NOT a.attnotnull
        ) ORDER BY a.attnum)
        FROM pg_catalog.pg_attribute a
        WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
      ), '[]'::jsonb),
      'rlsEnabled', c.relrowsecurity,
      'anonSelect', has_table_privilege('anon', c.oid, 'SELECT'),
      'authenticatedSelect', has_table_privilege('authenticated', c.oid, 'SELECT')
    ) ORDER BY n.nspname,c.relname)
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f')
  ), '[]'::jsonb),
  'functions', coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'schema', n.nspname, 'name', p.proname,
      'args', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'name', p.proargnames[i], 'type', format_type(p.proargtypes[i-1],null),
          'optional', i>p.pronargs-p.pronargdefaults
        ) ORDER BY i)
        FROM generate_series(1,p.pronargs) i
      ), '[]'::jsonb)
    ) ORDER BY n.nspname,p.proname,p.oid)
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.prokind='f'
  ), '[]'::jsonb),
  'foreignKeys', coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'schema', sn.nspname, 'relation', s.relname,
      'targetSchema', tn.nspname, 'target', t.relname,
      'name', k.conname,
      'columns', (SELECT jsonb_agg(a.attname ORDER BY u.ordinality)
        FROM unnest(k.conkey) WITH ORDINALITY u(attnum,ordinality)
        JOIN pg_catalog.pg_attribute a ON a.attrelid=s.oid AND a.attnum=u.attnum),
      'targetColumns', (SELECT jsonb_agg(a.attname ORDER BY u.ordinality)
        FROM unnest(k.confkey) WITH ORDINALITY u(attnum,ordinality)
        JOIN pg_catalog.pg_attribute a ON a.attrelid=t.oid AND a.attnum=u.attnum)
    ) ORDER BY sn.nspname,s.relname,k.conname)
    FROM pg_catalog.pg_constraint k
    JOIN pg_catalog.pg_class s ON s.oid=k.conrelid
    JOIN pg_catalog.pg_namespace sn ON sn.oid=s.relnamespace
    JOIN pg_catalog.pg_class t ON t.oid=k.confrelid
    JOIN pg_catalog.pg_namespace tn ON tn.oid=t.relnamespace
    WHERE k.contype='f' AND sn.nspname='public'
  ), '[]'::jsonb),
  'realtimeRelations', coalesce((
    SELECT jsonb_agg(jsonb_build_object('schema',schemaname,'name',tablename)
      ORDER BY schemaname,tablename)
    FROM pg_catalog.pg_publication_tables
    WHERE pubname='supabase_realtime'
  ), '[]'::jsonb),
  'buckets', coalesce((SELECT jsonb_agg(id ORDER BY id) FROM storage.buckets), '[]'::jsonb),
  'migrations', coalesce((
    SELECT jsonb_agg(jsonb_build_object('version',version,'name',name) ORDER BY version)
    FROM supabase_migrations.schema_migrations
  ), '[]'::jsonb)
) AS catalog;
