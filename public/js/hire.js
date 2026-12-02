// "Start a freelance project" form: region-aware options, posts to /api/inquiry.
import { esc, safeUrl } from './supabase-client.js';
import { getRegion, saveRegion, parsePackages } from './region.js';

const $ = (id) => document.getElementById(id);
const startedAt = Date.now();
let settings = {};
let region = getRegion();
let typeTouched = false; // keep the visitor's choice when options re-render

const INTL_TYPES = ['Landing page', 'Multi-page website', 'Website with login & admin dashboard', 'Redesign of an existing site', 'Something else'];

async function loadSettings() {
  const defaults = await fetch('/data/settings-default.json').then((r) => r.json()).catch(() => ({}));
  const live = await fetch('/api/items').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  settings = { ...defaults, ...(live.settings || {}) };
}

function applyText() {
  document.querySelectorAll('[data-s]').forEach((el) => {
    if (settings[el.dataset.s] != null) el.textContent = settings[el.dataset.s];
  });
  document.querySelectorAll('[data-href]').forEach((el) => {
    const url = safeUrl(settings[el.dataset.href]);
    if (url) el.href = url;
  });
  document.querySelectorAll('[data-fb]').forEach((el) => { el.hidden = !safeUrl(settings.facebook_url); });
  document.querySelectorAll('[data-gig]').forEach((el) => { el.hidden = !safeUrl(settings.gig_url); });
  if (settings.contact_email) {
    document.querySelectorAll('[data-mail]').forEach((el) => {
      el.href = `mailto:${settings.contact_email}?subject=${encodeURIComponent(el.dataset.mail)}`;
    });
  }
  const pkgs = parsePackages(settings.ph_packages);
  $('phSummary').innerHTML = pkgs.map((p) => `<li><strong class="text-white">${esc(p.name)}</strong> · ${esc(p.price)}</li>`).join('')
    + (settings.ph_maintenance ? `<li class="mt-1">Maintenance · ${esc(settings.ph_maintenance)}</li>` : '');
}

function setRegion(r, remember = false) {
  const phEnabled = settings.ph_enabled !== false;
  region = phEnabled ? r : 'intl';
  if (remember) saveRegion(region);
  $('regionSwitch').hidden = !phEnabled;
  document.querySelectorAll('[data-region]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
  document.querySelectorAll('[data-region-pane]').forEach((el) => { el.hidden = el.dataset.regionPane !== region; });

  // Project types: peso packages for PH, plain descriptions for everyone else
  const types = region === 'ph'
    ? parsePackages(settings.ph_packages).map((p) => `${p.name} (${p.price})`).concat(['Maintenance', 'Not sure yet'])
    : INTL_TYPES;
  const current = typeTouched ? $('h-type').value : '';
  $('h-type').innerHTML = types.map((t) => `<option${t === current ? ' selected' : ''}>${esc(t)}</option>`).join('');
}

$('h-type').addEventListener('change', () => { typeTouched = true; });

$('regionSwitch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-region]');
  if (b) setRegion(b.dataset.region, true);
});

$('hireForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  $('hireError').classList.add('d-none');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  data.region = region;
  data.started_at = startedAt;
  if (region !== 'ph') delete data.facebook;

  $('hireSubmit').disabled = true;
  $('hireSubmit').textContent = 'Sending…';
  try {
    const res = await fetch('/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Something went wrong. Please email me directly instead.');
    form.classList.add('d-none');
    $('hireDone').classList.remove('d-none');
    $('hireDone').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (err) {
    $('hireError').textContent = err.message;
    $('hireError').classList.remove('d-none');
  } finally {
    $('hireSubmit').disabled = false;
    $('hireSubmit').innerHTML = '<i class="bi bi-send me-1"></i>Send project details';
  }
});

setRegion(region); // render something immediately, then refine with live settings
loadSettings().then(() => { applyText(); setRegion(region); });
