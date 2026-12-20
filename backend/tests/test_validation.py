from __future__ import annotations

import hashlib

import pytest
from sqlalchemy import select

from app.core.security import hash_password
from app.models import Challenge, LabSession, ObjectiveProgress, Progress, User
from app.providers import registry
from app.services import progress_service
from app.services.lab_manager import lab_manager
from app.services.validation_engine import ValidationError, validation_engine

from conftest import (
    make_objective,
    make_session,
    start_tcp_banner_server,
)


def _user(db) -> User:
    user = User(username="tester", display_name="Tester", password_hash=hash_password("password123"))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_service_check_pass_and_fail(db, seed):
    user = _user(db)
    port, server, stop = start_tcp_banner_server(b"")
    try:
        objective = make_objective(
            db, "ssh-basic-audit", "local-service", {"type": "service_check", "port": port}
        )
        session = make_session(db, user.id, target_ip="127.0.0.1")
        result = validation_engine.validate_objective(db, session, objective.id)
        assert result.status == "passed"
        assert result.validation_method == "backend_tcp_connect"
        assert result.trusted_evidence["tcp_reachable"] is True
        assert result.trusted_evidence["port"] == port
    finally:
        stop.set()
        server.close()

    import socket

    probe = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    probe.bind(("127.0.0.1", 0))
    closed_port = probe.getsockname()[1]
    probe.close()
    closed = make_objective(
        db, "ssh-basic-audit", "closed-service", {"type": "service_check", "port": closed_port}
    )
    failed = validation_engine.validate_objective(db, session, closed.id)
    assert failed.status == "failed"


def test_service_check_requires_running_target(db, seed):
    user = _user(db)
    objective = make_objective(db, "ssh-basic-audit", "stopped", {"type": "service_check", "port": 22})
    session = make_session(db, user.id, status="stopped")
    result = validation_engine.validate_objective(db, session, objective.id)
    assert result.status == "failed"
    assert result.trusted_evidence["target_running"] is False


def test_service_fingerprint_with_probe(db, seed):
    import socket
    import threading

    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", 0))
    server.listen(5)
    port = server.getsockname()[1]
    received: list[bytes] = []
    stop = threading.Event()

    def serve():
        server.settimeout(0.2)
        while not stop.is_set():
            try:
                conn, _ = server.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            with conn:
                conn.settimeout(2)
                try:
                    request = conn.recv(512)
                except OSError:
                    request = b""
                received.append(request)
                conn.sendall(
                    b"HTTP/1.1 200 OK\r\nServer: Apache/2.2.8 (Ubuntu) DAV/2\r\n\r\n"
                )

    threading.Thread(target=serve, daemon=True).start()
    try:
        user = _user(db)
        objective = make_objective(
            db,
            "ssh-basic-audit",
            "http-probe",
            {
                "type": "service_fingerprint",
                "port": port,
                "probe": "HEAD / HTTP/1.0\r\nHost: target\r\n\r\n",
                "pattern": r"Apache/2\.2\.8 \(Ubuntu\)",
                "read_bytes": 1024,
            },
        )
        session = make_session(db, user.id, target_ip="127.0.0.1")
        result = validation_engine.validate_objective(db, session, objective.id)
        assert result.status == "passed", result.explanation
        assert result.trusted_evidence["fingerprint_matched"] is True
        assert "Apache/2.2.8 (Ubuntu)" in result.trusted_evidence["banner"]
        assert received and b"HEAD / HTTP/1.0" in received[0]
    finally:
        stop.set()
        server.close()


def test_service_fingerprint_matches_and_rejects(db, seed):
    user = _user(db)
    banner = b"SSH-2.0-OpenSSH_4.7p1 Debian-8ubuntu1\n"
    port, server, stop = start_tcp_banner_server(banner)
    try:
        objective = make_objective(
            db,
            "ssh-basic-audit",
            "fingerprint",
            {
                "type": "service_fingerprint",
                "port": port,
                "pattern": r"SSH-2\.0-OpenSSH_[0-9]",
                "read_bytes": 256,
            },
        )
        session = make_session(db, user.id, target_ip="127.0.0.1")
        result = validation_engine.validate_objective(db, session, objective.id)
        assert result.status == "passed"
        assert result.trusted_evidence["fingerprint_matched"] is True
        assert "OpenSSH_4.7p1" in result.trusted_evidence["banner"]

        nonmatching = make_objective(
            db,
            "ssh-basic-audit",
            "fingerprint-bad",
            {
                "type": "service_fingerprint",
                "port": port,
                "pattern": r"SSH-2\.0-Dropbear",
                "read_bytes": 256,
            },
        )
        failed = validation_engine.validate_objective(db, session, nonmatching.id)
        assert failed.status == "failed"
        assert failed.trusted_evidence["reachable"] is True
    finally:
        stop.set()
        server.close()


def test_flag_check_uses_hash_and_never_leaks_secret(db, seed):
    user = _user(db)
    secret_flag = "flag{unit-test-secret}"
    flag_hash = hashlib.sha256(secret_flag.encode()).hexdigest()
    objective = make_objective(
        db,
        "ssh-basic-audit",
        "flag",
        {"type": "flag_check", "flag_sha256": flag_hash},
    )
    session = make_session(db, user.id)
    wrong = validation_engine.validate_objective(db, session, objective.id, answer="flag{wrong}")
    assert wrong.status == "failed"
    assert flag_hash not in str(wrong.trusted_evidence)
    assert "flag{unit-test-secret}" not in wrong.explanation

    right = validation_engine.validate_objective(db, session, objective.id, answer=secret_flag)
    assert right.status == "passed"
    assert flag_hash not in str(right.trusted_evidence)
    missing = validation_engine.validate_objective(db, session, objective.id, answer=None)
    assert missing.status == "failed"
    progress_row = db.scalar(
        select(ObjectiveProgress).where(
            ObjectiveProgress.session_id == session.id,
            ObjectiveProgress.objective_id == objective.id,
        )
    )
    assert progress_row is not None and progress_row.status == "passed"


def test_file_and_account_state_with_docker_provider(db, seed):
    from app.providers.base import ProviderError

    class DockerReader:
        def read_file(self, vm_id, path, max_bytes=1024 * 1024):
            if path == "/etc/passwd":
                return b"root:x:0:0:root:/root:/bin/bash\nmsfadmin:x:1000:1000::/home/msfadmin:/bin/bash\n"
            if path == "/etc/issue":
                return b"Metasploitable 2\n"
            raise ProviderError(f"no such file: {path}")

    registry.override_provider("docker", DockerReader())  # type: ignore[arg-type]
    user = _user(db)
    session = make_session(db, user.id, provider="docker", vm_id="container-1")
    file_obj = make_objective(
        db,
        "ssh-basic-audit",
        "file-state",
        {"type": "file_state", "path": "/etc/issue", "exists": True, "contains": "Metasploitable"},
    )
    result = validation_engine.validate_objective(db, session, file_obj.id)
    assert result.status == "passed"
    assert result.trusted_evidence["matched"] is True

    missing_file = make_objective(
        db,
        "ssh-basic-audit",
        "file-state-missing",
        {"type": "file_state", "path": "/etc/not-there", "exists": False},
    )
    absent_result = validation_engine.validate_objective(db, session, missing_file.id)
    assert absent_result.status == "passed"
    assert absent_result.trusted_evidence["exists"] is False

    account = make_objective(
        db,
        "ssh-basic-audit",
        "account",
        {"type": "account_state", "username": "msfadmin", "exists": True},
    )
    account_result = validation_engine.validate_objective(db, session, account.id)
    assert account_result.status == "passed"
    assert account_result.trusted_evidence["exists"] is True

    missing_account = make_objective(
        db,
        "ssh-basic-audit",
        "account-missing",
        {"type": "account_state", "username": "nobody-here", "exists": True},
    )
    assert validation_engine.validate_objective(db, session, missing_account.id).status == "failed"


def test_instructor_review_pending_then_approved_and_progress(db, seed):
    user = _user(db)
    objective = make_objective(
        db, "ssh-basic-audit", "review", {"type": "instructor_review", "rubric": "explain"}
    )
    session = make_session(db, user.id)
    pending = validation_engine.validate_objective(db, session, objective.id)
    assert pending.status == "pending_review"
    row = db.scalar(
        select(ObjectiveProgress).where(
            ObjectiveProgress.session_id == session.id,
            ObjectiveProgress.objective_id == objective.id,
        )
    )
    assert row is not None and row.status == "pending_review"

    approved = validation_engine.review_objective(db, session, objective.id, True, "Good explanation")
    assert approved.status == "passed"
    progress = db.scalar(
        select(Progress).where(Progress.user_id == user.id, Progress.challenge_id == "ssh-basic-audit")
    )
    assert progress is not None
    assert progress.xp_earned == objective.xp


def test_progress_does_not_double_count_across_sessions(db, seed):
    user = _user(db)
    objective = make_objective(
        db, "ssh-basic-audit", "review", {"type": "instructor_review"}
    )
    session_one = make_session(db, user.id)
    session_two = LabSession(
        id="session-test-0002",
        user_id=user.id,
        challenge_id="ssh-basic-audit",
        status="running",
        provider="libvirt",
        target_image="redrabbit-metasploitable2",
        vm_name="redrabbit-testvm2",
        vm_id="redrabbit-testvm2",
        target_ip="127.0.0.1",
        forwarded_ports={},
        connection_instructions={},
    )
    db.add(session_two)
    db.commit()
    validation_engine.review_objective(db, session_one, objective.id, True, "ok")
    validation_engine.review_objective(db, session_two, objective.id, True, "ok")
    progress = db.scalar(
        select(Progress).where(Progress.user_id == user.id, Progress.challenge_id == "ssh-basic-audit")
    )
    assert progress.xp_earned == objective.xp


def test_progress_survives_session_deletion(db, seed):
    user = _user(db)
    challenge = Challenge(
        id="progress-survive",
        name="Progress Survive",
        version="1.0.0",
        category="test",
        difficulty="beginner",
        provider="libvirt",
        target_image="redrabbit-metasploitable2",
    )
    db.add(challenge)
    db.commit()
    objective = make_objective(
        db, "progress-survive", "review", {"type": "instructor_review"}, xp=40
    )
    session = make_session(db, user.id, challenge_id="progress-survive")
    validation_engine.review_objective(db, session, objective.id, True, "ok")
    assert progress_service.challenge_completion_status(
        db, user.id, "progress-survive"
    ) == ("cleared", 1, True)

    session.vm_id = None
    session.vm_name = ""
    session.network_name = ""
    session.status = "stopped"
    db.commit()
    lab_manager.delete_session(db, session)

    remaining = db.scalars(
        select(ObjectiveProgress).where(ObjectiveProgress.user_id == user.id)
    ).all()
    assert remaining == []
    progress_row = db.scalar(
        select(Progress).where(
            Progress.user_id == user.id, Progress.challenge_id == "progress-survive"
        )
    )
    assert progress_row is not None
    assert progress_row.completed is True
    assert objective.id in progress_row.passed_objective_ids
    assert progress_service.challenge_completion_status(
        db, user.id, "progress-survive"
    ) == ("cleared", 1, True)
    data = progress_service.get_progress(db, user)
    assert data["total_xp"] == 40
    assert any(
        item["challenge_id"] == "progress-survive" and item["completed"]
        for item in data["challenges"]
    )


def test_objective_from_other_challenge_is_rejected(db, seed):
    user = _user(db)
    other = Challenge(
        id="other-challenge",
        name="Other",
        version="1.0.0",
        category="test",
        difficulty="beginner",
        provider="libvirt",
        target_image="redrabbit-metasploitable2",
    )
    db.add(other)
    db.commit()
    objective = make_objective(db, "other-challenge", "x", {"type": "instructor_review"})
    session = make_session(db, user.id)
    with pytest.raises(ValidationError):
        validation_engine.validate_objective(db, session, objective.id)
