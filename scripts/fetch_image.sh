#!/usr/bin/env bash
set -euo pipefail
# Download a target VM image archive during installation (large images are not stored in the repo).
# The source URL and archive SHA-256 come from images/<image-id>.yaml when not passed explicitly.
#
# Usage:
#   ./scripts/fetch_image.sh [source-url] [image-id]
#   REDRABBIT_IMAGE_URL=https://... ./scripts/fetch_image.sh [image-id]
# Then import it:
#   ./scripts/import_image.sh [path] [image-id]

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
URL="${1:-${REDRABBIT_IMAGE_URL:-}}"
IMAGE_ID="${2:-${REDRABBIT_IMAGE_ID:-redrabbit-metasploitable2}}"
MANIFEST="$ROOT/images/$IMAGE_ID.yaml"

M_URL=""; M_ARCHIVE_SHA=""; M_FILENAME=""; M_DISK_SHA=""
if [ -f "$MANIFEST" ]; then
  mapfile -t MF < <(python3 - "$MANIFEST" <<'PY'
import sys, yaml
data = yaml.safe_load(open(sys.argv[1], encoding="utf-8")) or {}
download = data.get("download") or {}
checksum = data.get("checksum") or {}
print(download.get("url") or "")
print(download.get("archive_sha256") or "")
print(download.get("filename") or "")
print(checksum.get("value") or "")
PY
)
  M_URL="${MF[0]:-}"
  M_ARCHIVE_SHA="${MF[1]:-}"
  M_FILENAME="${MF[2]:-}"
  M_DISK_SHA="${MF[3]:-}"
fi

if [ -z "$URL" ]; then
  URL="$M_URL"
fi
if [ -z "$URL" ]; then
  echo "No download URL configured for image '$IMAGE_ID'." >&2
  echo "Usage: $0 <source-url> [image-id]" >&2
  echo "   or: add download.url to $MANIFEST" >&2
  exit 2
fi

URL_PATH="${URL%%\?*}"
NAME="${M_FILENAME:-$(basename "$URL_PATH")}"
if [ -z "$NAME" ] || [ "$NAME" = "/" ]; then
  NAME="$IMAGE_ID.zip"
fi
case "$NAME" in
  *.zip|*.ova) DEFAULT_SHA="$M_ARCHIVE_SHA" ;;
  *.vmdk|*.qcow2|*.vdi) DEFAULT_SHA="$M_DISK_SHA" ;;
  *) DEFAULT_SHA="$M_ARCHIVE_SHA" ;;
esac
EXPECTED="${REDRABBIT_IMAGE_ARCHIVE_SHA256:-$DEFAULT_SHA}"
if [ -z "$EXPECTED" ]; then
  echo "No SHA-256 configured for downloading '$NAME'." >&2
  echo "Set download.archive_sha256 in $MANIFEST or REDRABBIT_IMAGE_ARCHIVE_SHA256." >&2
  exit 1
fi

mkdir -p "$ROOT/data/inbox"
DEST="$ROOT/data/inbox/$NAME"
TMP="$DEST.part"

echo "==> Downloading $NAME"
echo "    source: $URL"
if command -v curl >/dev/null 2>&1; then
  curl -fL --retry 3 --retry-delay 2 -o "$TMP" "$URL"
elif command -v wget >/dev/null 2>&1; then
  wget -O "$TMP" "$URL"
else
  echo "curl or wget is required to download the image" >&2
  exit 1
fi

echo "==> Verifying archive SHA-256"
ACTUAL="$(sha256sum "$TMP" | awk '{print $1}')"
if [ "$ACTUAL" != "$EXPECTED" ]; then
  rm -f "$TMP"
  echo "Checksum mismatch!" >&2
  echo "  expected: $EXPECTED" >&2
  echo "  actual:   $ACTUAL" >&2
  exit 1
fi
mv -f "$TMP" "$DEST"
echo "    verified: $ACTUAL"
echo "    saved:    $DEST"
echo
echo "Next step:"
echo "  ./scripts/import_image.sh \"$DEST\" \"$IMAGE_ID\""
