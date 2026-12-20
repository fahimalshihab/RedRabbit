from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import LabSession
from ..providers import registry
from ..providers.registry import PROVIDER_ORDER
from .network_manager import port_forwarder

logger = logging.getLogger(__name__)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _actual_managed_vms() -> dict[str, list[dict[str, Any]]]:
    result: dict[str, list[dict[str, Any]]] = {}
    for provider_id in PROVIDER_ORDER:
        provider = registry.get_provider(provider_id)
        try:
            detection = provider.detect()
        except Exception as exc:
            logger.info("Reconciliation skipped provider %s: %s", provider_id, exc)
            continue
        if not detection.get("available"):
            continue
        try:
            vms = provider.list_vms()
        except Exception as exc:
            logger.warning("Reconciliation could not list VMs for %s: %s", provider_id, exc)
            continue
        result[provider_id] = [vm for vm in vms if vm.get("managed")]
    return result


def reconcile_state(db: Session) -> dict[str, Any]:
    report: dict[str, Any] = {
        "sessions_checked": 0,
        "status_updates": [],
        "missing_targets": [],
        "unexpected_running": [],
        "orphan_targets": [],
    }
    actual_by_provider = _actual_managed_vms()
    sessions = db.scalars(select(LabSession)).all()
    matched_vm_ids: set[tuple[str, str]] = set()
    report["sessions_checked"] = len(sessions)
    for session in sessions:
        provider_vms = actual_by_provider.get(session.provider, [])
        actual = None
        for vm in provider_vms:
            if session.vm_id and vm["id"] == session.vm_id:
                actual = vm
                break
            if session.vm_name and vm["name"] == session.vm_name:
                actual = vm
                break
            if vm.get("session_id") == session.id:
                actual = vm
                break
        if actual is not None:
            matched_vm_ids.add((session.provider, actual["id"]))
        if session.status in ("running", "starting"):
            if actual is None:
                session.status = "error"
                session.error_message = "Startup reconciliation: target VM was not found in the provider"
                session.stopped_at = _now()
                port_forwarder.stop_session(session.id)
                report["missing_targets"].append(session.id)
                report["status_updates"].append({"session_id": session.id, "status": "error"})
            elif actual.get("state") != "running":
                session.status = "stopped"
                session.error_message = (
                    f"Startup reconciliation: target VM state is {actual.get('state')!r}, not running"
                )
                session.stopped_at = _now()
                port_forwarder.stop_session(session.id)
                report["missing_targets"].append(session.id)
                report["status_updates"].append({"session_id": session.id, "status": "stopped"})
            elif actual.get("ip_address") and actual["ip_address"] != session.target_ip:
                session.target_ip = actual["ip_address"]
                report["status_updates"].append(
                    {"session_id": session.id, "target_ip": session.target_ip}
                )
        elif session.status in ("stopped", "created"):
            if actual is not None and actual.get("state") == "running":
                session.status = "running"
                session.error_message = (
                    "Startup reconciliation: target VM was unexpectedly running; status synchronized"
                )
                session.started_at = session.started_at or _now()
                session.stopped_at = None
                report["unexpected_running"].append(session.id)
                report["status_updates"].append({"session_id": session.id, "status": "running"})
    from ..config import get_settings
    from ..models import Challenge, Objective, Resource
    from .host_info import detect_host_ip
    from .lab_manager import _build_instructions
    from .validation_engine import objective_service_ports

    settings = get_settings()
    for session in sessions:
        if session.status != "running" or not session.target_ip:
            continue
        challenge = db.get(Challenge, session.challenge_id)
        if challenge is None:
            continue
        objectives = db.scalars(
            select(Objective).where(Objective.challenge_id == challenge.id)
        ).all()
        service_ports = objective_service_ports(list(objectives))
        mode = session.connection_mode or settings.connectivity_mode
        host_address = session.host_address or settings.public_host or detect_host_ip()
        if mode in ("port_forward", "both") and service_ports:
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
            session.forwarded_ports = {str(k): v for k, v in mapping.items()}
            for target_port, host_port in mapping.items():
                db.add(
                    Resource(
                        session_id=session.id,
                        provider=session.provider,
                        kind="port_forward",
                        external_id=f"{host_address}:{host_port}->{session.target_ip}:{target_port}",
                        owned=True,
                        details={
                            "target_port": target_port,
                            "host_port": host_port,
                            "bind": settings.port_forward_bind,
                        },
                    )
                )
            report["status_updates"].append(
                {"session_id": session.id, "forwarded_ports": session.forwarded_ports}
            )
        else:
            session.forwarded_ports = {}
        session.connection_instructions = _build_instructions(
            session, challenge, service_ports, host_address, mode, True
        )
    for provider_id, vms in actual_by_provider.items():
        for vm in vms:
            if (provider_id, vm["id"]) not in matched_vm_ids:
                report["orphan_targets"].append(
                    {"provider": provider_id, "id": vm["id"], "name": vm.get("name")}
                )
    db.commit()
    if report["orphan_targets"]:
        logger.warning(
            "Reconciliation found managed target VMs not tracked by any session: %s",
            report["orphan_targets"],
        )
    return report
