from __future__ import annotations

import shutil
import subprocess
import zipfile

import pytest
from sqlalchemy import select

from app.models import Image
from app.services.image_manager import ImageError, ImageManager


def _manager_with_roots(tmp_path, monkeypatch):
    from app.config import get_settings

    settings = get_settings()
    inbox = tmp_path / "inbox"
    inbox.mkdir()
    monkeypatch.setattr(settings, "import_dir", inbox)
    monkeypatch.setattr(settings, "image_source_roots", str(inbox))
    return ImageManager(), inbox


def test_resolve_source_rejects_outside_roots_and_unsafe_paths(tmp_path, monkeypatch):
    manager, inbox = _manager_with_roots(tmp_path, monkeypatch)
    good = inbox / "image.zip"
    good.write_bytes(b"zip")
    assert manager.resolve_source(str(good)) == good.resolve()
    with pytest.raises(ImageError):
        manager.resolve_source("/etc/passwd")
    with pytest.raises(ImageError):
        manager.resolve_source("../outside.zip")
    with pytest.raises(ImageError):
        manager.resolve_source(str(inbox / "missing.zip"))


def test_safe_zip_extraction_rejects_traversal_and_symlinks(tmp_path):
    manager = ImageManager()
    dest = tmp_path / "dest"
    dest.mkdir()
    traversal = tmp_path / "traversal.zip"
    with zipfile.ZipFile(traversal, "w") as archive:
        archive.writestr("../evil.vmdk", b"bad")
    with pytest.raises(ImageError):
        manager._safe_extract_zip(traversal, dest)

    symlink_zip = tmp_path / "symlink.zip"
    with zipfile.ZipFile(symlink_zip, "w") as archive:
        info = zipfile.ZipInfo("link.vmdk")
        info.external_attr = (0o120777 << 16)
        archive.writestr(info, "/etc/passwd")
    with pytest.raises(ImageError):
        manager._safe_extract_zip(symlink_zip, dest)

    absolute = tmp_path / "absolute.zip"
    with zipfile.ZipFile(absolute, "w") as archive:
        archive.writestr("/tmp/evil.vmdk", b"bad")
    with pytest.raises(ImageError):
        manager._safe_extract_zip(absolute, dest)


def test_safe_zip_extraction_accepts_normal_archive(tmp_path):
    manager = ImageManager()
    dest = tmp_path / "dest"
    dest.mkdir()
    archive_path = tmp_path / "good.zip"
    with zipfile.ZipFile(archive_path, "w") as archive:
        archive.writestr("folder/disk.vmdk", b"data")
    files = manager._safe_extract_zip(archive_path, dest)
    assert len(files) == 1
    assert files[0].read_bytes() == b"data"


def test_import_rejects_unsupported_extension(tmp_path, monkeypatch, db):
    manager, inbox = _manager_with_roots(tmp_path, monkeypatch)
    bad = inbox / "not-an-image.txt"
    bad.write_text("hello")
    with pytest.raises(ImageError):
        manager.import_image(db, "not-an-image.txt", image_id="redrabbit-metasploitable2")


def test_inbox_lists_supported_files(tmp_path, monkeypatch):
    manager, inbox = _manager_with_roots(tmp_path, monkeypatch)
    (inbox / "a.zip").write_bytes(b"1")
    (inbox / "notes.txt").write_text("x")
    files = manager.inbox_files()
    assert [item["name"] for item in files] == ["a.zip"]


@pytest.mark.skipif(shutil.which("qemu-img") is None, reason="qemu-img not installed")
def test_export_handles_real_qcow2_and_preserves_source(tmp_path, db, monkeypatch):
    from app.config import get_settings

    settings = get_settings()
    monkeypatch.setattr(settings, "data_dir", tmp_path)
    source = tmp_path / "tiny.qcow2"
    proc = subprocess.run(
        ["qemu-img", "create", "-f", "qcow2", str(source), "1M"],
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 0, proc.stderr
    image = Image(
        id="tiny-test",
        name="Tiny",
        version="1.0.0",
        format="qcow2",
        path=str(source),
        validation_status="valid",
    )
    db.add(image)
    db.commit()
    manager = ImageManager()
    result = manager.export_image(db, "tiny-test", "raw", "tiny-export")
    assert result["format"] == "raw"
    assert result["sha256"]
    exported = tmp_path / "exports" / "tiny-export.raw"
    assert exported.exists()
    assert source.exists()
    assert exported.stat().st_size == 1024 * 1024
