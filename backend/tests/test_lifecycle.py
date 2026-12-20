from __future__ import annotations

import pytest
from sqlalchemy import select

from app.core.security import hash_password
from app.models import LabSession, Resource, User
from app.services import lab_manager
from app.services.lab_manager import SessionStateError
from app.services.reconciliation import reconcile_state

from conftest import install_fake_provider, mark_image_valid


def _user(db) -> User:
    user = User(username="lifecycle", display_name="Lifecycle", password_hash=hash_password("password123"))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_full_lab_lifecycle_with_fake_provider(db, seed):
    user = _user(db)
    mark_image_valid(db)
    fake = install_fake_provider()
    manager = lab_manager.lab_manager

    session = manager.create_session(db, user.id, "ssh-basic-audit")
    assert session.status == "created"

    started = manager.start_session(db, session)
    assert started.status == "running"
    assert started.vm_id and started.vm_id.startswith("redrabbit-")
    assert started.target_ip == "127.0.0.1"
    assert "22" in started.forwarded_ports
    assert int(started.forwarded_ports["22"]) >= 24000
    assert started.network_name.startswith("redrabbit-net-")
    kinds = {r.kind for r in started.resources}
    assert {"network", "vm", "port_forward"} <= kinds
    instructions = started.connection_instructions
    assert instructions["mode"] == "port_forward"
    assert instructions["commands"]
    assert any("nmap" in cmd["command"] for cmd in instructions["commands"])
    assert any("RedRabbit does not" in note or "never executes" in note for note in instructions["notes"])

    vm_id = started.vm_id
    stopped = manager.stop_session(db, started)
    assert stopped.status == "stopped"
    assert fake.vms[vm_id]["state"] == "stopped"

    restarted = manager.start_session(db, stopped)
    assert restarted.status == "running"
    assert restarted.vm_id == vm_id
    assert fake.vms[vm_id]["state"] == "running"

    reset = manager.reset_session(db, restarted)
    assert reset.status == "running"
    assert fake.vms[vm_id]["state"] == "running"

    manager.delete_session(db, reset)
    assert db.get(LabSession, session.id) is None
    assert vm_id in fake.deleted_vms
    assert reset.network_name in fake.deleted_networks
    remaining_resources = db.scalars(
        select(Resource).where(Resource.session_id == session.id)
    ).all()
    assert remaining_resources == []


def test_start_fails_cleanly_when_image_missing(db, seed):
    user = _user(db)
    install_fake_provider()
    manager = lab_manager.lab_manager
    session = manager.create_session(db, user.id, "ssh-basic-audit")
    with pytest.raises(SessionStateError, match="image"):
        manager.start_session(db, session)
    db.refresh(session)
    assert session.status == "created"


def test_start_fails_when_provider_unavailable(db, seed):
    user = _user(db)
    mark_image_valid(db)
    fake = install_fake_provider()
    fake.available = False
    manager = lab_manager.lab_manager
    session = manager.create_session(db, user.id, "ssh-basic-audit")
    with pytest.raises(SessionStateError, match="unavailable"):
        manager.start_session(db, session)
    db.refresh(session)
    assert session.status == "created"


def test_shutdown_cleanup_deletes_session_vms_networks_and_forwards(db, seed):
    from app.services.network_manager import port_forwarder

    user = _user(db)
    mark_image_valid(db)
    fake = install_fake_provider()
    manager = lab_manager.lab_manager

    running = manager.start_session(
        db, manager.create_session(db, user.id, "ssh-basic-audit")
    )
    stopped = manager.start_session(
        db, manager.create_session(db, user.id, "ftp-anonymous-audit")
    )
    stopped = manager.stop_session(db, stopped)
    created = manager.create_session(db, user.id, "ssh-basic-audit")

    running_vm = running.vm_id
    stopped_vm = stopped.vm_id
    running_net = running.network_name
    stopped_net = stopped.network_name
    assert running.forwarded_ports

    report = manager.cleanup_on_shutdown(db)

    assert running_vm in fake.deleted_vms
    assert stopped_vm in fake.deleted_vms
    assert running_net in fake.deleted_networks
    assert stopped_net in fake.deleted_networks
    assert set(report["sessions_cleaned"]) == {running.id, stopped.id}
    assert port_forwarder.active() == {}

    for session in (running, stopped):
        db.refresh(session)
        assert session.status == "stopped"
        assert session.vm_id is None
        assert session.vm_name == ""
        assert session.network_name == ""
        assert session.forwarded_ports == {}
        assert session.target_ip is None
        assert session.connection_instructions == {}
        assert session.resources == []

    db.refresh(created)
    assert created.status == "created"
    assert created.vm_id is None


def test_startup_cleanup_removes_tracked_and_orphan_managed_resources(db, seed):
    user = _user(db)
    mark_image_valid(db)
    fake = install_fake_provider()
    manager = lab_manager.lab_manager

    running = manager.start_session(
        db, manager.create_session(db, user.id, "ssh-basic-audit")
    )
    running_vm = running.vm_id
    running_net = running.network_name

    fake.vms["redrabbit-orphan"] = {
        "id": "redrabbit-orphan",
        "name": "redrabbit-orphan",
        "provider": "libvirt",
        "state": "running",
        "managed": True,
        "session_id": None,
        "details": {},
    }
    fake.vms["pa-lnx01"] = {
        "id": "pa-lnx01",
        "name": "pa-lnx01",
        "provider": "libvirt",
        "state": "shut off",
        "managed": False,
        "session_id": None,
        "details": {},
    }
    fake.networks["redrabbit-net-orphan"] = {
        "name": "redrabbit-net-orphan",
        "active": True,
        "managed": True,
    }
    fake.networks["default"] = {
        "name": "default",
        "active": True,
        "managed": False,
    }

    report = manager.cleanup_stale_resources(db)

    assert running_vm in fake.deleted_vms
    assert running_net in fake.deleted_networks
    assert "redrabbit-orphan" in fake.deleted_vms
    assert "redrabbit-net-orphan" in fake.deleted_networks
    assert "pa-lnx01" not in fake.deleted_vms
    assert "default" not in fake.deleted_networks
    assert running.id in report["sessions_cleaned"]
    assert "redrabbit-orphan" in report["orphan_vms"]
    assert "redrabbit-net-orphan" in report["orphan_networks"]
    db.refresh(running)
    assert running.status == "stopped"
    assert running.vm_id is None
    assert running.network_name == ""


def test_reconciliation_handles_missing_unexpected_and_orphans(db, seed):
    user = _user(db)
    fake = install_fake_provider()
    manager = lab_manager.lab_manager

    missing = LabSession(
        id="session-missing",
        user_id=user.id,
        challenge_id="ssh-basic-audit",
        status="running",
        provider="libvirt",
        target_image="redrabbit-metasploitable2",
        vm_name="redrabbit-missing",
        vm_id="redrabbit-missing",
        target_ip="192.168.170.20",
        forwarded_ports={},
        connection_instructions={},
    )
    unexpected = LabSession(
        id="session-unexpected",
        user_id=user.id,
        challenge_id="ssh-basic-audit",
        status="stopped",
        provider="libvirt",
        target_image="redrabbit-metasploitable2",
        vm_name="redrabbit-unexpected",
        vm_id="redrabbit-unexpected",
        forwarded_ports={},
        connection_instructions={},
    )
    db.add_all([missing, unexpected])
    db.commit()
    fake.vms["redrabbit-unexpected"] = {
        "id": "redrabbit-unexpected",
        "name": "redrabbit-unexpected",
        "provider": "libvirt",
        "state": "running",
        "memory_mb": 1536,
        "vcpus": 1,
        "disk_paths": [],
        "network": "redrabbit-net-test",
        "ip_address": "127.0.0.1",
        "managed": True,
        "session_id": "session-unexpected",
        "details": {},
    }
    fake.vms["redrabbit-orphan"] = {
        "id": "redrabbit-orphan",
        "name": "redrabbit-orphan",
        "provider": "libvirt",
        "state": "running",
        "memory_mb": 1536,
        "vcpus": 1,
        "disk_paths": [],
        "network": None,
        "ip_address": None,
        "managed": True,
        "session_id": None,
        "details": {},
    }
    report = reconcile_state(db)
    db.refresh(missing)
    db.refresh(unexpected)
    assert missing.status == "error"
    assert unexpected.status == "running"
    assert "session-missing" in report["missing_targets"]
    assert "session-unexpected" in report["unexpected_running"]
    assert any(item["id"] == "redrabbit-orphan" for item in report["orphan_targets"])
    # Orphan resources must never be deleted automatically.
    assert "redrabbit-orphan" in fake.vms
    assert "redrabbit-orphan" not in fake.deleted_vms


def test_api_lifecycle_authorization_and_vm_endpoints(client, auth_headers, other_user_headers, seed, db):
    mark_image_valid(db)
    fake = install_fake_provider()

    created = client.post(
        "/api/v1/sessions", json={"challenge_id": "ssh-basic-audit"}, headers=auth_headers
    )
    assert created.status_code == 201
    session_id = created.json()["id"]

    started = client.post(f"/api/v1/sessions/{session_id}/start", headers=auth_headers)
    assert started.status_code == 200, started.text
    body = started.json()
    assert body["status"] == "running"
    assert body["forwarded_ports"]["22"]
    vm_id = body["vm_id"]
    assert vm_id

    blocked = client.post(f"/api/v1/sessions/{session_id}/stop", headers=other_user_headers)
    assert blocked.status_code == 403

    vms = client.get("/api/v1/vms", headers=auth_headers)
    assert vms.status_code == 200
    assert any(vm["id"] == vm_id for vm in vms.json())

    stop_vm = client.post(f"/api/v1/vms/{vm_id}/stop", headers=auth_headers)
    assert stop_vm.status_code == 200
    assert stop_vm.json()["state"] == "stopped"

    reset_stopped = client.post(f"/api/v1/vms/{vm_id}/reset", headers=auth_headers)
    assert reset_stopped.status_code == 200
    assert reset_stopped.json()["state"] == "stopped"

    start_vm = client.post(f"/api/v1/vms/{vm_id}/start", headers=auth_headers)
    assert start_vm.status_code == 200
    assert start_vm.json()["state"] == "running"

    reset_running = client.post(f"/api/v1/vms/{vm_id}/reset", headers=auth_headers)
    assert reset_running.status_code == 200
    assert reset_running.json()["state"] == "running"

    validate = client.post(
        f"/api/v1/sessions/{session_id}/validate",
        json={"objective_id": "ssh-basic-audit:identify-ssh"},
        headers=auth_headers,
    )
    assert validate.status_code == 200
    assert validate.json()["validation_method"] == "backend_tcp_connect"
    assert validate.json()["status"] in {"passed", "failed"}

    deleted = client.delete(f"/api/v1/sessions/{session_id}", headers=auth_headers)
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/sessions/{session_id}", headers=auth_headers).status_code == 404
    assert vm_id in fake.deleted_vms
