// GET /api/admin/me — 200 if the Bearer token belongs to an admin, else 401/403.
import { requireAdmin, envReady } from '../../lib/supabase.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!envReady(res)) return;

  const auth = await requireAdmin(req, res);
  if (!auth) return;

  res.status(200).json({ admin: true, email: auth.user.email });
}
