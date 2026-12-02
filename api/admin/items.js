// /api/admin/items — admin-only CRUD.
//   GET               list all items (drafts included)
//   POST   {item}     create
//   PUT    ?id= {..}  update
//   DELETE ?id=       delete
//   PATCH  {ids:[]}   reorder: ids in the new order (one kind at a time)
//
// Two layers of protection:
//   1. requireAdmin() rejects non-admins before any query runs.
//   2. Queries run as the user, so Supabase RLS blocks writes even if (1) had a bug.
import { requireAdmin, envReady } from '../../lib/supabase.js';
import { cleanItem, isUuid, ValidationError } from '../../lib/validate.js';

export default async function handler(req, res) {
  if (!envReady(res)) return;

  const auth = await requireAdmin(req, res);
  if (!auth) return;
  const { db } = auth;

  try {
    switch (req.method) {
      case 'GET': {
        const { data, error } = await db
          .from('showcase_items')
          .select('*')
          .order('kind')
          .order('sort_order');
        if (error) throw error;
        return res.status(200).json({ items: data });
      }

      case 'POST': {
        const item = cleanItem(req.body, true);
        if (item.sort_order === undefined) item.sort_order = await nextOrder(db, item.kind);
        const { data, error } = await db.from('showcase_items').insert(item).select().single();
        if (error) throw error;
        return res.status(201).json({ item: data });
      }

      case 'PUT': {
        const id = req.query.id;
        if (!isUuid(id)) return res.status(400).json({ error: 'Valid ?id= is required.' });
        const changes = cleanItem(req.body, false);
        if (!Object.keys(changes).length) return res.status(400).json({ error: 'Nothing to update.' });
        const { data, error } = await db
          .from('showcase_items').update(changes).eq('id', id).select().maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'Item not found.' });
        return res.status(200).json({ item: data });
      }

      case 'DELETE': {
        const id = req.query.id;
        if (!isUuid(id)) return res.status(400).json({ error: 'Valid ?id= is required.' });
        const { error } = await db.from('showcase_items').delete().eq('id', id);
        if (error) throw error;
        return res.status(204).end();
      }

      case 'PATCH': {
        const ids = req.body?.ids;
        if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every(isUuid)) {
          return res.status(400).json({ error: 'ids must be a list of item ids.' });
        }
        // Gaps of 10 leave room to insert between items later.
        const results = await Promise.all(
          ids.map((id, i) => db.from('showcase_items').update({ sort_order: (i + 1) * 10 }).eq('id', id))
        );
        const failed = results.find((r) => r.error);
        if (failed) throw failed.error;
        return res.status(200).json({ ok: true });
      }

      default:
        res.setHeader('Allow', 'GET, POST, PUT, DELETE, PATCH');
        return res.status(405).json({ error: 'Method not allowed.' });
    }
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    console.error('admin/items:', err.message || err);
    return res.status(500).json({ error: 'Database error. Check the server logs.' });
  }
}

async function nextOrder(db, kind) {
  const { data } = await db
    .from('showcase_items')
    .select('sort_order')
    .eq('kind', kind)
    .order('sort_order', { ascending: false })
    .limit(1);
  return (data?.[0]?.sort_order ?? 0) + 10;
}
