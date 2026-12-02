// POST /api/inquiry — public "Start a freelance project" form.
// Spam protection: hidden honeypot field, minimum fill time, and a
// database rate limit (submit_inquiry: 3 per visitor / 15 min, 30 per hour).
import { createHash } from 'node:crypto';
import { publicClient, envReady } from '../lib/supabase.js';
import { cleanInquiry, ValidationError } from '../lib/validate.js';
import { sendInquiryEmail } from '../lib/mail.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!envReady(res)) return;

  const body = req.body || {};
  // Bots fill every field and submit instantly. Pretend it worked.
  const elapsed = Date.now() - Number(body.started_at || 0);
  if (body.website || !(elapsed > 3000)) return res.status(200).json({ ok: true });

  try {
    const q = cleanInquiry(body);
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const ipHash = createHash('sha256').update(`${ip}:${process.env.SUPABASE_URL}`).digest('hex');

    const { error } = await publicClient().rpc('submit_inquiry', {
      p_name: q.name, p_email: q.email, p_region: q.region, p_project_type: q.project_type,
      p_budget: q.budget, p_timeline: q.timeline, p_facebook: q.facebook, p_message: q.message,
      p_ip_hash: ipHash,
    });
    if (error) {
      if (/rate_limited/.test(error.message)) {
        return res.status(429).json({ error: 'Too many messages in a short time. Please try again later or email me directly.' });
      }
      throw error;
    }

    try {
      await sendInquiryEmail(q);
    } catch (mailErr) {
      console.error('inquiry email:', mailErr.message); // saved in /admin anyway
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    console.error('inquiry:', err.message || err);
    return res.status(500).json({ error: 'Something went wrong. Please email me directly instead.' });
  }
}
