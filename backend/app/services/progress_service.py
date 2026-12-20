from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import (
    Challenge,
    Evidence,
    HintHistory,
    LabSession,
    Objective,
    ObjectiveProgress,
    Progress,
    User,
    ValidationResult,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _persisted_passed_ids(progress_row: Progress | None) -> set[str]:
    if progress_row is None:
        return set()
    return {
        str(item) for item in (progress_row.passed_objective_ids or []) if isinstance(item, str)
    }


def recompute_progress(db: Session, user_id: int, challenge_id: str) -> Progress:
    objectives = [
        objective
        for objective in db.scalars(
            select(Objective).where(Objective.challenge_id == challenge_id)
        ).all()
        if not objective.internal
    ]
    progress_row = db.scalar(
        select(Progress).where(
            Progress.user_id == user_id, Progress.challenge_id == challenge_id
        )
    )
    if progress_row is None:
        progress_row = Progress(user_id=user_id, challenge_id=challenge_id)
        db.add(progress_row)
    passed_ids = set(
        db.scalars(
            select(ObjectiveProgress.objective_id).where(
                ObjectiveProgress.user_id == user_id,
                ObjectiveProgress.challenge_id == challenge_id,
                ObjectiveProgress.status == "passed",
            )
        ).all()
    )
    passed_ids |= _persisted_passed_ids(progress_row)
    objective_ids = {objective.id for objective in objectives}
    passed_ids &= objective_ids
    total = len(objectives)
    completed = sum(1 for obj in objectives if obj.id in passed_ids)
    xp = sum(obj.xp for obj in objectives if obj.id in passed_ids)
    progress_row.passed_objective_ids = sorted(passed_ids)
    progress_row.objectives_total = total
    progress_row.objectives_completed = completed
    progress_row.xp_earned = xp
    progress_row.completed = total > 0 and completed == total
    if progress_row.completed and progress_row.completed_at is None:
        progress_row.completed_at = _now()
    if not progress_row.completed:
        progress_row.completed_at = None
    if progress_row.first_started_at is None:
        progress_row.first_started_at = _now()
    db.commit()
    db.refresh(progress_row)
    return progress_row


def get_progress(db: Session, user: User) -> dict[str, Any]:
    challenges = db.scalars(select(Challenge).where(Challenge.enabled == True)).all()  # noqa: E712
    progress_rows = {
        row.challenge_id: row
        for row in db.scalars(
            select(Progress).where(Progress.user_id == user.id)
        ).all()
    }
    objectives_by_challenge: dict[str, list[Objective]] = defaultdict(list)
    for objective in db.scalars(select(Objective)).all():
        objectives_by_challenge[objective.challenge_id].append(objective)
    passed_by_challenge: dict[str, set[str]] = defaultdict(set)
    for objective in db.scalars(
        select(ObjectiveProgress).where(
            ObjectiveProgress.user_id == user.id,
            ObjectiveProgress.status == "passed",
        )
    ).all():
        passed_by_challenge[objective.challenge_id].add(objective.objective_id)
    challenge_entries: list[dict[str, Any]] = []
    total_objectives = 0
    completed_objectives = 0
    completed_challenges = 0
    total_xp = 0
    for challenge in challenges:
        row = progress_rows.get(challenge.id)
        all_objectives = objectives_by_challenge.get(challenge.id, [])
        objectives = [objective for objective in all_objectives if not objective.internal]
        passed_ids = set(passed_by_challenge.get(challenge.id, set()))
        passed_ids |= _persisted_passed_ids(row)
        obj_total = len(objectives)
        obj_done = sum(1 for obj in objectives if obj.id in passed_ids)
        xp = sum(obj.xp for obj in objectives if obj.id in passed_ids)
        total_objectives += obj_total
        completed_objectives += obj_done
        total_xp += xp
        cleared = obj_total > 0 and obj_done == obj_total
        if cleared:
            completed_challenges += 1
        service_ports = sorted(
            {
                int((objective.validation or {}).get("port"))
                for objective in all_objectives
                if (objective.validation or {}).get("type")
                in {"service_check", "service_fingerprint"}
                and isinstance((objective.validation or {}).get("port"), int)
            }
        )
        challenge_entries.append(
            {
                "challenge_id": challenge.id,
                "name": challenge.name,
                "category": challenge.category,
                "difficulty": challenge.difficulty,
                "objectives_completed": obj_done,
                "objectives_total": obj_total,
                "completed": cleared,
                "xp_earned": xp,
                "service_ports": service_ports,
                "first_started_at": row.first_started_at.isoformat()
                if row and row.first_started_at
                else None,
                "completed_at": row.completed_at.isoformat()
                if row and row.completed_at
                else None,
                "updated_at": row.updated_at.isoformat() if row else None,
            }
        )
    challenge_entries.sort(
        key=lambda item: (
            min(item["service_ports"]) if item["service_ports"] else 10**9,
            item["name"].lower(),
        )
    )
    challenge_names = {challenge.id: challenge.name for challenge in challenges}
    recent: list[dict[str, Any]] = []
    for item in db.scalars(
        select(ValidationResult).where(ValidationResult.session_id.in_(select(LabSession.id).where(LabSession.user_id == user.id)))
        .order_by(ValidationResult.timestamp.desc())
        .limit(10)
    ).all():
        recent.append(
            {
                "type": "validation",
                "category": "Validation",
                "status": item.status,
                "timestamp": item.timestamp.isoformat(),
                "summary": f"Objective {item.objective_id}: {item.status} ({item.validation_method})",
                "session_id": item.session_id,
            }
        )
    for item in db.scalars(
        select(HintHistory).where(HintHistory.user_id == user.id)
        .order_by(HintHistory.created_at.desc())
        .limit(10)
    ).all():
        recent.append(
            {
                "type": "hint",
                "category": "Hint",
                "status": "unlocked",
                "timestamp": item.created_at.isoformat(),
                "summary": f"Hint level {item.level} viewed for {item.challenge_id}",
                "session_id": item.session_id,
            }
        )
    for item in db.scalars(
        select(Evidence).where(Evidence.user_id == user.id)
        .order_by(Evidence.created_at.desc())
        .limit(10)
    ).all():
        recent.append(
            {
                "type": "evidence",
                "category": "Evidence",
                "status": "submitted",
                "timestamp": item.created_at.isoformat(),
                "summary": f"Submitted {item.kind} evidence ({item.size_bytes} bytes)",
                "session_id": item.session_id,
            }
        )
    for row in progress_rows.values():
        if row.completed and row.completed_at:
            recent.append(
                {
                    "type": "challenge",
                    "category": "Challenge",
                    "status": "completed",
                    "timestamp": row.completed_at.isoformat(),
                    "summary": f"Challenge cleared: {challenge_names.get(row.challenge_id, row.challenge_id)}",
                    "session_id": None,
                }
            )
    sessions = db.scalars(
        select(LabSession)
        .where(LabSession.user_id == user.id)
        .order_by(LabSession.created_at.desc())
        .limit(20)
    ).all()
    for session in sessions:
        challenge_name = challenge_names.get(session.challenge_id, session.challenge_id)
        if session.started_at:
            recent.append(
                {
                    "type": "lab",
                    "category": "Lab",
                    "status": "started",
                    "timestamp": session.started_at.isoformat(),
                    "summary": f"Lab started: {challenge_name}",
                    "session_id": session.id,
                }
            )
        if session.stopped_at:
            recent.append(
                {
                    "type": "lab",
                    "category": "Lab",
                    "status": "stopped",
                    "timestamp": session.stopped_at.isoformat(),
                    "summary": f"Lab stopped: {challenge_name}",
                    "session_id": session.id,
                }
            )
    recent.sort(key=lambda x: x["timestamp"], reverse=True)
    return {
        "total_xp": total_xp,
        "level": 1 + total_xp // 250,
        "completed_challenges": completed_challenges,
        "total_challenges": len(challenges),
        "objectives_completed": completed_objectives,
        "objectives_total": total_objectives,
        "challenges": challenge_entries,
        "recent_activity": recent[:15],
    }


def challenge_completion_status(db: Session, user_id: int, challenge_id: str) -> tuple[str, int, bool]:
    objectives = [
        objective
        for objective in db.scalars(
            select(Objective).where(Objective.challenge_id == challenge_id)
        ).all()
        if not objective.internal
    ]
    row = db.scalar(
        select(Progress).where(
            Progress.user_id == user_id, Progress.challenge_id == challenge_id
        )
    )
    passed_ids = set(
        db.scalars(
            select(ObjectiveProgress.objective_id).where(
                ObjectiveProgress.user_id == user_id,
                ObjectiveProgress.challenge_id == challenge_id,
                ObjectiveProgress.status == "passed",
            )
        ).all()
    )
    passed_ids |= _persisted_passed_ids(row)
    done = sum(1 for obj in objectives if obj.id in passed_ids)
    if not objectives:
        return "unavailable", 0, False
    if row and row.completed and done == len(objectives):
        return "cleared", done, True
    return ("in_progress" if done > 0 else "not_started"), done, False
