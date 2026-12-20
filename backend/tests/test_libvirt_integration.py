from __future__ import annotations

import os
import socket
import time
from pathlib import Path

import pytest
from sqlalchemy import select

from app.config import get_settings
from app.core.security import hash_password
from app.models import Image, LabSession, User
from app.services import lab_manager, validation_engine

pytestmark = pytest.mark.skipif(
    os.environ.get("REDRABBIT_RUN_INTEGRATION") != "1",
    reason="Set REDRABBIT_RUN_INTEGRATION=1 to run real KVM/libvirt integration (creates a temporary VM/network)",
)

ROOT = Path(__file__).resolve().parents[2]
IMAGE_PATH = ROOT / "data" / "images" / "redrabbit-metasploitable2" / "redrabbit-metasploitable2.qcow2"


def _prepare(db, username: str = "integration") -> User:
    settings = get_settings()
    settings.target_ip_timeout_seconds = 120
    user = User(
        username=username,
        display_name="Integration",
        password_hash=hash_password("password123"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    image = db.get(Image, "redrabbit-metasploitable2")
    if image is None:
        image = Image(
            id="redrabbit-metasploitable2",
            name="Metasploitable2",
            version="2.0.0",
            format="qcow2",
            path=str(IMAGE_PATH),
        )
        db.add(image)
    image.path = str(IMAGE_PATH)
    image.validation_status = "valid"
    image.validation_message = "integration test image"
    image.resources = {"memory_mb": 1536, "vcpus": 1, "disk_gb": 8}
    db.commit()
    return user


def _cleanup(db, session_id: str) -> None:
    still_there = db.get(LabSession, session_id)
    if still_there is not None:
        try:
            lab_manager.lab_manager.delete_session(db, still_there)
        except Exception:
            pass


def _wait_tcp(host: str, port: int, timeout: float = 120.0) -> None:
    deadline = time.monotonic() + timeout
    last_error: Exception | None = None
    while time.monotonic() < deadline:
        try:
            with socket.create_connection((host, port), timeout=3):
                return
        except OSError as exc:
            last_error = exc
            time.sleep(2)
    raise AssertionError(f"TCP {host}:{port} did not become reachable: {last_error!r}")


def test_real_libvirt_metasploitable_e2e(db, seed):
    if not IMAGE_PATH.is_file():
        pytest.skip("Imported Metasploitable2 QCOW2 is not present; run scripts/import_image.sh")

    user = _prepare(db, "integration-ssh")
    manager = lab_manager.lab_manager
    session = manager.create_session(db, user.id, "ssh-basic-audit")
    try:
        started = manager.start_session(db, session)
        assert started.status == "running", started.error_message
        assert started.vm_id and started.vm_id.startswith("redrabbit-")
        assert started.target_ip
        assert "22" in started.forwarded_ports
        host_port = int(started.forwarded_ports["22"])
        host = started.connection_instructions["host"]
        assert host
        assert started.network_name.startswith("redrabbit-net-")

        banner = b""
        deadline = time.monotonic() + 90
        last_error: Exception | None = None
        while time.monotonic() < deadline:
            try:
                with socket.create_connection((host, host_port), timeout=3) as sock:
                    sock.settimeout(5)
                    banner = sock.recv(128)
                    if banner:
                        break
            except OSError as exc:
                last_error = exc
                time.sleep(2)
        assert b"SSH-2.0-OpenSSH" in banner, f"banner={banner!r} last_error={last_error!r}"

        result = validation_engine.validation_engine.validate_objective(
            db, started, "ssh-basic-audit:identify-version"
        )
        assert result.status == "passed", result.explanation
        assert result.validation_method == "backend_banner_fingerprint"

        reset = manager.reset_session(db, started)
        assert reset.status == "running"
        assert reset.target_ip

        manager.delete_session(db, reset)
        assert db.get(LabSession, session.id) is None
    finally:
        _cleanup(db, session.id)


def test_real_web_service_audit_challenge(db, seed):
    if not IMAGE_PATH.is_file():
        pytest.skip("Imported Metasploitable2 QCOW2 is not present; run scripts/import_image.sh")

    user = _prepare(db, "integration-web")
    manager = lab_manager.lab_manager
    session = manager.create_session(db, user.id, "web-service-audit")
    try:
        started = manager.start_session(db, session)
        assert started.status == "running", started.error_message
        assert started.target_ip
        assert "80" in started.forwarded_ports
        _wait_tcp(started.target_ip, 80)

        discover = validation_engine.validation_engine.validate_objective(
            db, started, "web-service-audit:discover-http"
        )
        assert discover.status == "passed", discover.explanation

        fingerprint = validation_engine.validation_engine.validate_objective(
            db, started, "web-service-audit:identify-http-server"
        )
        assert fingerprint.status == "passed", fingerprint.explanation
        assert "Apache/2.2.8 (Ubuntu)" in fingerprint.trusted_evidence["banner"]

        review = validation_engine.validation_engine.validate_objective(
            db, started, "web-service-audit:explain-web-risk"
        )
        assert review.status == "pending_review"

        manager.delete_session(db, started)
        assert db.get(LabSession, session.id) is None
    finally:
        _cleanup(db, session.id)


def test_real_mysql_service_audit_challenge(db, seed):
    if not IMAGE_PATH.is_file():
        pytest.skip("Imported Metasploitable2 QCOW2 is not present; run scripts/import_image.sh")

    user = _prepare(db, "integration-mysql")
    manager = lab_manager.lab_manager
    session = manager.create_session(db, user.id, "mysql-service-audit")
    try:
        started = manager.start_session(db, session)
        assert started.status == "running", started.error_message
        assert started.target_ip
        assert list(started.forwarded_ports) == ["3306"]

        _wait_tcp(started.target_ip, 3306)

        identify = validation_engine.validation_engine.validate_objective(
            db, started, "mysql-service-audit:identify-mysql"
        )
        assert identify.status == "passed", identify.explanation

        version = validation_engine.validation_engine.validate_objective(
            db, started, "mysql-service-audit:identify-mysql-version"
        )
        assert version.status == "passed", version.explanation
        assert "5.0.51a" in version.trusted_evidence["banner"]

        review = validation_engine.validation_engine.validate_objective(
            db, started, "mysql-service-audit:explain-mysql-risk"
        )
        assert review.status == "pending_review"

        manager.delete_session(db, started)
        assert db.get(LabSession, session.id) is None
    finally:
        _cleanup(db, session.id)
