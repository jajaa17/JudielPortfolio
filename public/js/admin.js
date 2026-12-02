// Admin dashboard. The UI gate here is for convenience only:
// the API (requireAdmin) and Supabase RLS are what actually block non-admins.
import { getSupabase, authFetch, esc } from './supabase-client.js';

const $ = (id) => document.getElementById(id);
const itemModal = new bootstrap.Modal('#itemModal');
let items = [];

// ---------- Gate ----------
async function init() {
  try {
    const sb = await getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return (location.href = '/#admin-login');

    const me = await authFetch('/api/admin/me');
    $('adminEmail').textContent = me.email;
    $('gate').hidden = true;
    $('app').hidden = false;
    await Promise.all([refresh(), loadSettings(), loadInquiries()]);
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      (await getSupabase()).auth.signOut();
      return (location.href = '/#admin-login');
    }
    $('gate').innerHTML = `<p class="text-danger">${esc(err.message)}</p>`;
  }
}

// ---------- Data ----------
async function refresh() {
  try {
    items = (await authFetch('/api/admin/items')).items;
    render();
  } catch (err) {
    showError(err.message);
  }
}

function render() {
  const kind = $('kindFilter').value;
  const rows = items.filter((i) => !kind || i.kind === kind);
  $('rows').innerHTML = rows.map((i) => {
    const siblings = items.filter((s) => s.kind === i.kind);
    const pos = siblings.findIndex((s) => s.id === i.id);
    return `
    <tr data-id="${esc(i.id)}">
      <td class="text-nowrap">
        <button class="btn btn-sm btn-link p-0 me-1" data-act="up" ${pos === 0 ? 'disabled' : ''} aria-label="Move up"><i class="bi bi-arrow-up"></i></button>
        <button class="btn btn-sm btn-link p-0" data-act="down" ${pos === siblings.length - 1 ? 'disabled' : ''} aria-label="Move down"><i class="bi bi-arrow-down"></i></button>
      </td>
      <td><span class="badge text-bg-secondary">${esc(i.kind)}</span></td>
      <td class="title-cell text-truncate">${esc(i.title)}</td>
      <td class="small text-muted-2">${esc(i.tag)}</td>
      <td>
        <div class="form-check form-switch mb-0">
          <input class="form-check-input" type="checkbox" role="switch" data-act="publish" ${i.published ? 'checked' : ''} aria-label="Published">
        </div>
      </td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-light" data-act="edit"><i class="bi bi-pencil"></i><span class="visually-hidden">Edit</span></button>
        <button class="btn btn-sm btn-outline-danger" data-act="delete"><i class="bi bi-trash"></i><span class="visually-hidden">Delete</span></button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" class="text-center text-muted-2 py-4">No items yet.</td></tr>';
}

function showError(msg) {
  $('pageError').textContent = msg;
  $('pageError').classList.remove('d-none');
  setTimeout(() => $('pageError').classList.add('d-none'), 6000);
}

// ---------- Row actions ----------
$('rows').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.dataset.act === 'publish') return;
  const item = items.find((i) => i.id === btn.closest('tr').dataset.id);

  try {
    if (btn.dataset.act === 'edit') return openForm(item);

    if (btn.dataset.act === 'delete') {
      if (!confirm(`Delete "${item.title}"? This can't be undone.`)) return;
      await authFetch(`/api/admin/items?id=${item.id}`, { method: 'DELETE' });
      return refresh();
    }

    // up / down: swap within the same kind, then save the new order
    const siblings = items.filter((s) => s.kind === item.kind);
    const from = siblings.indexOf(item);
    const to = btn.dataset.act === 'up' ? from - 1 : from + 1;
    [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
    await authFetch('/api/admin/items', { method: 'PATCH', body: JSON.stringify({ ids: siblings.map((s) => s.id) }) });
    refresh();
  } catch (err) {
    showError(err.message);
  }
});

$('rows').addEventListener('change', async (e) => {
  if (e.target.dataset.act !== 'publish') return;
  const id = e.target.closest('tr').dataset.id;
  try {
    await authFetch(`/api/admin/items?id=${id}`, { method: 'PUT', body: JSON.stringify({ published: e.target.checked }) });
    refresh();
  } catch (err) {
    e.target.checked = !e.target.checked;
    showError(err.message);
  }
});

$('kindFilter').addEventListener('change', render);

// ---------- Create / edit form ----------
function openForm(item = null) {
  $('itemModalTitle').textContent = item ? 'Edit item' : 'New item';
  $('formError').classList.add('d-none');
  $('f-id').value = item?.id || '';
  $('f-kind').value = item?.kind || $('kindFilter').value || 'feature';
  $('f-title').value = item?.title || '';
  $('f-body').value = item?.body || '';
  $('f-tag').value = item?.tag || '';
  $('f-image').value = item?.image_url || '';
  $('f-link').value = item?.link_url || '';
  $('f-link2').value = item?.link2_url || '';
  $('f-published').checked = item ? item.published : true;
  showHint();
  itemModal.show();
}
$('newBtn').addEventListener('click', () => openForm());

// How each field is used, per kind
const HINTS = {
  feature: 'Tag = filter chip (Security, UI/UX…).',
  module: 'Title + short description.',
  changelog: 'Tag = version (v1.2). Description = what changed.',
  wireframe: 'Image URL = /assets/wireframes/file.svg. Tag = Low-fi, Mobile, User flow or High-fi. Description = UX note.',
  figma: 'Link URL = Figma share link. The first one is embedded on the page.',
  project: 'Description: lines starting with "- " become bullets. Tag = tech chips, comma-separated. Link = live site, second link = source code. The FIRST project in the order is the big featured card.',
  experience: 'Title = role. Tag = dates. Description = one "- " bullet per line.',
  skill: 'Title = group name. Description = skills, comma-separated.',
  education: 'Title = degree. Description = school. Tag = dates.',
  certification: 'Title = certificate. Description = issuer. Tag = date.',
};
function showHint() { $('kindHint').textContent = HINTS[$('f-kind').value] || ''; }
$('f-kind').addEventListener('change', showHint);

// ---------- Site settings ----------
// type: bool | text | area | url | email. Saved values override these defaults.
const SETTINGS_FORM = [
  ['Availability', [
    ['open_to_work', 'bool', 'Open to full-time roles', 'Shows the green pill in the hero and contact section.'],
    ['work_label', 'text', 'Full-time pill text'],
    ['open_to_freelance', 'bool', 'Open to freelance', 'Shows the gold pill and the "Start a freelance project" button.'],
    ['freelance_label', 'text', 'Freelance pill text'],
    ['gig_title', 'text', 'Fiverr gig title', 'Shown in the freelance card in Contact.'],
    ['gig_price', 'text', 'Gig price', 'For example: From $80'],
    ['gig_url', 'url', 'Fiverr gig URL', 'Leave empty to hide the gig card and button.'],
  ]],
  ['Philippines (local clients)', [
    ['ph_enabled', 'bool', 'Show Philippines pricing', 'Adds the Philippines / International switch. PH visitors see it by default (based on their time zone).'],
    ['facebook_name', 'text', 'Facebook name'],
    ['facebook_url', 'url', 'Facebook profile link', 'Paste your profile link. Leave it empty to hide the Facebook buttons.'],
    ['ph_note', 'area', 'Note for PH clients'],
    ['ph_packages', 'area', 'Packages', 'One per line: Name | Price | Detail · Detail'],
    ['ph_perks', 'area', 'Perks', 'One per line.'],
    ['ph_maintenance', 'text', 'Maintenance price'],
    ['intl_note', 'area', 'Note for international clients'],
  ]],
  ['Hero', [
    ['hero_eyebrow', 'text', 'Eyebrow'],
    ['hero_title', 'area', 'Title', 'New line = line break.'],
    ['hero_lead', 'area', 'Intro paragraph'],
    ['location', 'text', 'Location'],
    ['work_hours', 'text', 'Work hours line'],
  ]],
  ['About', [
    ['about_title', 'text', 'Heading'],
    ['about_body', 'area', 'Body', 'Blank line = new paragraph.'],
    ['stats', 'area', 'Stats', 'One per line: value | label'],
  ]],
  ['Experience', [['experience_heading', 'text', 'Company heading', 'Text after the first " · " is shown muted. Roles are under Content → Experience.']]],
  ['Nexus Reforged case study', [
    ['nexus_intro', 'area', 'Intro'],
    ['nexus_role', 'text', 'Your role'],
    ['nexus_stack', 'text', 'Tech stack', 'Comma-separated.'],
    ['nexus_live_url', 'url', 'Live site URL'],
    ['nexus_repo_url', 'url', 'Repository URL'],
    ['nexus_repo_private', 'bool', 'Repository is private', 'Shows the Private badge and the private-repo note.'],
  ]],
  ['Design', [['ux_notes', 'area', 'UX notes', 'One per line. "Label: text" makes the label bold.']]],
  ['Contact', [
    ['contact_title', 'text', 'Heading'],
    ['contact_body', 'text', 'Line under the heading'],
    ['contact_email', 'email', 'Email'],
    ['github_url', 'url', 'GitHub URL'],
  ]],
];
let defaults = {};

async function loadSettings() {
  try {
    const [d, saved] = await Promise.all([
      fetch('/data/settings-default.json').then((r) => r.json()),
      authFetch('/api/admin/settings'),
    ]);
    defaults = d;
    renderSettings({ ...defaults, ...saved.settings });
  } catch (err) {
    showError(err.message);
  }
}

function renderSettings(values) {
  $('settingsFields').innerHTML = SETTINGS_FORM.map(([group, fields]) => `
    <div class="card-x mb-3"><div class="card-body">
      <h2 class="h6 mb-3">${esc(group)}</h2>
      <div class="row g-3">${fields.map(([key, type, label, help]) => {
        const id = `s-${key}`, v = values[key];
        const helpHtml = help ? `<div class="form-text">${esc(help)}</div>` : '';
        if (type === 'bool') return `<div class="col-12"><div class="form-check form-switch">
            <input class="form-check-input" type="checkbox" role="switch" id="${id}" data-key="${key}" data-type="bool" ${v ? 'checked' : ''}>
            <label class="form-check-label fw-semibold" for="${id}">${esc(label)}</label>${helpHtml}</div></div>`;
        if (type === 'area') return `<div class="col-12"><label class="form-label" for="${id}">${esc(label)}</label>
            <textarea class="form-control" id="${id}" data-key="${key}" rows="${key === 'hero_title' ? 2 : 4}">${esc(v)}</textarea>${helpHtml}</div>`;
        return `<div class="col-md-6"><label class="form-label" for="${id}">${esc(label)}</label>
            <input class="form-control" id="${id}" data-key="${key}" type="${type === 'url' ? 'url' : type === 'email' ? 'email' : 'text'}" value="${esc(v)}">${helpHtml}</div>`;
      }).join('')}</div>
    </div></div>`).join('');
}

$('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {};
  $('settingsFields').querySelectorAll('[data-key]').forEach((el) => {
    payload[el.dataset.key] = el.dataset.type === 'bool' ? el.checked : el.value;
  });
  $('settingsSave').disabled = true;
  $('settingsStatus').textContent = 'Saving…';
  try {
    const { settings } = await authFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
    renderSettings({ ...defaults, ...settings });
    $('settingsStatus').textContent = 'Saved. The public page updates within about a minute.';
  } catch (err) {
    $('settingsStatus').textContent = '';
    showError(err.message);
  } finally {
    $('settingsSave').disabled = false;
  }
});

$('itemForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('f-id').value;
  const payload = {
    kind: $('f-kind').value,
    title: $('f-title').value,
    body: $('f-body').value,
    tag: $('f-tag').value,
    image_url: $('f-image').value,
    link_url: $('f-link').value,
    link2_url: $('f-link2').value,
    published: $('f-published').checked,
  };
  $('saveBtn').disabled = true;
  try {
    await authFetch(id ? `/api/admin/items?id=${id}` : '/api/admin/items', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    itemModal.hide();
    refresh();
  } catch (err) {
    $('formError').textContent = err.message;
    $('formError').classList.remove('d-none');
  } finally {
    $('saveBtn').disabled = false;
  }
});

// ---------- Sign out ----------
$('signOutBtn').addEventListener('click', async () => {
  await (await getSupabase()).auth.signOut();
  location.href = '/';
});

init();

// ---------- Inquiries (from /hire) ----------
let inquiries = [];

async function loadInquiries() {
  try {
    inquiries = (await authFetch('/api/admin/inquiries')).inquiries;
    renderInquiries();
  } catch (err) {
    showError(err.message);
  }
}

function renderInquiries() {
  $('inqCount').textContent = inquiries.length || '';
  $('inqList').innerHTML = inquiries.map((q) => {
    const when = new Date(q.created_at).toLocaleString();
    const meta = [q.project_type, q.budget && `Budget: ${q.budget}`, q.timeline, q.facebook && `FB: ${q.facebook}`].filter(Boolean);
    const reply = `mailto:${encodeURIComponent(q.email).replace('%40', '@')}?subject=${encodeURIComponent('Re: your website project')}`;
    return `
    <div class="card-x mb-3" data-id="${esc(q.id)}"><div class="card-body">
      <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
        <div><strong>${esc(q.name)}</strong> <span class="badge ${q.region === 'ph' ? 'text-bg-warning' : 'text-bg-secondary'} ms-1">${q.region === 'ph' ? 'PH' : 'International'}</span>
          <div class="small text-muted-2">${esc(q.email)} · ${esc(when)}</div></div>
        <div class="d-flex gap-2">
          <a class="btn btn-sm btn-accent" href="${esc(reply)}"><i class="bi bi-reply me-1"></i>Reply</a>
          <button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i><span class="visually-hidden">Delete</span></button>
        </div>
      </div>
      ${meta.length ? `<div class="mb-2">${meta.map((m) => `<span class="chip">${esc(m)}</span>`).join('')}</div>` : ''}
      <p class="mb-0" style="white-space: pre-wrap">${esc(q.message)}</p>
    </div></div>`;
  }).join('') || '<p class="text-muted-2">No inquiries yet. Submissions from /hire show up here.</p>';
}

$('inqList').addEventListener('click', async (e) => {
  if (!e.target.closest('[data-del]')) return;
  const card = e.target.closest('[data-id]');
  if (!confirm('Delete this inquiry? This can\'t be undone.')) return;
  try {
    await authFetch(`/api/admin/inquiries?id=${card.dataset.id}`, { method: 'DELETE' });
    inquiries = inquiries.filter((q) => q.id !== card.dataset.id);
    renderInquiries();
  } catch (err) {
    showError(err.message);
  }
});
$('inqRefresh').addEventListener('click', loadInquiries);
