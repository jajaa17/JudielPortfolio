// /api/admin/settings — admin-only read/update of the site settings row.
//   GET            current settings
//   PUT {key: v}   merge these keys into the settings (others are kept)
import { requireAdmin, envReady } from '../../lib/supabase.js';
import { cleanSettings, ValidationError } from '../../lib/validate.js';

export default async function handler(req, res) {
  if (!envReady(res)) return;
  const auth = await requireAdmin(req, res);
  if (!auth) return;
  const { db } = auth;

  try {
    const { data: row, error } = await db.from('site_settings').select('data').eq('id', 1).maybeSingle();
    if (error) throw error;
    const current = row?.data || {};

    if (req.method === 'GET') return res.status(200).json({ settings: current });

    if (req.method === 'PUT') {
      const merged = { ...current, ...cleanSettings(req.body) };
      const { error: upErr } = await db.from('site_settings').upsert({ id: 1, data: merged });
      if (upErr) throw upErr;
      return res.status(200).json({ settings: merged });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    console.error('admin/settings:', err.message || err);
    return res.status(500).json({ error: 'Database error. Check the server logs.' });
  }
}
