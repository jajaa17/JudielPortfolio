// Public page: loads showcase items, renders dynamic sections, handles admin login.
import { getSupabase, authFetch, esc, safeUrl } from './supabase-client.js';

document.getElementById('year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));

// ---------- Load data (API first, static fallback if Supabase is down/paused) ----------
async function loadItems() {
  try {
    const res = await fetch('/api/items');
    if (!res.ok) throw new Error(res.status);
    return (await res.json()).items;
  } catch {
    const res = await fetch('/data/fallback.json');
    return (await res.json()).items;
  }
}

const byKind = (items, kind) => items.filter((i) => i.kind === kind).sort((a, b) => a.sort_order - b.sort_order);

// ---------- Renderers ----------
function renderModules(items) {
  document.getElementById('modulesGrid').innerHTML = items.map((m) => `
    <div class="col-md-4"><div class="card-x"><div class="card-body">
      <h4 class="h6 mb-1">${esc(m.title)}</h4>
      <p class="small text-muted-2 mb-0">${esc(m.body)}</p>
    </div></div></div>`).join('') || emptyNote('No modules yet.');
}

function renderFeatures(items) {
  const grid = document.getElementById('featuresGrid');
  grid.innerHTML = items.map((f) => `
    <div class="col-md-6 col-lg-4 fade-item" data-tag="${esc(f.tag || 'Other')}">
      <div class="card-x"><div class="card-body">
        ${f.tag ? `<span class="badge text-bg-secondary mb-2">${esc(f.tag)}</span>` : ''}
        <h4 class="h6 mb-1">${esc(f.title)}</h4>
        <p class="small text-muted-2 mb-0">${esc(f.body)}</p>
      </div></div>
    </div>`).join('') || emptyNote('No features yet.');
  buildFilter('featureFilters', grid, items.map((f) => f.tag || 'Other'));
}

function renderChangelog(items) {
  document.getElementById('changelogList').innerHTML = items.map((c, i) => `
    <div class="timeline-item ${i === items.length - 1 ? 'pb-0' : ''}">
      <div class="d-flex gap-2 align-items-baseline">
        ${c.tag ? `<span class="badge text-bg-warning">${esc(c.tag)}</span>` : ''}
        <span class="fw-semibold">${esc(c.title)}</span>
      </div>
      <p class="small text-muted-2 mb-0 mt-1">${esc(c.body)}</p>
    </div>`).join('') || '<p class="text-muted-2 small">No entries yet.</p>';
}

function figmaEmbedUrl(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== 'https:' || !/(^|\.)figma\.com$/.test(u.hostname)) return '';
    return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(link)}`;
  } catch {
    return '';
  }
}

function renderFigma(items) {
  const main = items.find((f) => figmaEmbedUrl(f.link_url));
  const embed = document.getElementById('figmaEmbed');
  embed.innerHTML = main
    ? `<iframe class="figma-frame" src="${esc(figmaEmbedUrl(main.link_url))}" title="${esc(main.title)} (Figma)" loading="lazy" allowfullscreen></iframe>`
    : `<img class="figma-frame" style="object-fit:contain;background:#E5E5E5" src="/assets/wireframes/nexus-flow.svg" alt="Nexus Reforged operation lifecycle user flow">`;

  document.getElementById('figmaLinks').innerHTML = items
    .filter((f) => safeUrl(f.link_url))
    .map((f) => `<a class="btn btn-sm btn-outline-light" href="${esc(safeUrl(f.link_url))}" target="_blank" rel="noopener">
        <i class="bi bi-box-arrow-up-right me-1"></i>${esc(f.title)}</a>`)
    .join('');
}

function renderWireframes(items) {
  const grid = document.getElementById('wireGrid');
  grid.innerHTML = items.map((w) => {
    const src = safeUrl(w.image_url);
    return `
    <div class="col-md-6 col-lg-4 fade-item" data-tag="${esc(w.tag || 'Other')}">
      <div class="card-x overflow-hidden">
        ${src ? `<img class="wire-thumb" src="${esc(src)}" alt="${esc(w.title)}" loading="lazy"
              data-wire-title="${esc(w.title)}" data-wire-note="${esc(w.body)}" tabindex="0" role="button">` : ''}
        <div class="card-body">
          ${w.tag ? `<span class="badge text-bg-secondary mb-2">${esc(w.tag)}</span>` : ''}
          <h4 class="h6 mb-1">${esc(w.title)}</h4>
          <p class="small text-muted-2 mb-0">${esc(w.body)}</p>
        </div>
      </div>
    </div>`;
  }).join('') || emptyNote('Wireframes coming soon.');
  buildFilter('wireFilters', grid, items.map((w) => w.tag || 'Other'));
}

function emptyNote(text) {
  return `<div class="col-12"><p class="text-muted-2 small mb-0">${esc(text)}</p></div>`;
}

// ---------- Filter chips (shared by features + wireframes) ----------
function buildFilter(containerId, grid, tags) {
  const unique = ['All', ...new Set(tags)];
  const box = document.getElementById(containerId);
  if (unique.length <= 2) { box.innerHTML = ''; return; }
  box.innerHTML = unique.map((t, i) =>
    `<button type="button" class="btn btn-sm btn-outline-secondary ${i === 0 ? 'active' : ''}" data-filter="${esc(t)}" aria-pressed="${i === 0}">${esc(t)}</button>`
  ).join('');
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    box.querySelectorAll('[data-filter]').forEach((b) => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', b === btn);
    });
    const f = btn.dataset.filter;
    grid.querySelectorAll('.fade-item').forEach((card) => {
      card.classList.toggle('is-hidden', f !== 'All' && card.dataset.tag !== f);
    });
  });
}

// ---------- Wireframe lightbox ----------
const wireModal = new bootstrap.Modal('#wireModal');
function openWire(img) {
  document.getElementById('wireModalTitle').textContent = img.dataset.wireTitle;
  document.getElementById('wireModalNote').textContent = img.dataset.wireNote;
  const big = document.getElementById('wireModalImg');
  big.src = img.src;
  big.alt = img.alt;
  wireModal.show();
}
document.addEventListener('click', (e) => {
  const img = e.target.closest('[data-wire-title]');
  if (img) openWire(img);
});
document.addEventListener('keydown', (e) => {
  const img = e.target.closest?.('[data-wire-title]');
  if (img && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openWire(img); }
});

// ---------- Code highlighting (loaded only when the snippets scroll into view) ----------
const snippets = document.getElementById('snippets');
new IntersectionObserver(async (entries, obs) => {
  if (!entries.some((en) => en.isIntersecting)) return;
  obs.disconnect();
  try {
    const base = 'https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.10.0/es/';
    const [{ default: hljs }, { default: js }] = await Promise.all([import(base + 'core.min.js'), import(base + 'languages/javascript.min.js')]);
    hljs.registerLanguage('javascript', js);
    snippets.querySelectorAll('pre code').forEach((el) => hljs.highlightElement(el));
  } catch { /* plain code is fine */ }
}, { rootMargin: '200px' }).observe(snippets);

// ---------- Admin login ----------
const loginModalEl = document.getElementById('loginModal');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');

// Start loading supabase-js as soon as the modal opens.
loginModalEl.addEventListener('show.bs.modal', () => { getSupabase().catch(() => {}); });

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('d-none');
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in…';
  try {
    const sb = await getSupabase();
    const { error } = await sb.auth.signInWithPassword({
      email: document.getElementById('loginEmail').value.trim(),
      password: document.getElementById('loginPassword').value,
    });
    if (error) throw new Error('Wrong email or password.');
    await authFetch('/api/admin/me'); // server confirms the admin role
    window.location.href = '/admin';
  } catch (err) {
    if (err.status === 403) (await getSupabase()).auth.signOut();
    loginError.textContent = err.message;
    loginError.classList.remove('d-none');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign in';
  }
});

if (location.hash === '#admin-login') bootstrap.Modal.getOrCreateInstance(loginModalEl).show();

// ---------- Go ----------
loadItems().then((items) => {
  renderModules(byKind(items, 'module'));
  renderFeatures(byKind(items, 'feature'));
  renderChangelog(byKind(items, 'changelog'));
  renderFigma(byKind(items, 'figma'));
  renderWireframes(byKind(items, 'wireframe'));
});
