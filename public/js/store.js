/* ═══════════════════════════════════════════════
   JETSTEREO — STORE.JS
   ═══════════════════════════════════════════════ */

'use strict';

/* ── AUTH GUARD ────────────────────────────────── */
const token = localStorage.getItem('jet_token');
const user  = JSON.parse(localStorage.getItem('jet_user') || 'null');

if (!token || !user) {
  window.location.href = '/index.html';
}

/* ── STATE ─────────────────────────────────────── */
let products = [];
let cart     = JSON.parse(localStorage.getItem('jet_cart') || '[]');
let activeCategory = 'all';

/* ── INIT ───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initUser();
  loadProducts();
  renderCart();
  initSearch();
  initCategoryNav();
  initUserMenu();
});

/* ── USER UI ────────────────────────────────────── */
function initUser() {
  const emailLabel = document.getElementById('userEmailLabel');
  const avatar     = document.getElementById('userAvatar');
  if (emailLabel) emailLabel.textContent = user.email;
  if (avatar)     avatar.textContent     = user.email.charAt(0).toUpperCase();
}

function logout() {
  localStorage.removeItem('jet_token');
  localStorage.removeItem('jet_user');
  localStorage.removeItem('jet_cart');
  window.location.href = '/index.html';
}

function initUserMenu() {
  const btn      = document.getElementById('userMenuBtn');
  const dropdown = document.getElementById('userDropdown');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('open');
  });
  document.addEventListener('click', () => dropdown.classList.remove('open'));
}

/* ── PRODUCTS ───────────────────────────────────── */
async function loadProducts() {
  try {
    const res = await fetch('/api/products', {
      headers: { Authorization: `Bearer ${token}` }
    });
    products = await res.json();
    renderProducts(products);
    document.getElementById('sectionCount').textContent = `${products.length} productos`;
  } catch {
    showToast('Error al cargar productos', 'error');
  }
}

function renderProducts(list) {
  const grid = document.getElementById('productsGrid');
  if (!list.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:80px 20px;color:var(--gray);">
        <div style="font-size:60px;margin-bottom:16px;">🔍</div>
        <p style="font-size:18px;font-weight:700;">No se encontraron productos</p>
        <p style="font-size:14px;">Intenta con otra búsqueda o categoría</p>
      </div>`;
    return;
  }

  grid.innerHTML = list.map(p => {
    const discount = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
    const inCart   = cart.find(c => c.id === p.id);
    const stars    = '★'.repeat(Math.floor(p.rating)) + (p.rating % 1 >= 0.5 ? '½' : '') + '☆'.repeat(5 - Math.ceil(p.rating));
    return `
    <div class="product-card">
      ${discount > 0 ? `<div class="product-badge">-${discount}%</div>` : ''}
      <div class="product-img-wrap" onclick="openDetail(${p.id})" style="cursor:pointer;">
        <img src="${p.image}" alt="${p.name}" loading="lazy"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
        <div class="product-img-fallback" style="display:none;">
          ${fallbackIcon(p.imageFallback)}
          <span>${p.brand}</span>
        </div>
      </div>
      <div class="product-body">
        <div class="product-brand">${p.brand}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-rating">
          <span class="stars">${stars}</span>
          <span class="rating-num">${p.rating} (${p.reviews})</span>
        </div>
        <div class="product-price-row">
          <span class="price-currency">L.</span>
          <span class="price-current">${fmt(p.price)}</span>
          ${p.originalPrice ? `<span class="price-original">L. ${fmt(p.originalPrice)}</span>` : ''}
        </div>
        <button class="btn-detail" onclick="openDetail(${p.id})">
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          Ver detalle
        </button>
        <button class="btn-add-cart ${inCart ? 'added' : ''}" id="addBtn${p.id}" onclick="addToCart(${p.id})">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
          ${inCart ? '✓ En el carrito' : 'Agregar al carrito'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function fallbackIcon(type) {
  const icons = {
    tv: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    phone: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="17" r="1"/></svg>',
    laptop: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M1 20h22"/></svg>',
    tablet: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="17" r="1"/></svg>',
    gaming: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path d="M6 12h4M8 10v4M15 13h2M17 11v2M5 8l-2 8a2 2 0 002 2h14a2 2 0 002-2L19 8a3 3 0 00-3-3H8A3 3 0 005 8z"/></svg>',
    headphones: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>',
    speaker: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="6" r="1.5"/></svg>',
    fridge: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 11h14M9 6v3M9 15v3"/></svg>',
    washer: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="3" y="2" width="18" height="20" rx="2"/><circle cx="12" cy="13" r="4"/><circle cx="9" cy="6" r="1"/></svg>',
    ac: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="2" y="6" width="20" height="9" rx="2"/><path d="M7 19l1-4M12 19v-4M17 19l-1-4"/></svg>',
    watch: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><circle cx="12" cy="12" r="7"/><path d="M12 9v3l2 2"/><path d="M9 4h6M9 20h6"/></svg>',
    camera: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    monitor: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    drone: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path d="M4 4h4v4H4zM16 4h4v4h-4zM4 16h4v4H4zM16 16h4v4h-4zM8 6h8M6 8v8M18 8v8M8 18h8M12 10v4M10 12h4"/></svg>',
    pot: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path d="M6 8h12l-1 12H7L6 8zM4 8h16M9 3h6"/></svg>',
    airfryer: '<svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><rect x="5" y="4" width="14" height="16" rx="3"/><circle cx="12" cy="13" r="3"/><path d="M9 4V2M15 4V2"/></svg>'
  };
  return icons[type] || icons['tv'];
}

/* ── CATEGORY NAV ───────────────────────────────── */
function initCategoryNav() {
  document.querySelectorAll('.nav-cat').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-cat').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      filterProducts();
    });
  });
}

/* ── SEARCH ─────────────────────────────────────── */
function initSearch() {
  document.getElementById('searchInput').addEventListener('input', filterProducts);
}

function filterProducts() {
  const q   = document.getElementById('searchInput').value.toLowerCase();
  const cat = activeCategory;

  let list = products;
  if (cat !== 'all') list = list.filter(p => p.category === cat);
  if (q)             list = list.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.brand.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q)
  );

  const title = cat === 'all' ? 'Todos los Productos' : cat;
  document.getElementById('sectionTitle').textContent = title;
  document.getElementById('sectionCount').textContent = `${list.length} productos`;
  renderProducts(list);
}

/* ── PRODUCT DETAIL ─────────────────────────────── */
function openDetail(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  const discount = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  const specsRows = Object.entries(p.specs).map(([k,v]) =>
    `<tr><td>${k}</td><td>${v}</td></tr>`).join('');

  document.getElementById('detailModalTitle').textContent = p.brand + ' — ' + p.category;
  document.getElementById('detailModalBody').innerHTML = `
    <div class="product-detail-grid">
      <div>
        <div class="detail-img-wrap">
          <img src="${p.image}" alt="${p.name}"
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
          <div class="product-img-fallback" style="display:none;height:100%">
            ${fallbackIcon(p.imageFallback)}
          </div>
        </div>
      </div>
      <div>
        <div class="detail-brand">${p.brand} · ${p.category}</div>
        <h2 class="detail-name">${p.name}</h2>
        <p class="detail-desc">${p.description}</p>
        <div class="detail-price">L. ${fmt(p.price)}</div>
        ${p.originalPrice ? `<div class="detail-original">L. ${fmt(p.originalPrice)} ${discount > 0 ? `<span style="color:var(--red);font-weight:700;font-size:13px;">(-${discount}%)</span>` : ''}</div>` : ''}
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:20px;">
          <span style="color:#f59e0b;font-size:16px;">${'★'.repeat(Math.floor(p.rating))}</span>
          <span style="font-weight:700;">${p.rating}</span>
          <span style="color:var(--gray);font-size:13px;">(${p.reviews} reseñas)</span>
          <span style="margin-left:auto;font-size:13px;color:${p.stock > 5 ? 'var(--success)' : 'var(--warning)'}; font-weight:700;">
            ${p.stock > 5 ? '✓ En stock' : `⚡ Solo ${p.stock} disponibles`}
          </span>
        </div>
        <button class="btn-add-cart" id="detailAddBtn" onclick="addToCart(${p.id});updateDetailBtn(${p.id})" style="margin-bottom:12px;">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
          ${cart.find(c => c.id === p.id) ? '✓ En el carrito' : 'Agregar al carrito'}
        </button>
      </div>
    </div>
    <h4 style="font-family:var(--font-h);font-size:20px;letter-spacing:1px;margin:24px 0 12px;">ESPECIFICACIONES</h4>
    <table class="specs-table"><tbody>${specsRows}</tbody></table>`;

  openModal('detailModal');
}

function updateDetailBtn(id) {
  const btn = document.getElementById('detailAddBtn');
  if (btn) {
    btn.classList.add('added');
    btn.innerHTML = `<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> ✓ En el carrito`;
  }
}

/* ── CART ───────────────────────────────────────── */
function addToCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  const existing = cart.find(c => c.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id: p.id, name: p.name, brand: p.brand, price: p.price, image: p.image, imageFallback: p.imageFallback, qty: 1 });
  }
  saveCart();
  renderCart();
  showToast(`"${p.name.substring(0,40)}..." añadido al carrito`, 'success');

  const btn = document.getElementById(`addBtn${id}`);
  if (btn) {
    btn.classList.add('added');
    btn.innerHTML = `<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> ✓ En el carrito`;
  }
}

function removeFromCart(id) {
  cart = cart.filter(c => c.id !== id);
  saveCart();
  renderCart();
  // Reset card button
  const btn = document.getElementById(`addBtn${id}`);
  if (btn) {
    btn.classList.remove('added');
    btn.innerHTML = `<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg> Agregar al carrito`;
  }
}

function changeQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else { saveCart(); renderCart(); }
}

function clearCart() {
  cart = [];
  saveCart();
  renderCart();
  // Reset all buttons
  document.querySelectorAll('.btn-add-cart.added').forEach(btn => {
    btn.classList.remove('added');
    const idMatch = btn.id.match(/addBtn(\d+)/);
    if (idMatch) {
      btn.innerHTML = `<svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg> Agregar al carrito`;
    }
  });
}

function saveCart() {
  localStorage.setItem('jet_cart', JSON.stringify(cart));
}

function renderCart() {
  const container  = document.getElementById('cartItems');
  const footer     = document.getElementById('cartFooter');
  const badge      = document.getElementById('cartBadge');
  const totalItems = cart.reduce((s, c) => s + c.qty, 0);

  // Badge
  if (totalItems > 0) {
    badge.style.display = 'grid';
    badge.textContent   = totalItems;
  } else {
    badge.style.display = 'none';
  }

  if (!cart.length) {
    container.innerHTML = `
      <div class="cart-empty">
        <svg width="80" height="80" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
        <p>Tu carrito está vacío</p>
        <span style="font-size:13px;">Agrega productos para comenzar</span>
      </div>`;
    footer.style.display = 'none';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img class="cart-item-img" src="${item.image}" alt="${item.name}"
           onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2272%22 height=%2272%22><rect width=%2272%22 height=%2272%22 fill=%22%23f4f4f6%22/></svg>'">
      <div>
        <div class="cart-item-brand">${item.brand}</div>
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">L. ${fmt(item.price * item.qty)}</div>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart(${item.id})">✕</button>
    </div>`).join('');

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const tax      = subtotal * 0.15;
  const total    = subtotal + tax;

  document.getElementById('cartSubtotal').textContent = `L. ${fmt(subtotal)}`;
  document.getElementById('cartTax').textContent      = `L. ${fmt(tax)}`;
  document.getElementById('cartTotal').textContent    = `L. ${fmt(total)}`;
  footer.style.display = 'block';
}

function toggleCart() {
  document.getElementById('cartSidebar').classList.toggle('open');
  document.getElementById('cartOverlay').classList.toggle('open');
}

/* ── WHATSAPP CHECKOUT ──────────────────────────── */
async function checkoutWhatsApp() {
  if (!cart.length) { showToast('Tu carrito está vacío', 'warning'); return; }

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const tax      = subtotal * 0.15;
  const total    = subtotal + tax;

  // Save order to DB
  let invoiceNumber = null;
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ items: cart, subtotal, tax, total })
    });
    const data = await res.json();
    if (data.invoiceNumber) invoiceNumber = data.invoiceNumber;
  } catch { /* non-fatal */ }

  // Build WhatsApp message
  const lines = [
    `🛒 *PEDIDO JETSTEREO HONDURAS*`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    invoiceNumber ? `📄 Factura: *${invoiceNumber}*` : '',
    `👤 Cliente: ${user.email}`,
    `📅 Fecha: ${new Date().toLocaleString('es-HN')}`,
    ``,
    `*ARTÍCULOS SELECCIONADOS:*`
  ];

  cart.forEach((item, i) => {
    lines.push(`${i+1}. ${item.brand} — ${item.name}`);
    lines.push(`   Cantidad: ${item.qty} × L. ${fmt(item.price)} = L. ${fmt(item.price * item.qty)}`);
  });

  lines.push(``, `━━━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`💰 Subtotal: L. ${fmt(subtotal)}`);
  lines.push(`🏛️ ISV (15%): L. ${fmt(tax)}`);
  lines.push(`✅ *TOTAL: L. ${fmt(total)}*`);
  lines.push(``, `_Por favor confirmen disponibilidad y método de entrega. ¡Gracias!_`);

  const msg = lines.filter(l => l !== null && l !== undefined).join('\n');
  const phone = '50422330000'; // Jetstereo Honduras WA
  const url   = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;

  // Clear cart and redirect
  clearCart();
  showToast('Redirigiendo a WhatsApp...', 'success');
  setTimeout(() => window.open(url, '_blank'), 800);
  toggleCart();
}

/* ── ORDER HISTORY ──────────────────────────────── */
async function openHistory() {
  document.getElementById('userDropdown').classList.remove('open');
  openModal('historyModal');
  document.getElementById('historyBody').innerHTML = `<div class="spinner"></div><p class="loading-text">Cargando historial...</p>`;

  try {
    const res    = await fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } });
    const orders = await res.json();
    renderHistory(orders);
  } catch {
    document.getElementById('historyBody').innerHTML = `<p style="text-align:center;color:var(--gray);padding:40px;">Error al cargar el historial.</p>`;
  }
}

function renderHistory(orders) {
  const body = document.getElementById('historyBody');
  if (!orders.length) {
    body.innerHTML = `
      <div class="history-empty">
        <div style="font-size:60px;margin-bottom:16px;">📦</div>
        <p style="font-size:18px;font-weight:700;margin-bottom:8px;">Aún no tienes compras</p>
        <p style="color:var(--gray);font-size:14px;">Explora nuestro catálogo y realiza tu primera compra</p>
      </div>`;
    return;
  }

  body.innerHTML = orders.map(order => {
    const chips = order.items.map(item => `
      <div class="history-product-chip">
        <img src="${item.image}" alt="${item.name}"
             onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2236%22 height=%2236%22><rect width=%2236%22 height=%2236%22 fill=%22%23f4f4f6%22/></svg>'">
        <span>${item.brand} ${item.name.substring(0,25)}...</span>
        <strong>×${item.qty}</strong>
      </div>`).join('');

    return `
    <div class="history-item">
      <div class="history-item-header">
        <div>
          <div class="invoice-num">${order.invoice_number}</div>
          <div class="history-date">📅 ${new Date(order.created_at).toLocaleString('es-HN')}</div>
        </div>
        <span class="status-badge status-${order.status}">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
      </div>
      <div class="history-products">${chips}</div>
      <div class="history-footer">
        <div>
          <div style="font-size:12px;color:var(--gray);">${order.items.length} producto(s)</div>
          <div class="history-total">L. ${fmt(order.total)}</div>
        </div>
        <button class="btn-receipt" onclick="openReceipt(${JSON.stringify(order).replace(/"/g,'&quot;')})">
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          Ver Recibo
        </button>
      </div>
    </div>`;
  }).join('');
}

/* ── RECEIPT ────────────────────────────────────── */
function openReceipt(order) {
  if (typeof order === 'string') order = JSON.parse(order);

  const rows = order.items.map((item, i) => `
    <tr>
      <td>${i+1}</td>
      <td>${item.brand} — ${item.name}</td>
      <td style="text-align:center;">${item.qty}</td>
      <td style="text-align:right;">L. ${fmt(item.price)}</td>
      <td style="text-align:right;font-weight:700;">L. ${fmt(item.price * item.qty)}</td>
    </tr>`).join('');

  document.getElementById('receiptBody').innerHTML = `
    <div class="receipt-wrap" id="receiptPrintContent">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
        <div>
          <div class="receipt-header-logo">JET<span>STEREO</span></div>
          <div style="font-size:12px;color:var(--gray);">Honduras · Tecnología al Mejor Precio</div>
          <div style="font-size:12px;color:var(--gray);">Tel: (504) 2233-0000 · jetstereo.com</div>
        </div>
        <div style="text-align:right;">
          <div style="background:var(--red);color:white;font-family:var(--font-h);font-size:20px;letter-spacing:1px;padding:8px 20px;border-radius:var(--radius-sm);">FACTURA</div>
          <div style="font-size:13px;margin-top:8px;font-weight:700;font-family:monospace;">${order.invoice_number}</div>
        </div>
      </div>

      <hr class="receipt-divider">

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;font-size:13px;">
        <div>
          <div style="font-weight:700;text-transform:uppercase;font-size:11px;color:var(--gray);letter-spacing:.5px;margin-bottom:4px;">CLIENTE</div>
          <div style="font-weight:600;">${user.email}</div>
        </div>
        <div>
          <div style="font-weight:700;text-transform:uppercase;font-size:11px;color:var(--gray);letter-spacing:.5px;margin-bottom:4px;">FECHA</div>
          <div>${new Date(order.created_at).toLocaleString('es-HN')}</div>
        </div>
      </div>

      <hr class="receipt-divider">

      <table class="receipt-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Descripción</th>
            <th style="text-align:center;">Cant.</th>
            <th style="text-align:right;">Precio Unit.</th>
            <th style="text-align:right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <hr class="receipt-divider">

      <div style="max-width:300px;margin-left:auto;">
        <div class="receipt-totals-row"><span>Subtotal:</span><span>L. ${fmt(order.subtotal)}</span></div>
        <div class="receipt-totals-row"><span>ISV (15%):</span><span>L. ${fmt(order.tax)}</span></div>
        <div class="receipt-totals-row grand"><span>TOTAL:</span><span>L. ${fmt(order.total)}</span></div>
      </div>

      <hr class="receipt-divider" style="margin-top:24px;">

      <div style="text-align:center;font-size:12px;color:var(--gray);margin-top:12px;">
        <p>Gracias por su compra en <strong>JETSTEREO Honduras</strong></p>
        <p>Este documento es válido como recibo de compra · Conserve para garantía</p>
        <div style="margin-top:8px;font-size:10px;">CAI: JET-${order.invoice_number} · RTN: 05011999012345</div>
      </div>
    </div>

    <div style="display:flex;gap:12px;margin-top:16px;">
      <button class="btn-print" onclick="printReceipt()">
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Imprimir Recibo
      </button>
    </div>`;

  openModal('receiptModal');
}

function printReceipt() {
  const content = document.getElementById('receiptPrintContent').innerHTML;
  document.getElementById('printArea').innerHTML = content;
  document.getElementById('printArea').style.display = 'block';
  window.print();
  document.getElementById('printArea').style.display = 'none';
}

/* ── MODALS ─────────────────────────────────────── */
function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

// Close on backdrop click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) closeModal(this.id);
  });
});

// Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
    document.getElementById('cartSidebar').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
  }
});

/* ── TOAST ──────────────────────────────────────── */
function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  t.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastOut 0.3s ease forwards'; setTimeout(() => t.remove(), 300); }, 3500);
}

/* ── HELPERS ────────────────────────────────────── */
function fmt(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
