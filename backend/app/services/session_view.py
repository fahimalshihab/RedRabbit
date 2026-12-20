from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Challenge, LabSession, Objective, ObjectiveProgress
from ..schemas.api import (
    ConnectionInstructions,
    ObjectiveProgressOut,
    SessionOut,
)


def objective_progress_list(db: Session, session: LabSession) -> list[ObjectiveProgressOut]:
    objectives = db.scalars(
        select(Objective)
        .where(Objective.challenge_id == session.challenge_id)
        .order_by(Objective.order_index)
    ).all()
    progress_rows = {
        row.objective_id: row
        for row in db.scalars(
            select(ObjectiveProgress).where(ObjectiveProgress.session_id == session.id)
        ).all()
    }
    result: list[ObjectiveProgressOut] = []
    for objective in objectives:
        row = progress_rows.get(objective.id)
        result.append(
            ObjectiveProgressOut(
                id=objective.id,
                key=objective.key,
                title=objective.title,
                description=objective.description,
                xp=objective.xp,
                validation_type=(objective.validation or {}).get("type", "unknown"),
                internal=objective.internal,
                status=row.status if row else "pending",
                validation_method=row.validation_method if row else "",
                explanation=row.explanation if row else "",
                trusted_evidence=(row.evidence_json if row else {}) or {},
                updated_at=row.updated_at if row else None,
            )
        )
    return result


def build_session_out(db: Session, session: LabSession) -> SessionOut:
    challenge = db.get(Challenge, session.challenge_id)
    instructions = None
    if session.connection_instructions:
        try:
            instructions = ConnectionInstructions.model_validate(session.connection_instructions)
        except Exception:
            instructions = None
    resources: list[dict[str, Any]] = []
    for resource in sorted(session.resources, key=lambda r: r.id or 0):
        resources.append(
            {
                "id": resource.id,
                "provider": resource.provider,
                "kind": resource.kind,
                "external_id": resource.external_id,
                "owned": resource.owned,
                "details": resource.details or {},
                "created_at": resource.created_at.isoformat() if resource.created_at else None,
            }
        )
    return SessionOut(
        id=session.id,
        user_id=session.user_id,
        challenge_id=session.challenge_id,
        challenge_name=challenge.name if challenge else session.challenge_id,
        status=session.status,
        provider=session.provider,
        target_image=session.target_image,
        vm_name=session.vm_name,
        vm_id=session.vm_id,
        network_name=session.network_name,
        target_ip=session.target_ip,
        connection_mode=session.connection_mode,
        host_address=session.host_address,
        forwarded_ports={str(k): int(v) for k, v in (session.forwarded_ports or {}).items()},
        connection_instructions=instructions,
        error_message=session.error_message,
        created_at=session.created_at,
        started_at=session.started_at,
        stopped_at=session.stopped_at,
        updated_at=session.updated_at,
        objectives=objective_progress_list(db, session),
        resources=resources,
    )
