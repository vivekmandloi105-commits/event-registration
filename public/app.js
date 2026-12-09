const $ = (id) => document.getElementById(id);
let adminPass = '', currentEvent = null;

function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); setTimeout(() => t.classList.add('hidden'), 2800); }
async function api(url, opts = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json', 'x-admin-password': adminPass }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function show(tab) {
  ['events', 'detail', 'mine', 'admin'].forEach((s) => $(s).classList.toggle('hidden', s !== tab));
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
}
document.querySelectorAll('nav button').forEach((b) => b.onclick = () => { show(b.dataset.tab); if (b.dataset.tab === 'events') loadEvents(); });

async function loadEvents() {
  const events = await api('/api/events');
  $('eventList').innerHTML = events.map((e) => `
    <div class="card"><h3>${esc(e.title)}</h3><p class="muted">📅 ${esc(e.date)}<br>📍 ${esc(e.location)}</p>
    <span class="badge">${e.registered}/${e.capacity} registered</span><br>
    <button class="btn" onclick="openEvent(${e.id})">View details</button></div>`).join('') || '<p>No events yet.</p>';
}
async function openEvent(id) {
  currentEvent = await api('/api/events/' + id);
  $('dTitle').textContent = currentEvent.title; $('dDesc').textContent = currentEvent.description;
  $('dMeta').textContent = `📅 ${currentEvent.date} • 📍 ${currentEvent.location} • ${currentEvent.registered}/${currentEvent.capacity} registered`;
  show('detail');
}
$('backBtn').onclick = () => { show('events'); loadEvents(); };
$('regBtn').onclick = async () => {
  try {
    await api(`/api/events/${currentEvent.id}/register`, { method: 'POST', body: JSON.stringify({ name: $('rName').value, email: $('rEmail').value, phone: $('rPhone').value }) });
    toast('Registered successfully ✅'); openEvent(currentEvent.id);
  } catch (e) { toast(e.message); }
};

// My registrations
$('mBtn').onclick = loadMine;
async function loadMine() {
  try {
    const email = $('mEmail').value;
    const rows = await api('/api/registrations?email=' + encodeURIComponent(email));
    $('mList').innerHTML = rows.length ? `<table><tr><th>Event</th><th>Date</th><th>Location</th><th></th></tr>${rows.map((r) =>
      `<tr><td>${esc(r.title)}</td><td>${esc(r.date)}</td><td>${esc(r.location)}</td><td><button class="btn danger" style="margin:0" onclick="cancelReg(${r.id})">Cancel</button></td></tr>`).join('')}</table>` : '<p>No registrations found.</p>';
  } catch (e) { toast(e.message); }
}
async function cancelReg(id) {
  if (!confirm('Cancel this registration?')) return;
  try { await api(`/api/registrations/${id}?email=${encodeURIComponent($('mEmail').value)}`, { method: 'DELETE' }); toast('Cancelled'); loadMine(); } catch (e) { toast(e.message); }
}

// Admin
$('aLogin').onclick = async () => {
  adminPass = $('aPass').value;
  try { await api('/api/admin/login', { method: 'POST' }); $('loginBox').classList.add('hidden'); $('adminPanel').classList.remove('hidden'); loadAdmin(); }
  catch { adminPass = ''; toast('Wrong password'); }
};
async function loadAdmin() {
  const events = await api('/api/events');
  $('adminEvents').innerHTML = `<table><tr><th>Title</th><th>Date</th><th>Reg.</th><th></th></tr>${events.map((e) =>
    `<tr><td>${esc(e.title)}</td><td>${esc(e.date)}</td><td>${e.registered}/${e.capacity}</td><td>
    <button class="btn ghost" style="margin:0" onclick='editEvent(${JSON.stringify(e).replace(/'/g, '&#39;')})'>Edit</button>
    <button class="btn" style="margin:0" onclick="viewAttendees(${e.id})">Attendees</button>
    <button class="btn danger" style="margin:0" onclick="delEvent(${e.id})">Delete</button></td></tr>`).join('')}</table>`;
}
function editEvent(e) { $('eId').value = e.id; $('eTitle').value = e.title; $('eDate').value = e.date; $('eLoc').value = e.location; $('eCap').value = e.capacity; $('eDesc').value = e.description; window.scrollTo(0, 0); }
$('eClear').onclick = () => ['eId', 'eTitle', 'eDate', 'eLoc', 'eDesc'].forEach((i) => $(i).value = '');
$('eSave').onclick = async () => {
  const body = JSON.stringify({ title: $('eTitle').value, date: $('eDate').value, location: $('eLoc').value, capacity: $('eCap').value, description: $('eDesc').value });
  try {
    if ($('eId').value) await api('/api/admin/events/' + $('eId').value, { method: 'PUT', body });
    else await api('/api/admin/events', { method: 'POST', body });
    toast('Saved'); $('eClear').onclick(); loadAdmin();
  } catch (e) { toast(e.message); }
};
async function delEvent(id) { if (confirm('Delete event and its registrations?')) { await api('/api/admin/events/' + id, { method: 'DELETE' }); loadAdmin(); } }
async function viewAttendees(id) {
  const rows = await api(`/api/admin/events/${id}/registrations`);
  $('attendees').innerHTML = `<h3>Attendees</h3>` + (rows.length ? `<table><tr><th>Name</th><th>Email</th><th>Phone</th></tr>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.phone)}</td></tr>`).join('')}</table>` : '<p>No attendees yet.</p>');
}
loadEvents();
