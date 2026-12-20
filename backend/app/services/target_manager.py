from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import LabSession, Resource
from ..providers import registry
from ..providers.registry import PROVIDER_ORDER
from .lab_manager import SessionError


def list_target_vms(include_unmanaged: bool = False) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for provider_id in PROVIDER_ORDER:
        provider = registry.get_provider(provider_id)
        try:
            detection = provider.detect()
        except Exception:
            continue
        if not detection.get("available"):
            continue
        try:
            vms = provider.list_vms()
        except Exception:
            continue
        for vm in vms:
            if vm.get("managed") or include_unmanaged:
                results.append(vm)
    return results


def find_session_for_vm(db: Session, vm_id: str) -> LabSession | None:
    resource = db.scalar(
        select(Resource).where(
            Resource.kind == "vm", Resource.external_id == vm_id, Resource.owned == True  # noqa: E712
        )
    )
    if resource is not None and resource.session_id:
        session = db.get(LabSession, resource.session_id)
        if session is not None:
            return session
    return db.scalar(select(LabSession).where(LabSession.vm_id == vm_id))


def provider_for_session(session: LabSession):
    return registry.get_provider(session.provider)
