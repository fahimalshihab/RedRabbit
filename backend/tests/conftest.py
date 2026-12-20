from __future__ import annotations

import os
import socket
import tempfile
import threading
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

_TEST_DATA = Path(tempfile.mkdtemp(prefix="redrabbit-test-"))
# Force test isolation even when the developer's shell has .env variables exported.
os.environ["REDRABBIT_DATA_DIR"] = str(_TEST_DATA)
os.environ["REDRABBIT_DATABASE_URL"] = f"sqlite:///{_TEST_DATA / 'test.db'}"
os.environ["REDRABBIT_ALLOW_LOCAL_AUTH"] = "true"
os.environ["REDRABBIT_AUTO_RECONCILE"] = "false"
os.environ["REDRABBIT_SERVICE_READY_TIMEOUT_SECONDS"] = "0"
os.environ["REDRABBIT_CONNECTIVITY_MODE"] = "port_forward"
os.environ["REDRABBIT_CHALLENGES_DIR"] = str(Path(__file__).resolve().parents[2] / "challenges")
os.environ["REDRABBIT_IMAGE_MANIFESTS_DIR"] = str(Path(__file__).resolve().parents[2] / "images")
os.environ["REDRABBIT_IMAGES_DIR"] = str(_TEST_DATA / "images")
os.environ["REDRABBIT_IMPORT_DIR"] = str(_TEST_DATA / "inbox")
os.environ["REDRABBIT_PORT_FORWARD_RANGE_START"] = "24000"
os.environ["REDRABBIT_PORT_FORWARD_RANGE_END"] = "24050"


def _prepare_schema() -> None:
    from app.main import run_migrations
    from app.models import (
        AppSetting,
        Challenge,
        Evidence,
        Hint,
        HintHistory,
        Image,
        LabSession,
        Objective,
        ObjectiveProgress,
        Progress,
        Resource,
        User,
        ValidationResult,
    )

    run_migrations()
    from app.database import get_engine

    with get_engine().begin() as conn:
        for model in (
            ValidationResult,
            ObjectiveProgress,
            HintHistory,
            Evidence,
            Resource,
            LabSession,
            Progress,
            Objective,
            Hint,
            Challenge,
            Image,
            AppSetting,
            User,
        ):
            conn.execute(delete(model))


@pytest.fixture(autouse=True)
def clean_database():
    _prepare_schema()
    from app.providers import registry

    registry.reset_providers()
    yield
    registry.reset_providers()


@pytest.fixture()
def db():
    from app.database import get_session_factory

    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def seed(db):
    from app.services.challenge_engine import load_valid_challenge_manifests, sync_challenges_to_db

    sync_challenges_to_db(db, load_valid_challenge_manifests())
    return db


@pytest.fixture()
def client(clean_database):
    from app.main import app

    with TestClient(app, client=("127.0.0.1", 50000)) as test_client:
        yield test_client


@pytest.fixture()
def auth_headers(client):
    response = client.post("/api/v1/auth/local", json={})
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def other_user_headers(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"username": "learner2", "password": "password123", "display_name": "Learner Two"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


class FakeProvider:
    id = "libvirt"
    display_name = "Fake Provider"

    def __init__(self) -> None:
        self.vms: dict[str, dict] = {}
        self.networks: dict[str, dict] = {}
        self.deleted_vms: list[str] = []
        self.deleted_networks: list[str] = []
        self.available = True
        self.target_ip = "127.0.0.1"

    def detect(self):
        return {
            "available": self.available,
            "reason": "fake connected" if self.available else "fake unavailable",
            "version": "0.0",
            "details": {},
        }

    def list_vms(self):
        return list(self.vms.values())

    def create_vm(self, config):
        vm_id = config["name"]
        vm = {
            "id": vm_id,
            "name": vm_id,
            "provider": "libvirt",
            "state": "stopped",
            "memory_mb": config.get("memory_mb", 1536),
            "vcpus": config.get("vcpus", 1),
            "disk_paths": [],
            "network": config.get("network_name"),
            "ip_address": None,
            "managed": True,
            "session_id": config.get("session_id"),
            "details": {"snapshot": "clean"},
        }
        self.vms[vm_id] = vm
        return {**vm, "disk_path": "/fake/disk.qcow2", "base_volume": "base", "snapshot": "clean"}

    def start_vm(self, vm_id):
        self.vms.setdefault(vm_id, {"id": vm_id, "name": vm_id, "managed": True, "session_id": None})
        self.vms[vm_id]["state"] = "running"
        self.vms[vm_id]["ip_address"] = self.target_ip
        return {"id": vm_id, "state": "running"}

    def stop_vm(self, vm_id):
        if vm_id in self.vms:
            self.vms[vm_id]["state"] = "stopped"
        return {"id": vm_id, "state": "stopped"}

    def reset_vm(self, vm_id, snapshot_name="clean"):
        if vm_id in self.vms:
            self.vms[vm_id]["state"] = "stopped"
        return {"id": vm_id, "state": "stopped", "method": "snapshot_restore"}

    def delete_vm(self, vm_id):
        self.vms.pop(vm_id, None)
        self.deleted_vms.append(vm_id)
        return {"id": vm_id, "deleted": True}

    def get_vm_status(self, vm_id, include_ip=False):
        vm = self.vms.get(vm_id)
        if vm is None:
            from app.providers.base import ProviderError

            raise ProviderError(f"VM not found: {vm_id}")
        return dict(vm)

    def import_image(self, image_path, config):
        return {"path": config.get("output_path"), "format": "qcow2"}

    def export_image(self, vm_id, output_format):
        return {"path": f"/fake/{vm_id}.{output_format}", "format": output_format}

    def list_networks(self):
        return list(self.networks.values())

    def get_network(self, name):
        return self.networks.get(name)

    def create_network(self, name, address, netmask, dhcp_start, dhcp_end, lease_hosts=None):
        network = {
            "name": name,
            "active": True,
            "autostart": False,
            "bridge": "rrbrfake",
            "ip": address,
            "netmask": netmask,
            "prefix": "24",
            "forward_mode": "isolated",
            "managed": True,
        }
        self.networks[name] = network
        return {"name": name, "bridge": "rrbrfake"}

    def ensure_network(self, name):
        return self.networks.get(name) or {"name": name, "ip": "192.168.170.1", "prefix": "24"}

    def delete_network(self, name):
        self.networks.pop(name, None)
        self.deleted_networks.append(name)


def install_fake_provider(provider_id: str = "libvirt") -> FakeProvider:
    from app.providers import registry

    fake = FakeProvider()
    registry.override_provider(provider_id, fake)  # type: ignore[arg-type]
    return fake


def mark_image_valid(db) -> None:
    from app.models import Image

    image = db.get(Image, "redrabbit-metasploitable2")
    if image is None:
        image = Image(
            id="redrabbit-metasploitable2",
            name="Metasploitable2",
            version="2.0.0",
            format="qcow2",
            path="/tmp/fake.qcow2",
        )
        db.add(image)
    image.validation_status = "valid"
    image.validation_message = "validated in test"
    image.resources = {"memory_mb": 1536, "vcpus": 1, "disk_gb": 8}
    db.commit()


def make_objective(db, challenge_id: str, key: str, validation: dict, xp: int = 25):
    from app.models import Objective

    objective = Objective(
        id=f"{challenge_id}:{key}",
        challenge_id=challenge_id,
        key=key,
        title=key.replace("-", " ").title(),
        description="test objective",
        xp=xp,
        validation=validation,
    )
    db.add(objective)
    db.commit()
    db.refresh(objective)
    return objective


def make_session(
    db,
    user_id: int,
    challenge_id: str = "ssh-basic-audit",
    provider: str = "libvirt",
    status: str = "running",
    target_ip: str = "127.0.0.1",
    vm_id: str = "redrabbit-testvm",
):
    from app.models import LabSession

    session = LabSession(
        id="session-test-0001",
        user_id=user_id,
        challenge_id=challenge_id,
        status=status,
        provider=provider,
        target_image="redrabbit-metasploitable2",
        vm_name=vm_id,
        vm_id=vm_id,
        network_name="redrabbit-net-test0001",
        target_ip=target_ip,
        connection_mode="port_forward",
        forwarded_ports={},
        connection_instructions={},
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def start_tcp_banner_server(message: bytes):
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", 0))
    server.listen(5)
    port = server.getsockname()[1]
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
                try:
                    if message:
                        conn.sendall(message)
                    else:
                        conn.recv(16)
                except OSError:
                    pass

    thread = threading.Thread(target=serve, daemon=True)
    thread.start()
    return port, server, stop
