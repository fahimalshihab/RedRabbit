from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class ProviderError(Exception):
    pass


class ProviderUnavailableError(ProviderError):
    pass


class HypervisorProvider(ABC):
    id: str = "base"
    display_name: str = "Base Provider"

    @abstractmethod
    def detect(self) -> dict[str, Any]:
        pass

    @abstractmethod
    def list_vms(self) -> list[dict[str, Any]]:
        pass

    @abstractmethod
    def create_vm(self, config: dict[str, Any]) -> dict[str, Any]:
        pass

    @abstractmethod
    def start_vm(self, vm_id: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def stop_vm(self, vm_id: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def reset_vm(self, vm_id: str, snapshot_name: str = "clean") -> dict[str, Any]:
        pass

    @abstractmethod
    def delete_vm(self, vm_id: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def get_vm_status(self, vm_id: str, include_ip: bool = False) -> dict[str, Any]:
        pass

    @abstractmethod
    def import_image(self, image_path: str, config: dict[str, Any]) -> dict[str, Any]:
        pass

    @abstractmethod
    def export_image(self, vm_id: str, output_format: str) -> dict[str, Any]:
        pass
