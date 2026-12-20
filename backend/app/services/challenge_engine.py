from __future__ import annotations

import logging
from pathlib import Path

import yaml
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import Challenge, Hint, Objective
from ..schemas.manifest import ChallengeManifest, ImageManifest

logger = logging.getLogger(__name__)


class ManifestError(Exception):
    pass


def objective_storage_id(challenge_id: str, objective_key: str) -> str:
    return f"{challenge_id}:{objective_key}"


def load_challenge_manifests(directory: Path | None = None) -> list[tuple[Path, ChallengeManifest | None, str | None]]:
    directory = directory or get_settings().challenges_dir
    results: list[tuple[Path, ChallengeManifest | None, str | None]] = []
    if not directory.exists():
        return results
    for path in sorted(directory.rglob("*.y*ml")):
        try:
            raw = yaml.safe_load(path.read_text(encoding="utf-8"))
            if not isinstance(raw, dict):
                raise ManifestError("Manifest root must be a YAML mapping")
            manifest = ChallengeManifest.model_validate(raw)
            results.append((path, manifest, None))
        except (yaml.YAMLError, ValidationError, ManifestError, OSError) as exc:
            logger.error("Rejected challenge manifest %s: %s", path, exc)
            results.append((path, None, str(exc)))
    return results


def load_valid_challenge_manifests(directory: Path | None = None) -> dict[str, ChallengeManifest]:
    manifests: dict[str, ChallengeManifest] = {}
    for path, manifest, error in load_challenge_manifests(directory):
        if manifest is not None:
            if manifest.id in manifests:
                raise ManifestError(f"Duplicate challenge id {manifest.id} in {path}")
            manifests[manifest.id] = manifest
    return manifests


def load_image_manifests(directory: Path | None = None) -> dict[str, ImageManifest]:
    directory = directory or get_settings().image_manifests_dir
    manifests: dict[str, ImageManifest] = {}
    if not directory.exists():
        return manifests
    for path in sorted(directory.glob("*.y*ml")):
        try:
            raw = yaml.safe_load(path.read_text(encoding="utf-8"))
            manifest = ImageManifest.model_validate(raw)
            manifests[manifest.id] = manifest
        except (yaml.YAMLError, ValidationError, OSError) as exc:
            logger.error("Rejected image manifest %s: %s", path.name, exc)
    return manifests


def sync_challenges_to_db(db: Session, manifests: dict[str, ChallengeManifest]) -> None:
    existing = {c.id: c for c in db.scalars(select(Challenge)).all()}
    seen: set[str] = set()
    for challenge_id, manifest in manifests.items():
        seen.add(challenge_id)
        challenge = existing.get(challenge_id)
        if challenge is None:
            challenge = Challenge(id=challenge_id)
            db.add(challenge)
        challenge.name = manifest.name
        challenge.version = manifest.version
        challenge.category = manifest.category
        challenge.difficulty = manifest.difficulty
        challenge.estimated_minutes = manifest.estimated_minutes
        challenge.description = manifest.description
        challenge.provider = manifest.environment.provider
        challenge.target_image = manifest.environment.target_image
        challenge.learning_goals = list(manifest.learning_goals)
        challenge.suggested_commands = [c.model_dump() for c in manifest.suggested_commands]
        challenge.reset_strategy = manifest.reset.strategy
        challenge.xp = manifest.computed_xp
        challenge.enabled = True
        db.flush()

        for objective in list(challenge.objectives):
            db.delete(objective)
        for hint in list(challenge.hints):
            db.delete(hint)
        db.flush()

        for index, objective in enumerate(manifest.objectives):
            db.add(
                Objective(
                    id=objective_storage_id(challenge_id, objective.id),
                    challenge_id=challenge_id,
                    key=objective.id,
                    title=objective.title,
                    description=objective.description,
                    order_index=index,
                    xp=objective.xp,
                    internal=objective.internal,
                    validation=objective.validation.model_dump(),
                )
            )
        for hint in manifest.hints:
            db.add(
                Hint(
                    challenge_id=challenge_id,
                    objective_id=(
                        objective_storage_id(challenge_id, hint.objective_id)
                        if hint.objective_id
                        else None
                    ),
                    level=hint.level,
                    text=hint.text,
                )
            )
    for challenge_id, challenge in existing.items():
        if challenge_id not in seen:
            challenge.enabled = False
    db.commit()


def template_commands(
    commands: list[dict], target_ip: str | None, host: str | None, ports: dict[str, int]
) -> list[dict[str, str]]:
    rendered: list[dict[str, str]] = []
    substitutions = {
        "{target_ip}": target_ip or "<target-ip>",
        "{host}": host or "<host-address>",
    }
    for port, forwarded in ports.items():
        substitutions[f"{{port_{port}}}"] = str(forwarded)
    for item in commands:
        rendered.append(
            {
                "label": item.get("label", ""),
                "command": _render(item.get("command", ""), substitutions),
                "description": _render(item.get("description", ""), substitutions),
            }
        )
    return rendered


def _render(text: str, substitutions: dict[str, str]) -> str:
    for key, value in substitutions.items():
        text = text.replace(key, value)
    return text


def validate_manifest_file(path: Path) -> ChallengeManifest:
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    return ChallengeManifest.model_validate(raw)
