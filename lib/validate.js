// Input validation for admin writes. The database has CHECK constraints too;
// this gives clearer error messages and blocks unsafe links (e.g. javascript:).

export const KINDS = [
  'feature', 'module', 'changelog', 'wireframe', 'figma',
  'project', 'experience', 'skill', 'education', 'certification',
];

const LIMITS = { title: 120, body: 2000, tag: 200, image_url: 500, link_url: 500, link2_url: 500 };

export class ValidationError extends Error {}

function text(value, field, max = LIMITS[field]) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') throw new ValidationError(`${field} must be text.`);
  const v = value.trim();
  if (v.length > max) throw new ValidationError(`${field} is too long (max ${max}).`);
  return v || null;
}

// Allow https:// links and site-relative paths like /assets/wireframes/x.png
function link(value, field, max) {
  const v = text(value, field, max);
  if (v == null) return v;
  if (v.startsWith('/') && !v.startsWith('//')) return v;
  try {
    const u = new URL(v);
    if (u.protocol === 'https:') return u.toString();
  } catch { /* fall through */ }
  throw new ValidationError(`${field} must start with https:// or /`);
}

/**
 * Returns only the allowed, cleaned fields.
 * @param {object} input  request body
 * @param {boolean} isCreate  title + kind are required on create
 */
export function cleanItem(input, isCreate) {
  if (!input || typeof input !== 'object') throw new ValidationError('Body must be JSON.');
  const out = {};

  if (input.kind !== undefined || isCreate) {
    if (!KINDS.includes(input.kind)) throw new ValidationError(`kind must be one of: ${KINDS.join(', ')}`);
    out.kind = input.kind;
  }

  const title = text(input.title, 'title');
  if (isCreate && !title) throw new ValidationError('title is required.');
  if (title !== undefined) {
    if (title === null) throw new ValidationError('title cannot be empty.');
    out.title = title;
  }

  for (const f of ['body', 'tag']) {
    const v = text(input[f], f);
    if (v !== undefined) out[f] = v;
  }
  for (const f of ['image_url', 'link_url', 'link2_url']) {
    const v = link(input[f], f);
    if (v !== undefined) out[f] = v;
  }

  if (input.published !== undefined) out.published = Boolean(input.published);
  if (input.sort_order !== undefined) {
    const n = Number(input.sort_order);
    if (!Number.isInteger(n)) throw new ValidationError('sort_order must be a whole number.');
    out.sort_order = n;
  }

  return out;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v) {
  return typeof v === 'string' && UUID.test(v);
}

// ---------- Site settings (single JSON row) ----------
// Every editable setting, with its type and max length. Unknown keys are rejected.
export const SETTINGS = {
  open_to_work: 'bool', work_label: 80,
  open_to_freelance: 'bool', freelance_label: 80,
  gig_title: 120, gig_price: 40, gig_url: 'url',
  christmas_theme: 'bool', christmas_message: 160,
  ph_enabled: 'bool', facebook_url: 'url', facebook_name: 80,
  ph_note: 600, ph_packages: 1500, ph_perks: 500, ph_maintenance: 120, intl_note: 400,
  hero_eyebrow: 120, hero_title: 160, hero_lead: 500, location: 120, work_hours: 120,
  about_title: 160, about_body: 1500, stats: 500,
  experience_heading: 160,
  nexus_intro: 1500, nexus_role: 120, nexus_stack: 300,
  nexus_live_url: 'url', nexus_repo_url: 'url', nexus_repo_private: 'bool',
  ux_notes: 1500,
  contact_title: 120, contact_body: 300, contact_email: 'email', github_url: 'url',
};

export function cleanSettings(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ValidationError('Body must be JSON.');
  const out = {};
  for (const [key, value] of Object.entries(input)) {
    const type = SETTINGS[key];
    if (type === undefined) throw new ValidationError(`Unknown setting: ${key}`);
    if (type === 'bool') out[key] = Boolean(value);
    else if (type === 'url') out[key] = link(value, key, 500) ?? null;
    else if (type === 'email') {
      const v = text(value, key, 120) ?? null;
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new ValidationError(`${key} must be an email address.`);
      out[key] = v;
    } else out[key] = text(value, key, type) ?? null;
  }
  return out;
}

// ---------- Project inquiries (/hire form) ----------
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanInquiry(input) {
  if (!input || typeof input !== 'object') throw new ValidationError('Please fill in the form.');
  const field = (key, max, required = false) => {
    const v = typeof input[key] === 'string' ? input[key].trim() : '';
    if (required && !v) throw new ValidationError(`Please fill in ${key.replace('_', ' ')}.`);
    if (v.length > max) throw new ValidationError(`${key.replace('_', ' ')} is too long (max ${max}).`);
    return v || null;
  };
  const out = {
    name: field('name', 100, true),
    email: field('email', 200, true),
    region: input.region === 'ph' ? 'ph' : 'intl',
    project_type: field('project_type', 60),
    budget: field('budget', 60),
    timeline: field('timeline', 60),
    facebook: field('facebook', 200),
    message: field('message', 4000, true),
  };
  if (!EMAIL.test(out.email)) throw new ValidationError('Please enter a valid email address.');
  if (out.message.length < 10) throw new ValidationError('Please tell me a bit more about the project.');
  return out;
}
