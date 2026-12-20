from __future__ import annotations

import logging
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
from typing import Any

from .base import HypervisorProvider, ProviderError, ProviderUnavailableError

logger = logging.getLogger(__name__)
MANAGED_PREFIX = "redrabbit-"


class VirtualBoxProvider(HypervisorProvider):
    id = "virtualbox"
    display_name = "VirtualBox"

    def __init__(self) -> None:
        self.binary = shutil.which("VBoxManage")

    def _run(self, args: list[str], timeout: int = 30) -> subprocess.CompletedProcess:
        if not self.binary:
            raise ProviderUnavailableError("VBoxManage executable was not found")
        try:
            proc = subprocess.run(
                [self.binary, *args], capture_output=True, text=True, timeout=timeout
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise ProviderUnavailableError(f"VBoxManage execution failed: {exc}") from exc
        if proc.returncode != 0:
            raise ProviderError(proc.stderr.strip() or proc.stdout.strip() or "VBoxManage failed")
        return proc

    def detect(self) -> dict[str, Any]:
        if not self.binary:
            return {
                "available": False,
                "reason": "VBoxManage executable was not found",
                "version": None,
                "details": {},
            }
        try:
            version = self._run(["--version"], timeout=10).stdout.strip()
            vms = self._run(["list", "vms"], timeout=10).stdout
            return {
                "available": True,
                "reason": "connected",
                "version": version,
                "details": {"vms_visible": len([l for l in vms.splitlines() if l.strip()])},
            }
        except (ProviderUnavailableError, ProviderError) as exc:
            return {
                "available": False,
                "reason": f"VirtualBox capability check failed: {exc}",
                "version": None,
                "details": {},
            }

    def list_vms(self) -> list[dict[str, Any]]:
        self.detect()
        output = self._run(["list", "vms"]).stdout
        vms: list[dict[str, Any]] = []
        for line in output.splitlines():
            match = re.match(r'^"(.+)"\s+\{([0-9a-fA-F-]+)\}', line.strip())
            if not match:
                continue
            name, uuid_value = match.groups()
            managed = name.startswith(MANAGED_PREFIX)
            state = "unknown"
            memory_mb = None
            vcpus = None
            ip = None
            if managed:
                try:
                    info = self._run(["showvminfo", name, "--machinereadable"]).stdout
                    values = dict(
                        line.split("=", 1) for line in info.splitlines() if "=" in line
                    )
                    state = values.get("VMState", "unknown").strip('"')
                    memory_mb = int(values.get("memory", "0") or 0)
                    vcpus = int(values.get("cpus", "0") or 0)
                    ip = values.get("guestipaddress1", "").strip('"') or None
                except (ProviderError, ValueError):
                    pass
            vms.append(
                {
                    "id": name,
                    "name": name,
                    "provider": self.id,
                    "state": state,
                    "memory_mb": memory_mb,
                    "vcpus": vcpus,
                    "disk_paths": [],
                    "network": None,
                    "ip_address": ip,
                    "managed": managed,
                    "session_id": None,
                    "details": {"uuid": uuid_value},
                }
            )
        return vms

    def _require_managed(self, vm_id: str) -> None:
        if not vm_id.startswith(MANAGED_PREFIX):
            raise ProviderError("Refusing to operate on an unmanaged VirtualBox VM")

    def create_vm(self, config: dict[str, Any]) -> dict[str, Any]:
        self.detect()
        name = config["name"]
        if not name.startswith(MANAGED_PREFIX):
            raise ProviderError("RedRabbit only creates VMs with the redrabbit- prefix")
        memory_mb = int(config.get("memory_mb", 1536))
        vcpus = int(config.get("vcpus", 1))
        base_vdi = config.get("base_image_path")
        if not base_vdi:
            raise ProviderError("VirtualBox create_vm requires a converted VDI/VMDK base image")
        self._run(["createvm", "--name", name, "--ostype", "Ubuntu", "--register"])
        self._run(["modifyvm", name, "--memory", str(memory_mb), "--cpus", str(vcpus), "--ioapic", "on"])
        self._run(["storagectl", name, "--name", "SATA", "--add", "sata"])
        self._run(["storageattach", name, "--storagectl", "SATA", "--port", "0", "--device", "0", "--type", "hdd", "--medium", base_vdi])
        self._run(["modifyvm", name, "--nic1", "hostonly", "--hostonlyadapter1", config.get("network_name", "vboxnet0")])
        return {"id": name, "name": name, "state": "poweroff"}

    def start_vm(self, vm_id: str) -> dict[str, Any]:
        self.detect()
        self._require_managed(vm_id)
        self._run(["startvm", vm_id, "--type", "headless"])
        return {"id": vm_id, "state": "running"}

    def stop_vm(self, vm_id: str) -> dict[str, Any]:
        self.detect()
        self._require_managed(vm_id)
        self._run(["controlvm", vm_id, "poweroff"])
        return {"id": vm_id, "state": "poweroff"}

    def reset_vm(self, vm_id: str, snapshot_name: str = "clean") -> dict[str, Any]:
        self.detect()
        self._require_managed(vm_id)
        self._run(["snapshot", vm_id, "restore", "clean"])
        return {"id": vm_id, "state": "poweroff", "method": "snapshot_restore"}

    def delete_vm(self, vm_id: str) -> dict[str, Any]:
        self.detect()
        self._require_managed(vm_id)
        self._run(["unregistervm", vm_id, "--delete"])
        return {"id": vm_id, "deleted": True}

    def get_vm_status(self, vm_id: str, include_ip: bool = False) -> dict[str, Any]:
        self.detect()
        for vm in self.list_vms():
            if vm["id"] == vm_id:
                return vm
        raise ProviderError(f"VM not found: {vm_id}")

    def import_image(self, image_path: str, config: dict[str, Any]) -> dict[str, Any]:
        self.detect()
        output_path = config.get("output_path")
        if not output_path:
            raise ProviderError("VirtualBox import requires output_path")
        if not shutil.which("qemu-img"):
            raise ProviderError("qemu-img is required for image conversion")
        proc = subprocess.run(
            ["qemu-img", "convert", "-O", "vdi", str(image_path), str(output_path)],
            capture_output=True,
            text=True,
            timeout=3600,
        )
        if proc.returncode != 0:
            raise ProviderError(f"qemu-img VDI conversion failed: {proc.stderr.strip()}")
        return {"path": str(output_path), "format": "vdi"}

    def export_image(self, vm_id: str, output_format: str) -> dict[str, Any]:
        self.detect()
        self._require_managed(vm_id)
        raise ProviderError("VirtualBox export requires a disk path; not implemented for untested host")
