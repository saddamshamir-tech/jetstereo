/* ═══════════════════════════════════════════════
   JETSTEREO — AUTH.JS
   ═══════════════════════════════════════════════ */

function toggleForm(type) {
  document.getElementById('loginForm').style.display    = type === 'login'    ? 'block' : 'none';
  document.getElementById('registerForm').style.display = type === 'register' ? 'block' : 'none';
}

function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  t.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastOut 0.3s ease forwards'; setTimeout(() => t.remove(), 300); }, 3500);
}

function clearErrors() {
  document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  document.querySelectorAll('.form-group input').forEach(el => el.classList.remove('error'));
}

function setError(fieldId, errId, msg) {
  const f = document.getElementById(fieldId);
  const e = document.getElementById(errId);
  if (f) f.classList.add('error');
  if (e) e.textContent = msg;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ── LOGIN ─────────────────────────────────── */
document.getElementById('formLogin').addEventListener('submit', async function(e) {
  e.preventDefault();
  clearErrors();

  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  let valid = true;

  if (!email) {
    setError('loginEmail','loginEmailErr','El correo es requerido.');
    valid = false;
  } else if (!emailRegex.test(email)) {
    setError('loginEmail','loginEmailErr','Ingresa un correo electrónico válido.');
    valid = false;
  }
  if (!password) {
    setError('loginPassword','loginPassErr','La contraseña es requerida.');
    valid = false;
  }
  if (!valid) return;

  const btn = document.getElementById('btnLogin');
  btn.disabled = true;
  btn.textContent = 'Verificando...';

  try {
    const res  = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!res.ok) {
      document.getElementById('loginGlobalErr').textContent = data.error || 'Error al iniciar sesión.';
      btn.disabled = false;
      btn.innerHTML = `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> Iniciar Sesión`;
      return;
    }

    localStorage.setItem('jet_token', data.token);
    localStorage.setItem('jet_user',  JSON.stringify(data.user));
    showToast('¡Bienvenido! Redirigiendo...', 'success');

    setTimeout(() => {
      if (data.user.email === 'saddam.shamir@gmail.com') {
        window.location.href = '/admin.html';
      } else {
        window.location.href = '/store.html';
      }
    }, 900);
  } catch {
    document.getElementById('loginGlobalErr').textContent = 'Error de conexión. Intenta nuevamente.';
    btn.disabled = false;
    btn.innerHTML = `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> Iniciar Sesión`;
  }
});

/* ── REGISTER ──────────────────────────────── */
document.getElementById('formRegister').addEventListener('submit', async function(e) {
  e.preventDefault();
  clearErrors();

  const email  = document.getElementById('regEmail').value.trim();
  const phone  = document.getElementById('regPhone').value.trim();
  const dni    = document.getElementById('regDni').value.trim();
  const pass   = document.getElementById('regPassword').value;
  const pass2  = document.getElementById('regPassword2').value;
  let valid = true;

  if (!email) {
    setError('regEmail','regEmailErr','El correo es requerido.'); valid = false;
  } else if (!emailRegex.test(email)) {
    setError('regEmail','regEmailErr','Formato de correo inválido.'); valid = false;
  }
  if (!phone) {
    setError('regPhone','regPhoneErr','El celular es requerido.'); valid = false;
  }
  if (!dni) {
    setError('regDni','regDniErr','El DNI es requerido.'); valid = false;
  }
  if (!pass || pass.length < 6) {
    setError('regPassword','regPassErr','La clave debe tener mínimo 6 caracteres.'); valid = false;
  }
  if (pass !== pass2) {
    setError('regPassword2','regPass2Err','Las contraseñas no coinciden.'); valid = false;
  }
  if (!valid) return;

  const btn = document.getElementById('btnRegister');
  btn.disabled = true;
  btn.textContent = 'Creando cuenta...';

  try {
    const res  = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, phone, dni, password: pass })
    });
    const data = await res.json();

    if (!res.ok) {
      document.getElementById('regGlobalErr').textContent = data.error || 'Error al crear cuenta.';
      btn.disabled = false;
      btn.innerHTML = `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg> Crear Mi Cuenta`;
      return;
    }

    showToast('¡Cuenta creada exitosamente! Ahora inicia sesión.', 'success');
    document.getElementById('formRegister').reset();
    setTimeout(() => toggleForm('login'), 1200);
  } catch {
    document.getElementById('regGlobalErr').textContent = 'Error de conexión. Intenta nuevamente.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg> Crear Mi Cuenta`;
  }
});

/* Redirect if already logged in */
(function() {
  const token = localStorage.getItem('jet_token');
  const user  = JSON.parse(localStorage.getItem('jet_user') || 'null');
  if (token && user) {
    window.location.href = user.email === 'saddam.shamir@gmail.com' ? '/admin.html' : '/store.html';
  }
})();
