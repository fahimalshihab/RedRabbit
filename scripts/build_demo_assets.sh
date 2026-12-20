#!/usr/bin/env bash
set -euo pipefail
# Build the small static snapshot used by the Vercel/demo UI build.
# Requires the full assets to exist locally (run `make sync-assets` first).
# Output: frontend/demo-assets/ (committed; contains catalogs, icons, core lesson
# HTML, and a sanitized demo API snapshot, but no challenge attachment archives).

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PYTHON="${PYTHON:-python3}"
SRC_CTF="$ROOT/frontend/public/ctf"
SRC_WEB="$ROOT/frontend/public/writeups/portswigger"
DST="$ROOT/frontend/demo-assets"

if [ ! -f "$SRC_CTF/cryptohack.json" ] || [ ! -f "$SRC_WEB/catalog.json" ]; then
  echo "Full assets are missing. Run './scripts/sync_ctf_assets.sh' first." >&2
  exit 1
fi

rm -rf "$DST/ctf" "$DST/writeups"
mkdir -p "$DST/ctf/cryptohack/categories" "$DST/writeups/portswigger/core"

cp "$SRC_CTF"/*.json "$DST/ctf/"
cp "$SRC_CTF/cryptohack/cryptohack-logo.png" "$DST/ctf/cryptohack/"
cp "$SRC_CTF/cryptohack/cryptohack-banner.png" "$DST/ctf/cryptohack/"
cp "$SRC_CTF/cryptohack/categories/"*.png "$DST/ctf/cryptohack/categories/" 2>/dev/null || true
cp "$SRC_WEB/catalog.json" "$SRC_WEB/meta.json" "$DST/writeups/portswigger/"
cp "$SRC_WEB/core/"*.html "$DST/writeups/portswigger/core/" 2>/dev/null || true

"$PYTHON" "$ROOT/scripts/export_demo_data.py"

echo "Demo assets ready:"
du -sh "$DST"
find "$DST" -type f | wc -l
