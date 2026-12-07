#!/usr/bin/env bash
# Despliegue en una instancia EC2 con Amazon Linux 2023 (igual que en el Workshop 12).
# Uso: conectarse por SSH, clonar el repositorio y ejecutar: bash deploy/ec2-setup.sh
# Antes de ejecutarlo, crear backend/.env con los valores reales (ver backend/.env.example).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)

# 1. Node.js 24, git y nginx
if ! command -v node >/dev/null; then
  curl -fsSL https://rpm.nodesource.com/setup_24.x | sudo bash -
  sudo dnf install -y nodejs
fi
sudo dnf install -y nginx git
sudo npm install -g pm2

# 2. Backend con pm2 (se reinicia solo si la instancia se reinicia)
cd "$ROOT/backend"
test -f .env || { echo "Falta backend/.env"; exit 1; }
npm ci --omit=dev
NODE_ENV=production npm run seed
pm2 start src/server.js --name eventhub-api --update-env
pm2 save
sudo env PATH=$PATH pm2 startup systemd -u "$USER" --hp "$HOME"

# 3. Frontend estatico; la API se consume en el mismo dominio (/api)
cd "$ROOT/frontend"
npm ci
NUXT_PUBLIC_API_BASE="${NUXT_PUBLIC_API_BASE:-/api}" npx nuxt generate
sudo mkdir -p /var/www/eventhub
sudo rm -rf /var/www/eventhub/*
sudo cp -r .output/public/* /var/www/eventhub/

# 4. nginx
sudo cp "$ROOT/deploy/nginx.conf" /etc/nginx/conf.d/eventhub.conf
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

echo "Listo: http://$(curl -s http://checkip.amazonaws.com)"
