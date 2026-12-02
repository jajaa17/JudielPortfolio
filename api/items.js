// GET /api/items — public, published showcase items + site settings for the portfolio page.
import { publicClient, envReady } from '../lib/supabase.js';

const FIELDS = 'id, kind, title, body, tag, image_url, link_url, link2_url, sort_order, updated_at';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!envReady(res)) return;

  const db = publicClient();
  const [items, settings] = await Promise.all([
    db.from('showcase_items')
      .select(FIELDS)
      .eq('published', true) // RLS enforces this too; the filter keeps intent obvious
      .order('kind')
      .order('sort_order'),
    db.from('site_settings').select('data').eq('id', 1).maybeSingle(),
  ]);

  if (items.error) {
    console.error('items:', items.error.message);
    return res.status(502).json({ error: 'Could not load items.' });
  }

  // Cache at Vercel's edge for 60s so visitors rarely hit Supabase directly.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
  res.status(200).json({ items: items.data, settings: settings.data?.data || {} });
}
