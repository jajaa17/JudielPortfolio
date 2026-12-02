// GET /api/config — gives the browser the PUBLIC Supabase settings for login.
// The anon key is designed to be public; RLS policies are what protect data.
import { supabaseUrl } from '../lib/supabase.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  res.setHeader('Cache-Control', 'no-store'); // never cache: a wrong URL must not get stuck in browsers
  res.status(200).json({
    url: supabaseUrl() || null,
    anonKey: process.env.SUPABASE_ANON_KEY || null,
  });
}
