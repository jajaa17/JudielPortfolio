// Shared Supabase helpers for the Node API routes.
// Files outside /api are bundled into functions but are not routes themselves.
import { createClient } from '@supabase/supabase-js';

// Accept a pasted dashboard link (supabase.com/dashboard/project/<ref>) and
// turn it into the API URL (https://<ref>.supabase.co).
export function supabaseUrl() {
  const raw = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const ref = raw.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i)?.[1];
  return ref ? `https://${ref}.supabase.co` : raw;
}

const url = supabaseUrl();
const anonKey = process.env.SUPABASE_ANON_KEY;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Anonymous client: RLS only lets it read published items. */
export function publicClient() {
  return createClient(url, anonKey, noSession);
}

/** Client that acts AS the signed-in user, so RLS applies to every query. */
export function userClient(token) {
  return createClient(url, anonKey, {
    ...noSession,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

/**
 * Verifies the Bearer token and the admin role.
 * Returns { db, user } on success, or sends 401/403 and returns null.
 */
export async function requireAdmin(req, res) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'Not signed in.' });
    return null;
  }

  const db = userClient(token);

  // getUser() checks the token with Supabase Auth (not just decoding it).
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: 'Session expired. Sign in again.' });
    return null;
  }

  const { data: isAdmin, error: rpcError } = await db.rpc('is_admin');
  if (rpcError || isAdmin !== true) {
    res.status(403).json({ error: 'This account is not an admin.' });
    return null;
  }

  return { db, user: data.user };
}

/** Small guard so a missing env var fails loudly instead of mysteriously. */
export function envReady(res) {
  if (url && anonKey) return true;
  res.status(500).json({ error: 'Server is missing SUPABASE_URL or SUPABASE_ANON_KEY.' });
  return false;
}
