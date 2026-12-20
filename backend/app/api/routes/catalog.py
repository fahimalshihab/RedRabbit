from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ...auth import get_current_user, require_admin
from ...config import get_settings
from ...database import get_db
from ...models import Challenge, Image, Objective, User
from ...schemas.api import (
    ChallengeDetail,
    ChallengeSummary,
    HealthResponse,
    ImageOut,
    ObjectiveOut,
)
from ...services import progress_service
from ...services.image_manager import ImageManager

router = APIRouter(tags=["catalog"])

SERVICE_GROUPS: dict[str, tuple[str, str]] = {
    "ftp": ("ftp", "FTP"),
    "ssh": ("ssh", "SSH"),
    "telnet": ("telnet-clear-text-audit", "Telnet"),
    "smtp": ("smtp-service-audit", "SMTP"),
    "dns": ("dns-bind-service-audit", "DNS"),
    "web": ("web-service-audit", "HTTP"),
    "rpcbind": ("rpcbind-service-audit", "RPCbind"),
    "samba": ("samba-share-audit", "Samba"),
    "rexec": ("rexec-service-audit", "Rexec"),
    "rlogin": ("rlogin-service-audit", "Rlogin"),
    "rsh": ("rsh-service-audit", "Rsh"),
    "java": ("java-rmi-service-audit", "Java RMI"),
    "bindshell": ("bindshell-service-audit", "Bindshell"),
    "nfs": ("nfs-service-audit", "NFS"),
    "proftpd": ("proftpd-service-audit", "ProFTPD"),
    "mysql": ("mysql-service-audit", "MySQL"),
    "distcc": ("distcc-service-audit", "Distccd"),
    "postgresql": ("postgresql-service-audit", "PostgreSQL"),
    "vnc": ("vnc-service-audit", "VNC"),
    "x11": ("x11-service-audit", "X11"),
    "unrealircd": ("unrealircd-service-audit", "UnrealIRCd"),
    "ajp": ("ajp-connector-audit", "AJP"),
    "tomcat": ("tomcat-service-audit", "Tomcat"),
    "ruby": ("ruby-drb-service-audit", "Ruby DRb"),
}


def _service_identity(challenge: Challenge) -> tuple[str, str]:
    for prefix, identity in SERVICE_GROUPS.items():
        service_id, service_name = identity
        if challenge.id == service_id or challenge.id.startswith(f"{prefix}-"):
            return service_id, service_name
    return challenge.id, challenge.name


@router.get("/health", response_model=HealthResponse)
def health(db: Session = Depends(get_db)) -> HealthResponse:
    database_status = "ok"
    try:
        db.execute(select(1))
    except Exception:
        database_status = "error"
    return HealthResponse(
        status="ok" if database_status == "ok" else "degraded",
        app=get_settings().app_name,
        version="0.1.0",
        database=database_status,
        time=datetime.now(timezone.utc),
    )


def _challenge_summary(
    db: Session, challenge: Challenge, user: User, image: Image | None
) -> ChallengeSummary:
    objectives = db.scalars(
        select(Objective).where(Objective.challenge_id == challenge.id)
    ).all()
    image_ready = bool(image and image.validation_status == "valid")
    completion_status, objectives_completed, cleared = challenge_completion_status(
        db, user.id, challenge.id
    )
    environment_type = "kvm-virtual-machine" if challenge.provider == "libvirt" else "container"
    service_id, service_name = _service_identity(challenge)
    service_ports = sorted(
        {
            int((objective.validation or {}).get("port"))
            for objective in objectives
            if (objective.validation or {}).get("type") in {"service_check", "service_fingerprint"}
            and isinstance((objective.validation or {}).get("port"), int)
        }
    )
    return ChallengeSummary(
        id=challenge.id,
        name=challenge.name,
        version=challenge.version,
        category=challenge.category,
        difficulty=challenge.difficulty,
        estimated_minutes=challenge.estimated_minutes,
        description=challenge.description,
        provider=challenge.provider,
        target_image=challenge.target_image,
        environment_type=environment_type,
        learning_goals=challenge.learning_goals or [],
        objective_count=sum(1 for objective in objectives if not objective.internal),
        xp=challenge.xp,
        required_image=challenge.target_image,
        image_ready=image_ready,
        availability="available" if image_ready else "image_not_ready",
        completion_status=completion_status,
        objectives_completed=objectives_completed,
        cleared=cleared,
        service_id=service_id,
        service_name=service_name,
        service_ports=service_ports,
    )


def challenge_completion_status(db: Session, user_id: int, challenge_id: str):
    return progress_service.challenge_completion_status(db, user_id, challenge_id)


def _objective_out(objective: Objective) -> ObjectiveOut:
    return ObjectiveOut(
        id=objective.id,
        key=objective.key,
        title=objective.title,
        description=objective.description,
        order_index=objective.order_index,
        xp=objective.xp,
        validation_type=(objective.validation or {}).get("type", "unknown"),
        internal=objective.internal,
    )


@router.get("/challenges", response_model=list[ChallengeSummary])
def list_challenges(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[ChallengeSummary]:
    ImageManager().sync_registry(db)
    challenges = db.scalars(
        select(Challenge).where(Challenge.enabled == True).order_by(Challenge.name)  # noqa: E712
    ).all()
    images = {img.id: img for img in db.scalars(select(Image)).all()}
    summaries = [
        _challenge_summary(db, challenge, user, images.get(challenge.target_image))
        for challenge in challenges
    ]
    summaries.sort(
        key=lambda item: (
            min(item.service_ports) if item.service_ports else 10**9,
            item.name.lower(),
        )
    )
    return summaries


@router.get("/challenges/{challenge_id}", response_model=ChallengeDetail)
def get_challenge(
    challenge_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ChallengeDetail:
    challenge = db.get(Challenge, challenge_id)
    if challenge is None or not challenge.enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")
    image = db.get(Image, challenge.target_image)
    summary = _challenge_summary(db, challenge, user, image)
    objectives = db.scalars(
        select(Objective)
        .where(Objective.challenge_id == challenge.id)
        .order_by(Objective.order_index)
    ).all()
    from ...models import Hint
    from ...services.challenge_engine import load_valid_challenge_manifests

    hint_count = db.scalar(select(func.count(Hint.id)).where(Hint.challenge_id == challenge.id)) or 0
    manifest = load_valid_challenge_manifests().get(challenge.id)
    lessons = [section.model_dump() for section in manifest.lessons] if manifest else []
    return ChallengeDetail(
        **summary.model_dump(),
        suggested_commands=challenge.suggested_commands or [],
        objectives=[_objective_out(obj) for obj in objectives],
        hints_count=hint_count,
        reset_strategy=challenge.reset_strategy,
        lessons=lessons,
    )


@router.get("/images/inbox")
def image_inbox(user: User = Depends(require_admin)) -> list[dict]:
    return ImageManager().inbox_files()
