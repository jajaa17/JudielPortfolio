// On-page editor for the site owner. Loaded by main.js only when an admin session
// exists (or /?edit). Every save goes through the admin API, which checks the admin
// role, and Supabase RLS blocks everyone else, so this file grants no access by itself.
import { getSupabase, authFetch, esc } from './supabase-client.js';
import { HINTS, KIND_LABELS, SETTING_SPEC } from './content-spec.js';

const HIDE_KEY = 'jh-hide-admin';

// Where each kind of item is rendered (the "+ Add" button goes after it)
const CONTAINERS = {
  experience: '#experienceList', module: '#modulesGrid', feature: '#featuresGrid', changelog: '#changelogList',
  figma: '#figmaLinks', wireframe: '#wireGrid', project: '#projectsGrid', skill: '#skillsGrid',
  education: '#educationList', certification: '#certsGrid',
};

// Settings that aren't plain inline text: edited in a small dialog via a ✎ button
const FIELD_TARGETS = {
  about_body: '#aboutBody', stats: '#statsGrid', experience_heading: '#expHeading', ux_notes: '#uxNotes',
  ph_packages: '#phPackages', ph_perks: '#phPerks', nexus_stack: '[data-chips="nexus_stack"]',
};

// Quick switches in the edit bar
const TOGGLES = [
  ['open_to_work', 'Full-time'],
  ['open_to_freelance', 'Freelance'],
  ['ph_enabled', 'PH pricing'],
  ['nexus_repo_private', 'Repo private'],
  ['christmas_theme', 'Christmas'],
];

const state = { items: [], settings: {}, defaults: {}, editing: false, renderAll: null };
const $ = (sel, root = document) => root.querySelector(sel);

export async function start({ renderAll, autoEdit }) {
  state.renderAll = renderAll;
  try {
    const sb = await getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    await authFetch('/api/admin/me'); // throws unless this account is an admin
  } catch {
    return; // not an admin: stay a normal visitor page
  }

  if (autoEdit) { try { localStorage.removeItem(HIDE_KEY); } catch { /* ignore */ } }
  injectUi();
  if (isHidden()) return;
  showFab(true);
  if (autoEdit) setEditing(true);
}

// ---------- Admin tools visibility (toggle so you can see the page as a visitor) ----------
function isHidden() { try { return localStorage.getItem(HIDE_KEY) === '1'; } catch { return false; } }
function hideAdminTools() {
  try { localStorage.setItem(HIDE_KEY, '1'); } catch { /* ignore */ }
  setEditing(false);
  showFab(false);
  toast('Admin tools hidden on this browser. Open /?edit or the dashboard to bring them back.');
}
function showFab(on) { $('#editFab').hidden = !on || state.editing; }

// ---------- UI ----------
function injectUi() {
  document.body.insertAdjacentHTML('beforeend', `
  <div class="edit-ui" id="editFab" hidden>
    <button class="btn btn-accent shadow" id="editStart"><i class="bi bi-pencil-square me-1"></i>Edit page</button>
    <a class="btn btn-dark shadow" href="/admin" title="Dashboard"><i class="bi bi-speedometer2"></i><span class="visually-hidden">Dashboard</span></a>
    <button class="btn btn-dark shadow" id="editHide" title="Hide admin tools (view as a visitor)"><i class="bi bi-eye-slash"></i><span class="visually-hidden">Hide admin tools</span></button>
  </div>

  <div class="edit-ui edit-bar" id="editBar" hidden>
    <span class="fw-semibold text-warning me-1"><i class="bi bi-pencil-square me-1"></i>Edit mode</span>
    ${TOGGLES.map(([key, label]) => `
      <div class="form-check form-switch mb-0">
        <input class="form-check-input" type="checkbox" role="switch" id="tg-${key}" data-toggle="${key}">
        <label class="form-check-label small" for="tg-${key}">${esc(label)}</label>
      </div>`).join('')}
    <span class="small text-muted-2" id="editStatus">Click any outlined text to edit it.</span>
    <a class="btn btn-sm btn-outline-light" href="/admin"><i class="bi bi-speedometer2 me-1"></i>Dashboard</a>
    <button class="btn btn-sm btn-outline-light" id="editHide2" title="View as a visitor"><i class="bi bi-eye-slash"></i></button>
    <button class="btn btn-sm btn-accent" id="editDone"><i class="bi bi-check2 me-1"></i>Done</button>
  </div>

  <div class="modal fade edit-ui" id="editItemModal" tabindex="-1" aria-labelledby="eiTitle" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <form class="modal-content bg-dark" id="eiForm" novalidate>
        <div class="modal-header border-secondary"><h2 class="modal-title h5" id="eiTitle">Edit</h2>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">
          <input type="hidden" id="ei-id"><input type="hidden" id="ei-kind">
          <div class="alert alert-secondary small py-2" id="eiHint"></div>
          <div class="row g-3">
            <div class="col-12"><label class="form-label" for="ei-title">Title</label><input class="form-control" id="ei-title" maxlength="120" required></div>
            <div class="col-12"><label class="form-label" for="ei-body">Description</label><textarea class="form-control" id="ei-body" rows="5" maxlength="2000"></textarea></div>
            <div class="col-md-6"><label class="form-label" for="ei-tag">Tag</label><input class="form-control" id="ei-tag" maxlength="200"></div>
            <div class="col-md-6"><label class="form-label" for="ei-image">Image URL</label><input class="form-control" id="ei-image" maxlength="500"></div>
            <div class="col-md-6"><label class="form-label" for="ei-link">Link URL</label><input class="form-control" id="ei-link" maxlength="500"></div>
            <div class="col-md-6"><label class="form-label" for="ei-link2">Second link URL</label><input class="form-control" id="ei-link2" maxlength="500"></div>
            <div class="col-12 form-check form-switch ms-2"><input class="form-check-input" type="checkbox" role="switch" id="ei-published" checked>
              <label class="form-check-label" for="ei-published">Published (unpublished items are hidden from visitors)</label></div>
          </div>
          <div class="alert alert-danger small py-2 mt-3 mb-0 d-none" id="eiError"></div>
        </div>
        <div class="modal-footer border-secondary">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button type="submit" class="btn btn-accent" id="eiSave">Save</button>
        </div>
      </form>
    </div>
  </div>

  <div class="modal fade edit-ui" id="editFieldModal" tabindex="-1" aria-labelledby="efTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <form class="modal-content bg-dark" id="efForm" novalidate>
        <div class="modal-header border-secondary"><h2 class="modal-title h5" id="efTitle">Edit</h2>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">
          <input type="hidden" id="ef-key">
          <div id="efInput"></div>
          <div class="form-text" id="efHelp"></div>
          <div class="alert alert-danger small py-2 mt-3 mb-0 d-none" id="efError"></div>
        </div>
        <div class="modal-footer border-secondary">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button type="submit" class="btn btn-accent" id="efSave">Save</button>
        </div>
      </form>
    </div>
  </div>

  <div class="edit-ui edit-toast" id="editToast" role="status" hidden></div>`);

  $('#editStart').addEventListener('click', () => setEditing(true));
  $('#editDone').addEventListener('click', () => setEditing(false));
  $('#editHide').addEventListener('click', hideAdminTools);
  $('#editHide2').addEventListener('click', hideAdminTools);
  $('#editBar').addEventListener('change', onToggle);
  $('#eiForm').addEventListener('submit', saveItem);
  $('#efForm').addEventListener('submit', saveField);

  // While editing: links don't navigate, and item / field buttons work
  document.addEventListener('click', onPageClick, true);
}

async function setEditing(on) {
  state.editing = on;
  document.body.classList.toggle('editing', on);
  $('#editBar').hidden = !on;
  showFab(!isHidden());
  if (on) {
    await refresh();
  } else {
    undecorate();
  }
}

// ---------- Data ----------
async function refresh() {
  status('Loading…');
  try {
    const [itemsRes, settingsRes, defaults] = await Promise.all([
      authFetch('/api/admin/items'),
      authFetch('/api/admin/settings'),
      fetch('/data/settings-default.json').then((r) => r.json()),
    ]);
    state.items = itemsRes.items;
    state.defaults = defaults;
    state.settings = { ...defaults, ...settingsRes.settings };
    // Show exactly what visitors will see (published only), but from fresh data.
    state.renderAll(state.items.filter((i) => i.published), state.settings, true);
    if (state.editing) decorate();
    status('Click any outlined text to edit it.');
  } catch (err) {
    status(err.message, true);
  }
}

// ---------- Decorate the page with editing controls ----------
function decorate() {
  undecorate(true);

  // Inline text
  document.querySelectorAll('main [data-s]').forEach((el) => {
    const key = el.dataset.s;
    if (!SETTING_SPEC[key] || ['url', 'email'].includes(SETTING_SPEC[key].type) && key !== 'contact_email') return;
    el.contentEditable = 'true';
    el.spellcheck = true;
    el.classList.add('edit-text');
    el.title = `Edit: ${SETTING_SPEC[key].label}`;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('focus', () => { el.dataset.before = readText(el); });
    el.addEventListener('blur', () => saveInline(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { el.textContent = el.dataset.before ?? el.textContent; el.blur(); }
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (el.hasAttribute('data-br')) document.execCommand('insertLineBreak');
      else el.blur();
    });
    el.addEventListener('paste', (e) => { // paste as plain text
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });
  });

  // Items: edit / move / delete
  document.querySelectorAll('main [data-item]').forEach((el) => {
    const item = state.items.find((i) => i.id === el.dataset.item);
    if (!item) return;
    el.classList.add('edit-item');
    el.insertAdjacentHTML('afterbegin', `
      <div class="edit-ui edit-tools" data-tools="${esc(item.id)}">
        <button type="button" data-act="edit" title="Edit ${esc(KIND_LABELS[item.kind])}"><i class="bi bi-pencil"></i></button>
        <button type="button" data-act="up" title="Move up"><i class="bi bi-arrow-up"></i></button>
        <button type="button" data-act="down" title="Move down"><i class="bi bi-arrow-down"></i></button>
        <button type="button" data-act="delete" title="Delete" class="danger"><i class="bi bi-trash"></i></button>
      </div>`);
  });

  // + Add buttons
  for (const [kind, sel] of Object.entries(CONTAINERS)) {
    const box = $(sel);
    if (!box) continue;
    box.insertAdjacentHTML('afterend', `<button type="button" class="edit-ui edit-add btn btn-sm" data-add="${kind}"><i class="bi bi-plus-lg me-1"></i>Add ${esc(KIND_LABELS[kind])}</button>`);
  }

  // ✎ buttons for multi-line settings and links
  for (const [key, sel] of Object.entries(FIELD_TARGETS)) {
    document.querySelectorAll(sel).forEach((el) => addPen(el, key));
  }
  document.querySelectorAll('main [data-href]').forEach((el) => addPen(el, el.dataset.href, 'link'));

  // Sync the toggle switches
  for (const [key] of TOGGLES) $(`#tg-${key}`).checked = key === 'christmas_theme' ? state.settings[key] === true : state.settings[key] !== false;
}

function addPen(el, key, kind = 'field') {
  if (!SETTING_SPEC[key]) return;
  el.insertAdjacentHTML(kind === 'link' ? 'afterend' : 'beforebegin',
    `<button type="button" class="edit-ui edit-pen" data-field="${key}" title="Edit: ${esc(SETTING_SPEC[key].label)}"><i class="bi bi-pencil"></i> ${esc(SETTING_SPEC[key].label)}</button>`);
}

function undecorate(keepText = false) {
  document.querySelectorAll('main .edit-ui').forEach((el) => el.remove());
  document.querySelectorAll('main .edit-item').forEach((el) => el.classList.remove('edit-item'));
  if (keepText) return;
  document.querySelectorAll('main .edit-text').forEach((el) => {
    el.removeAttribute('contenteditable');
    el.classList.remove('edit-text');
    el.removeAttribute('title');
  });
}

// ---------- Clicks while editing ----------
async function onPageClick(e) {
  if (!state.editing) return;
  const target = e.target;

  const add = target.closest('[data-add]');
  if (add) { e.preventDefault(); return openItem(null, add.dataset.add); }

  const pen = target.closest('[data-field]');
  if (pen) { e.preventDefault(); return openField(pen.dataset.field); }

  const tool = target.closest('.edit-tools [data-act]');
  if (tool) {
    e.preventDefault();
    e.stopPropagation();
    const item = state.items.find((i) => i.id === tool.closest('[data-tools]').dataset.tools);
    return itemAction(tool.dataset.act, item);
  }

  // Don't follow links (or open mailto) while editing; let inline text get the click.
  if (target.closest('main a') && !target.closest('.edit-ui')) e.preventDefault();
}

async function itemAction(act, item) {
  if (act === 'edit') return openItem(item);
  try {
    if (act === 'delete') {
      if (!confirm(`Delete "${item.title}"? This can't be undone.`)) return;
      status('Deleting…');
      await authFetch(`/api/admin/items?id=${item.id}`, { method: 'DELETE' });
    } else {
      const siblings = state.items.filter((i) => i.kind === item.kind).sort((a, b) => a.sort_order - b.sort_order);
      const from = siblings.indexOf(item);
      const to = act === 'up' ? from - 1 : from + 1;
      if (to < 0 || to >= siblings.length) return;
      [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
      status('Saving order…');
      await authFetch('/api/admin/items', { method: 'PATCH', body: JSON.stringify({ ids: siblings.map((s) => s.id) }) });
    }
    await refresh();
    toast('Saved.');
  } catch (err) {
    status(err.message, true);
  }
}

// ---------- Inline text ----------
function readText(el) {
  return el.hasAttribute('data-br') ? el.innerText.replace(/\n+$/, '') : el.textContent.trim();
}

async function saveInline(el) {
  const key = el.dataset.s;
  const value = readText(el);
  if (value === el.dataset.before) return;
  status('Saving…');
  try {
    const { settings } = await authFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ [key]: value }) });
    state.settings = { ...state.defaults, ...settings };
    // Update copies of the same text elsewhere (e.g. pills in the hero and contact sections)
    document.querySelectorAll(`[data-s="${key}"]`).forEach((other) => {
      if (other !== el) other.textContent = value;
    });
    status('Saved.');
    toast('Saved.');
  } catch (err) {
    el.textContent = el.dataset.before;
    status(err.message, true);
  }
}

// ---------- Toggles ----------
async function onToggle(e) {
  const key = e.target.dataset.toggle;
  if (!key) return;
  status('Saving…');
  try {
    await authFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ [key]: e.target.checked }) });
    await refresh();
    toast('Saved.');
  } catch (err) {
    e.target.checked = !e.target.checked;
    status(err.message, true);
  }
}

// ---------- Field dialog (multi-line settings, links) ----------
const fieldModal = () => bootstrap.Modal.getOrCreateInstance('#editFieldModal');

function openField(key) {
  const spec = SETTING_SPEC[key];
  const value = state.settings[key] ?? '';
  $('#ef-key').value = key;
  $('#efTitle').textContent = spec.label;
  $('#efHelp').textContent = spec.help || '';
  $('#efError').classList.add('d-none');
  $('#efInput').innerHTML = spec.type === 'area'
    ? `<textarea class="form-control" id="ef-value" rows="7">${esc(value)}</textarea>`
    : `<input class="form-control" id="ef-value" type="${spec.type === 'url' ? 'url' : spec.type === 'email' ? 'email' : 'text'}" value="${esc(value)}">`;
  fieldModal().show();
  setTimeout(() => $('#ef-value')?.focus(), 300);
}

async function saveField(e) {
  e.preventDefault();
  const key = $('#ef-key').value;
  $('#efSave').disabled = true;
  try {
    await authFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ [key]: $('#ef-value').value }) });
    fieldModal().hide();
    await refresh();
    toast('Saved.');
  } catch (err) {
    $('#efError').textContent = err.message;
    $('#efError').classList.remove('d-none');
  } finally {
    $('#efSave').disabled = false;
  }
}

// ---------- Item dialog ----------
const itemModal = () => bootstrap.Modal.getOrCreateInstance('#editItemModal');

function openItem(item, kind = item?.kind) {
  $('#eiTitle').textContent = `${item ? 'Edit' : 'Add'} ${KIND_LABELS[kind]}`;
  $('#eiHint').textContent = HINTS[kind] || '';
  $('#eiError').classList.add('d-none');
  $('#ei-id').value = item?.id || '';
  $('#ei-kind').value = kind;
  $('#ei-title').value = item?.title || '';
  $('#ei-body').value = item?.body || '';
  $('#ei-tag').value = item?.tag || '';
  $('#ei-image').value = item?.image_url || '';
  $('#ei-link').value = item?.link_url || '';
  $('#ei-link2').value = item?.link2_url || '';
  $('#ei-published').checked = item ? item.published : true;
  itemModal().show();
}

async function saveItem(e) {
  e.preventDefault();
  const id = $('#ei-id').value;
  const payload = {
    kind: $('#ei-kind').value,
    title: $('#ei-title').value,
    body: $('#ei-body').value,
    tag: $('#ei-tag').value,
    image_url: $('#ei-image').value,
    link_url: $('#ei-link').value,
    link2_url: $('#ei-link2').value,
    published: $('#ei-published').checked,
  };
  $('#eiSave').disabled = true;
  try {
    await authFetch(id ? `/api/admin/items?id=${id}` : '/api/admin/items', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    itemModal().hide();
    await refresh();
    toast('Saved.');
  } catch (err) {
    $('#eiError').textContent = err.message;
    $('#eiError').classList.remove('d-none');
  } finally {
    $('#eiSave').disabled = false;
  }
}

// ---------- Feedback ----------
function status(text, isError = false) {
  const el = $('#editStatus');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('text-danger', isError);
}

let toastTimer;
function toast(text) {
  const el = $('#editToast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
}
