#!/bin/bash
# ═══════════════════════════════════════════════════
#  JETSTEREO SHOP — Script de inicio (Mac / Linux)
# ═══════════════════════════════════════════════════
echo ""
echo "  ╔══════════════════════════════════════╗"
echo "  ║      JETSTEREO SHOP v2.0 (PG)       ║"
echo "  ╚══════════════════════════════════════╝"
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
  echo "  ❌ Node.js no está instalado."
  echo "     Descárgalo desde: https://nodejs.org"
  exit 1
fi
echo "  ✅ Node.js $(node -v) detectado"

# Verificar .env
if [ ! -f ".env" ]; then
  echo ""
  echo "  ⚠️  No se encontró el archivo .env"
  echo "     Copia .env.example como .env y configura DATABASE_URL"
  echo ""
  cp .env.example .env
  echo "  📋 Se creó .env desde .env.example — edítalo antes de continuar"
  exit 1
fi

# Instalar dependencias si hacen falta
if [ ! -d "node_modules" ]; then
  echo "  📦 Instalando dependencias (primera vez)..."
  npm install
fi

echo ""
echo "  🚀 Servidor iniciado en: http://localhost:3000"
echo "  📋 Presiona Ctrl+C para detener"
echo ""
node server.js
