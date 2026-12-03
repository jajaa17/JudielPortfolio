// Public page: loads showcase items, renders dynamic sections, handles admin login.
import { getSupabase, authFetch, esc, safeUrl } from './supabase-client.js';
import { getRegion, saveRegion, parsePackages } from './region.js';

document.getElementById('year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));

// ---------- Load data (API first, static fallback if Supabase is down/paused) ----------
// live = true when the data came from Supabase. Then every section follows the
// database exactly; with the fallback, sections it doesn't cover keep their HTML.
async function loadItems() {
  try {
    const res = await fetch('/api/items');
    if (!res.ok) throw new Error(res.status);
    const { items, settings } = await res.json();
    return { items, settings, live: true };
  } catch {
    const res = await fetch('/data/fallback.json');
    return { items: (await res.json()).items, settings: {}, live: false };
  }
}

// Marks an element as an editable item (used by the admin page editor).
const at = (x) => `data-item="${esc(x.id)}"`;

const byKind = (items, kind) => items.filter((i) => i.kind === kind).sort((a, b) => a.sort_order - b.sort_order);

// ---------- Renderers ----------
function renderModules(items) {
  document.getElementById('modulesGrid').innerHTML = items.map((m) => `
    <div class="col-md-4" ${at(m)}><div class="card-x"><div class="card-body">
      <h4 class="h6 mb-1">${esc(m.title)}</h4>
      <p class="small text-muted-2 mb-0">${esc(m.body)}</p>
    </div></div></div>`).join('') || emptyNote('No modules yet.');
}

function renderFeatures(items) {
  const grid = document.getElementById('featuresGrid');
  grid.innerHTML = items.map((f) => `
    <div class="col-md-6 col-lg-4 fade-item" data-tag="${esc(f.tag || 'Other')}" ${at(f)}>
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
    <div class="timeline-item ${i === items.length - 1 ? 'pb-0' : ''}" ${at(c)}>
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
    .map((f) => `<div class="d-grid" ${at(f)}><a class="btn btn-sm btn-outline-light" href="${esc(safeUrl(f.link_url))}" target="_blank" rel="noopener">
        <i class="bi bi-box-arrow-up-right me-1"></i>${esc(f.title)}</a></div>`)
    .join('');
}

function renderWireframes(items) {
  const grid = document.getElementById('wireGrid');
  grid.innerHTML = items.map((w) => {
    const src = safeUrl(w.image_url);
    return `
    <div class="col-md-6 col-lg-4 fade-item" data-tag="${esc(w.tag || 'Other')}" ${at(w)}>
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

// ---------- Editable sections ----------
const chipsHtml = (list) => list.map((c) => `<span class="chip">${esc(c)}</span>`).join('');
const splitList = (text) => String(text || '').split(',').map((t) => t.trim()).filter(Boolean);

// Plain text → HTML: lines starting with "- " become bullets, other lines paragraphs.
function rich(text, pClass = '') {
  const out = []; let list = [];
  const flush = () => { if (list.length) { out.push(`<ul class="mb-2">${list.join('')}</ul>`); list = []; } };
  for (const line of String(text || '').split('\n')) {
    const t = line.trim();
    if (t.startsWith('- ')) list.push(`<li>${esc(t.slice(2))}</li>`);
    else { flush(); if (t) out.push(`<p class="${pClass}">${esc(t)}</p>`); }
  }
  flush();
  return out.join('');
}

function renderExperience(items) {
  document.getElementById('experienceList').innerHTML = items.map((x, i) => `
    <div class="timeline-item ${i === items.length - 1 ? 'pb-0' : ''}" ${at(x)}>
      <div class="d-flex flex-wrap justify-content-between"><h3 class="h5 mb-1">${esc(x.title)}</h3><span class="small text-muted-2">${esc(x.tag)}</span></div>
      <div class="text-muted-2">${rich(x.body, 'mb-1')}</div>
    </div>`).join('');
}

function projectLinks(p) {
  const live = safeUrl(p.link_url), src = safeUrl(p.link2_url);
  if (!live && !src) return '';
  return `<div class="d-flex flex-wrap gap-2 mt-auto pt-2">
    ${live ? `<a class="btn btn-sm btn-accent" href="${esc(live)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right me-1"></i>Live site</a>` : ''}
    ${src ? `<a class="btn btn-sm btn-outline-light" href="${esc(src)}" target="_blank" rel="noopener"><i class="bi bi-github me-1"></i>Source</a>` : ''}
  </div>`;
}

// The first project (by order) is the wide featured card.
function renderProjects(items) {
  const [first, ...rest] = items;
  const col = rest.length % 3 === 0 ? 'col-md-6 col-lg-4' : 'col-md-6 col-lg-3';
  const img = (p) => safeUrl(p.image_url) ? `<img class="w-100 rounded mb-3" src="${esc(safeUrl(p.image_url))}" alt="${esc(p.title)}" loading="lazy">` : '';
  const featured = first ? (() => {
    const paras = rich(String(first.body || '').split('\n').filter((l) => !l.trim().startsWith('- ')).join('\n'), 'small text-muted-2');
    const bullets = rich(String(first.body || '').split('\n').filter((l) => l.trim().startsWith('- ')).join('\n'));
    return `<div class="col-12" ${at(first)}><div class="card-x"><div class="card-body"><div class="row g-4 align-items-center">
      <div class="${bullets ? 'col-lg-7' : 'col-12'}">
        ${img(first)}
        <span class="badge text-bg-warning mb-2">Featured</span>
        <h3 class="h5 mb-1">${esc(first.title)}</h3>${paras}
        <div class="mb-2">${chipsHtml(splitList(first.tag))}</div>${projectLinks(first)}
      </div>
      ${bullets ? `<div class="col-lg-5 small text-muted-2">${bullets}</div>` : ''}
    </div></div></div></div>`;
  })() : '';
  document.getElementById('projectsGrid').innerHTML = featured + rest.map((p) => `
    <div class="${col}" ${at(p)}><div class="card-x"><div class="card-body d-flex flex-column">
      ${img(p)}
      <h3 class="h6">${esc(p.title)}</h3>
      <div class="small text-muted-2">${rich(p.body, 'mb-2')}</div>
      <div>${chipsHtml(splitList(p.tag))}</div>${projectLinks(p)}
    </div></div></div>`).join('');
}

const SKILL_ICONS = ['bi-code-slash', 'bi-server', 'bi-vector-pen', 'bi-joystick', 'bi-stars', 'bi-tools'];
function renderSkills(items) {
  document.getElementById('skillsGrid').innerHTML = items.map((k, i) => `
    <div class="col-md-6 col-lg-4" ${at(k)}><div class="card-x"><div class="card-body">
      <h3 class="h6"><i class="bi ${SKILL_ICONS[i % SKILL_ICONS.length]} me-2 text-warning"></i>${esc(k.title)}</h3>
      ${chipsHtml(splitList(k.body))}
    </div></div></div>`).join('');
}

function renderEducation(items) {
  document.getElementById('educationList').innerHTML = items.map((x, i) => `
    <div class="timeline-item ${i === items.length - 1 ? 'pb-0' : ''}" ${at(x)}><div class="fw-semibold">${esc(x.title)}</div>
      <div class="small text-muted-2">${esc([x.body, x.tag].filter(Boolean).join(' · '))}</div></div>`).join('');
}

function renderCerts(items) {
  document.getElementById('certsGrid').innerHTML = items.map((x) => `
    <div class="col-sm-6" ${at(x)}><div class="card-x"><div class="card-body py-3"><div class="fw-semibold small">${esc(x.title)}</div>
      <div class="small text-muted-2">${esc([x.body, x.tag].filter(Boolean).join(' · '))}</div></div></div></div>`).join('');
}

// ---------- Region (Philippines vs international pricing) ----------
let region = getRegion();
let phEnabled = true;

function setRegion(r, remember = false) {
  region = phEnabled ? r : 'intl';
  if (remember) saveRegion(region);
  document.getElementById('regionSwitch').hidden = !phEnabled;
  document.querySelectorAll('[data-region]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
  document.querySelectorAll('[data-region-pane]').forEach((el) => { el.hidden = el.dataset.regionPane !== region; });
  document.querySelectorAll('[data-hire]').forEach((a) => { a.href = `/hire?region=${region}`; });
}
document.getElementById('regionSwitch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-region]');
  if (b) setRegion(b.dataset.region, true);
});
setRegion(region);

// ---------- Site settings (text, toggles, links) ----------
function applySettings(st) {
  const has = (k) => st[k] !== undefined && st[k] !== null;

  document.querySelectorAll('[data-s]').forEach((el) => {
    const k = el.dataset.s;
    if (!has(k)) return;
    if (el.hasAttribute('data-br')) el.innerHTML = esc(st[k]).replace(/\n/g, '<br>');
    else el.textContent = st[k];
  });

  document.querySelectorAll('[data-href]').forEach((el) => {
    const url = safeUrl(st[el.dataset.href]);
    if (!url) return;
    el.href = url;
    if (el.hasAttribute('data-text-url')) el.textContent = url.replace(/^https:\/\//, '').replace(/\/$/, '');
  });

  if (has('contact_email')) {
    document.querySelectorAll('[data-mail]').forEach((el) => {
      const subject = el.dataset.mail ? `?subject=${encodeURIComponent(el.dataset.mail)}` : '';
      el.href = `mailto:${st.contact_email}${subject}`;
    });
  }

  // Availability toggles
  const work = st.open_to_work !== false, freelance = st.open_to_freelance !== false;
  document.querySelectorAll('[data-work]').forEach((el) => { el.hidden = !work; });
  document.querySelectorAll('[data-freelance]').forEach((el) => { el.hidden = !freelance; });
  const gig = !('gig_url' in st) || Boolean(safeUrl(st.gig_url)); // empty URL hides the gig
  document.querySelectorAll('[data-gig]').forEach((el) => { el.hidden = !gig; });
  document.querySelectorAll('[data-fb]').forEach((el) => { el.hidden = !safeUrl(st.facebook_url); });

  // Philippines pricing
  if (has('ph_packages')) {
    document.getElementById('phPackages').innerHTML = parsePackages(st.ph_packages).map((p) => `
      <div class="col-md-6 col-lg-3"><div class="card-x"><div class="card-body">
        <div class="small text-muted-2">${esc(p.name)}</div><div class="price">${esc(p.price)}</div>
        <ul class="small text-muted-2 mb-0">${p.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      </div></div></div>`).join('');
  }
  if (has('ph_perks')) {
    document.getElementById('phPerks').innerHTML = String(st.ph_perks).split('\n').filter((l) => l.trim())
      .map((l) => `<li><i class="bi bi-check2-circle text-warning me-2"></i>${esc(l.trim())}</li>`).join('');
  }
  phEnabled = st.ph_enabled !== false;
  setRegion(region);

  // Christmas theme: admin toggle + December 1–25 only (the module checks the date).
  if (st.christmas_theme === true) {
    import('./christmas.js').then((x) => (x.inSeason() ? x.enable(st) : x.disable())).catch(() => {});
  } else if (document.getElementById('xmas-style')) {
    import('./christmas.js').then((x) => x.disable());
  }
  document.querySelectorAll('[data-availability]').forEach((el) => { el.hidden = !work && !freelance; });

  // Nexus repo private / public
  if (has('nexus_repo_private')) {
    document.querySelectorAll('[data-private-only]').forEach((el) => { el.hidden = !st.nexus_repo_private; });
  }

  document.querySelectorAll('[data-chips]').forEach((el) => {
    const k = el.dataset.chips;
    if (!has(k)) return;
    el.innerHTML = chipsHtml(splitList(st[k]).slice(0, Number(el.dataset.max) || 99));
  });

  if (has('about_body')) {
    document.getElementById('aboutBody').innerHTML = String(st.about_body).split(/\n\s*\n/).map((para) => `<p>${esc(para.trim())}</p>`).join('');
  }

  if (has('stats')) {
    document.getElementById('statsGrid').innerHTML = String(st.stats).split('\n').filter((l) => l.includes('|')).map((l) => {
      const [value, label] = l.split('|').map((t) => t.trim());
      return `<div class="col-6"><div class="card-x"><div class="card-body"><div class="stat">${esc(value)}</div><div class="small text-muted-2">${esc(label)}</div></div></div></div>`;
    }).join('');
  }

  if (has('experience_heading')) {
    const [company, ...rest] = String(st.experience_heading).split(' · ');
    document.getElementById('expHeading').innerHTML = `${esc(company)}${rest.length ? ` <span class="text-muted-2 fs-5 fw-normal">· ${esc(rest.join(' · '))}</span>` : ''}`;
  }

  if (has('ux_notes')) {
    document.getElementById('uxNotes').innerHTML = String(st.ux_notes).split('\n').filter((l) => l.trim()).map((l) => {
      const i = l.indexOf(':');
      return i > 0 && i < 40
        ? `<li><strong class="text-white">${esc(l.slice(0, i + 1))}</strong>${esc(l.slice(i + 1))}</li>`
        : `<li>${esc(l)}</li>`;
    }).join('');
  }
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
  box.onclick = (e) => { // onclick (not addEventListener) so re-renders don't stack handlers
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
  };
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
    if (error) {
      // Show the real reason for anything other than a plain wrong password (e.g. a bad API key)
      throw new Error(/invalid login credentials/i.test(error.message) ? 'Wrong email or password.' : `Sign-in failed: ${error.message}`);
    }
    await authFetch('/api/admin/me'); // server confirms the admin role
    window.location.href = '/?edit'; // straight into on-page editing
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
function renderAll(items, settings, live) {
  applySettings(settings);
  const sections = { experience: renderExperience, project: renderProjects, skill: renderSkills, education: renderEducation, certification: renderCerts };
  for (const [kind, render] of Object.entries(sections)) {
    const list = byKind(items, kind);
    if (live || list.length) render(list);
  }
  renderModules(byKind(items, 'module'));
  renderFeatures(byKind(items, 'feature'));
  renderChangelog(byKind(items, 'changelog'));
  renderFigma(byKind(items, 'figma'));
  renderWireframes(byKind(items, 'wireframe'));
}

loadItems().then(({ items, settings, live }) => renderAll(items, settings, live));

// The page editor only loads for a signed-in admin (or /?edit). Visitors never download it.
const hasSession = (() => {
  try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { return false; }
})();
const wantsEdit = new URLSearchParams(location.search).has('edit');
if (hasSession || wantsEdit) {
  import('./editor.js').then((m) => m.start({ renderAll, autoEdit: wantsEdit })).catch(() => {});
}
