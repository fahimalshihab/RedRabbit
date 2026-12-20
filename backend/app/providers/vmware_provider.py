from __future__ import annotations

import logging
import shutil
import subprocess

from .base import HypervisorProvider, ProviderError, ProviderUnavailableError

logger = logging.getLogger(__name__)
MANAGED_PREFIX = "redrabbit-"


class VMwareProvider(HypervisorProvider):
    id = "vmware"
    display_name = "VMware Workstation/Fusion (vmrun)"

    def __init__(self) -> None:
        self.binary = shutil.which("vmrun")

    def _run(self, args: list[str], timeout: int = 30) -> subprocess.CompletedProcess:
        if not self.binary:
            raise ProviderUnavailableError("vmrun executable was not found")
        try:
            proc = subprocess.run(
                [self.binary, *args], capture_output=True, text=True, timeout=timeout
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise ProviderUnavailableError(f"vmrun execution failed: {exc}") from exc
        if proc.returncode != 0:
            raise ProviderError(proc.stderr.strip() or proc.stdout.strip() or "vmrun failed")
        return proc

    def detect(self) -> dict:
        if not self.binary:
            return {
                "available": False,
                "reason": "vmrun executable was not found",
                "version": None,
                "details": {},
            }
        try:
            output = self._run(["list"], timeout=10).stdout
            return {
                "available": True,
                "reason": "connected",
                "version": "vmrun",
                "details": {"vms_visible": max(0, len(output.splitlines()) - 1)},
            }
        except (ProviderUnavailableError, ProviderError) as exc:
            return {
                "available": False,
                "reason": f"VMware capability check failed: {exc}",
                "version": None,
                "details": {},
            }

    def list_vms(self) -> list[dict]:
        self.detect()
        output = self._run(["list"]).stdout
        vms: list[dict] = []
        for line in output.splitlines()[1:]:
            path = line.strip()
            if not path:
                continue
            name = path.rsplit("/", 1)[-1].removesuffix(".vmx")
            vms.append(
                {
                    "id": name,
                    "name": name,
                    "provider": self.id,
                    "state": "unknown",
                    "memory_mb": None,
                    "vcpus": None,
                    "disk_paths": [],
                    "network": None,
                    "ip_address": None,
                    "managed": name.startswith(MANAGED_PREFIX),
                    "session_id": None,
                    "details": {"vmx_path": path},
                }
            )
        return vms

    def create_vm(self, config: dict) -> dict:
        self.detect()
        raise ProviderError(
            "VMware VM creation requires a .vmx template and is not supported on this host"
        )

    def _require_managed(self, vm_id: str) -> None:
        if not str(vm_id).startswith(MANAGED_PREFIX):
            raise ProviderError("Refusing to operate on an unmanaged VMware VM")

    def start_vm(self, vm_id: str) -> dict:
        self.detect()
        self._require_managed(vm_id)
        self._run(["start", vm_id, "nogui"])
        return {"id": vm_id, "state": "running"}

    def stop_vm(self, vm_id: str) -> dict:
        self.detect()
        self._require_managed(vm_id)
        self._run(["stop", vm_id, "hard"])
        return {"id": vm_id, "state": "stopped"}

    def reset_vm(self, vm_id: str, snapshot_name: str = "clean") -> dict:
        self.detect()
        self._require_managed(vm_id)
        self._run(["reset", vm_id, "hard"])
        return {"id": vm_id, "state": "running"}

    def delete_vm(self, vm_id: str) -> dict:
        self.detect()
        self._require_managed(vm_id)
        self._run(["deleteVM", vm_id])
        return {"id": vm_id, "deleted": True}

    def get_vm_status(self, vm_id: str, include_ip: bool = False) -> dict:
        self.detect()
        for vm in self.list_vms():
            if vm["id"] == vm_id:
                return vm
        raise ProviderError(f"VM not found: {vm_id}")

    def import_image(self, image_path: str, config: dict) -> dict:
        self.detect()
        if not shutil.which("qemu-img"):
            raise ProviderError("qemu-img is required for image conversion")
        output_path = config.get("output_path")
        if not output_path:
            raise ProviderError("VMware import requires output_path")
        proc = subprocess.run(
            ["qemu-img", "convert", "-O", "vmdk", str(image_path), str(output_path)],
            capture_output=True,
            text=True,
            timeout=3600,
        )
        if proc.returncode != 0:
            raise ProviderError(f"qemu-img VMDK conversion failed: {proc.stderr.strip()}")
        return {"path": str(output_path), "format": "vmdk"}

    def export_image(self, vm_id: str, output_format: str) -> dict:
        self.detect()
        self._require_managed(vm_id)
        raise ProviderError("VMware export is not implemented on this host")
