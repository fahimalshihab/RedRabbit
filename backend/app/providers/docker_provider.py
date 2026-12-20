from __future__ import annotations

import io
import json
import logging
import tarfile
import uuid
from pathlib import Path
from typing import Any

from ..config import get_settings
from .base import HypervisorProvider, ProviderError, ProviderUnavailableError

logger = logging.getLogger(__name__)
MANAGED_PREFIX = "redrabbit-"
MANAGED_LABEL = "redrabbit.managed"
SESSION_LABEL = "redrabbit.session"
CHALLENGE_LABEL = "redrabbit.challenge"
IMAGE_LABEL = "redrabbit.image"


class DockerProvider(HypervisorProvider):
    id = "docker"
    display_name = "Docker"

    def __init__(self) -> None:
        self._client = None
        self._unavailable_reason: str | None = None

    def _client_or_raise(self):
        if self._client is not None:
            return self._client
        try:
            import docker  # type: ignore
        except ImportError as exc:
            raise ProviderUnavailableError(
                "Docker Python SDK is not installed (pip install docker)"
            ) from exc
        try:
            client = docker.from_env()
            client.ping()
            self._client = client
            return client
        except Exception as exc:  # docker.errors.DockerException and OSError
            self._unavailable_reason = f"Docker daemon connectivity check failed: {exc}"
            raise ProviderUnavailableError(self._unavailable_reason) from exc

    def detect(self) -> dict[str, Any]:
        try:
            client = self._client_or_raise()
            version = client.version().get("Version")
            info = client.info()
            return {
                "available": True,
                "reason": "connected",
                "version": version,
                "details": {
                    "containers": info.get("Containers"),
                    "images": info.get("Images"),
                    "isolation_note": "Docker challenges use isolated internal bridge networks",
                },
            }
        except ProviderUnavailableError as exc:
            return {
                "available": False,
                "reason": str(exc),
                "version": None,
                "details": {},
            }
        except Exception as exc:
            return {
                "available": False,
                "reason": f"Docker capability check failed: {exc}",
                "version": None,
                "details": {},
            }

    def _is_managed(self, container) -> bool:
        labels = container.labels or {}
        return labels.get(MANAGED_LABEL) == "true" or container.name.startswith(MANAGED_PREFIX)

    def _container_to_vm(self, container) -> dict[str, Any]:
        labels = container.labels or {}
        network_names = list((container.attrs.get("NetworkSettings", {}).get("Networks") or {}).keys())
        ip = None
        networks = container.attrs.get("NetworkSettings", {}).get("Networks") or {}
        for net in networks.values():
            if net.get("IPAddress"):
                ip = net["IPAddress"]
                break
        memory_mb = None
        try:
            memory_bytes = container.attrs.get("HostConfig", {}).get("Memory")
            if memory_bytes:
                memory_mb = int(memory_bytes) // (1024 * 1024)
        except (TypeError, ValueError):
            pass
        nano_cpus = container.attrs.get("HostConfig", {}).get("NanoCpus") or 0
        return {
            "id": container.id[:12],
            "name": container.name,
            "provider": self.id,
            "state": container.status,
            "memory_mb": memory_mb,
            "vcpus": (int(nano_cpus) // 1_000_000_000) or None,
            "disk_paths": [],
            "network": network_names[0] if network_names else None,
            "ip_address": ip,
            "managed": self._is_managed(container),
            "session_id": labels.get(SESSION_LABEL),
            "details": {"image": labels.get(IMAGE_LABEL) or getattr(container.image, "tags", None)},
        }

    def list_vms(self) -> list[dict[str, Any]]:
        client = self._client_or_raise()
        try:
            containers = client.containers.list(all=True)
            return [self._container_to_vm(c) for c in containers if self._is_managed(c)]
        except Exception as exc:
            raise ProviderError(f"Unable to list Docker containers: {exc}") from exc

    def _get_container(self, vm_id: str):
        client = self._client_or_raise()
        try:
            return client.containers.get(vm_id)
        except Exception as exc:
            raise ProviderError(f"Container not found: {vm_id}") from exc

    def create_vm(self, config: dict[str, Any]) -> dict[str, Any]:
        client = self._client_or_raise()
        name = config["name"]
        if not name.startswith(MANAGED_PREFIX):
            raise ProviderError("RedRabbit only creates containers with the redrabbit- prefix")
        image = config.get("image") or config.get("image_ref")
        if not image:
            raise ProviderError("Docker challenge requires a container image reference")
        network_name = config.get("network_name")
        if network_name:
            try:
                if client.networks.list(names=[network_name]):
                    pass
                else:
                    client.networks.create(
                        network_name,
                        driver="bridge",
                        internal=True,
                        labels={MANAGED_LABEL: "true"},
                    )
            except Exception as exc:
                raise ProviderError(f"Failed to create isolated Docker network: {exc}") from exc
        memory_mb = int(config.get("memory_mb", 512))
        vcpus = int(config.get("vcpus", 1))
        labels = {
            MANAGED_LABEL: "true",
            SESSION_LABEL: config.get("session_id", ""),
            CHALLENGE_LABEL: config.get("challenge_id", ""),
            IMAGE_LABEL: image,
            "redrabbit.command": json.dumps(config.get("command") or []),
        }
        try:
            container = client.containers.run(
                image,
                command=config.get("command") or None,
                name=name,
                detach=True,
                labels=labels,
                mem_limit=memory_mb * 1024 * 1024,
                nano_cpus=vcpus * 1_000_000_000,
                network=network_name if network_name else "none",
                privileged=False,
                cap_drop=["ALL"],
                security_opt=["no-new-privileges:true"],
                ports={},
                volumes={},
                stdin_open=False,
                tty=False,
            )
        except Exception as exc:
            raise ProviderError(f"Failed to create Docker container: {exc}") from exc
        return {
            "id": container.id[:12],
            "name": container.name,
            "state": container.status,
            "network": network_name,
            "session_id": config.get("session_id"),
        }

    def start_vm(self, vm_id: str) -> dict[str, Any]:
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to start an unmanaged container")
        try:
            container.start()
            container.reload()
            return {"id": container.id[:12], "state": container.status}
        except Exception as exc:
            raise ProviderError(f"Failed to start container: {exc}") from exc

    def stop_vm(self, vm_id: str) -> dict[str, Any]:
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to stop an unmanaged container")
        try:
            container.stop(timeout=10)
            container.reload()
            return {"id": container.id[:12], "state": container.status}
        except Exception as exc:
            raise ProviderError(f"Failed to stop container: {exc}") from exc

    def reset_vm(self, vm_id: str, snapshot_name: str = "clean") -> dict[str, Any]:
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to reset an unmanaged container")
        labels = container.labels or {}
        attrs = container.attrs
        image = labels.get(IMAGE_LABEL)
        name = container.name
        session_id = labels.get(SESSION_LABEL, "")
        challenge_id = labels.get(CHALLENGE_LABEL, "")
        networks = list((attrs.get("NetworkSettings", {}).get("Networks") or {}).keys())
        command = json.loads(labels.get("redrabbit.command") or "[]") or None
        memory_bytes = (attrs.get("HostConfig", {}).get("Memory") or 0) or 512 * 1024 * 1024
        nano_cpus = (attrs.get("HostConfig", {}).get("NanoCpus") or 1_000_000_000) or 1_000_000_000
        try:
            container.remove(force=True)
        except Exception as exc:
            raise ProviderError(f"Failed to remove container during reset: {exc}") from exc
        client = self._client_or_raise()
        try:
            new_container = client.containers.run(
                image,
                command=command,
                name=name,
                detach=True,
                labels={
                    MANAGED_LABEL: "true",
                    SESSION_LABEL: session_id,
                    CHALLENGE_LABEL: challenge_id,
                    IMAGE_LABEL: image or "",
                    "redrabbit.command": json.dumps(command or []),
                },
                mem_limit=int(memory_bytes),
                nano_cpus=int(nano_cpus),
                network=networks[0] if networks else "none",
                privileged=False,
                cap_drop=["ALL"],
                security_opt=["no-new-privileges:true"],
                ports={},
                volumes={},
            )
        except Exception as exc:
            raise ProviderError(f"Failed to recreate container during reset: {exc}") from exc
        try:
            new_container.reload()
        except Exception:
            pass
        return {
            "id": new_container.id[:12],
            "state": new_container.status,
            "method": "container_recreate",
        }

    def delete_vm(self, vm_id: str) -> dict[str, Any]:
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to delete an unmanaged container")
        networks = list((container.attrs.get("NetworkSettings", {}).get("Networks") or {}).keys())
        try:
            container.remove(force=True)
        except Exception as exc:
            raise ProviderError(f"Failed to delete container: {exc}") from exc
        client = self._client_or_raise()
        for network_name in networks:
            if not network_name.startswith(MANAGED_PREFIX):
                continue
            try:
                network = client.networks.get(network_name)
                if (network.attrs.get("Labels") or {}).get(MANAGED_LABEL) == "true":
                    network.remove()
            except Exception as exc:
                logger.warning("Could not remove Docker network %s: %s", network_name, exc)
        return {"id": vm_id, "deleted": True}

    def delete_network(self, name: str) -> None:
        if not name.startswith(MANAGED_PREFIX):
            raise ProviderError("Refusing to delete a network not owned by RedRabbit")
        client = self._client_or_raise()
        try:
            network = client.networks.get(name)
        except Exception as exc:
            raise ProviderError(f"Network not found: {name}") from exc
        if (network.attrs.get("Labels") or {}).get(MANAGED_LABEL) != "true":
            raise ProviderError("Refusing to delete an unmanaged Docker network")
        try:
            network.remove()
        except Exception as exc:
            raise ProviderError(f"Failed to delete Docker network {name}: {exc}") from exc

    def list_networks(self) -> list[dict[str, Any]]:
        client = self._client_or_raise()
        try:
            networks = client.networks.list()
        except Exception as exc:
            raise ProviderError(f"Unable to list Docker networks: {exc}") from exc
        result: list[dict[str, Any]] = []
        for network in networks:
            name = network.name or ""
            labels = network.attrs.get("Labels") or {}
            result.append(
                {
                    "name": name,
                    "active": True,
                    "autostart": False,
                    "bridge": None,
                    "ip": None,
                    "netmask": None,
                    "prefix": None,
                    "forward_mode": "isolated",
                    "managed": labels.get(MANAGED_LABEL) == "true" or name.startswith(MANAGED_PREFIX),
                }
            )
        return result

    def get_vm_status(self, vm_id: str, include_ip: bool = False) -> dict[str, Any]:
        return self._container_to_vm(self._get_container(vm_id))

    def read_file(self, vm_id: str, path: str, max_bytes: int = 1024 * 1024) -> bytes:
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to read files from an unmanaged container")
        try:
            stream, stat = container.get_archive(path)
            data = io.BytesIO()
            for chunk in stream:
                data.write(chunk)
                if data.tell() > max_bytes * 2 + 4096:
                    raise ProviderError("File exceeds read limit")
            data.seek(0)
            with tarfile.open(fileobj=data, mode="r:*") as archive:
                members = [m for m in archive.getmembers() if m.isfile()]
                if not members:
                    raise ProviderError("Path is not a regular file")
                member = members[0]
                if member.size > max_bytes:
                    raise ProviderError("File exceeds read limit")
                handle = archive.extractfile(member)
                if handle is None:
                    raise ProviderError("Unable to read file")
                return handle.read(max_bytes + 1)
        except ProviderError:
            raise
        except Exception as exc:
            raise ProviderError(f"Failed to read container file: {exc}") from exc

    def import_image(self, image_path: str, config: dict[str, Any]) -> dict[str, Any]:
        client = self._client_or_raise()
        source = Path(image_path)
        if not source.is_file():
            raise ProviderError(f"Image source not found: {source}")
        try:
            with source.open("rb") as handle:
                loaded = client.images.load(handle)
            tags = []
            for image in loaded:
                tags.extend(image.tags or [])
            return {"images": tags, "path": str(source), "format": "docker-tar"}
        except Exception as exc:
            raise ProviderError(f"Docker image import failed: {exc}") from exc

    def export_image(self, vm_id: str, output_format: str) -> dict[str, Any]:
        client = self._client_or_raise()
        container = self._get_container(vm_id)
        if not self._is_managed(container):
            raise ProviderError("Refusing to export an unmanaged container")
        if output_format != "tar":
            raise ProviderError("Docker export supports only tar format")
        settings = get_settings()
        export_dir = settings.data_dir / "exports"
        export_dir.mkdir(parents=True, exist_ok=True)
        out = export_dir / f"{container.name}-{uuid.uuid4().hex[:8]}.tar"
        try:
            with out.open("wb") as handle:
                for chunk in container.export(chunk_size=1024 * 1024):
                    handle.write(chunk)
        except Exception as exc:
            out.unlink(missing_ok=True)
            raise ProviderError(f"Docker export failed: {exc}") from exc
        return {"path": str(out), "format": "tar", "size_bytes": out.stat().st_size}
