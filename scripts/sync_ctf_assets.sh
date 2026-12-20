#!/usr/bin/env bash
set -uo pipefail
# Sync generated CTF catalog and write-up assets (kept out of git; see .gitignore).
# Usage:
#   ./scripts/sync_ctf_assets.sh                 # sync everything
#   ./scripts/sync_ctf_assets.sh cryptohack forensics
# Modules: cryptohack, ctf-archive, crypto-writeups, reverse-engineering, forensics, web-catalog
# Set GITHUB_TOKEN for higher GitHub API rate limits (RE/Forensics sync).

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PYTHON="${PYTHON:-python3}"

declare -A MODULES=(
  [cryptohack]="scripts/sync_cryptohack.py"
  [ctf-archive]="scripts/sync_ctf_archive.py"
  [crypto-writeups]="scripts/sync_crypto_writeups.py"
  [reverse-engineering]="scripts/sync_reverse_engineering.py"
  [forensics]="scripts/sync_forensics.py"
  [web-catalog]="scripts/sync_web_catalog.py"
)
DEFAULT_ORDER=(cryptohack ctf-archive crypto-writeups reverse-engineering forensics web-catalog)

if [ "$#" -gt 0 ]; then
  SELECTED=("$@")
else
  SELECTED=("${DEFAULT_ORDER[@]}")
fi

if ! "$PYTHON" - <<'PY' >/dev/null 2>&1
import bs4, markdown, bleach
PY
then
  echo "Missing asset sync dependencies. Install them with:" >&2
  echo "  $PYTHON -m pip install --break-system-packages -r backend/requirements-sync.txt" >&2
  exit 1
fi

FAILED=()
for module in "${SELECTED[@]}"; do
  script="${MODULES[$module]:-}"
  if [ -z "$script" ]; then
    echo "Unknown module: $module" >&2
    echo "Available: ${DEFAULT_ORDER[*]}" >&2
    FAILED+=("$module")
    continue
  fi
  echo
  echo "==> Syncing $module ($script)"
  if ! "$PYTHON" "$script"; then
    echo "WARNING: $module sync failed" >&2
    FAILED+=("$module")
  fi
done

echo
if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "Asset sync completed with failures: ${FAILED[*]}" >&2
  echo "Re-run the failed modules individually, e.g.: ./scripts/sync_ctf_assets.sh ${FAILED[0]}" >&2
  exit 1
fi
echo "All requested CTF assets synced."
