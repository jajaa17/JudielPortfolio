// Input validation for admin writes. The database has CHECK constraints too;
// this gives clearer error messages and blocks unsafe links (e.g. javascript:).

export const KINDS = ['feature', 'module', 'changelog', 'wireframe', 'figma'];

const LIMITS = { title: 120, body: 2000, tag: 40, image_url: 500, link_url: 500 };

export class ValidationError extends Error {}

function text(value, field) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') throw new ValidationError(`${field} must be text.`);
  const v = value.trim();
  if (v.length > LIMITS[field]) throw new ValidationError(`${field} is too long (max ${LIMITS[field]}).`);
  return v || null;
}

// Allow https:// links and site-relative paths like /assets/wireframes/x.png
function link(value, field) {
  const v = text(value, field);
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
  for (const f of ['image_url', 'link_url']) {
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
