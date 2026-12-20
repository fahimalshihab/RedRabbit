from __future__ import annotations

import json
import logging
import os
import re
import shutil
import subprocess
import uuid
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

from ..config import get_settings
from .base import HypervisorProvider, ProviderError, ProviderUnavailableError

logger = logging.getLogger(__name__)

try:
    import libvirt  # type: ignore
except ImportError:  # pragma: no cover - optional import handling
    libvirt = None

MANAGED_PREFIX = "redrabbit-"
DESCRIPTION_RE = re.compile(r"RedRabbit managed target\b")


class LibvirtProvider(HypervisorProvider):
    id = "libvirt"
    display_name = "KVM/QEMU (libvirt)"

    def __init__(
        self,
        uri: str | None = None,
        storage_pool: str | None = None,
        connectivity=None,
    ) -> None:
        settings = get_settings()
        self.uri = uri or settings.libvirt_uri
        self.storage_pool = storage_pool or settings.libvirt_storage_pool
        self._conn = None

    def _connect(self):
        if libvirt is None:
            raise ProviderUnavailableError("libvirt Python bindings are not installed")
        try:
            if self._conn is None:
                self._conn = libvirt.open(self.uri)
            if self._conn is None:
                raise ProviderUnavailableError(f"Could not connect to {self.uri}")
            self._conn.getVersion()
            return self._conn
        except ProviderUnavailableError:
            raise
        except libvirt.libvirtError as exc:
            self._conn = None
            raise ProviderUnavailableError(f"libvirt connection to {self.uri} failed: {exc}") from exc

    def detect(self) -> dict[str, Any]:
        if libvirt is None:
            return {
                "available": False,
                "reason": "libvirt Python bindings are not installed",
                "version": None,
                "details": {},
            }
        if not os.path.exists("/dev/kvm"):
            return {
                "available": False,
                "reason": "KVM device /dev/kvm is not present",
                "version": None,
                "details": {},
            }
        if not os.access("/dev/kvm", os.R_OK | os.W_OK):
            return {
                "available": False,
                "reason": "Current user cannot access /dev/kvm",
                "version": None,
                "details": {},
            }
        try:
            conn = self._connect()
        except ProviderUnavailableError as exc:
            return {"available": False, "reason": str(exc), "version": None, "details": {}}
        try:
            version = conn.getLibVersion()
            caps = conn.getCapabilities()
            kvm_supported = "<domain type='kvm'" in caps or 'type="kvm"' in caps
            if not kvm_supported:
                return {
                    "available": False,
                    "reason": "libvirt host capabilities do not advertise KVM",
                    "version": f"{version // 1000000}.{(version // 1000) % 1000}.{version % 1000}",
                    "details": {"uri": self.uri},
                }
            domains = conn.listAllDomains()
            network_count = len(conn.listAllNetworks())
            return {
                "available": True,
                "reason": "connected",
                "version": f"{version // 1000000}.{(version // 1000) % 1000}.{version % 1000}",
                "details": {
                    "uri": self.uri,
                    "kvm": True,
                    "domain_count": len(domains),
                    "network_count": network_count,
                    "storage_pool": self.storage_pool,
                },
            }
        except libvirt.libvirtError as exc:
            return {
                "available": False,
                "reason": f"libvirt capability check failed: {exc}",
                "version": None,
                "details": {"uri": self.uri},
            }

    def _state_string(self, state: int) -> str:
        mapping = {
            libvirt.VIR_DOMAIN_NOSTATE: "nostate",
            libvirt.VIR_DOMAIN_RUNNING: "running",
            libvirt.VIR_DOMAIN_BLOCKED: "blocked",
            libvirt.VIR_DOMAIN_PAUSED: "paused",
            libvirt.VIR_DOMAIN_SHUTDOWN: "shutting_down",
            libvirt.VIR_DOMAIN_SHUTOFF: "stopped",
            libvirt.VIR_DOMAIN_CRASHED: "crashed",
            libvirt.VIR_DOMAIN_PMSUSPENDED: "suspended",
        }
        return mapping.get(state, "unknown")

    def _parse_description(self, description: str | None) -> dict[str, str]:
        result: dict[str, str] = {}
        if not description:
            return result
        for token in description.split():
            if "=" in token:
                key, value = token.split("=", 1)
                result[key] = value
        return result

    def _is_managed(self, name: str, description: str | None) -> bool:
        return name.startswith(MANAGED_PREFIX) or bool(DESCRIPTION_RE.search(description or ""))

    def _domain_description(self, domain) -> str:
        try:
            root = ET.fromstring(domain.XMLDesc(0))
            return root.findtext("description") or ""
        except Exception:
            return ""

    def _domain_to_dict(self, domain, include_ip: bool = False) -> dict[str, Any]:
        xml = ET.fromstring(domain.XMLDesc(0))
        state = self._state_string(domain.state()[0])
        memory_kib = int(xml.findtext("memory") or 0)
        vcpus_text = xml.findtext("vcpu")
        try:
            vcpus = int(vcpus_text) if vcpus_text is not None else 1
        except ValueError:
            vcpus = len(xml.findall("vcpu/placement")) or 1
        if state == "running":
            try:
                vcpus = domain.maxVcpus()
            except Exception:
                pass
        disk_paths = [
            disk.find("source").get("file")
            for disk in xml.findall("devices/disk")
            if disk.get("device") == "disk" and disk.find("source") is not None and disk.find("source").get("file")
        ]
        networks = [
            iface.find("source").get("network")
            for iface in xml.findall("devices/interface")
            if iface.get("type") == "network" and iface.find("source") is not None
        ]
        description = xml.findtext("description") or ""
        meta = self._parse_description(description)
        ip_address = None
        if include_ip and state == "running":
            ip_address = self._discover_ip(domain)
        return {
            "id": domain.name(),
            "name": domain.name(),
            "provider": self.id,
            "state": state,
            "memory_mb": memory_kib // 1024 if memory_kib else None,
            "vcpus": vcpus,
            "disk_paths": disk_paths,
            "network": networks[0] if networks else None,
            "ip_address": ip_address,
            "managed": self._is_managed(domain.name(), description),
            "session_id": meta.get("session"),
            "description": description,
            "details": {
                "uuid": domain.UUIDString(),
                "autostart": bool(domain.autostart()),
                "metadata": meta,
            },
        }

    def _discover_ip(self, domain) -> str | None:
        for source in (
            libvirt.VIR_DOMAIN_INTERFACE_ADDRESSES_SRC_LEASE,
            libvirt.VIR_DOMAIN_INTERFACE_ADDRESSES_SRC_ARP,
        ):
            try:
                addresses = domain.interfaceAddresses(source, 0)
            except libvirt.libvirtError:
                continue
            for iface in addresses.values():
                for addr in iface.get("addrs", []):
                    if addr.get("type") == 0 and addr.get("addr"):
                        return addr["addr"]
        return None

    def list_vms(self) -> list[dict[str, Any]]:
        conn = self._connect()
        result: list[dict[str, Any]] = []
        try:
            for domain in conn.listAllDomains():
                try:
                    result.append(self._domain_to_dict(domain))
                except libvirt.libvirtError as exc:
                    logger.warning("Could not inspect libvirt domain: %s", exc)
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Unable to list libvirt domains: {exc}") from exc
        return result

    def _get_domain(self, vm_id: str):
        conn = self._connect()
        try:
            return conn.lookupByName(vm_id)
        except libvirt.libvirtError as exc:
            raise ProviderError(f"VM not found: {vm_id}") from exc

    def _get_pool(self, conn):
        try:
            return conn.storagePoolLookupByName(self.storage_pool)
        except libvirt.libvirtError as exc:
            raise ProviderError(
                f"Libvirt storage pool '{self.storage_pool}' is not available: {exc}"
            ) from exc

    def _ensure_pool_active(self, pool) -> None:
        if not pool.isActive():
            pool.create(0)

    def _qemu_img_info(self, path: str | Path) -> dict[str, Any]:
        binary = shutil.which("qemu-img")
        if not binary:
            raise ProviderError("qemu-img is required but not installed")
        proc = subprocess.run(
            [binary, "info", "--output=json", str(path)],
            capture_output=True,
            text=True,
            timeout=60,
        )
        if proc.returncode != 0:
            raise ProviderError(f"qemu-img info failed: {proc.stderr.strip()}")
        return json.loads(proc.stdout)

    def _validate_image_id(self, image_id: str) -> str:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,63}", image_id):
            raise ProviderError("Invalid image id")
        return image_id

    def ensure_base_volume(self, image_id: str, source_qcow2_path: str | Path) -> dict[str, Any]:
        image_id = self._validate_image_id(image_id)
        source_path = Path(source_qcow2_path)
        if not source_path.is_file():
            raise ProviderError(f"Base image file does not exist: {source_path}")
        conn = self._connect()
        pool = self._get_pool(conn)
        self._ensure_pool_active(pool)
        volume_name = f"redrabbit-base-{image_id}.qcow2"
        try:
            vol = pool.storageVolLookupByName(volume_name)
            return {"name": volume_name, "path": vol.path(), "created": False}
        except libvirt.libvirtError:
            pass
        info = self._qemu_img_info(source_path)
        virtual_size = int(info.get("virtual-size", source_path.stat().st_size))
        xml = f"""
<volume type='file'>
  <name>{volume_name}</name>
  <capacity unit='bytes'>{virtual_size}</capacity>
  <target>
    <format type='qcow2'/>
  </target>
</volume>
"""
        vol = None
        stream = None
        try:
            vol = pool.createXML(xml, 0)
            file_size = source_path.stat().st_size
            stream = conn.newStream(0)
            vol.upload(stream, 0, file_size, 0)
            with source_path.open("rb") as handle:
                while True:
                    chunk = handle.read(1024 * 1024)
                    if not chunk:
                        break
                    stream.send(chunk)
            stream.finish()
            stream = None
        except libvirt.libvirtError as exc:
            if stream is not None:
                try:
                    stream.abort()
                except Exception:
                    pass
            if vol is not None:
                try:
                    vol.delete(0)
                except Exception:
                    pass
            raise ProviderError(f"Failed to import base image volume into libvirt: {exc}") from exc
        return {"name": volume_name, "path": vol.path(), "created": True}

    def _create_overlay_volume(self, conn, pool, name: str, capacity: int, base_path: str):
        xml = f"""
<volume type='file'>
  <name>{name}</name>
  <capacity unit='bytes'>{capacity}</capacity>
  <target>
    <format type='qcow2'/>
  </target>
  <backingStore type='file'>
    <format type='qcow2'/>
    <path>{base_path}</path>
  </backingStore>
</volume>
"""
        try:
            return pool.createXML(xml, 0)
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to create session disk overlay: {exc}") from exc

    def create_vm(self, config: dict[str, Any]) -> dict[str, Any]:
        name = config["name"]
        if not name.startswith(MANAGED_PREFIX):
            raise ProviderError("RedRabbit only creates VMs with the redrabbit- prefix")
        session_id = config.get("session_id", "")
        challenge_id = config.get("challenge_id", "")
        image_id = self._validate_image_id(config["image_id"])
        memory_mb = int(config.get("memory_mb", 1536))
        vcpus = int(config.get("vcpus", 1))
        network_name = config["network_name"]
        mac = config.get("mac") or "52:54:00:" + ":".join(
            f"{(uuid.uuid4().int >> (8 * i)) & 0xFF:02x}" for i in range(3)
        )
        conn = self._connect()
        pool = self._get_pool(conn)
        self._ensure_pool_active(pool)
        base = self.ensure_base_volume(image_id, config["base_image_path"])
        base_vol = pool.storageVolLookupByName(base["name"])
        capacity = int(base_vol.info()[1])
        disk_name = f"{name}.qcow2"
        try:
            existing = pool.storageVolLookupByName(disk_name)
        except libvirt.libvirtError:
            existing = None
        if existing is not None:
            try:
                existing.delete(0)
            except libvirt.libvirtError as exc:
                raise ProviderError(f"Existing volume for {name} could not be removed: {exc}") from exc
        overlay = self._create_overlay_volume(conn, pool, disk_name, capacity, base["path"])
        disk_path = overlay.path()
        description = (
            f"RedRabbit managed target VM session={session_id} challenge={challenge_id} "
            f"image={image_id}"
        )
        domain_xml = f"""
<domain type='kvm'>
  <name>{name}</name>
  <description>{description}</description>
  <memory unit='MiB'>{memory_mb}</memory>
  <vcpu placement='static'>{vcpus}</vcpu>
  <os>
    <type arch='x86_64' machine='pc'>hvm</type>
    <boot dev='hd'/>
  </os>
  <features>
    <acpi/>
    <apic/>
  </features>
  <cpu mode='custom'>
    <model fallback='allow'>qemu64</model>
  </cpu>
  <clock offset='utc'/>
  <on_poweroff>destroy</on_poweroff>
  <on_reboot>restart</on_reboot>
  <on_crash>destroy</on_crash>
  <devices>
    <emulator>/usr/bin/qemu-system-x86_64</emulator>
    <disk type='file' device='disk'>
      <driver name='qemu' type='qcow2'/>
      <source file='{disk_path}'/>
      <target dev='hda' bus='ide'/>
    </disk>
    <controller type='ide' index='0'/>
    <interface type='network'>
      <mac address='{mac}'/>
      <source network='{network_name}'/>
      <model type='e1000'/>
    </interface>
    <serial type='pty'>
      <target port='0'/>
    </serial>
    <console type='pty'>
      <target type='serial' port='0'/>
    </console>
    <graphics type='vnc' port='-1' autoport='yes' listen='127.0.0.1'/>
    <video>
      <model type='vmvga' vram='16384' heads='1'/>
    </video>
  </devices>
</domain>
"""
        try:
            domain = conn.defineXML(domain_xml)
        except libvirt.libvirtError as exc:
            try:
                overlay.delete(0)
            except Exception:
                pass
            raise ProviderError(f"Failed to define libvirt domain: {exc}") from exc
        snapshot_created = False
        snapshot_name = config.get("snapshot_name", "clean")
        try:
            domain.snapshotCreateXML(
                f"<domainsnapshot><name>{snapshot_name}</name>"
                "<description>RedRabbit clean baseline</description></domainsnapshot>",
                0,
            )
            snapshot_created = True
        except libvirt.libvirtError as exc:
            logger.warning("Could not create clean snapshot for %s: %s", name, exc)
        return {
            "id": domain.name(),
            "name": domain.name(),
            "state": self._state_string(domain.state()[0]),
            "disk_path": disk_path,
            "base_volume": base["name"],
            "base_path": base["path"],
            "mac": mac,
            "snapshot": snapshot_name if snapshot_created else None,
            "session_id": session_id,
        }

    def start_vm(self, vm_id: str) -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to start an unmanaged VM")
        try:
            if domain.state()[0] != libvirt.VIR_DOMAIN_RUNNING:
                domain.create()
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to start VM {vm_id}: {exc}") from exc
        return {"id": vm_id, "state": self._state_string(domain.state()[0])}

    def stop_vm(self, vm_id: str) -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to stop an unmanaged VM")
        if domain.state()[0] == libvirt.VIR_DOMAIN_RUNNING:
            try:
                domain.destroy()
            except libvirt.libvirtError as exc:
                raise ProviderError(f"Failed to stop VM {vm_id}: {exc}") from exc
        return {"id": vm_id, "state": self._state_string(domain.state()[0])}

    def reset_vm(self, vm_id: str, snapshot_name: str = "clean") -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to reset an unmanaged VM")
        if domain.state()[0] == libvirt.VIR_DOMAIN_RUNNING:
            domain.destroy()
        try:
            snapshot = domain.snapshotLookupByName(snapshot_name, 0)
            domain.revertToSnapshot(snapshot, 0)
            return {"id": vm_id, "state": self._state_string(domain.state()[0]), "method": "snapshot_restore"}
        except libvirt.libvirtError as exc:
            logger.warning("Snapshot revert failed for %s: %s; rebuilding overlay", vm_id, exc)
        try:
            xml = ET.fromstring(domain.XMLDesc(0))
            disk_source = xml.find("devices/disk/source")
            disk_path = disk_source.get("file") if disk_source is not None else None
            if not disk_path:
                raise ProviderError("VM has no managed disk to rebuild")
            conn = self._connect()
            pool = self._get_pool(conn)
            self._ensure_pool_active(pool)
            volume = conn.storageVolLookupByPath(disk_path)
            vol_xml = ET.fromstring(volume.XMLDesc(0))
            backing_path = vol_xml.findtext("backingStore/path")
            if not backing_path:
                raise ProviderError("Disk has no backing image to rebuild from")
            capacity = int(volume.info()[1])
            volume_name = volume.name()
            volume.delete(0)
            self._create_overlay_volume(conn, pool, volume_name, capacity, backing_path)
            try:
                domain.snapshotCreateXML(
                    f"<domainsnapshot><name>{snapshot_name}</name>"
                    "<description>RedRabbit clean baseline</description></domainsnapshot>",
                    0,
                )
            except libvirt.libvirtError:
                pass
            return {"id": vm_id, "state": self._state_string(domain.state()[0]), "method": "overlay_rebuild"}
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to reset VM {vm_id}: {exc}") from exc

    def delete_vm(self, vm_id: str) -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to delete an unmanaged VM")
        try:
            if domain.state()[0] == libvirt.VIR_DOMAIN_RUNNING:
                domain.destroy()
        except libvirt.libvirtError:
            pass
        disk_path = None
        try:
            xml = ET.fromstring(domain.XMLDesc(0))
            source = xml.find("devices/disk/source")
            disk_path = source.get("file") if source is not None else None
        except libvirt.libvirtError:
            pass
        flags = libvirt.VIR_DOMAIN_UNDEFINE_SNAPSHOTS_METADATA
        try:
            domain.undefineFlags(flags)
        except libvirt.libvirtError:
            try:
                domain.undefine()
            except libvirt.libvirtError as exc:
                raise ProviderError(f"Failed to undefine VM {vm_id}: {exc}") from exc
        if disk_path:
            try:
                conn = self._connect()
                pool = self._get_pool(conn)
                volume = conn.storageVolLookupByPath(disk_path)
                if volume.name().startswith(f"{MANAGED_PREFIX}"):
                    volume.delete(0)
            except libvirt.libvirtError as exc:
                logger.warning("Could not delete disk for %s: %s", vm_id, exc)
        return {"id": vm_id, "deleted": True}

    def get_vm_status(self, vm_id: str, include_ip: bool = True) -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        return self._domain_to_dict(domain, include_ip=include_ip)

    def discover_ip(self, vm_id: str) -> str | None:
        domain = self._get_domain(vm_id)
        return self._discover_ip(domain)

    def read_guest_file(self, vm_id: str, path: str, max_bytes: int = 262144) -> bytes:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to read files from an unmanaged VM")
        if not path.startswith("/") or ".." in path.split("/") or "\x00" in path:
            raise ProviderError("Unsafe guest file path")
        handle = None
        try:
            opened = json.loads(
                domain.qemuAgentCommand(
                    json.dumps({"execute": "guest-file-open", "arguments": {"path": path, "mode": "r"}}),
                    10,
                    0,
                )
            )
            handle = opened.get("return")
            if handle is None:
                raise ProviderError("Guest agent did not return a file handle")
            chunks: list[bytes] = []
            total = 0
            while total < max_bytes:
                result = json.loads(
                    domain.qemuAgentCommand(
                        json.dumps(
                            {
                                "execute": "guest-file-read",
                                "arguments": {"handle": handle, "count": min(65536, max_bytes - total)},
                            }
                        ),
                        10,
                        0,
                    )
                )
                payload = result.get("return") or {}
                import base64

                data = base64.b64decode(payload.get("buf", ""))
                chunks.append(data)
                total += len(data)
                if payload.get("eof") or not data:
                    break
            if total > max_bytes:
                raise ProviderError("Guest file exceeds read limit")
            return b"".join(chunks)
        except libvirt.libvirtError as exc:
            raise ProviderError(
                f"Restricted guest agent file read failed (guest agent may not be installed): {exc}"
            ) from exc
        except (ValueError, KeyError) as exc:
            raise ProviderError(f"Invalid guest agent response: {exc}") from exc
        finally:
            if handle is not None:
                try:
                    domain.qemuAgentCommand(
                        json.dumps({"execute": "guest-file-close", "arguments": {"handle": handle}}),
                        10,
                        0,
                    )
                except Exception:
                    pass

    def import_image(self, image_path: str, config: dict[str, Any]) -> dict[str, Any]:
        source = Path(image_path)
        if not source.is_file():
            raise ProviderError(f"Image source not found: {source}")
        output_path = Path(config["output_path"])
        output_path.parent.mkdir(parents=True, exist_ok=True)
        expected_format = config.get("source_format", "vmdk")
        info = self._qemu_img_info(source)
        detected = info.get("format")
        if expected_format and detected != expected_format:
            raise ProviderError(
                f"Image format mismatch: expected {expected_format}, detected {detected}"
            )
        binary = shutil.which("qemu-img")
        if not binary:
            raise ProviderError("qemu-img is required but not installed")
        proc = subprocess.run(
            [binary, "convert", "-f", detected, "-O", "qcow2", str(source), str(output_path)],
            capture_output=True,
            text=True,
            timeout=3600,
        )
        if proc.returncode != 0:
            if output_path.exists():
                output_path.unlink(missing_ok=True)
            raise ProviderError(f"qemu-img convert failed: {proc.stderr.strip()}")
        return {
            "path": str(output_path),
            "format": "qcow2",
            "source_format": detected,
            "size_bytes": output_path.stat().st_size,
            "virtual_size": int(self._qemu_img_info(output_path).get("virtual-size", 0)),
        }

    def export_image(self, vm_id: str, output_format: str, output_path: str | None = None) -> dict[str, Any]:
        domain = self._get_domain(vm_id)
        if not self._is_managed(domain.name(), self._domain_description(domain)):
            raise ProviderError("Refusing to export an unmanaged VM")
        xml = ET.fromstring(domain.XMLDesc(0))
        source = xml.find("devices/disk/source")
        disk_path = source.get("file") if source is not None else None
        if not disk_path:
            raise ProviderError("VM has no disk to export")
        if not output_path:
            raise ProviderError("output_path is required for export")
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        binary = shutil.which("qemu-img")
        if not binary:
            raise ProviderError("qemu-img is required but not installed")
        proc = subprocess.run(
            [binary, "convert", "-f", "qcow2", "-O", output_format, disk_path, str(out)],
            capture_output=True,
            text=True,
            timeout=3600,
        )
        if proc.returncode != 0:
            if out.exists():
                out.unlink(missing_ok=True)
            raise ProviderError(f"qemu-img export failed: {proc.stderr.strip()}")
        return {"path": str(out), "format": output_format, "size_bytes": out.stat().st_size}

    def list_networks(self) -> list[dict[str, Any]]:
        conn = self._connect()
        networks: list[dict[str, Any]] = []
        try:
            for network in conn.listAllNetworks():
                xml = ET.fromstring(network.XMLDesc(0))
                ip = xml.find("ip")
                networks.append(
                    {
                        "name": network.name(),
                        "active": bool(network.isActive()),
                        "autostart": bool(network.autostart()),
                        "bridge": (xml.find("bridge").get("name") if xml.find("bridge") is not None else None),
                        "ip": ip.get("address") if ip is not None else None,
                        "netmask": ip.get("netmask") if ip is not None else None,
                        "prefix": ip.get("prefix") if ip is not None else None,
                        "forward_mode": (
                            xml.find("forward").get("mode") if xml.find("forward") is not None else "isolated"
                        ),
                        "managed": network.name().startswith(MANAGED_PREFIX)
                        or network.name() == get_settings().lab_network_name,
                    }
                )
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Unable to list libvirt networks: {exc}") from exc
        return networks

    def _bridge_name_for(self, name: str) -> str:
        suffix = name.removeprefix("redrabbit-net-").removeprefix("redrabbit-")
        safe = re.sub(r"[^a-zA-Z0-9]", "", suffix)
        return f"rrbr{safe}"[:15]

    def ensure_network(self, name: str) -> dict[str, Any]:
        conn = self._connect()
        try:
            network = conn.networkLookupByName(name)
            if not network.isActive():
                network.create()
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to activate network {name}: {exc}") from exc
        details = self.get_network(name)
        if details is None:
            raise ProviderError(f"Network {name} disappeared after activation")
        return details

    def create_network(
        self,
        name: str,
        address: str,
        netmask: str,
        dhcp_start: str,
        dhcp_end: str,
        lease_hosts: list[dict[str, str]] | None = None,
    ) -> dict[str, Any]:
        conn = self._connect()
        hosts_xml = ""
        for lease in lease_hosts or []:
            hosts_xml += (
                f"<host mac='{lease['mac']}' name='{lease.get('name', 'target')}' "
                f"ip='{lease['ip']}'/>"
            )
        bridge_name = self._bridge_name_for(name)
        xml = f"""
<network>
  <name>{name}</name>
  <description>RedRabbit managed isolated target network</description>
  <bridge name='{bridge_name}' stp='on' delay='0'/>
  <dns enable='no'/>
  <ip address='{address}' netmask='{netmask}'>
    <dhcp>
      <range start='{dhcp_start}' end='{dhcp_end}'/>
      {hosts_xml}
    </dhcp>
  </ip>
</network>
"""
        try:
            network = conn.networkDefineXML(xml)
            if not network.isActive():
                network.create()
            return {"name": network.name(), "bridge": network.bridgeName()}
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to create isolated libvirt network {name}: {exc}") from exc

    def delete_network(self, name: str) -> None:
        if not name.startswith(MANAGED_PREFIX) and name != get_settings().lab_network_name:
            raise ProviderError("Refusing to delete a network not owned by RedRabbit")
        conn = self._connect()
        try:
            network = conn.networkLookupByName(name)
            if network.isActive():
                network.destroy()
            network.undefine()
        except libvirt.libvirtError as exc:
            raise ProviderError(f"Failed to delete network {name}: {exc}") from exc

    def network_exists(self, name: str) -> bool:
        conn = self._connect()
        try:
            conn.networkLookupByName(name)
            return True
        except libvirt.libvirtError:
            return False

    def get_network(self, name: str) -> dict[str, Any] | None:
        for network in self.list_networks():
            if network["name"] == name:
                return network
        return None

    def is_vm_managed(self, vm_id: str) -> bool:
        domain = self._get_domain(vm_id)
        return self._is_managed(domain.name(), self._domain_description(domain))
