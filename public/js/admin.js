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
    await refresh();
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
  $('f-published').checked = item ? item.published : true;
  itemModal.show();
}
$('newBtn').addEventListener('click', () => openForm());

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
