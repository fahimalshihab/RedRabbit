from __future__ import annotations

import inspect
import json

from app.providers.docker_provider import (
    CHALLENGE_LABEL,
    IMAGE_LABEL,
    MANAGED_LABEL,
    SESSION_LABEL,
    DockerProvider,
)
from app.providers.libvirt_provider import LibvirtProvider
from app.providers.virtualbox_provider import VirtualBoxProvider
from app.providers.vmware_provider import VMwareProvider


def test_provider_methods_accept_lifecycle_keyword_arguments():
    for cls in (LibvirtProvider, DockerProvider, VirtualBoxProvider, VMwareProvider):
        reset_params = inspect.signature(cls.reset_vm).parameters
        status_params = inspect.signature(cls.get_vm_status).parameters
        assert "snapshot_name" in reset_params, cls.__name__
        assert "include_ip" in status_params, cls.__name__


class _FakeNetwork:
    name = "redrabbit-net-test"
    attrs = {"Labels": {MANAGED_LABEL: "true"}}


class _FakeContainer:
    def __init__(self, container_id: str, name: str, labels: dict, image: str = "img:latest"):
        self.id = container_id
        self.name = name
        self.labels = labels
        self.status = "running"
        self.removed = False
        self.reloaded = False
        self.attrs = {
            "NetworkSettings": {"Networks": {"redrabbit-net-test": {"IPAddress": "192.168.170.20"}}},
            "HostConfig": {"Memory": 512 * 1024 * 1024, "NanoCpus": 1_000_000_000},
        }
        self.image = type("Image", (), {"tags": [image]})()

    def remove(self, force: bool = False):
        self.removed = True

    def reload(self):
        self.reloaded = True


class _FakeContainers:
    def __init__(self, container: _FakeContainer):
        self.container = container
        self.run_calls: list[tuple[str, dict]] = []

    def get(self, vm_id: str):
        return self.container

    def run(self, image: str, **kwargs):
        self.run_calls.append((image, kwargs))
        new_id = "b" * 64
        new = _FakeContainer(
            new_id,
            kwargs["name"],
            kwargs.get("labels", {}),
            image,
        )
        new.status = "created"
        new.attrs["NetworkSettings"] = self.container.attrs["NetworkSettings"]
        new.attrs["HostConfig"] = {
            "Memory": kwargs.get("mem_limit"),
            "NanoCpus": kwargs.get("nano_cpus"),
        }
        self.container = new
        return new


class _FakeClient:
    def __init__(self, container: _FakeContainer):
        self.containers = _FakeContainers(container)
        self.networks = type("Networks", (), {"_net": _FakeNetwork()})()


def test_docker_reset_recreates_container_and_accepts_lifecycle_kwargs():
    labels = {
        MANAGED_LABEL: "true",
        SESSION_LABEL: "session-1",
        CHALLENGE_LABEL: "challenge-1",
        IMAGE_LABEL: "img:latest",
        "redrabbit.command": json.dumps(["serve"]),
    }
    original = _FakeContainer("a" * 64, "redrabbit-test", labels)
    client = _FakeClient(original)
    provider = DockerProvider()
    provider._client_or_raise = lambda: client  # type: ignore[method-assign]

    status = provider.get_vm_status("a" * 12, include_ip=True)
    assert status["ip_address"] == "192.168.170.20"
    assert status["managed"] is True

    result = provider.reset_vm("a" * 12, snapshot_name="clean")
    assert original.removed is True
    assert result["id"] == "b" * 12
    assert result["method"] == "container_recreate"
    assert len(client.containers.run_calls) == 1
    image, kwargs = client.containers.run_calls[0]
    assert image == "img:latest"
    assert kwargs["name"] == "redrabbit-test"
    assert kwargs["labels"][SESSION_LABEL] == "session-1"
    assert kwargs["labels"][CHALLENGE_LABEL] == "challenge-1"
    assert kwargs["network"] == "redrabbit-net-test"
    assert kwargs["mem_limit"] == 512 * 1024 * 1024
    assert kwargs["nano_cpus"] == 1_000_000_000
    assert kwargs["cap_drop"] == ["ALL"]
    assert kwargs["security_opt"] == ["no-new-privileges:true"]
    assert kwargs["volumes"] == {}
    assert kwargs["ports"] == {}
