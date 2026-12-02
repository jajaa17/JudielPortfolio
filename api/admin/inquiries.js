// /api/admin/inquiries — admin-only inbox for the /hire form.
//   GET            newest first
//   DELETE ?id=    remove one
import { requireAdmin, envReady } from '../../lib/supabase.js';
import { isUuid } from '../../lib/validate.js';

export default async function handler(req, res) {
  if (!envReady(res)) return;
  const auth = await requireAdmin(req, res);
  if (!auth) return;
  const { db } = auth;

  try {
    if (req.method === 'GET') {
      const { data, error } = await db
        .from('inquiries')
        .select('id, name, email, region, project_type, budget, timeline, facebook, message, created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json({ inquiries: data });
    }
    if (req.method === 'DELETE') {
      if (!isUuid(req.query.id)) return res.status(400).json({ error: 'Valid ?id= is required.' });
      const { error } = await db.from('inquiries').delete().eq('id', req.query.id);
      if (error) throw error;
      return res.status(204).end();
    }
    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('admin/inquiries:', err.message || err);
    return res.status(500).json({ error: 'Database error. Check the server logs.' });
  }
}
