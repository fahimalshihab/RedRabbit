#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

PORT="${REDRABBIT_PORT:-8000}"
DATA_DIR="${REDRABBIT_DATA_DIR:-$ROOT/data}"
PID_FILE="$DATA_DIR/redrabbit.pid"
LOG_FILE="$DATA_DIR/redrabbit.log"
PYTHON="${PYTHON:-python3}"
MODE="${1:-start}"
OPEN_BROWSER=0
for arg in "$@"; do
  case "$arg" in
    --open) OPEN_BROWSER=1 ;;
    --foreground) MODE="foreground" ;;
    --stop) MODE="stop" ;;
    --restart) MODE="restart" ;;
    --status) MODE="status" ;;
  esac
done

mkdir -p "$DATA_DIR"

health() {
  "$PYTHON" - "$PORT" <<'PY' >/dev/null 2>&1
import sys, urllib.request
port = sys.argv[1]
with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/v1/health", timeout=2) as r:
    sys.exit(0 if r.status == 200 else 1)
PY
}

host_ip() {
  ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}' || true
}

print_urls() {
  local hip
  hip="$(host_ip)"
  echo "  Local:  http://localhost:$PORT"
  if [ -n "$hip" ]; then
    echo "  LAN:    http://$hip:$PORT"
  fi
  echo "  Docs:   http://localhost:$PORT/docs"
  echo "  Log:    $LOG_FILE"
}

wait_ready() {
  local tries=0
  while [ "$tries" -lt 80 ]; do
    if health; then return 0; fi
    tries=$((tries + 1))
    sleep 0.5
  done
  return 1
}

stop_tree() {
  local pid="$1"
  [ -z "$pid" ] && return 0
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do
    stop_tree "$child"
  done
  kill "$pid" 2>/dev/null || true
}

stop_server() {
  local stopped=0
  local tracked=()
  if [ -f "$PID_FILE" ]; then
    local pid
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      tracked+=("$pid")
      stop_tree "$pid"
      stopped=1
    fi
    rm -f "$PID_FILE"
  fi
  # Fallback: find the exact uvicorn process bound to this port
  while read -r pid; do
    [ -z "$pid" ] && continue
    if kill -0 "$pid" 2>/dev/null; then
      tracked+=("$pid")
      stop_tree "$pid"
      stopped=1
    fi
  done < <(pgrep -f "uvicorn app.main:app.*--port $PORT" 2>/dev/null || true)
  if [ "$stopped" -eq 1 ]; then
    # Wait for uvicorn to finish the lifespan shutdown cleanup (VMs, networks, forwards).
    for _ in $(seq 1 60); do
      local alive=0
      for pid in "${tracked[@]}"; do
        if kill -0 "$pid" 2>/dev/null; then
          alive=1
          break
        fi
      done
      [ "$alive" -eq 0 ] && break
      sleep 0.25
    done
    echo "RedRabbit stopped."
  else
    echo "RedRabbit is not running."
  fi
}

status_server() {
  if health; then
    echo "RedRabbit is running."
    print_urls
  else
    echo "RedRabbit is not running."
    exit 1
  fi
}

prepare_environment() {
  if [ ! -f "$ROOT/.env" ] && [ -f "$ROOT/.env.example" ]; then
    cp "$ROOT/.env.example" "$ROOT/.env"
    echo "Created .env from .env.example"
  fi
  if ! "$PYTHON" - <<'PY' >/dev/null 2>&1
import fastapi, uvicorn, sqlalchemy, yaml, jwt, bcrypt, cryptography, psutil, docker, alembic, pydantic_settings, httpx
PY
  then
    echo "Missing Python dependencies. Installing backend requirements..."
    "$PYTHON" -m pip install --break-system-packages -q -r "$ROOT/backend/requirements.txt"
  fi
  if [ ! -f "$ROOT/frontend/public/ctf/cryptohack.json" ] || [ ! -f "$ROOT/frontend/public/ctf/forensics.json" ]; then
    echo "Note: generated CTF assets are missing. Run: make sync-assets (then: make build)"
  fi
  if [ ! -f "$ROOT/frontend/dist/index.html" ]; then
    echo "Frontend build missing. Building UI..."
    (cd "$ROOT/frontend" && npm install --include=dev --no-audit --no-fund >/dev/null && npm run build >/dev/null)
  fi
  echo "Running database migrations..."
  (cd "$ROOT/backend" && "$PYTHON" -m alembic upgrade head >/dev/null)
}

# Build the command string used to run uvicorn
uvicorn_inner() {
  echo "cd '$ROOT/backend' && PYTHONPATH=. exec '$PYTHON' -m uvicorn app.main:app --host 0.0.0.0 --port $PORT"
}

run_server_bg() {
  local inner
  inner="$(uvicorn_inner)"
  if id -nG | tr ' ' '\n' | grep -qx docker; then
    nohup bash -c "$inner" >> "$LOG_FILE" 2>&1 &
  elif getent group docker >/dev/null 2>&1 && command -v sg >/dev/null 2>&1 && sg docker -c "true" >/dev/null 2>&1; then
    nohup sg docker -c "$inner" >> "$LOG_FILE" 2>&1 &
  else
    nohup bash -c "$inner" >> "$LOG_FILE" 2>&1 &
  fi
  echo $! > "$PID_FILE"
}

run_server_fg() {
  local inner
  inner="$(uvicorn_inner)"
  echo "Starting RedRabbit in foreground (Ctrl+C to stop)..."
  print_urls
  if id -nG | tr ' ' '\n' | grep -qx docker; then
    exec bash -c "$inner"
  elif getent group docker >/dev/null 2>&1 && command -v sg >/dev/null 2>&1 && sg docker -c "true" >/dev/null 2>&1; then
    exec sg docker -c "$inner"
  else
    exec bash -c "$inner"
  fi
}

start_server() {
  if health; then
    echo "RedRabbit is already running."
    print_urls
    return 0
  fi
  prepare_environment
  : > "$LOG_FILE"
  echo "Starting RedRabbit..."
  run_server_bg
  if wait_ready; then
    echo "RedRabbit is running."
    print_urls
    if [ "$OPEN_BROWSER" -eq 1 ] && command -v xdg-open >/dev/null 2>&1; then
      xdg-open "http://localhost:$PORT" >/dev/null 2>&1 &
    fi
  else
    echo "RedRabbit failed to become healthy. Last log lines:" >&2
    tail -30 "$LOG_FILE" >&2 || true
    stop_server >/dev/null 2>&1 || true
    exit 1
  fi
}

case "$MODE" in
  start)
    start_server
    ;;
  foreground)
    if health; then
      echo "RedRabbit is already running; stop it first with: $0 --stop"
      print_urls
      exit 1
    fi
    prepare_environment
    run_server_fg
    ;;
  stop)
    stop_server
    ;;
  restart)
    stop_server
    start_server
    ;;
  status)
    status_server
    ;;
  *)
    echo "Usage: $0 [start|--stop|--restart|--status|--foreground|--open]" >&2
    exit 2
    ;;
esac
