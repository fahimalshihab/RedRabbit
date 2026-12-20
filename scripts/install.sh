#!/usr/bin/env bash
set -euo pipefail
# RedRabbit installation helper. Installs dependencies and prepares local data dirs.
# This script does not modify existing VMs, networks, or Docker resources.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> RedRabbit install in $ROOT"

echo "==> Checking host preflight"
bash scripts/preflight.sh || true

mkdir -p data/images data/inbox data/exports

if [ ! -f .env ]; then
  cp .env.example .env
  echo "==> Created .env from .env.example (review REDRABBIT_PUBLIC_HOST and connectivity mode)"
else
  echo "==> Keeping existing .env"
fi

echo "==> Installing Python dependencies (system-wide; requires write access to Python env)"
if python3 -c "import fastapi, sqlalchemy, yaml, libvirt, jwt, bcrypt, psutil, docker, alembic, pydantic_settings, httpx" 2>/dev/null; then
  echo "    Core Python packages already present"
else
  pip install --break-system-packages -r backend/requirements.txt
fi

echo "==> Running database migrations"
(
  cd backend
  python3 -m alembic upgrade head
)

if [ "${REDRABBIT_SKIP_CTF_ASSETS:-0}" = "1" ]; then
  echo "==> Skipping CTF asset sync (REDRABBIT_SKIP_CTF_ASSETS=1)"
else
  echo "==> Installing asset sync dependencies and syncing CTF catalogs/write-ups"
  python3 -m pip install --break-system-packages -q -r backend/requirements-sync.txt || true
  if ! bash scripts/sync_ctf_assets.sh; then
    echo "WARNING: CTF asset sync did not complete. Re-run: make sync-assets" >&2
  fi
fi

echo "==> Installing frontend dependencies and building"
if command -v npm >/dev/null 2>&1; then
  (
    cd frontend
    npm install --include=dev --no-audit --no-fund
    npm run build
  )
else
  echo "    npm not found; frontend build skipped (install Node.js 20+ to build the UI)"
fi

echo
echo "Installation complete."
echo "Next steps:"
echo "  1. Download and import the target image:  make fetch-image && make import-image"
echo "  2. Optional privileged firewall rules: sudo ./scripts/setup_firewall.sh"
echo "  3. Start backend:            cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000"
echo "     (The built UI is served at http://<host>:8000; for dev: cd frontend && npm run dev)"
