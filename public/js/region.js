// Visitor region for pricing: 'ph' (pesos, direct contact) or 'intl' (Fiverr).
// Defaults from the browser's time zone (no network call), remembers a manual pick.
const KEY = 'jh-region';

export function getRegion() {
  const fromUrl = new URLSearchParams(location.search).get('region');
  if (fromUrl === 'ph' || fromUrl === 'intl') return fromUrl;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ph' || saved === 'intl') return saved;
  } catch { /* storage blocked */ }
  return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Manila' ? 'ph' : 'intl';
}

export function saveRegion(region) {
  try { localStorage.setItem(KEY, region); } catch { /* storage blocked */ }
}

/** "Name | Price | Details · more" lines → [{ name, price, details: [] }] */
export function parsePackages(text) {
  return String(text || '').split('\n').map((l) => l.split('|').map((t) => t.trim())).filter((p) => p[0])
    .map(([name, price = '', details = '']) => ({ name, price, details: details.split('·').map((t) => t.trim()).filter(Boolean) }));
}
