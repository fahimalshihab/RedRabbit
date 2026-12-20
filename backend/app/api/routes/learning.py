from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...auth import get_current_user, require_admin
from ...core.rate_limit import rate_limit
from ...database import get_db
from ...models import User
from ...schemas.api import (
    DashboardOut,
    ExplainRequest,
    HintOut,
    HintRequest,
    HypervisorOut,
    ProgressOut,
    TutorResponse,
    TutorSettingsOut,
    TutorSettingsUpdate,
)
from ...services import lab_manager as lab_service
from ...services import progress_service, settings_service
from ...services.host_info import host_summary
from ...services.learning_engine import HintExhausted, HintNotFound, learning_engine
from ...services.session_view import build_session_out
from ...providers import registry
from ...models import Challenge, LabSession, Objective, ObjectiveProgress
from sqlalchemy import select

router = APIRouter(tags=["learning"])


def _owned_session(db: Session, session_id: str, user: User):
    from ...services.lab_manager import SessionNotFound, SessionOwnershipError

    try:
        return lab_service.lab_manager.get_session(db, session_id, user.id)
    except SessionNotFound as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except SessionOwnershipError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc


@router.post("/tutor/hint", response_model=HintOut)
def tutor_hint(
    payload: HintRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> HintOut:
    session = _owned_session(db, payload.session_id, user)
    try:
        result = learning_engine.next_hint(db, session, payload.objective_id)
    except HintNotFound as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except HintExhausted as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return HintOut(**result)


@router.post(
    "/tutor/explain",
    response_model=TutorResponse,
    dependencies=[Depends(rate_limit("tutor", 30, 60))],
)
def tutor_explain(
    payload: ExplainRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TutorResponse:
    session = _owned_session(db, payload.session_id, user)
    try:
        result = learning_engine.explain(
            db, session, payload.objective_id, payload.question, payload.terminal_output
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return TutorResponse(**result)


@router.get("/progress", response_model=ProgressOut)
def progress(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> ProgressOut:
    return ProgressOut(**progress_service.get_progress(db, user))


@router.get("/settings/tutor", response_model=TutorSettingsOut)
def get_tutor_settings(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> TutorSettingsOut:
    return TutorSettingsOut(**settings_service.get_tutor_public_settings(db))


@router.put("/settings/tutor", response_model=TutorSettingsOut)
def put_tutor_settings(
    payload: TutorSettingsUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_admin),
) -> TutorSettingsOut:
    return TutorSettingsOut(
        **settings_service.update_tutor_settings(db, payload.model_dump())
    )


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> DashboardOut:
    progress_data = progress_service.get_progress(db, user)
    sessions = db.scalars(
        select(LabSession)
        .where(LabSession.user_id == user.id)
        .order_by(LabSession.created_at.desc())
        .limit(20)
    ).all()
    active_sessions = [
        build_session_out(db, session).model_dump(mode="json")
        for session in sessions
        if session.status in ("running", "starting", "created")
    ][:5]
    active_target = None
    running = [s for s in sessions if s.status == "running"]
    if running:
        target = build_session_out(db, running[0])
        active_target = {
            "session_id": target.id,
            "challenge_id": target.challenge_id,
            "challenge_name": target.challenge_name,
            "vm_name": target.vm_name,
            "vm_id": target.vm_id,
            "target_ip": target.target_ip,
            "status": target.status,
            "provider": target.provider,
            "forwarded_ports": target.forwarded_ports,
        }
    challenges = db.scalars(
        select(Challenge).where(Challenge.enabled == True)  # noqa: E712
    ).all()
    return DashboardOut(
        active_sessions=active_sessions,
        challenge_counts={
            "total": len(challenges),
            "cleared": progress_data["completed_challenges"],
        },
        completed_objectives=progress_data["objectives_completed"],
        host=host_summary(),
        hypervisors=[HypervisorOut(**item) for item in registry.list_hypervisors()],
        recent_activity=progress_data["recent_activity"],
        active_target=active_target,
    )
