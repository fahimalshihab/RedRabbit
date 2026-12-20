from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import shutil
import subprocess
import tarfile
import threading
import uuid
import zipfile
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_session_factory
from ..models import Image
from ..providers.libvirt_provider import LibvirtProvider
from ..schemas.manifest import ImageManifest
from .challenge_engine import load_image_manifests

logger = logging.getLogger(__name__)

ALLOWED_SOURCE_EXTENSIONS = {".zip", ".vmdk", ".qcow2", ".ova", ".ovf", ".vdi"}
DISK_EXTENSIONS = {".vmdk", ".qcow2", ".vdi"}
EXPORT_FORMATS = {"qcow2", "vmdk", "vdi", "raw"}


class ImageError(Exception):
    pass


def sha256_file(path: Path, chunk_size: int = 4 * 1024 * 1024) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while True:
            chunk = handle.read(chunk_size)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def qemu_img_info(path: Path) -> dict[str, Any]:
    binary = shutil.which("qemu-img")
    if not binary:
        raise ImageError("qemu-img is not installed")
    proc = subprocess.run(
        [binary, "info", "--output=json", str(path)],
        capture_output=True,
        text=True,
        timeout=120,
    )
    if proc.returncode != 0:
        raise ImageError(f"qemu-img info failed: {proc.stderr.strip()}")
    return json.loads(proc.stdout)


class ImageManager:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.settings.ensure_directories()
        self.images_root = self.settings.images_dir
        self.images_root.mkdir(parents=True, exist_ok=True)

    def primary_image_id(self) -> str:
        manifests = load_image_manifests()
        if not manifests:
            raise ImageError("No image manifests found in images/")
        if "redrabbit-metasploitable2" in manifests:
            return "redrabbit-metasploitable2"
        return sorted(manifests)[0]

    def image_dir(self, image_id: str) -> Path:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,63}", image_id):
            raise ImageError("Invalid image id")
        return self.images_root / image_id

    def expected_image_path(self, image_id: str) -> Path:
        return self.image_dir(image_id) / f"{image_id}.qcow2"

    def sync_registry(self, db: Session) -> list[Image]:
        manifests = load_image_manifests()
        images: list[Image] = []
        for image_id, manifest in manifests.items():
            row = db.get(Image, image_id)
            if row is None:
                row = Image(id=image_id)
                db.add(row)
            row.name = manifest.name
            row.version = manifest.version
            row.architecture = manifest.architecture
            row.guest_os = manifest.guest_os
            row.format = "qcow2"
            row.path = str(self.expected_image_path(image_id))
            row.source_name = manifest.source.name
            row.source_provider = manifest.source.provider
            row.hypervisors = list(manifest.hypervisors)
            row.formats = list(manifest.formats)
            row.resources = manifest.resources.model_dump()
            row.network_role = manifest.network.role
            row.reset_strategy = manifest.reset.strategy
            row.metadata_json = {
                "source_format": manifest.source.format,
                "imported_as_is": manifest.source.imported_as_is,
                "expected_checksum": manifest.checksum.value,
            }
            if row.validation_status != "importing":
                self._refresh_validation(row, manifest)
            images.append(row)
        db.commit()
        return images

    def _refresh_validation(self, row: Image, manifest: ImageManifest) -> None:
        path = self.expected_image_path(row.id)
        if not path.is_file():
            row.validation_status = "missing"
            row.validation_message = (
                "Image file has not been imported. Use scripts/import_image.sh or POST /api/v1/images/import."
            )
            row.size_bytes = 0
            row.sha256 = ""
            return
        try:
            info = qemu_img_info(path)
            if info.get("format") != "qcow2":
                row.validation_status = "invalid"
                row.validation_message = f"Expected qcow2, found {info.get('format')}"
                return
            row.size_bytes = path.stat().st_size
            if not row.sha256:
                row.sha256 = sha256_file(path)
            row.metadata_json = {
                **(row.metadata_json or {}),
                "virtual_size": int(info.get("virtual-size", 0)),
                "cluster_size": info.get("cluster-size"),
            }
            row.validation_status = "valid"
            row.validation_message = "Validated with qemu-img info (qcow2 header readable)"
        except (ImageError, OSError, json.JSONDecodeError) as exc:
            row.validation_status = "invalid"
            row.validation_message = str(exc)

    def _ensure_within_roots(self, path: Path) -> Path:
        resolved = path.resolve()
        for root in self.settings.source_roots:
            try:
                if resolved == root or resolved.is_relative_to(root):
                    return resolved
            except ValueError:
                continue
        raise ImageError(
            "Source path is outside the configured allowed image source roots"
        )

    def resolve_source(self, source_path: str) -> Path:
        raw = Path(source_path)
        if "\x00" in source_path or ".." in raw.parts:
            raise ImageError("Unsafe source path")
        candidates: list[Path] = []
        if raw.is_absolute():
            candidates.append(raw)
        else:
            for root in self.settings.source_roots:
                candidates.append(root / raw)
        for candidate in candidates:
            if candidate.exists():
                resolved = self._ensure_within_roots(candidate)
                if not resolved.is_file():
                    raise ImageError("Image source must be a regular file")
                return resolved
        raise ImageError("Image source file was not found in allowed import roots")

    def _check_size(self, path: Path) -> None:
        size = path.stat().st_size
        if size <= 0:
            raise ImageError("Image source is empty")
        if size > self.settings.max_import_size_bytes:
            raise ImageError("Image source exceeds configured maximum import size")

    def _safe_extract_zip(self, archive_path: Path, destination: Path) -> list[Path]:
        extracted: list[Path] = []
        total = 0
        with zipfile.ZipFile(archive_path) as archive:
            infos = archive.infolist()
            if len(infos) > 100:
                raise ImageError("Archive contains too many entries")
            for info in infos:
                name = info.filename
                if not name or name.endswith("/"):
                    continue
                if name.startswith("/") or ".." in Path(name).parts or "\x00" in name:
                    raise ImageError(f"Unsafe archive member path: {name}")
                mode = (info.external_attr >> 16) & 0o170000
                if mode == 0o120000:
                    raise ImageError("Archive contains symbolic links, which are rejected")
                total += info.file_size
                if total > self.settings.max_import_size_bytes:
                    raise ImageError("Archive uncompressed size exceeds maximum import size")
                target = (destination / name).resolve()
                if not target.is_relative_to(destination.resolve()):
                    raise ImageError("Archive member escapes extraction directory")
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(info) as source, target.open("wb") as handle:
                    shutil.copyfileobj(source, handle, length=1024 * 1024)
                extracted.append(target)
        return extracted

    def _safe_extract_tar(self, archive_path: Path, destination: Path) -> list[Path]:
        extracted: list[Path] = []
        total = 0
        try:
            archive = tarfile.open(archive_path, mode="r:*")
        except tarfile.TarError as exc:
            raise ImageError(f"Invalid OVA archive: {exc}") from exc
        with archive:
            members = archive.getmembers()
            if len(members) > 100:
                raise ImageError("Archive contains too many entries")
            for member in members:
                if not member.isfile():
                    if member.issym() or member.islnk():
                        raise ImageError("Archive contains links, which are rejected")
                    continue
                name = member.name
                if name.startswith("/") or ".." in Path(name).parts or "\x00" in name:
                    raise ImageError(f"Unsafe archive member path: {name}")
                total += member.size
                if total > self.settings.max_import_size_bytes:
                    raise ImageError("Archive uncompressed size exceeds maximum import size")
                target = (destination / name).resolve()
                if not target.is_relative_to(destination.resolve()):
                    raise ImageError("Archive member escapes extraction directory")
                target.parent.mkdir(parents=True, exist_ok=True)
                source = archive.extractfile(member)
                if source is None:
                    continue
                with source, target.open("wb") as handle:
                    shutil.copyfileobj(source, handle, length=1024 * 1024)
                extracted.append(target)
        return extracted

    def _find_disk(self, paths: list[Path]) -> Path:
        disks = [p for p in paths if p.suffix.lower() in DISK_EXTENSIONS]
        if len(disks) != 1:
            raise ImageError(
                f"Expected exactly one disk image in archive, found {len(disks)}"
            )
        return disks[0]

    def get_or_create_row(self, db: Session, image_id: str, manifest: ImageManifest) -> Image:
        row = db.get(Image, image_id)
        if row is None:
            row = Image(
                id=image_id,
                name=manifest.name,
                version=manifest.version,
            )
            db.add(row)
        row.name = manifest.name
        row.version = manifest.version
        row.format = "qcow2"
        row.path = str(self.expected_image_path(image_id))
        row.source_name = manifest.source.name
        row.source_provider = manifest.source.provider
        row.hypervisors = list(manifest.hypervisors)
        row.formats = list(manifest.formats)
        row.resources = manifest.resources.model_dump()
        row.network_role = manifest.network.role
        row.reset_strategy = manifest.reset.strategy
        return row

    def import_image(
        self,
        db: Session,
        source_path: str,
        image_id: str | None = None,
        name: str | None = None,
        wait: bool = True,
    ) -> Image:
        manifests = load_image_manifests()
        if image_id is None:
            image_id = self.primary_image_id()
        if image_id not in manifests:
            raise ImageError(f"Unknown image id: {image_id}")
        manifest = manifests[image_id]
        resolved = self.resolve_source(source_path)
        self._check_size(resolved)
        if resolved.suffix.lower() not in ALLOWED_SOURCE_EXTENSIONS:
            raise ImageError(
                f"Unsupported image source extension: {resolved.suffix}"
            )
        row = self.get_or_create_row(db, image_id, manifest)
        if name:
            row.name = name[:255]
        row.source_path = str(resolved)
        row.validation_status = "importing"
        row.validation_message = "Import is in progress"
        db.commit()
        db.refresh(row)
        if wait:
            return self._run_import(db, row.id, manifest, resolved)
        thread = threading.Thread(
            target=self._import_in_background,
            args=(row.id, image_id, resolved),
            daemon=True,
        )
        thread.start()
        return row

    def _import_in_background(self, row_id: str, image_id: str, source_path: Path) -> None:
        manifests = load_image_manifests()
        manifest = manifests.get(image_id)
        if manifest is None:
            return
        session = get_session_factory()()
        try:
            self._run_import(session, row_id, manifest, source_path)
        except Exception as exc:
            logger.exception("Background image import failed: %s", exc)
            row = session.get(Image, row_id)
            if row is not None:
                row.validation_status = "invalid"
                row.validation_message = f"Import failed: {exc}"
                session.commit()
        finally:
            session.close()

    def _run_import(
        self, db: Session, image_id: str, manifest: ImageManifest, source: Path
    ) -> Image:
        row = db.get(Image, image_id)
        if row is None:
            raise ImageError("Image row not found")
        temp_dir = self.images_root / f".import-{uuid.uuid4().hex[:10]}"
        temp_dir.mkdir(parents=True, exist_ok=False)
        try:
            files: list[Path] = []
            suffix = source.suffix.lower()
            if suffix == ".zip":
                files = self._safe_extract_zip(source, temp_dir)
            elif suffix == ".ova":
                files = self._safe_extract_tar(source, temp_dir)
            else:
                files = [source]
            disk_path = self._find_disk(files)
            detected_format = qemu_img_info(disk_path).get("format")
            expected_format = manifest.source.format
            if detected_format != expected_format:
                raise ImageError(
                    f"Image format mismatch: manifest expects {expected_format}, "
                    f"source is {detected_format}"
                )
            source_sha = sha256_file(disk_path)
            expected_checksum = manifest.checksum.value
            if expected_checksum and source_sha != expected_checksum:
                raise ImageError(
                    "Source image SHA-256 does not match the manifest checksum"
                )
            work_dir = self.image_dir(image_id)
            source_dir = work_dir / "source"
            source_dir.mkdir(parents=True, exist_ok=True)
            preserved_source = disk_path
            if disk_path.resolve().is_relative_to(temp_dir.resolve()):
                preserved_source = source_dir / disk_path.name
                if preserved_source.exists():
                    preserved_source.unlink()
                shutil.move(str(disk_path), str(preserved_source))
            output_path = self.expected_image_path(image_id)
            output_path.parent.mkdir(parents=True, exist_ok=True)
            required = max(preserved_source.stat().st_size * 2, 1024 * 1024 * 1024)
            free = shutil.disk_usage(output_path.parent).free
            if free < required:
                raise ImageError(
                    f"Insufficient disk space for conversion: need about "
                    f"{required // (1024 * 1024)} MiB, have {free // (1024 * 1024)} MiB"
                )
            provider = LibvirtProvider()
            result = provider.import_image(
                str(preserved_source),
                {"output_path": str(output_path), "source_format": expected_format},
            )
            output_size = output_path.stat().st_size
            output_sha = sha256_file(output_path)
            output_info = qemu_img_info(output_path)
            row.path = str(output_path)
            row.format = "qcow2"
            row.size_bytes = output_size
            row.sha256 = output_sha
            row.source_path = str(source)
            row.validation_status = "valid"
            row.validation_message = (
                "Validated: qemu-img conversion succeeded, source preserved, "
                "SHA-256 recorded"
            )
            row.metadata_json = {
                **(row.metadata_json or {}),
                "source_container_sha256": sha256_file(source)
                if source.resolve() != preserved_source.resolve()
                else None,
                "source_disk_sha256": source_sha,
                "source_format": detected_format,
                "preserved_source": str(preserved_source),
                "virtual_size": int(output_info.get("virtual-size", 0)),
                "conversion": result,
            }
            db.commit()
            db.refresh(row)
            return row
        except Exception as exc:
            row = db.get(Image, image_id)
            if row is not None:
                row.validation_status = "invalid"
                row.validation_message = str(exc)
                db.commit()
            raise
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    def export_image(
        self, db: Session, image_id: str, output_format: str, output_name: str | None = None
    ) -> dict[str, Any]:
        if output_format not in EXPORT_FORMATS:
            raise ImageError(f"Unsupported export format: {output_format}")
        row = db.get(Image, image_id)
        if row is None:
            raise ImageError(f"Image not found: {image_id}")
        source = Path(row.path)
        if not source.is_file():
            raise ImageError("Image file is not available on disk")
        binary = shutil.which("qemu-img")
        if not binary:
            raise ImageError("qemu-img is not installed")
        export_dir = self.settings.data_dir / "exports"
        export_dir.mkdir(parents=True, exist_ok=True)
        safe_name = re.sub(r"[^A-Za-z0-9_.-]", "_", output_name or f"{image_id}.{output_format}")
        if not safe_name.endswith(f".{output_format}"):
            safe_name += f".{output_format}"
        output_path = export_dir / safe_name
        info = qemu_img_info(source)
        if info.get("format") != "qcow2":
            raise ImageError("Stored image is not qcow2")
        proc = subprocess.run(
            [binary, "convert", "-f", "qcow2", "-O", output_format, str(source), str(output_path)],
            capture_output=True,
            text=True,
            timeout=3600,
        )
        if proc.returncode != 0:
            if output_path.exists():
                output_path.unlink(missing_ok=True)
            raise ImageError(f"Image export failed: {proc.stderr.strip()}")
        return {
            "output_path": str(output_path),
            "sha256": sha256_file(output_path),
            "size_bytes": output_path.stat().st_size,
            "format": output_format,
            "message": (
                "Disk format converted only. Cross-hypervisor compatibility depends on "
                "VM hardware configuration, drivers, BIOS/UEFI and controller settings; "
                "do not assume the exported disk will boot unmodified on another hypervisor."
            ),
        }

    def inbox_files(self) -> list[dict[str, Any]]:
        files: list[dict[str, Any]] = []
        for root in self.settings.source_roots:
            if not root.exists():
                continue
            for path in sorted(root.iterdir()):
                if path.is_file() and path.suffix.lower() in ALLOWED_SOURCE_EXTENSIONS:
                    try:
                        files.append(
                            {
                                "name": path.name,
                                "path": str(path),
                                "size_bytes": path.stat().st_size,
                            }
                        )
                    except OSError:
                        continue
        return files

    def validate_image_id(self, image_id: str) -> None:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,63}", image_id):
            raise ImageError("Invalid image id")
