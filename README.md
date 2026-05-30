# 🚀 JETSTEREO SHOP v2.0 — PostgreSQL Edition

Tienda en línea completa para **Jetstereo Honduras**, lista para desplegar
gratis en **Render.com** con base de datos **PostgreSQL persistente**.

---

## ✅ Funcionalidades

| Módulo | Descripción |
|--------|-------------|
| 🔐 Auth | Registro con correo/celular/DNI/clave + login con JWT 24h |
| 🛍️ Catálogo | 20 productos con imágenes, specs, descuentos y filtros |
| 🛒 Carrito | Agregar/quitar, cantidades, subtotal + ISV 15% |
| 📱 WhatsApp | Checkout completo enviado por WhatsApp |
| 📋 Historial | Compras del usuario con imágenes y estado |
| 🧾 Recibos | Factura imprimible con número único JET-XXXX |
| 👑 Admin | Panel exclusivo con reportes, filtros y exportar CSV |
| 🗄️ DB | PostgreSQL persistente — datos nunca se pierden |

---

## 🔐 Credenciales

| Tipo | Email | Clave |
|------|-------|-------|
| Administrador | `saddam.shamir@gmail.com` | `Admin2024!` |
| Usuario | Crear desde el registro | Tu clave |

---

## ⚙️ Requisitos

- **Node.js** ≥ 18 → [nodejs.org](https://nodejs.org)
- **PostgreSQL** ≥ 14 (local) o cuenta en Render (nube gratis)

---

## 🖥️ Instalación Local

### 1 — Clonar / descomprimir el proyecto
```bash
cd jetstereo-pg
```

### 2 — Instalar dependencias
```bash
npm install
```

### 3 — Configurar variables de entorno
```bash
cp .env.example .env
```
Edita `.env` con tus datos de PostgreSQL local:
```
DATABASE_URL=postgresql://postgres:tu_clave@localhost:5432/jetstereo
JWT_SECRET=cualquier_cadena_secreta_larga
NODE_ENV=development
```

### 4 — Crear la base de datos local (si no existe)
```bash
# En tu terminal de PostgreSQL / psql:
CREATE DATABASE jetstereo;
```
El servidor crea las tablas y el admin automáticamente al iniciar.

### 5 — Iniciar el servidor
```bash
npm start
# → http://localhost:3000
```

---

## 🌐 Despliegue en Render.com (100% Gratis)

### PASO 1 — Subir a GitHub

```bash
git init
git add .
git commit -m "🚀 Jetstereo Shop - PostgreSQL Edition"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/jetstereo-shop.git
git push -u origin main
```

### PASO 2 — Crear la base de datos PostgreSQL en Render

1. Entra a [render.com](https://render.com) → inicia sesión con GitHub
2. Clic **"New +"** → **"PostgreSQL"**
3. Configura:
   - **Name:** `jetstereo-db`
   - **Database:** `jetstereo`
   - **User:** `jetstereo_user`
   - **Plan:** `Free`
4. Clic **"Create Database"**
5. Cuando esté lista, copia el valor de **"Internal Database URL"**
   (tiene este formato: `postgresql://jetstereo_user:xxxxx@dpg-xxxxx/jetstereo`)

### PASO 3 — Crear el Web Service

1. Clic **"New +"** → **"Web Service"**
2. Conecta tu repositorio **`jetstereo-shop`** de GitHub
3. Configura así:

| Campo | Valor |
|-------|-------|
| **Name** | `jetstereo-shop` |
| **Runtime** | `Node` |
| **Branch** | `main` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Plan** | `Free` |

4. En la sección **"Environment Variables"**, agrega:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | *(pega el Internal Database URL del paso 2)* |
| `JWT_SECRET` | `jetstereo_2024_clave_super_secreta` |
| `NODE_ENV` | `production` |

5. Clic **"Create Web Service"**

### PASO 4 — Esperar el despliegue

Render tardará 3-5 minutos. Cuando veas en los logs:
```
✅ Database ready
🚀 Jetstereo Shop → http://localhost:10000
```
¡Tu sitio está en línea! La URL será:
```
https://jetstereo-shop.onrender.com
```

---

## 🔄 Actualizar el sitio

Cada cambio que hagas en tu código se despliega automáticamente con:
```bash
git add .
git commit -m "descripción del cambio"
git push
```
Render detecta el push y redespliega en ~2 minutos.

---

## ⚠️ Notas sobre el Plan Gratuito de Render

| Servicio | Plan Free | Limitaciones |
|----------|-----------|--------------|
| Web Service | ✅ Gratis | Se "duerme" tras 15 min sin tráfico (el primer request tarda ~30s) |
| PostgreSQL | ✅ Gratis | Activo **90 días**, luego necesitas recrearlo (los datos se pierden) |

**Para uso en producción real**, considera el plan Starter de Render ($7/mes)
que mantiene el servidor siempre activo y PostgreSQL sin límite de tiempo.

---

## 📁 Estructura del Proyecto

```
jetstereo-pg/
├── server.js           ← Backend: Express + PostgreSQL
├── package.json
├── render.yaml         ← Blueprint de despliegue automático
├── .env.example        ← Plantilla de variables de entorno
├── .gitignore
├── start.sh            ← Inicio rápido Mac/Linux
├── start.bat           ← Inicio rápido Windows
├── README.md
└── public/
    ├── index.html      ← Login / Registro
    ├── store.html      ← Tienda principal
    ├── admin.html      ← Panel administrador
    ├── css/
    │   ├── style.css   ← Estilos completos responsive
    │   └── print.css   ← Estilos de impresión
    └── js/
        ├── auth.js     ← Lógica de autenticación
        ├── store.js    ← Catálogo, carrito, WhatsApp, recibos
        └── admin.js    ← Reportes, filtros, exportar CSV
```

---

*Jetstereo Honduras © 2024 — Tecnología al Mejor Precio*
