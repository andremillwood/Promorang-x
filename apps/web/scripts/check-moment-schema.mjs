// Production only. Previews and offline builds do not require live credentials.
if (process.env.VERCEL_ENV === 'production' || process.env.CHECK_MOMENT_SCHEMA === '1') {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const apikey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !apikey) throw new Error('Missing Supabase web configuration')
  const response = await fetch(new URL('/rest/v1/rpc/moment_schema_ready_v1', url), {
    method: 'POST', headers: { apikey, 'Content-Type': 'application/json' },
    body: '{}', signal: AbortSignal.timeout(15000)
  })
  if (!response.ok || await response.json() !== true) {
    throw new Error('Moment schema check failed. Verify migrations and grants. HTTP ' + response.status)
  }
}
