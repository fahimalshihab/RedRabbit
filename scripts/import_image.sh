#!/usr/bin/env bash
set -euo pipefail
# Import and validate a target image via the ImageManager (safe extraction + qemu-img conversion).
# Usage: ./scripts/import_image.sh [source-file] [image-id]

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
SOURCE="${1:-$ROOT/metasploitable-linux-2.0.0.zip}"
IMAGE_ID="${2:-redrabbit-metasploitable2}"

if [ ! -f .env ] && [ -f .env.example ]; then
  echo "Note: no .env found; using defaults (.env.example is optional)."
fi

echo "==> Ensuring database schema is current"
(
  cd backend
  python3 -m alembic upgrade head
)

echo "==> Importing target image"
echo "    source:   $SOURCE"
echo "    image id: $IMAGE_ID"
(
  cd backend
  PYTHONPATH=. python3 - "$SOURCE" "$IMAGE_ID" <<'PY'
import sys, time
from pathlib import Path
from app.database import get_session_factory
from app.services.challenge_engine import load_valid_challenge_manifests, sync_challenges_to_db
from app.services.image_manager import ImageManager

source = Path(sys.argv[1]).resolve()
image_id = sys.argv[2]
if not source.is_file():
    print(f"Source image not found: {source}", file=sys.stderr)
    sys.exit(1)
db = get_session_factory()()
sync_challenges_to_db(db, load_valid_challenge_manifests())
manager = ImageManager()
t0 = time.time()
row = manager.import_image(db, str(source), image_id=image_id, wait=True)
print(f"Done in {time.time() - t0:.1f}s")
print(f"  id:         {row.id}")
print(f"  status:     {row.validation_status}")
print(f"  message:    {row.validation_message}")
print(f"  qcow2:      {row.path}")
print(f"  size:       {row.size_bytes} bytes")
print(f"  sha256:     {row.sha256}")
print(f"  source sha: {(row.metadata_json or {}).get('source_disk_sha256')}")
PY
)
