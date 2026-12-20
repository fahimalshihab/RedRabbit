from __future__ import annotations

import ipaddress
import logging
import socket
from dataclasses import dataclass, field
from typing import Any

from ..config import get_settings
from ..providers import registry
from ..providers.base import ProviderError, ProviderUnavailableError
from .host_info import detect_host_ip

logger = logging.getLogger(__name__)


def _route_subnets() -> list[ipaddress.IPv4Network]:
    networks: list[ipaddress.IPv4Network] = []
    try:
        import psutil

        for _name, addrs in psutil.net_if_addrs().items():
            for addr in addrs:
                if addr.family == socket.AF_INET and addr.netmask:
                    try:
                        networks.append(
                            ipaddress.ip_network(f"{addr.address}/{addr.netmask}", strict=False)
                        )
                    except ValueError:
                        pass
    except Exception:
        pass
    try:
        import subprocess

        proc = subprocess.run(
            ["ip", "-4", "route", "show"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        for line in proc.stdout.splitlines():
            parts = line.split()
            if not parts:
                continue
            dest = parts[0]
            if dest == "default":
                continue
            try:
                networks.append(ipaddress.ip_network(dest, strict=False))
            except ValueError:
                pass
    except Exception:
        pass
    return networks


class NetworkManager:
    def __init__(self, provider_id: str = "libvirt") -> None:
        self.provider_id = provider_id
        self.settings = get_settings()

    def _provider(self):
        return registry.get_provider(self.provider_id)

    def libvirt_networks(self) -> list[dict[str, Any]]:
        provider = self._provider()
        try:
            return provider.list_networks()
        except (ProviderUnavailableError, ProviderError) as exc:
            logger.warning("Unable to list libvirt networks: %s", exc)
            return []

    def existing_networks(self) -> list[dict[str, Any]]:
        subnets: dict[str, dict[str, Any]] = {}
        for net in _route_subnets():
            subnets[str(net)] = {"cidr": str(net), "source": "host_route"}
        for network in self.libvirt_networks():
            ip_addr = network.get("ip")
            if not ip_addr:
                continue
            prefix = network.get("prefix")
            netmask = network.get("netmask")
            try:
                if prefix:
                    cidr = str(ipaddress.ip_network(f"{ip_addr}/{prefix}", strict=False))
                elif netmask:
                    cidr = str(ipaddress.ip_network(f"{ip_addr}/{netmask}", strict=False))
                else:
                    cidr = str(ipaddress.ip_network(f"{ip_addr}/24", strict=False))
            except ValueError:
                continue
            subnets[cidr] = {
                "cidr": cidr,
                "source": f"libvirt:{network['name']}",
                "network_name": network["name"],
                "active": network.get("active"),
                "forward_mode": network.get("forward_mode"),
            }
        return list(subnets.values())

    def conflicts_for(self, cidr: str) -> list[dict[str, Any]]:
        candidate = ipaddress.ip_network(cidr, strict=False)
        conflicts = []
        for existing in self.existing_networks():
            try:
                existing_net = ipaddress.ip_network(existing["cidr"], strict=False)
            except ValueError:
                continue
            if candidate.overlaps(existing_net):
                conflicts.append(existing)
        return conflicts

    def find_free_subnet(self) -> str:
        existing = []
        for entry in self.existing_networks():
            try:
                existing.append(ipaddress.ip_network(entry["cidr"], strict=False))
            except ValueError:
                continue
        for third in range(
            self.settings.network_candidate_start, self.settings.network_candidate_end + 1
        ):
            candidate = ipaddress.ip_network(f"192.168.{third}.0/24")
            if not any(candidate.overlaps(net) for net in existing):
                return str(candidate)
        raise ProviderError("No free isolated lab subnet available in configured range")

    def create_session_network(
        self, session_id: str, mac: str, target_ip: str | None = None
    ) -> dict[str, Any]:
        provider = self._provider()
        network_name = f"redrabbit-net-{session_id[:8]}"
        existing = None
        try:
            existing = provider.get_network(network_name)
        except Exception:
            existing = None
        if existing is not None:
            if hasattr(provider, "ensure_network"):
                existing = provider.ensure_network(network_name)
            ip_addr = existing.get("ip") or "192.168.170.1"
            prefix = existing.get("prefix") or "24"
            net = ipaddress.ip_network(f"{ip_addr}/{prefix}", strict=False)
            return {
                "network_name": network_name,
                "subnet": str(net),
                "gateway": str(net.network_address + 1),
                "target_ip": target_ip or str(net.network_address + 20),
                "bridge": existing.get("bridge"),
                "created": False,
            }
        cidr = self.find_free_subnet()
        network = ipaddress.ip_network(cidr)
        address = str(network.network_address + 1)
        target_ip = target_ip or str(network.network_address + 20)
        result = provider.create_network(
            name=network_name,
            address=address,
            netmask="255.255.255.0",
            dhcp_start=str(network.network_address + 100),
            dhcp_end=str(network.network_address + 150),
            lease_hosts=[{"mac": mac, "name": f"rr-{session_id[:8]}", "ip": target_ip}],
        )
        return {
            "network_name": network_name,
            "subnet": str(network),
            "gateway": address,
            "target_ip": target_ip,
            "bridge": result.get("bridge"),
            "created": True,
        }

    def delete_network(self, network_name: str) -> None:
        if not network_name:
            return
        provider = self._provider()
        try:
            provider.delete_network(network_name)
        except (ProviderUnavailableError, ProviderError) as exc:
            logger.info("Network cleanup for %s skipped: %s", network_name, exc)

    def firewall_script_present(self) -> bool:
        return (self.settings.data_dir.parent / "scripts" / "setup_firewall.sh").exists()

    def status(self) -> dict[str, Any]:
        from pathlib import Path

        firewall_enforced = Path("/run/redrabbit-firewall.active").exists()
        existing = self.existing_networks()
        libvirt_networks = self.libvirt_networks()
        managed = [n for n in existing if str(n.get("network_name", "")).startswith("redrabbit-")]
        conflicts = []
        for network in libvirt_networks:
            cidr = None
            if network.get("ip"):
                try:
                    cidr = str(
                        ipaddress.ip_network(
                            f"{network['ip']}/{network.get('prefix') or network.get('netmask') or '24'}",
                            strict=False,
                        )
                    )
                except ValueError:
                    cidr = None
            if cidr:
                overlaps = [
                    other
                    for other in existing
                    if other.get("source") != f"libvirt:{network['name']}"
                    and ipaddress.ip_network(other["cidr"], strict=False).overlaps(
                        ipaddress.ip_network(cidr, strict=False)
                    )
                ]
                if overlaps:
                    conflicts.append({"network": network["name"], "cidr": cidr, "overlaps": overlaps})
        notes = [
            "Target VM networks use libvirt isolated mode: no bridge to the physical LAN and no outbound internet forwarding.",
            "RedRabbit exposes only allowlisted target service ports through a host-side TCP forwarder bound to explicit ports.",
            "The target's own outbound traffic to host management services is restricted by the privileged firewall script; see scripts/setup_firewall.sh and docs/SECURITY.md.",
            "A private IP address alone is not proof of isolation; connectivity tests should be run from the external learner machine.",
        ]
        return {
            "managed_network": self.settings.lab_network_name,
            "isolated_network_present": bool(managed),
            "subnets": existing,
            "conflicts": conflicts,
            "connectivity_mode": self.settings.connectivity_mode,
            "host_address": self.settings.public_host or detect_host_ip(),
            "firewall_enforced": firewall_enforced,
            "notes": notes,
        }

    def configuration(self) -> dict[str, Any]:
        return {
            "mode": self.settings.connectivity_mode,
            "host_address": self.settings.public_host or detect_host_ip(),
            "lab_network_name": self.settings.lab_network_name,
            "target_subnet": None,
            "allowlisted_service_ports": [],
            "port_forward_range": {
                "start": self.settings.port_forward_range_start,
                "end": self.settings.port_forward_range_end,
            },
            "external_machine_requirements": [
                "A learner-owned Kali Linux or compatible Linux machine with standard security tools.",
                "Reachability to the RedRabbit host address on the forwarded port range (or an approved route to the isolated lab subnet in direct mode).",
                "No attacker VM is created, launched, or managed by RedRabbit.",
            ],
        }


@dataclass
class _ForwardEntry:
    session_id: str
    host_port: int
    target_host: str
    target_port: int
    server: Any = None
    thread: Any = None
    bind_host: str = "0.0.0.0"
    active_connections: int = 0


class _PortForwarder:
    def __init__(self) -> None:
        self._entries: dict[str, list[_ForwardEntry]] = {}
        self._lock = __import__("threading").RLock()

    def _build_server(self, entry: _ForwardEntry):
        import socketserver
        import threading

        target_host = entry.target_host
        target_port = entry.target_port

        class Handler(socketserver.BaseRequestHandler):
            def handle(self) -> None:
                try:
                    upstream = socket.create_connection((target_host, target_port), timeout=5)
                except OSError:
                    return
                sockets = [self.request, upstream]
                try:
                    while True:
                        readable, _, _ = __import__("select").select(sockets, [], [], 30)
                        if not readable:
                            break
                        for sock in readable:
                            data = sock.recv(65536)
                            if not data:
                                return
                            other = upstream if sock is self.request else self.request
                            other.sendall(data)
                except OSError:
                    pass
                finally:
                    try:
                        upstream.close()
                    except OSError:
                        pass

        class Server(socketserver.ThreadingTCPServer):
            allow_reuse_address = False
            daemon_threads = True

        server = Server((entry.bind_host, entry.host_port), Handler)
        server.daemon_threads = True
        return server, threading

    def _port_free(self, bind_host: str, port: int) -> bool:
        probe = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            probe.bind((bind_host, port))
            return True
        except OSError:
            return False
        finally:
            probe.close()

    def start_session_forwards(
        self,
        session_id: str,
        target_host: str,
        target_ports: list[int],
    ) -> dict[int, int]:
        settings = get_settings()
        bind_host = settings.port_forward_bind
        mappings: dict[int, int] = {}
        with self._lock:
            self.stop_session_locked(session_id)
            entries: list[_ForwardEntry] = []
            used_ports: set[int] = set()
            for target_port in sorted(set(target_ports)):
                chosen = None
                for port in range(
                    settings.port_forward_range_start, settings.port_forward_range_end + 1
                ):
                    if port in used_ports or not self._port_free(bind_host, port):
                        continue
                    chosen = port
                    break
                if chosen is None:
                    self.stop_session_locked(session_id)
                    raise ProviderError("No free host port in configured forward range")
                entry = _ForwardEntry(
                    session_id=session_id,
                    host_port=chosen,
                    target_host=target_host,
                    target_port=target_port,
                    bind_host=bind_host,
                )
                server, threading = self._build_server(entry)
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                entry.server = server
                entry.thread = thread
                entries.append(entry)
                used_ports.add(chosen)
                mappings[target_port] = chosen
            self._entries[session_id] = entries
        return mappings

    def stop_session_locked(self, session_id: str) -> None:
        entries = self._entries.pop(session_id, [])
        for entry in entries:
            try:
                if entry.server is not None:
                    entry.server.shutdown()
                    entry.server.server_close()
            except Exception:
                pass

    def stop_session(self, session_id: str) -> None:
        with self._lock:
            self.stop_session_locked(session_id)

    def stop_all(self) -> None:
        with self._lock:
            for session_id in list(self._entries):
                self.stop_session_locked(session_id)

    def active(self) -> dict[str, list[dict[str, Any]]]:
        with self._lock:
            return {
                session_id: [
                    {
                        "host_port": e.host_port,
                        "target_host": e.target_host,
                        "target_port": e.target_port,
                        "bind_host": e.bind_host,
                    }
                    for e in entries
                ]
                for session_id, entries in self._entries.items()
            }


port_forwarder = _PortForwarder()
