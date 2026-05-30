/* ═══════════════════════════════════════════════
   JETSTEREO — ADMIN.JS
   ═══════════════════════════════════════════════ */

'use strict';

/* ── AUTH GUARD (admin only) ──────────────────── */
const token = localStorage.getItem('jet_token');
const user  = JSON.parse(localStorage.getItem('jet_user') || 'null');

if (!token || !user || user.email !== 'saddam.shamir@gmail.com') {
  localStorage.removeItem('jet_token');
  localStorage.removeItem('jet_user');
  window.location.href = '/index.html';
}

/* ── STATE ────────────────────────────────────── */
let allOrders = [];
let allUsers  = [];

/* ── INIT ─────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('adminEmailLabel').textContent = user.email;
  loadStats();
  loadOrders();
  loadUsers();
  setDefaultDates();
});

function setDefaultDates() {
  const now  = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  document.getElementById('filterTo').value   = now.toISOString().split('T')[0];
  document.getElementById('filterFrom').value = from.toISOString().split('T')[0];
}

function logout() {
  localStorage.removeItem('jet_token');
  localStorage.removeItem('jet_user');
  window.location.href = '/index.html';
}

/* ── TABS ─────────────────────────────────────── */
function switchTab(name, el) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab${name.charAt(0).toUpperCase() + name.slice(1)}`).classList.add('active');
  el.classList.add('active');
}

/* ── STATS ────────────────────────────────────── */
async function loadStats() {
  try {
    const res  = await fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    document.getElementById('statOrders').textContent  = data.totalOrders.toLocaleString();
    document.getElementById('statRevenue').textContent = `L. ${fmt(data.totalRevenue)}`;
    document.getElementById('statUsers').textContent   = data.totalUsers.toLocaleString();
    document.getElementById('statToday').textContent   = data.todayOrders.toLocaleString();
  } catch {
    showToast('Error al cargar estadísticas', 'error');
  }
}

/* ── ORDERS ───────────────────────────────────── */
async function loadOrders() {
  const user_q   = document.getElementById('filterUser').value.trim();
  const from     = document.getElementById('filterFrom').value;
  const to       = document.getElementById('filterTo').value;
  const status   = document.getElementById('filterStatus').value;

  const params = new URLSearchParams();
  if (user_q) params.set('user', user_q);
  if (from)   params.set('from', from);
  if (to)     params.set('to', to);
  if (status) params.set('status', status);

  document.getElementById('ordersBody').innerHTML = `
    <tr><td colspan="11" style="text-align:center;padding:40px;color:var(--gray);">
      <div class="spinner" style="margin:0 auto 12px;"></div>Buscando pedidos...
    </td></tr>`;

  try {
    const res = await fetch(`/api/admin/orders?${params}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    allOrders = await res.json();
    renderOrders(allOrders);
    loadStats(); // refresh stats
  } catch {
    showToast('Error al cargar pedidos', 'error');
    document.getElementById('ordersBody').innerHTML = `
      <tr><td colspan="11" style="text-align:center;padding:40px;color:var(--gray);">Error al cargar pedidos</td></tr>`;
  }
}

function renderOrders(orders) {
  document.getElementById('ordersCount').textContent = `${orders.length} pedido(s)`;

  if (!orders.length) {
    document.getElementById('ordersBody').innerHTML = `
      <tr><td colspan="11" style="text-align:center;padding:60px;color:var(--gray);">
        <div style="font-size:40px;margin-bottom:12px;">📭</div>
        <div style="font-weight:700;">No se encontraron pedidos</div>
        <div style="font-size:13px;margin-top:4px;">Ajusta los filtros e intenta nuevamente</div>
      </td></tr>`;
    return;
  }

  document.getElementById('ordersBody').innerHTML = orders.map(o => {
    const productsSummary = o.items.slice(0,2).map(i => `${i.brand} ${i.name.substring(0,20)}...`).join('<br>');
    const moreItems       = o.items.length > 2 ? `<span style="color:var(--gray);font-size:11px;">+${o.items.length - 2} más</span>` : '';
    return `
    <tr>
      <td style="font-family:monospace;font-size:11px;white-space:nowrap;">${o.invoice_number}</td>
      <td>
        <div style="font-weight:700;font-size:13px;">${o.user_email}</div>
        <div style="font-size:11px;color:var(--gray);">ID: ${o.user_id}</div>
      </td>
      <td style="font-size:13px;">${o.user_phone || '—'}</td>
      <td style="font-size:12px;font-family:monospace;">${o.user_dni || '—'}</td>
      <td style="font-size:12px;max-width:180px;">${productsSummary}${moreItems}</td>
      <td style="text-align:right;white-space:nowrap;">L. ${fmt(o.subtotal)}</td>
      <td style="text-align:right;white-space:nowrap;">L. ${fmt(o.tax)}</td>
      <td style="text-align:right;white-space:nowrap;font-weight:800;color:var(--red);">L. ${fmt(o.total)}</td>
      <td><span class="status-badge status-${o.status}">${capitalize(o.status)}</span></td>
      <td style="font-size:12px;white-space:nowrap;">${new Date(o.created_at).toLocaleString('es-HN')}</td>
      <td>
        <button onclick='openOrderDetail(${JSON.stringify(o).replace(/'/g,"\\'")})'
          style="background:var(--black);color:white;border:none;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">
          Ver Detalle
        </button>
      </td>
    </tr>`;
  }).join('');
}

function resetFilters() {
  document.getElementById('filterUser').value   = '';
  document.getElementById('filterStatus').value = '';
  setDefaultDates();
  loadOrders();
}

/* ── ORDER DETAIL MODAL ───────────────────────── */
function openOrderDetail(order) {
  if (typeof order === 'string') order = JSON.parse(order);
  document.getElementById('orderDetailTitle').textContent = `Pedido: ${order.invoice_number}`;

  const rows = order.items.map((item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${item.image}" alt="${item.name}" style="width:40px;height:40px;object-fit:contain;background:#f8f8f8;border-radius:6px;padding:2px;"
               onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><rect width=%2240%22 height=%2240%22 fill=%22%23f4f4f6%22/></svg>'">
          <div>
            <div style="font-weight:700;font-size:13px;">${item.brand}</div>
            <div style="font-size:12px;color:var(--gray);">${item.name}</div>
          </div>
        </div>
      </td>
      <td style="text-align:center;font-weight:700;">${item.qty}</td>
      <td style="text-align:right;">L. ${fmt(item.price)}</td>
      <td style="text-align:right;font-weight:800;color:var(--red);">L. ${fmt(item.price * item.qty)}</td>
    </tr>`).join('');

  document.getElementById('orderDetailBody').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:24px;padding:16px;background:var(--bg);border-radius:var(--radius);">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">Cliente</div>
        <div style="font-weight:700;">${order.user_email}</div>
      </div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">Teléfono</div>
        <div style="font-weight:700;">${order.user_phone || '—'}</div>
      </div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">DNI</div>
        <div style="font-weight:700;font-family:monospace;">${order.user_dni || '—'}</div>
      </div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">Fecha</div>
        <div style="font-weight:700;">${new Date(order.created_at).toLocaleString('es-HN')}</div>
      </div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">Estado</div>
        <span class="status-badge status-${order.status}">${capitalize(order.status)}</span>
      </div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--gray);font-weight:700;margin-bottom:4px;">N° Factura</div>
        <div style="font-weight:700;font-family:monospace;font-size:12px;">${order.invoice_number}</div>
      </div>
    </div>

    <table class="receipt-table" style="margin-bottom:16px;">
      <thead>
        <tr>
          <th>#</th>
          <th>Producto</th>
          <th style="text-align:center;">Cant.</th>
          <th style="text-align:right;">Precio Unit.</th>
          <th style="text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div style="max-width:280px;margin-left:auto;padding:16px;background:var(--bg);border-radius:var(--radius);">
      <div class="receipt-totals-row"><span>Subtotal:</span><span>L. ${fmt(order.subtotal)}</span></div>
      <div class="receipt-totals-row"><span>ISV (15%):</span><span>L. ${fmt(order.tax)}</span></div>
      <div class="receipt-totals-row grand"><span>TOTAL:</span><span>L. ${fmt(order.total)}</span></div>
    </div>`;

  openModal('orderDetailModal');
}

/* ── USERS ────────────────────────────────────── */
async function loadUsers() {
  try {
    const res = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
    allUsers  = await res.json();
    renderUsers(allUsers);
  } catch {
    showToast('Error al cargar usuarios', 'error');
  }
}

function renderUsers(users) {
  document.getElementById('usersCount').textContent = `${users.length} usuario(s)`;

  if (!users.length) {
    document.getElementById('usersBody').innerHTML = `
      <tr><td colspan="6" style="text-align:center;padding:40px;color:var(--gray);">No hay usuarios registrados</td></tr>`;
    return;
  }

  document.getElementById('usersBody').innerHTML = users.map((u, i) => `
    <tr>
      <td style="font-weight:700;color:var(--gray);">${i + 1}</td>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:34px;height:34px;border-radius:50%;background:${u.role === 'admin' ? 'var(--red)' : 'var(--dark2)'};display:grid;place-items:center;color:white;font-weight:800;font-size:14px;flex-shrink:0;">
            ${u.email.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style="font-weight:700;font-size:13px;">${u.email}</div>
            ${u.role === 'admin' ? '<div style="font-size:11px;color:var(--red);font-weight:700;">⭐ Administrador</div>' : ''}
          </div>
        </div>
      </td>
      <td style="font-size:13px;">${u.phone}</td>
      <td style="font-size:12px;font-family:monospace;">${u.dni}</td>
      <td>
        <span class="status-badge ${u.role === 'admin' ? 'status-confirmado' : ''}"
              style="${u.role !== 'admin' ? 'background:#f3f4f6;color:var(--gray);' : ''}">
          ${u.role === 'admin' ? '⭐ Admin' : '👤 Usuario'}
        </span>
      </td>
      <td style="font-size:12px;white-space:nowrap;">${new Date(u.created_at).toLocaleString('es-HN')}</td>
    </tr>`).join('');
}

/* ── CSV EXPORT ───────────────────────────────── */
function exportCSV() {
  if (!allOrders.length) { showToast('No hay pedidos para exportar', 'warning'); return; }

  const headers = ['Factura','Usuario','Teléfono','DNI','Productos','Subtotal','ISV','Total','Estado','Fecha'];
  const rows = allOrders.map(o => [
    o.invoice_number,
    o.user_email,
    o.user_phone,
    o.user_dni,
    o.items.map(i => `${i.brand} ${i.name} x${i.qty}`).join(' | '),
    o.subtotal.toFixed(2),
    o.tax.toFixed(2),
    o.total.toFixed(2),
    o.status,
    new Date(o.created_at).toLocaleString('es-HN')
  ].map(v => `"${String(v).replace(/"/g,'""')}"`));

  const csv     = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob    = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url     = URL.createObjectURL(blob);
  const link    = document.createElement('a');
  link.href     = url;
  link.download = `jetstereo_pedidos_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast('CSV exportado exitosamente', 'success');
}

/* ── MODALS ───────────────────────────────────── */
function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) closeModal(this.id);
  });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
  }
});

/* ── TOAST ────────────────────────────────────── */
function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  t.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => {
    t.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => t.remove(), 300);
  }, 3500);
}

/* ── HELPERS ──────────────────────────────────── */
function fmt(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}
