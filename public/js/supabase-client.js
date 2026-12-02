// Browser-side Supabase setup + small shared helpers.
// supabase-js loads only when needed (login or /admin), so the public page stays light.

let clientPromise;

export function getSupabase() {
  clientPromise ??= (async () => {
    const [{ createClient }, cfg] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'),
      fetch('/api/config', { cache: 'no-store' }).then((r) => r.json()), // never use a stale copy
    ]);
    if (!cfg.url || !cfg.anonKey) throw new Error('Supabase is not configured on the server.');
    return createClient(cfg.url, cfg.anonKey);
  })();
  return clientPromise;
}

/** fetch() that adds the signed-in user's access token. */
export async function authFetch(path, options = {}) {
  const sb = await getSupabase();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error('Not signed in.');
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      Authorization: `Bearer ${session.access_token}`,
    },
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}

/** Escape text before putting it into HTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/** Only allow https:// or site-relative links (blocks javascript: etc.). */
export function safeUrl(value) {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}
