from __future__ import annotations

from threading import Lock
from typing import Any

from .base import HypervisorProvider
from .docker_provider import DockerProvider
from .libvirt_provider import LibvirtProvider
from .virtualbox_provider import VirtualBoxProvider
from .vmware_provider import VMwareProvider

_lock = Lock()
_providers: dict[str, HypervisorProvider] = {}
_overrides: dict[str, HypervisorProvider] = {}

PROVIDER_ORDER = ["libvirt", "docker", "virtualbox", "vmware"]


def _build_defaults() -> dict[str, HypervisorProvider]:
    return {
        "libvirt": LibvirtProvider(),
        "docker": DockerProvider(),
        "virtualbox": VirtualBoxProvider(),
        "vmware": VMwareProvider(),
    }


def get_provider(provider_id: str) -> HypervisorProvider:
    if provider_id in _overrides:
        return _overrides[provider_id]
    with _lock:
        if not _providers:
            _providers.update(_build_defaults())
        provider = _providers.get(provider_id)
        if provider is None:
            raise ValueError(f"Unknown provider: {provider_id}")
        return provider


def list_hypervisors() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for provider_id in PROVIDER_ORDER:
        provider = get_provider(provider_id)
        try:
            detection = provider.detect()
        except Exception as exc:  # keep one broken provider from breaking the endpoint
            detection = {
                "available": False,
                "reason": f"Provider detection raised an error: {exc}",
                "version": None,
                "details": {},
            }
        results.append(
            {
                "id": provider_id,
                "name": provider.display_name,
                "available": bool(detection.get("available")),
                "reason": detection.get("reason", ""),
                "version": detection.get("version"),
                "details": detection.get("details") or {},
            }
        )
    return results


def override_provider(provider_id: str, provider: HypervisorProvider | None) -> None:
    with _lock:
        if provider is None:
            _overrides.pop(provider_id, None)
        else:
            _overrides[provider_id] = provider


def reset_providers() -> None:
    global _providers
    with _lock:
        _providers = {}
        _overrides.clear()
