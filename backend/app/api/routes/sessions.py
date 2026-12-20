from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...auth import get_current_user, require_admin
from ...config import get_settings
from ...database import get_db
from ...models import Evidence, LabSession, Objective, User
from ...providers.base import ProviderError
from ...schemas.api import (
    EvidenceCreateRequest,
    EvidenceOut,
    InstructorReviewRequest,
    ObjectiveProgressOut,
    SessionCreateRequest,
    SessionOut,
    ValidateRequest,
    ValidationResponse,
)
from ...services import lab_manager as lab_service
from ...services import validation_engine as validation_service
from ...services.lab_manager import (
    SessionNotFound,
    SessionOwnershipError,
    SessionStateError,
)
from ...services.session_view import build_session_out, objective_progress_list

router = APIRouter(prefix="/sessions", tags=["sessions"])
logger = logging.getLogger(__name__)


def _session_error(exc: Exception) -> HTTPException:
    if isinstance(exc, SessionNotFound):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, SessionOwnershipError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    if isinstance(exc, SessionStateError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    if isinstance(exc, ProviderError):
        return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
    logger.error("Unhandled session error: %s", exc, exc_info=exc)
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error"
    )


def _load_owned(db: Session, session_id: str, user: User) -> LabSession:
    try:
        return lab_service.lab_manager.get_session(db, session_id, user.id)
    except Exception as exc:
        raise _session_error(exc) from exc


@router.get("", response_model=list[SessionOut])
def list_sessions(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[SessionOut]:
    sessions = db.scalars(
        select(LabSession)
        .where(LabSession.user_id == user.id)
        .order_by(LabSession.created_at.desc())
        .limit(50)
    ).all()
    return [build_session_out(db, session) for session in sessions]


@router.post("", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: SessionCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    try:
        session = lab_service.lab_manager.create_session(db, user.id, payload.challenge_id)
    except Exception as exc:
        raise _session_error(exc) from exc
    return build_session_out(db, session)


@router.get("/{session_id}", response_model=SessionOut)
def get_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    session = _load_owned(db, session_id, user)
    return build_session_out(db, session)


@router.post("/{session_id}/start", response_model=SessionOut)
def start_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    session = _load_owned(db, session_id, user)
    try:
        session = lab_service.lab_manager.start_session(db, session)
    except Exception as exc:
        raise _session_error(exc) from exc
    return build_session_out(db, session)


@router.post("/{session_id}/stop", response_model=SessionOut)
def stop_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    session = _load_owned(db, session_id, user)
    try:
        session = lab_service.lab_manager.stop_session(db, session)
    except Exception as exc:
        raise _session_error(exc) from exc
    return build_session_out(db, session)


@router.post("/{session_id}/reset", response_model=SessionOut)
def reset_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SessionOut:
    session = _load_owned(db, session_id, user)
    try:
        session = lab_service.lab_manager.reset_session(db, session)
    except Exception as exc:
        raise _session_error(exc) from exc
    return build_session_out(db, session)


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    session = _load_owned(db, session_id, user)
    try:
        lab_service.lab_manager.delete_session(db, session)
    except Exception as exc:
        raise _session_error(exc) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{session_id}/objectives", response_model=list[ObjectiveProgressOut])
def session_objectives(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ObjectiveProgressOut]:
    session = _load_owned(db, session_id, user)
    return objective_progress_list(db, session)


@router.post("/{session_id}/validate", response_model=ValidationResponse)
def validate_session(
    session_id: str,
    payload: ValidateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ValidationResponse:
    session = _load_owned(db, session_id, user)
    try:
        result = validation_service.validation_engine.validate_objective(
            db, session, payload.objective_id, payload.answer
        )
    except validation_service.ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return ValidationResponse(
        objective_id=result.objective_id,
        status=result.status,
        validation_method=result.validation_method,
        timestamp=result.timestamp,
        explanation=result.explanation,
        trusted_evidence=result.trusted_evidence or {},
    )


@router.post("/{session_id}/review", response_model=ValidationResponse)
def review_objective(
    session_id: str,
    payload: InstructorReviewRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_admin),
) -> ValidationResponse:
    try:
        session = lab_service.lab_manager.get_session(db, session_id)
    except Exception as exc:
        raise _session_error(exc) from exc
    try:
        result = validation_service.validation_engine.review_objective(
            db, session, payload.objective_id, payload.approved, payload.note
        )
    except validation_service.ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return ValidationResponse(
        objective_id=result.objective_id,
        status=result.status,
        validation_method=result.validation_method,
        timestamp=result.timestamp,
        explanation=result.explanation,
        trusted_evidence=result.trusted_evidence or {},
    )


@router.post(
    "/{session_id}/evidence",
    response_model=EvidenceOut,
    status_code=status.HTTP_201_CREATED,
)
def submit_evidence(
    session_id: str,
    payload: EvidenceCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> EvidenceOut:
    session = _load_owned(db, session_id, user)
    settings = get_settings()
    size = len(payload.content.encode("utf-8"))
    if size > settings.max_evidence_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Evidence exceeds maximum size of {settings.max_evidence_bytes} bytes",
        )
    if payload.objective_id:
        objective = db.get(Objective, payload.objective_id)
        if objective is None or objective.challenge_id != session.challenge_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Objective does not belong to this session's challenge",
            )
    evidence = Evidence(
        session_id=session.id,
        user_id=user.id,
        objective_id=payload.objective_id,
        kind=payload.kind,
        content=payload.content,
        size_bytes=size,
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)
    return EvidenceOut.model_validate(evidence)


@router.get("/{session_id}/evidence", response_model=list[EvidenceOut])
def list_evidence(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[EvidenceOut]:
    session = _load_owned(db, session_id, user)
    rows = db.scalars(
        select(Evidence)
        .where(Evidence.session_id == session.id)
        .order_by(Evidence.created_at.desc())
        .limit(50)
    ).all()
    return [EvidenceOut.model_validate(row) for row in rows]
