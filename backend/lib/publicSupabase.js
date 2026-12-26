const { createClient } = require('@supabase/supabase-js');

// Public storefront reads must use the anon/publishable key and RLS only.
// Never fall back to a service key or a client attached to an authenticated request.
function isPublicKey(key) {
  if (typeof key !== 'string' || !key) return false;
  if (key === process.env.SUPABASE_SERVICE_KEY || key === process.env.SUPABASE_SERVICE_ROLE_KEY || key.startsWith('sb_secret_')) return false;
  if (key.startsWith('sb_publishable_')) return key.length > 'sb_publishable_'.length;
  try {
    const parts = key.split('.');
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role === 'anon';
  } catch { return false; }
}

function getPublicSupabaseClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = [process.env.SUPABASE_PUBLISHABLE_KEY, process.env.SUPABASE_ANON_KEY, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY].find(isPublicKey);
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

// Call only after request authentication. Keep JWT and data access request-scoped.
function getAuthenticatedSupabaseClient(authorization) {
  const match = typeof authorization === 'string' && authorization.match(/^Bearer ([^\s]+)$/i);
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = [process.env.SUPABASE_PUBLISHABLE_KEY, process.env.SUPABASE_ANON_KEY, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY].find(isPublicKey);
  if (!match || !url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: 'Bearer ' + match[1] } },
  });
}

module.exports = { getPublicSupabaseClient, getAuthenticatedSupabaseClient };
