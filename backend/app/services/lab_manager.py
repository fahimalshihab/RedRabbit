from __future__ import annotations

import hashlib
import logging
import socket
import time
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import (
    Challenge,
    Image,
    LabSession,
    Objective,
    ObjectiveProgress,
    Resource,
    ValidationResult,
)
from ..providers import registry
from ..providers.base import ProviderError, ProviderUnavailableError
from .challenge_engine import template_commands
from .host_info import detect_host_ip
from .network_manager import NetworkManager, port_forwarder
from . import progress_service
from .validation_engine import objective_service_ports

logger = logging.getLogger(__name__)


class SessionError(Exception):
    pass


class SessionNotFound(SessionError):
    pass


class SessionOwnershipError(SessionError):
    pass


class SessionStateError(SessionError):
    pass


def _now() -> datetime:
    return datetime.now(timezone.utc)


def session_mac(session_id: str) -> str:
    digest = hashlib.sha256(session_id.encode()).hexdigest()
    return "52:54:00:" + ":".join(digest[i : i + 2] for i in (0, 2, 4))


def _build_instructions(
    session: LabSession,
    challenge: Challenge,
    service_ports: list[int],
    host_address: str,
    mode: str,
    ip_verified: bool,
) -> dict[str, Any]:
    forwarded = session.forwarded_ports or {}
    ports_map = {str(port): int(fwd) for port, fwd in forwarded.items()}
    commands: list[dict[str, str]] = []
    notes: list[str] = []
    if mode in ("port_forward", "both"):
        for target_port, host_port in sorted(ports_map.items(), key=lambda item: int(item[0])):
            commands.append(
                {
                    "label": f"Probe forwarded service port {target_port}",
                    "command": f"nmap -sV -p {host_port} {host_address}",
                    "description": f"Target TCP {target_port} is forwarded to {host_address}:{host_port}.",
                }
            )
            if int(target_port) == 22:
                commands.append(
                    {
                        "label": "SSH via forwarded port",
                        "command": f"ssh msfadmin@{host_address} -p {host_port}",
                        "description": "Agentless external SSH client instruction; run from your own machine.",
                    }
                )
        if ports_map:
            notes.append(
                "Only allowlisted service ports are forwarded by a host-side TCP forwarder: "
                + ", ".join(f"target {t} -> {host_address}:{h}" for t, h in ports_map.items())
                + "."
            )
    if mode in ("direct", "both"):
        joined = ",".join(str(p) for p in service_ports) if service_ports else "22"
        if session.target_ip:
            commands.append(
                {
                    "label": "Direct target probe",
                    "command": f"nmap -sV -p {joined} {session.target_ip}",
                    "description": "Requires an approved route/VPN from your attack machine to the isolated lab subnet.",
                }
            )
        notes.append(
            "Direct routed mode requires an explicitly configured interface, route, or VPN from your "
            "external machine to the isolated target subnet. The private target IP is not assumed to be reachable."
        )
    notes.append(
        "Run all commands manually from your own external Kali/Linux machine. RedRabbit does not "
        "create, launch, or manage an attacker machine and never executes learner commands."
    )
    notes.append(
        "The target subnet is isolated from the physical LAN and has no outbound internet forwarding."
    )
    if session.target_ip:
        notes.append(
            f"Target IP {session.target_ip} was "
            + ("confirmed from the libvirt DHCP lease." if ip_verified else "reserved by configured DHCP host mapping; lease confirmation is still pending.")
        )
    raw_suggested = list(challenge.suggested_commands or [])
    if mode == "port_forward":
        raw_suggested = [
            command for command in raw_suggested if "{target_ip}" not in command.get("command", "")
        ]
    suggested = template_commands(
        raw_suggested,
        session.target_ip,
        host_address,
        {int(port): int(fwd) for port, fwd in ports_map.items()},
    )
    return {
        "mode": mode,
        "host": host_address,
        "target_ip": session.target_ip,
        "ports": ports_map,
        "commands": commands,
        "notes": notes,
        "suggested_commands": suggested,
    }


class LabManager:
    def __init__(self) -> None:
        self.settings = get_settings()

    def get_session(self, db: Session, session_id: str, user_id: int | None = None) -> LabSession:
        session = db.get(LabSession, session_id)
        if session is None:
            raise SessionNotFound("Session not found")
        if user_id is not None and session.user_id != user_id:
            raise SessionOwnershipError("You do not own this session")
        return session

    def create_session(self, db: Session, user_id: int, challenge_id: str) -> LabSession:
        challenge = db.get(Challenge, challenge_id)
        if challenge is None or not challenge.enabled:
            raise SessionStateError("Challenge not found or disabled")
        session = LabSession(
            id=str(uuid.uuid4()),
            user_id=user_id,
            challenge_id=challenge.id,
            status="created",
            provider=challenge.provider,
            target_image=challenge.target_image,
            connection_mode=self.settings.connectivity_mode,
            vm_name="",
            network_name="",
            forwarded_ports={},
            connection_instructions={},
        )
        db.add(session)
        db.commit()
        db.refresh(session)
        return session

    def _add_resource(
        self,
        db: Session,
        session: LabSession,
        provider_id: str,
        kind: str,
        external_id: str,
        details: dict[str, Any] | None = None,
    ) -> Resource:
        existing = db.scalar(
            select(Resource).where(
                Resource.session_id == session.id,
                Resource.kind == kind,
                Resource.external_id == external_id,
            )
        )
        if existing is not None:
            existing.details = details or existing.details
            existing.owned = True
            return existing
        resource = Resource(
            session_id=session.id,
            provider=provider_id,
            kind=kind,
            external_id=external_id,
            owned=True,
            details=details or {},
        )
        db.add(resource)
        return resource

    def _wait_for_service_ready(
        self, target_ip: str | None, port: int | None, timeout_seconds: int
    ) -> bool:
        if not target_ip or not port or timeout_seconds <= 0:
            return False
        deadline = time.monotonic() + timeout_seconds
        while True:
            try:
                with socket.create_connection((target_ip, port), timeout=2.0):
                    return True
            except OSError:
                pass
            if time.monotonic() >= deadline:
                return False
            time.sleep(1.0)

    def _discover_target_ip(
        self, provider, vm_id: str, expected_ip: str | None, timeout_seconds: int
    ) -> tuple[str | None, bool]:
        deadline = time.monotonic() + timeout_seconds
        while True:
            try:
                status = provider.get_vm_status(vm_id, include_ip=True)
                discovered = status.get("ip_address")
                if discovered:
                    return discovered, True
            except ProviderError:
                pass
            if time.monotonic() >= deadline:
                break
            time.sleep(1.0)
        return expected_ip, False

    def start_session(self, db: Session, session: LabSession) -> LabSession:
        if session.status == "running":
            return session
        provider = None
        challenge = db.get(Challenge, session.challenge_id)
        if challenge is None:
            raise SessionStateError("Challenge definition is missing")
        image = db.get(Image, session.target_image)
        if image is None or image.validation_status != "valid":
            raise SessionStateError(
                "Required target image is not imported or is not valid. "
                "Import the image from the Image Library before starting a lab."
            )
        try:
            provider = registry.get_provider(session.provider)
        except ValueError as exc:
            raise SessionStateError(str(exc)) from exc
        detection = provider.detect()
        if not detection.get("available"):
            raise SessionStateError(
                f"Provider '{session.provider}' is unavailable: {detection.get('reason', 'unknown reason')}"
            )
        objectives = db.scalars(
            select(Objective).where(Objective.challenge_id == challenge.id)
        ).all()
        service_ports = objective_service_ports(list(objectives))
        session.status = "starting"
        session.error_message = None
        db.commit()
        created_vm = False
        vm_id = session.vm_id
        network_created = False
        try:
            name = f"redrabbit-{session.id[:8]}"
            mac = session_mac(session.id)
            ip_verified = False
            expected_ip = None
            if session.provider == "libvirt":
                network_manager = NetworkManager("libvirt")
                if session.network_name:
                    existing_net = provider.get_network(session.network_name)
                    if existing_net is not None:
                        if hasattr(provider, "ensure_network"):
                            provider.ensure_network(session.network_name)
                        net = {
                            "network_name": session.network_name,
                            "target_ip": session.target_ip or existing_net.get("ip", "192.168.170.1").rsplit(".", 1)[0] + ".20",
                            "created": False,
                        }
                    else:
                        net = network_manager.create_session_network(session.id, mac)
                        network_created = True
                else:
                    net = network_manager.create_session_network(session.id, mac)
                    network_created = True
                session.network_name = net["network_name"]
                expected_ip = net.get("target_ip")
                self._add_resource(
                    db,
                    session,
                    "libvirt",
                    "network",
                    net["network_name"],
                    {"subnet": net.get("subnet"), "bridge": net.get("bridge"), "isolated": True},
                )
                existing_vm = None
                if vm_id:
                    try:
                        existing_vm = provider.get_vm_status(vm_id, include_ip=False)
                    except ProviderError:
                        existing_vm = None
                if existing_vm is None:
                    resources = image.resources or image.metadata_json or {}
                    memory_mb = int(resources.get("memory_mb", 1536))
                    vcpus = int(resources.get("vcpus", 1))
                    vm = provider.create_vm(
                        {
                            "name": name,
                            "session_id": session.id,
                            "challenge_id": challenge.id,
                            "image_id": session.target_image,
                            "base_image_path": image.path,
                            "network_name": session.network_name,
                            "mac": mac,
                            "memory_mb": memory_mb,
                            "vcpus": vcpus,
                            "snapshot_name": "clean",
                        }
                    )
                    vm_id = vm["id"]
                    created_vm = True
                    self._add_resource(
                        db,
                        session,
                        "libvirt",
                        "vm",
                        vm_id,
                        {
                            "disk_path": vm.get("disk_path"),
                            "base_volume": vm.get("base_volume"),
                            "memory_mb": memory_mb,
                            "vcpus": vcpus,
                            "snapshot": vm.get("snapshot"),
                        },
                    )
                provider.start_vm(vm_id)
                session.vm_id = vm_id
                session.vm_name = name
                discovered, ip_verified = self._discover_target_ip(
                    provider,
                    vm_id,
                    expected_ip,
                    self.settings.target_ip_timeout_seconds,
                )
                session.target_ip = discovered or expected_ip
            elif session.provider == "docker":
                network_name = session.network_name or f"redrabbit-net-{session.id[:8]}"
                existing_vm = None
                if vm_id:
                    try:
                        existing_vm = provider.get_vm_status(vm_id)
                    except ProviderError:
                        existing_vm = None
                if existing_vm is None:
                    docker_image = (image.metadata_json or {}).get("docker_image") or image.name
                    vm = provider.create_vm(
                        {
                            "name": name,
                            "session_id": session.id,
                            "challenge_id": challenge.id,
                            "image": docker_image,
                            "network_name": network_name,
                            "memory_mb": int((image.resources or {}).get("memory_mb", 512)),
                            "vcpus": int((image.resources or {}).get("vcpus", 1)),
                        }
                    )
                    vm_id = vm["id"]
                    created_vm = True
                    self._add_resource(db, session, "docker", "vm", vm_id, {})
                provider.start_vm(vm_id)
                session.vm_id = vm_id
                session.vm_name = name
                session.network_name = network_name
                status = provider.get_vm_status(vm_id)
                session.target_ip = status.get("ip_address")
                expected_ip = session.target_ip
                ip_verified = bool(session.target_ip)
                self._add_resource(db, session, "docker", "network", network_name, {"internal": True})
            else:
                raise SessionStateError(
                    f"Challenge provider '{session.provider}' is not implemented for lifecycle operations"
                )
            ready_port = sorted(service_ports)[0] if service_ports else None
            if ready_port and session.target_ip:
                self._wait_for_service_ready(
                    session.target_ip,
                    ready_port,
                    self.settings.service_ready_timeout_seconds,
                )
            host_address = self.settings.public_host or detect_host_ip()
            mode = self.settings.connectivity_mode
            forwarded: dict[str, int] = {}
            if mode in ("port_forward", "both"):
                if not session.target_ip:
                    raise SessionStateError("Target IP address could not be determined")
                if service_ports:
                    mapping = port_forwarder.start_session_forwards(
                        session.id, session.target_ip, service_ports
                    )
                    forwarded = {str(k): v for k, v in mapping.items()}
                    for target_port, host_port in mapping.items():
                        self._add_resource(
                            db,
                            session,
                            session.provider,
                            "port_forward",
                            f"{host_address}:{host_port}->{session.target_ip}:{target_port}",
                            {"target_port": target_port, "host_port": host_port, "bind": self.settings.port_forward_bind},
                        )
            session.forwarded_ports = forwarded
            session.host_address = host_address
            session.connection_mode = mode
            session.connection_instructions = _build_instructions(
                session, challenge, service_ports, host_address, mode, ip_verified
            )
            session.status = "running"
            session.started_at = session.started_at or _now()
            session.stopped_at = None
            session.updated_at = _now()
            db.commit()
            db.refresh(session)
            progress_service.recompute_progress(db, session.user_id, session.challenge_id)
            return session
        except Exception as exc:
            logger.exception("Failed to start session %s", session.id)
            port_forwarder.stop_session(session.id)
            try:
                if provider is not None:
                    if session.provider == "libvirt":
                        if created_vm and vm_id:
                            try:
                                provider.delete_vm(vm_id)
                            except Exception:
                                pass
                        elif vm_id:
                            try:
                                provider.stop_vm(vm_id)
                            except Exception:
                                pass
                        if network_created and session.network_name:
                            NetworkManager("libvirt").delete_network(session.network_name)
                    elif session.provider == "docker":
                        if created_vm and vm_id:
                            try:
                                provider.delete_vm(vm_id)
                            except Exception:
                                pass
                        elif vm_id:
                            try:
                                provider.stop_vm(vm_id)
                            except Exception:
                                pass
                        if session.network_name:
                            try:
                                provider.delete_network(session.network_name)
                            except Exception:
                                pass
            except Exception:
                logger.exception("Cleanup after failed start also failed for %s", session.id)
            session.status = "error"
            session.error_message = str(exc)[:2000]
            session.updated_at = _now()
            db.commit()
            if isinstance(exc, SessionError):
                raise
            raise SessionStateError(f"Failed to start target: {exc}") from exc

    def stop_session(self, db: Session, session: LabSession) -> LabSession:
        if session.status in ("stopped", "created"):
            return session
        port_forwarder.stop_session(session.id)
        if session.vm_id:
            try:
                provider = registry.get_provider(session.provider)
                try:
                    provider.stop_vm(session.vm_id)
                except ProviderError as exc:
                    if "not found" not in str(exc).lower():
                        raise
            except (ProviderError, ProviderUnavailableError, ValueError) as exc:
                session.status = "error"
                session.error_message = f"Failed to stop target: {exc}"[:2000]
                db.commit()
                raise SessionStateError(f"Failed to stop target: {exc}") from exc
        session.status = "stopped"
        session.stopped_at = _now()
        session.updated_at = _now()
        db.commit()
        db.refresh(session)
        return session

    def reset_session(self, db: Session, session: LabSession) -> LabSession:
        challenge = db.get(Challenge, session.challenge_id)
        if challenge is None:
            raise SessionStateError("Challenge definition is missing")
        if not session.vm_id:
            raise SessionStateError("No target VM exists for this session; start the session first")
        was_running = session.status in ("running", "starting")
        port_forwarder.stop_session(session.id)
        provider = registry.get_provider(session.provider)
        try:
            result = provider.reset_vm(session.vm_id, snapshot_name="clean")
            new_vm_id = result.get("id") or session.vm_id
            if new_vm_id != session.vm_id:
                old_vm_id = session.vm_id
                session.vm_id = new_vm_id
                resource = db.scalar(
                    select(Resource).where(
                        Resource.session_id == session.id,
                        Resource.kind == "vm",
                        Resource.external_id == old_vm_id,
                    )
                )
                if resource is not None:
                    resource.external_id = new_vm_id
            if was_running:
                if session.provider == "libvirt" and session.network_name:
                    try:
                        provider.ensure_network(session.network_name)
                    except Exception:
                        pass
                provider.start_vm(session.vm_id)
                discovered, ip_verified = self._discover_target_ip(
                    provider,
                    session.vm_id,
                    session.target_ip,
                    self.settings.target_ip_timeout_seconds,
                )
                if discovered:
                    session.target_ip = discovered
                objectives = db.scalars(
                    select(Objective).where(Objective.challenge_id == challenge.id)
                ).all()
                service_ports = objective_service_ports(list(objectives))
                ready_port = sorted(service_ports)[0] if service_ports else None
                if ready_port and session.target_ip:
                    self._wait_for_service_ready(
                        session.target_ip,
                        ready_port,
                        self.settings.service_ready_timeout_seconds,
                    )
                host_address = session.host_address or self.settings.public_host or detect_host_ip()
                mode = session.connection_mode or self.settings.connectivity_mode
                forwarded: dict[str, int] = {}
                if mode in ("port_forward", "both") and service_ports and session.target_ip:
                    for old_resource in db.scalars(
                        select(Resource).where(
                            Resource.session_id == session.id,
                            Resource.kind == "port_forward",
                        )
                    ).all():
                        db.delete(old_resource)
                    db.flush()
                    mapping = port_forwarder.start_session_forwards(
                        session.id, session.target_ip, service_ports
                    )
                    forwarded = {str(k): v for k, v in mapping.items()}
                    for target_port, host_port in mapping.items():
                        self._add_resource(
                            db,
                            session,
                            session.provider,
                            "port_forward",
                            f"{host_address}:{host_port}->{session.target_ip}:{target_port}",
                            {"target_port": target_port, "host_port": host_port, "bind": self.settings.port_forward_bind},
                        )
                session.forwarded_ports = forwarded
                session.connection_instructions = _build_instructions(
                    session, challenge, service_ports, host_address, mode, ip_verified
                )
                session.status = "running"
            else:
                session.status = "stopped"
                session.stopped_at = _now()
            session.error_message = None
            session.updated_at = _now()
            db.commit()
            db.refresh(session)
            return session
        except (ProviderError, ProviderUnavailableError) as exc:
            session.status = "error"
            session.error_message = f"Reset failed: {exc}"[:2000]
            db.commit()
            raise SessionStateError(f"Failed to reset target: {exc}") from exc

    def delete_session(self, db: Session, session: LabSession) -> None:
        port_forwarder.stop_session(session.id)
        errors: list[str] = []
        if session.vm_id:
            try:
                provider = registry.get_provider(session.provider)
                try:
                    provider.delete_vm(session.vm_id)
                except ProviderError as exc:
                    if "not found" not in str(exc).lower():
                        errors.append(str(exc))
            except Exception as exc:
                errors.append(str(exc))
        network_resource = db.scalar(
            select(Resource).where(Resource.session_id == session.id, Resource.kind == "network")
        )
        if session.provider == "libvirt" and network_resource:
            try:
                NetworkManager("libvirt").delete_network(network_resource.external_id)
            except Exception as exc:
                logger.warning("Network cleanup failed for %s: %s", session.id, exc)
        if errors:
            raise SessionStateError(f"Could not delete target resources: {'; '.join(errors)[:1000]}")
        # Persist earned objective progress before cascading session history is deleted.
        has_passed = db.scalar(
            select(ObjectiveProgress.id)
            .where(
                ObjectiveProgress.session_id == session.id,
                ObjectiveProgress.status == "passed",
            )
            .limit(1)
        )
        if has_passed is not None:
            progress_service.recompute_progress(db, session.user_id, session.challenge_id)
        for resource in list(session.resources):
            db.delete(resource)
        db.delete(session)
        db.commit()

    def cleanup_session_resources(self, db: Session, session: LabSession) -> list[str]:
        errors: list[str] = []
        port_forwarder.stop_session(session.id)
        resource_rows = list(session.resources)
        vm_ids = {r.external_id for r in resource_rows if r.kind == "vm" and r.external_id}
        if session.vm_id:
            vm_ids.add(session.vm_id)
        network_names = {r.external_id for r in resource_rows if r.kind == "network" and r.external_id}
        if session.network_name:
            network_names.add(session.network_name)
        deleted_vms: set[str] = set()
        deleted_networks: set[str] = set()
        provider = None
        if vm_ids or network_names:
            try:
                provider = registry.get_provider(session.provider)
            except Exception as exc:
                errors.append(f"Provider {session.provider}: {exc}")
        if provider is not None:
            for vm_id in sorted(vm_ids):
                try:
                    try:
                        provider.delete_vm(vm_id)
                    except ProviderError as exc:
                        if "not found" in str(exc).lower():
                            deleted_vms.add(vm_id)
                            continue
                        raise
                    deleted_vms.add(vm_id)
                except (ProviderError, ProviderUnavailableError) as exc:
                    errors.append(f"VM {vm_id}: {exc}")
                except Exception as exc:
                    errors.append(f"VM {vm_id}: {exc}")
            delete_network = getattr(provider, "delete_network", None)
            for name in sorted(network_names):
                if not name:
                    continue
                if delete_network is None:
                    errors.append(f"Network {name}: provider {session.provider} cannot delete networks")
                    continue
                try:
                    try:
                        delete_network(name)
                    except ProviderError as exc:
                        if "not found" in str(exc).lower():
                            deleted_networks.add(name)
                            continue
                        raise
                    deleted_networks.add(name)
                except ProviderError as exc:
                    errors.append(f"Network {name}: {exc}")
                except Exception as exc:
                    errors.append(f"Network {name}: {exc}")
        remaining_vm_ids = vm_ids - deleted_vms
        remaining_network_names = network_names - deleted_networks
        for resource in resource_rows:
            if resource.kind == "port_forward":
                db.delete(resource)
            elif resource.kind == "vm" and resource.external_id in deleted_vms:
                db.delete(resource)
            elif resource.kind == "network" and resource.external_id in deleted_networks:
                db.delete(resource)
        session.forwarded_ports = {}
        if not remaining_vm_ids:
            session.vm_id = None
            session.vm_name = ""
        if not remaining_network_names:
            session.network_name = ""
        if not remaining_vm_ids and not remaining_network_names and not errors:
            session.target_ip = None
            session.connection_instructions = {}
        session.status = "error" if errors else "stopped"
        session.error_message = "; ".join(errors)[:2000] if errors else None
        session.stopped_at = _now()
        session.updated_at = _now()
        return errors

    def cleanup_on_shutdown(self, db: Session) -> dict[str, Any]:
        report: dict[str, Any] = {
            "sessions_checked": 0,
            "sessions_cleaned": [],
            "errors": [],
        }
        sessions = db.scalars(select(LabSession)).all()
        for session in sessions:
            resource_rows = list(session.resources)
            has_runtime = bool(
                session.vm_id
                or session.vm_name
                or session.network_name
                or session.forwarded_ports
                or any(
                    resource.kind in ("vm", "network", "port_forward")
                    for resource in resource_rows
                )
            )
            if not has_runtime and session.status not in ("running", "starting"):
                continue
            report["sessions_checked"] += 1
            errors = self.cleanup_session_resources(db, session)
            if errors:
                report["errors"].append({"session_id": session.id, "errors": errors})
            else:
                report["sessions_cleaned"].append(session.id)
        db.commit()
        port_forwarder.stop_all()
        return report

    def cleanup_stale_resources(self, db: Session) -> dict[str, Any]:
        report: dict[str, Any] = {
            "sessions_checked": 0,
            "sessions_cleaned": [],
            "orphan_vms": [],
            "orphan_networks": [],
            "errors": [],
        }
        sessions = db.scalars(select(LabSession)).all()
        tracked_vm_ids = {
            r.external_id
            for s in sessions
            for r in s.resources
            if r.kind == "vm" and r.external_id
        }
        tracked_networks = {
            r.external_id
            for s in sessions
            for r in s.resources
            if r.kind == "network" and r.external_id
        }
        tracked_vm_ids.update(s.vm_id for s in sessions if s.vm_id)
        tracked_networks.update(s.network_name for s in sessions if s.network_name)
        for session in sessions:
            resource_rows = list(session.resources)
            has_runtime = bool(
                session.vm_id
                or session.vm_name
                or session.network_name
                or session.forwarded_ports
                or any(
                    resource.kind in ("vm", "network", "port_forward")
                    for resource in resource_rows
                )
            )
            if not has_runtime and session.status not in ("running", "starting"):
                continue
            report["sessions_checked"] += 1
            errors = self.cleanup_session_resources(db, session)
            if errors:
                report["errors"].append({"session_id": session.id, "errors": errors})
            else:
                report["sessions_cleaned"].append(session.id)
        db.commit()
        for provider_id in ("libvirt", "docker", "virtualbox", "vmware"):
            try:
                provider = registry.get_provider(provider_id)
                detection = provider.detect()
            except Exception as exc:
                logger.info("Startup cleanup skipped provider %s: %s", provider_id, exc)
                continue
            if not detection.get("available"):
                continue
            try:
                vms = provider.list_vms()
            except Exception as exc:
                report["errors"].append(f"List VMs for {provider_id}: {exc}")
                vms = []
            for vm in vms:
                if not vm.get("managed"):
                    continue
                name = str(vm.get("name") or vm.get("id") or "")
                vm_id = str(vm.get("id") or name)
                if not name.startswith("redrabbit-") or vm_id in tracked_vm_ids:
                    continue
                try:
                    try:
                        provider.delete_vm(vm_id)
                    except ProviderError as exc:
                        if "not found" in str(exc).lower():
                            report["orphan_vms"].append(vm_id)
                            continue
                        raise
                    report["orphan_vms"].append(vm_id)
                except Exception as exc:
                    report["errors"].append(f"Orphan VM {vm_id}: {exc}")
            list_networks = getattr(provider, "list_networks", None)
            delete_network = getattr(provider, "delete_network", None)
            if not callable(list_networks) or not callable(delete_network):
                continue
            try:
                networks = list_networks()
            except Exception as exc:
                report["errors"].append(f"List networks for {provider_id}: {exc}")
                networks = []
            for network in networks:
                if not network.get("managed"):
                    continue
                name = str(network.get("name") or "")
                if not name.startswith("redrabbit-net-") or name in tracked_networks:
                    continue
                try:
                    try:
                        delete_network(name)
                    except ProviderError as exc:
                        if "not found" in str(exc).lower():
                            report["orphan_networks"].append(name)
                            continue
                        raise
                    report["orphan_networks"].append(name)
                except Exception as exc:
                    report["errors"].append(f"Orphan network {name}: {exc}")
        port_forwarder.stop_all()
        return report


lab_manager = LabManager()
