'use strict';

const express = require('express');
const path    = require('path');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { Pool } = require('pg');

const app  = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'jetstereo_hn_secret_key_2024';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── POSTGRESQL CONNECTION ────────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false
});

// Helper: run a query
const query = (text, params) => pool.query(text, params);

// ─── INIT DATABASE ────────────────────────────────────────────────────────────
async function initDB() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id         SERIAL PRIMARY KEY,
      email      TEXT UNIQUE NOT NULL,
      phone      TEXT NOT NULL,
      dni        TEXT NOT NULL,
      password   TEXT NOT NULL,
      role       TEXT NOT NULL DEFAULT 'user',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS orders (
      id             SERIAL PRIMARY KEY,
      user_id        INTEGER NOT NULL REFERENCES users(id),
      invoice_number TEXT UNIQUE NOT NULL,
      items          JSONB NOT NULL,
      subtotal       NUMERIC(12,2) NOT NULL,
      tax            NUMERIC(12,2) NOT NULL,
      total          NUMERIC(12,2) NOT NULL,
      status         TEXT NOT NULL DEFAULT 'confirmado',
      whatsapp_sent  BOOLEAN NOT NULL DEFAULT FALSE,
      created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Seed admin user
  const admin = await query('SELECT id FROM users WHERE email = $1', ['saddam.shamir@gmail.com']);
  if (admin.rows.length === 0) {
    const hashed = await bcrypt.hash('Admin2024!', 10);
    await query(
      'INSERT INTO users (email, phone, dni, password, role) VALUES ($1,$2,$3,$4,$5)',
      ['saddam.shamir@gmail.com', '9999-9999', '0000-0000-00000', hashed, 'admin']
    );
    console.log('✅ Admin user created: saddam.shamir@gmail.com / Admin2024!');
  }

  console.log('✅ Database ready');
}

// ─── PRODUCTS CATALOG ─────────────────────────────────────────────────────────
const PRODUCTS = [
  {
    id:1, name:'Samsung 65" Neo QLED 4K Smart TV QN65QN90C',
    brand:'Samsung', category:'Televisores',
    price:39999.00, originalPrice:44999.00, rating:4.8, reviews:124,
    image:'/images/prod_01.jpg',
    imageFallback:'tv',
    description:'Neo QLED 4K con Quantum Mini LED. Procesador Neo Quantum 4K, HDR 2000, 120Hz Motion Xcelerator Turbo+. La experiencia de cine en casa.',
    specs:{'Tamaño':'65"','Resolución':'4K UHD (3840×2160)','Tecnología':'Neo QLED Mini LED','Frecuencia':'120Hz','HDR':'Quantum HDR 2000','Sistema':'Tizen 7.0','Conectividad':'WiFi 5, Bluetooth 5.2','Entradas':'HDMI 2.1 ×4, USB ×3','Garantía':'1 año'},
    stock:12
  },
  {
    id:2, name:'LG 55" OLED C3 EVO 4K Smart TV',
    brand:'LG', category:'Televisores',
    price:54999.00, originalPrice:62999.00, rating:4.9, reviews:89,
    image:'/images/prod_02.avif',
    imageFallback:'tv',
    description:'OLED EVO con procesador α9 Gen6 AI, Dolby Vision IQ, Dolby Atmos, NVIDIA G-SYNC. El negro perfecto, contraste infinito.',
    specs:{'Tamaño':'55"','Resolución':'4K Ultra HD OLED','Procesador':'α9 Gen6 AI','HDR':'Dolby Vision IQ, HDR10','Sistema':'webOS 23','Gaming':'NVIDIA G-SYNC, AMD FreeSync','Garantía':'1 año'},
    stock:8
  },
  {
    id:3, name:'Samsung Galaxy S24 Ultra 256GB Titanio',
    brand:'Samsung', category:'Celulares',
    price:22999.00, originalPrice:25999.00, rating:4.9, reviews:256,
    image:'/images/prod_03.jpg',
    imageFallback:'phone',
    description:'S Pen integrado, cámara de 200MP, chip Snapdragon 8 Gen 3, pantalla Dynamic AMOLED 2X 6.8".',
    specs:{'Pantalla':'6.8" AMOLED 2X 120Hz','Procesador':'Snapdragon 8 Gen 3','RAM':'12GB','Almacenamiento':'256GB','Cámara':'200MP+12MP+10MP+50MP','Frontal':'12MP','Batería':'5000mAh','S Pen':'Incluido','Garantía':'1 año'},
    stock:25
  },
  {
    id:4, name:'iPhone 15 Pro 256GB Titanio Natural',
    brand:'Apple', category:'Celulares',
    price:24999.00, originalPrice:27999.00, rating:4.8, reviews:312,
    image:'/images/prod_04.webp',
    imageFallback:'phone',
    description:'Diseño de titanio, chip A17 Pro, sistema de cámara Pro 48MP, Dynamic Island y carga USB-C.',
    specs:{'Pantalla':'6.1" Super Retina XDR ProMotion','Chip':'A17 Pro','Almacenamiento':'256GB','Cámara':'48MP+12MP+12MP 3×Tele','Frontal':'12MP TrueDepth','Batería':'Hasta 23h','Conector':'USB-C (USB 3)','Sistema':'iOS 17','Garantía':'1 año'},
    stock:20
  },
  {
    id:5, name:'Sony PlayStation 5 Slim + 2 Controles DualSense',
    brand:'Sony', category:'Gaming',
    price:14999.00, originalPrice:16999.00, rating:4.9, reviews:445,
    image:'/images/prod_05.webp',
    imageFallback:'gaming',
    description:'SSD ultrarrápido, ray tracing, 4K gaming hasta 120fps. Incluye 2 controles DualSense con haptic feedback.',
    specs:{'CPU':'AMD Zen 2 (8 núcleos)','GPU':'AMD RDNA 2 (10.3 TFLOPS)','RAM':'16GB GDDR6','SSD':'1TB','Resolución':'Hasta 8K','FPS':'Hasta 120fps','Óptico':'Ultra HD Blu-ray','Controles':'2× DualSense','Garantía':'1 año'},
    stock:18
  },
  {
    id:6, name:'Apple MacBook Air 13" M2 512GB Medianoche',
    brand:'Apple', category:'Laptops',
    price:31999.00, originalPrice:35999.00, rating:4.9, reviews:178,
    image:'/images/prod_06.jpg',
    imageFallback:'laptop',
    description:'Chip M2, batería de 18 horas, pantalla Liquid Retina 13.6". Ultradelgado, sin ventilador, silencioso.',
    specs:{'Chip':'Apple M2 (8C CPU, 10C GPU)','RAM':'8GB','SSD':'512GB','Pantalla':'13.6" Liquid Retina 2560×1664','Batería':'18 horas','Puertos':'MagSafe 3, 2× Thunderbolt 4','Cámara':'1080p FaceTime HD','Sistema':'macOS','Garantía':'1 año'},
    stock:10
  },
  {
    id:7, name:'Samsung Galaxy Tab S9 FE 6GB/128GB + S Pen',
    brand:'Samsung', category:'Tablets',
    price:10999.00, originalPrice:12999.00, rating:4.7, reviews:94,
    image:'/images/prod_07.webp',
    imageFallback:'tablet',
    description:'Pantalla TFT 10.9" 90Hz, S Pen incluido, Exynos 1380, batería 8000mAh, IP68.',
    specs:{'Pantalla':'10.9" TFT 90Hz','Procesador':'Exynos 1380','RAM':'6GB','Almacenamiento':'128GB','Cámara':'8MP + 10MP frontal','Batería':'8000mAh','S Pen':'Incluido','Resistencia':'IP68','Garantía':'1 año'},
    stock:15
  },
  {
    id:8, name:'Sony WH-1000XM5 Audífonos Noise Cancelling',
    brand:'Sony', category:'Audio',
    price:8499.00, originalPrice:9999.00, rating:4.9, reviews:267,
    image:'/images/prod_08.jpg',
    imageFallback:'headphones',
    description:'ANC líder de la industria, 30 horas de batería, altavoces de carbono 30mm, LDAC Hi-Res Audio.',
    specs:{'Tipo':'Over-ear inalámbrico','ANC':'Líder de la industria','Batería':'30 horas','Carga Rápida':'3 min → 3h','Bluetooth':'5.2, Multipoint 2 dispositivos','Altavoces':'30mm carbono','Resistencia':'IPX4','Garantía':'1 año'},
    stock:30
  },
  {
    id:9, name:'LG Refrigeradora French Door 22 cu.ft InstaView',
    brand:'LG', category:'Electrodomésticos',
    price:32999.00, originalPrice:37999.00, rating:4.7, reviews:56,
    image:'/images/prod_09.jpg',
    imageFallback:'fridge',
    description:'InstaView Door-in-Door, Craft Ice (hielo esférico), Door Cooling+, SmartDiagnosis. Capacidad 22 cu.ft.',
    specs:{'Capacidad':'22 cu.ft','Tipo':'French Door','InstaView':'Door-in-Door touch ×2','Craft Ice':'Hielo esférico auto','Dispensador':'Agua y hielo','SmartDiagnosis':'Vía smartphone','Eficiencia':'Energy Star','Garantía':'2 años'},
    stock:6
  },
  {
    id:10, name:'Samsung Lavadora Frontal 5.0 cu.ft AI Wash',
    brand:'Samsung', category:'Electrodomésticos',
    price:16999.00, originalPrice:19999.00, rating:4.6, reviews:42,
    image:'/images/prod_10.jpg',
    imageFallback:'washer',
    description:'AI Wash detecta el ciclo óptimo, Super Speed 28 min, EcoBubble, Auto Dispense. Control con SmartThings.',
    specs:{'Capacidad':'5.0 cu.ft','Tipo':'Frontal','AI Wash':'Detección automática','Super Speed':'28 minutos','EcoBubble':'Limpieza profunda en frío','Centrifugado':'1400 RPM','SmartThings':'Control remoto','Garantía':'2 años'},
    stock:9
  },
  {
    id:11, name:'Hisense A/C Inverter Split 18,000 BTU WiFi',
    brand:'Hisense', category:'Climatización',
    price:11499.00, originalPrice:13999.00, rating:4.5, reviews:88,
    image:'/images/prod_11.png',
    imageFallback:'ac',
    description:'Inverter DC Split 18,000 BTU. WiFi integrado, modo Sleep, filtros multi-etapa anti-alérgeno. SEER 18.',
    specs:{'Capacidad':'18,000 BTU','Tecnología':'Inverter DC','SEER':'18 (Alta eficiencia)','WiFi':'App Hi-Smart','Filtros':'Multi-etapa anti-alérgeno','Modos':'Frío, Calor, Auto, Ventilador','Voltaje':'220V','Garantía':'2 años compresor'},
    stock:11
  },
  {
    id:12, name:'Instant Pot Duo 7-en-1 Olla Multifunción 6 Qt',
    brand:'Instant Pot', category:'Cocina',
    price:2199.00, originalPrice:2799.00, rating:4.8, reviews:534,
    image:'/images/prod_12.jpg',
    imageFallback:'pot',
    description:'7 funciones: olla a presión, lenta, arrocera, vaporera, salteadora, yogurtera y calentador. 13 programas.',
    specs:{'Funciones':'7 en 1','Capacidad':'6 qt (5.7 L)','Programas':'13 inteligentes','Cocción':'70% más rápido','Material':'Acero inox 18/8','Seguridad':'11 mecanismos','Voltaje':'120V','Garantía':'1 año'},
    stock:40
  },
  {
    id:13, name:'Ninja Air Fryer MAX XL 5.5L AF161',
    brand:'Ninja', category:'Cocina',
    price:2799.00, originalPrice:3299.00, rating:4.7, reviews:389,
    image:'/images/prod_13.jpg',
    imageFallback:'airfryer',
    description:'Max Crisp Technology 450°F. 6 funciones: Air Fry, Roast, Broil, Bake, Reheat, Dehydrate. Canasta cerámica 5.5L.',
    specs:{'Capacidad':'5.5 L','Temperatura Max':'230°C / 450°F','Funciones':'6 modos de cocción','Pantalla':'Digital con timer','Canasta':'Cerámica antiadherente','Potencia':'1750W','Voltaje':'120V','Garantía':'1 año'},
    stock:35
  },
  {
    id:14, name:'Apple Watch Series 9 45mm GPS Aluminio',
    brand:'Apple', category:'Wearables',
    price:9499.00, originalPrice:11499.00, rating:4.8, reviews:198,
    image:'/images/prod_14.jpeg',
    imageFallback:'watch',
    description:'Chip S9 SiP, pantalla Always-On más brillante, Double Tap, ECG, SpO2, temperatura. Carbon neutral.',
    specs:{'Caja':'45mm Aluminio','Chip':'S9 SiP doble núcleo','Pantalla':'LTPO OLED Always-On','GPS':'Doble frecuencia','Salud':'ECG, SpO2, Temperatura','Resistencia':'50m WR','Batería':'18 horas','Compatibilidad':'iPhone con iOS 17+','Garantía':'1 año'},
    stock:22
  },
  {
    id:15, name:'JBL Charge 5 Bocina Bluetooth 40W IPX67',
    brand:'JBL', category:'Audio',
    price:3299.00, originalPrice:3999.00, rating:4.8, reviews:456,
    image:'/images/prod_15.jpg',
    imageFallback:'speaker',
    description:'Sonido JBL Pro 40W, 20h batería, powerbank integrado, IP67, PartyBoost.',
    specs:{'Potencia':'40W RMS','Batería':'20 horas','Carga':'USB-C','Powerbank':'Carga dispositivos externos','Bluetooth':'5.1','Resistencia':'IP67 agua y polvo','PartyBoost':'Conecta múltiples bocinas','Garantía':'1 año'},
    stock:28
  },
  {
    id:16, name:'Canon EOS Rebel SL3 DSLR + Lente 18-55mm',
    brand:'Canon', category:'Fotografía',
    price:12999.00, originalPrice:14999.00, rating:4.7, reviews:134,
    image:'/images/prod_16.jpeg',
    imageFallback:'camera',
    description:'La DSLR más pequeña del mundo. 24.1MP APS-C, 4K video, Dual Pixel AF, pantalla táctil abatible.',
    specs:{'Sensor':'24.1MP APS-C CMOS','Procesador':'DIGIC 8','Video':'4K + Full HD 60fps','Enfoque':'Dual Pixel CMOS AF','Pantalla':'3" Touch Vari-Angle','Lente':'EF-S 18-55mm f/4-5.6','Conectividad':'WiFi, Bluetooth','Garantía':'1 año'},
    stock:7
  },
  {
    id:17, name:'HP Laptop 15" Core i5 12va Gen 8GB/512GB',
    brand:'HP', category:'Laptops',
    price:11499.00, originalPrice:13499.00, rating:4.5, reviews:203,
    image:'/images/prod_17.webp',
    imageFallback:'laptop',
    description:'Intel Core i5-1235U 12va Gen, 8GB DDR4, 512GB SSD NVMe, pantalla FHD IPS 15.6", Windows 11.',
    specs:{'Procesador':'Intel Core i5-1235U (12va Gen)','RAM':'8GB DDR4','SSD':'512GB NVMe','Pantalla':'15.6" FHD IPS Anti-Glare','Gráficos':'Intel Iris Xe','Batería':'Hasta 8.5 horas','Sistema':'Windows 11 Home','Garantía':'1 año'},
    stock:16
  },
  {
    id:18, name:'Dell Monitor 27" 4K UHD IPS S2722QC USB-C',
    brand:'Dell', category:'Monitores',
    price:7999.00, originalPrice:9499.00, rating:4.7, reviews:112,
    image:'/images/prod_18.jpg',
    imageFallback:'monitor',
    description:'27" 4K IPS, USB-C 90W Power Delivery, 2× HDMI 2.0, DisplayPort. Carga tu laptop y muestra 4K@60Hz.',
    specs:{'Tamaño':'27"','Resolución':'4K UHD (3840×2160)','Panel':'IPS','Respuesta':'4ms','Frecuencia':'60Hz','USB-C':'90W Power Delivery','Entradas':'USB-C, 2× HDMI 2.0, DisplayPort','Garantía':'3 años'},
    stock:14
  },
  {
    id:19, name:'Xbox Series X 1TB + 1 Mes Game Pass Ultimate',
    brand:'Microsoft', category:'Gaming',
    price:11499.00, originalPrice:12999.00, rating:4.8, reviews:387,
    image:'/images/prod_19.jpg',
    imageFallback:'gaming',
    description:'Xbox más potente: 12 TFLOPS, SSD 1TB, 4K@120fps, Quick Resume, ray tracing. Game Pass 1 mes incluido.',
    specs:{'CPU':'AMD Zen 2 (8C, 3.8GHz)','GPU':'12 TFLOPS RDNA 2','RAM':'16GB GDDR6','SSD':'1TB NVMe personalizado','Resolución':'Hasta 8K','FPS':'Hasta 120fps','Quick Resume':'Múltiples juegos','Game Pass':'1 mes Ultimate','Garantía':'1 año'},
    stock:13
  },
  {
    id:20, name:'DJI Mini 3 Combo Drone 4K/60fps HDR',
    brand:'DJI', category:'Drones',
    price:17999.00, originalPrice:20999.00, rating:4.8, reviews:67,
    image:'/images/prod_20.jpg',
    imageFallback:'drone',
    description:'Sensor 1/1.3", 4K/60fps HDR, 48MP fotos, 51 min de vuelo, pantalla vertical. Combo con 2 baterías Plus.',
    specs:{'Peso':'249g','Sensor':'1/1.3" CMOS','Video':'4K/60fps HDR + D-Log M','Foto':'48MP','Vuelo':'51 min (batería Plus)','Alcance':'10km','Pantalla':'Giratoria 90° vertical','Incluye':'RC-N1, 2× baterías Plus, bolso','Garantía':'1 año'},
    stock:5
  }
];

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.email !== 'saddam.shamir@gmail.com')
    return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
  next();
}

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  const { email, phone, dni, password } = req.body;

  if (!email || !phone || !dni || !password)
    return res.status(400).json({ error: 'Todos los campos son requeridos.' });

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email))
    return res.status(400).json({ error: 'Formato de correo inválido.' });

  if (password.length < 6)
    return res.status(400).json({ error: 'La clave debe tener al menos 6 caracteres.' });

  try {
    const hashed = await bcrypt.hash(password, 10);
    await query(
      'INSERT INTO users (email, phone, dni, password) VALUES ($1,$2,$3,$4)',
      [email.trim().toLowerCase(), phone.trim(), dni.trim(), hashed]
    );
    res.json({ success: true, message: '¡Cuenta creada exitosamente!' });
  } catch (e) {
    if (e.code === '23505') // unique violation
      return res.status(400).json({ error: 'Este correo ya está registrado.' });
    console.error(e);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Correo y clave son requeridos.' });

  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    const user   = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ error: 'Correo o clave incorrectos.' });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
app.get('/api/products', (_req, res) => res.json(PRODUCTS));

app.get('/api/products/:id', (req, res) => {
  const p = PRODUCTS.find(x => x.id === +req.params.id);
  if (!p) return res.status(404).json({ error: 'Producto no encontrado.' });
  res.json(p);
});

// ─── ORDERS ───────────────────────────────────────────────────────────────────
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener pedidos.' });
  }
});

app.post('/api/orders', authMiddleware, async (req, res) => {
  const { items, subtotal, tax, total } = req.body;
  if (!items || !Array.isArray(items) || !items.length)
    return res.status(400).json({ error: 'El carrito está vacío.' });

  const rand          = Math.random().toString(36).slice(2, 6).toUpperCase();
  const invoiceNumber = `JET-${Date.now()}-${rand}`;

  try {
    await query(
      'INSERT INTO orders (user_id, invoice_number, items, subtotal, tax, total) VALUES ($1,$2,$3,$4,$5,$6)',
      [req.user.id, invoiceNumber, JSON.stringify(items), subtotal, tax, total]
    );
    res.json({ success: true, invoiceNumber });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al guardar el pedido.' });
  }
});

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────────
app.get('/api/admin/orders', authMiddleware, adminOnly, async (req, res) => {
  const { user, from, to, status } = req.query;

  let sql    = `SELECT o.*, u.email AS user_email, u.phone AS user_phone, u.dni AS user_dni
                FROM orders o JOIN users u ON o.user_id = u.id WHERE 1=1`;
  const vals = [];
  let   idx  = 1;

  if (user)   { sql += ` AND u.email ILIKE $${idx++}`;                 vals.push(`%${user}%`); }
  if (from)   { sql += ` AND o.created_at::date >= $${idx++}`;         vals.push(from); }
  if (to)     { sql += ` AND o.created_at::date <= $${idx++}`;         vals.push(to); }
  if (status) { sql += ` AND o.status = $${idx++}`;                    vals.push(status); }
  sql += ' ORDER BY o.created_at DESC';

  try {
    const result = await query(sql, vals);
    res.json(result.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener pedidos.' });
  }
});

app.get('/api/admin/users', authMiddleware, adminOnly, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, email, phone, dni, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener usuarios.' });
  }
});

app.get('/api/admin/stats', authMiddleware, adminOnly, async (req, res) => {
  try {
    const [ord, rev, usr, tod] = await Promise.all([
      query('SELECT COUNT(*)::int AS c FROM orders'),
      query('SELECT COALESCE(SUM(total),0)::numeric AS s FROM orders'),
      query("SELECT COUNT(*)::int AS c FROM users WHERE role='user'"),
      query("SELECT COUNT(*)::int AS c FROM orders WHERE created_at::date = CURRENT_DATE")
    ]);
    res.json({
      totalOrders:  ord.rows[0].c,
      totalRevenue: rev.rows[0].s,
      totalUsers:   usr.rows[0].c,
      todayOrders:  tod.rows[0].c
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener estadísticas.' });
  }
});

// ─── SPA FALLBACK ─────────────────────────────────────────────────────────────
app.get('*', (_req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
);

// ─── START ────────────────────────────────────────────────────────────────────
initDB()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`\n🚀 Jetstereo Shop → http://localhost:${PORT}\n`)
    );
  })
  .catch(err => {
    console.error('❌ Error al conectar con PostgreSQL:', err.message);
    process.exit(1);
  });
