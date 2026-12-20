from __future__ import annotations

import hashlib
import logging
import re
import socket
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import LabSession, Objective, ObjectiveProgress, ValidationResult
from ..providers import registry
from ..providers.base import ProviderError
from . import progress_service

logger = logging.getLogger(__name__)


class ValidationError(Exception):
    pass


def _now() -> datetime:
    return datetime.now(timezone.utc)


def objective_service_ports(objectives: list[Objective]) -> list[int]:
    ports: set[int] = set()
    for objective in objectives:
        validation = objective.validation or {}
        if validation.get("type") in {"service_check", "service_fingerprint"}:
            port = validation.get("port")
            if isinstance(port, int):
                ports.add(port)
    return sorted(ports)


def _sanitize_banner(raw: bytes, limit: int = 512) -> str:
    text = raw.decode("utf-8", errors="replace")
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    return text.strip()[:limit]


class ValidationEngine:
    def _tcp_reachable(self, host: str, port: int, timeout: float) -> tuple[bool, str]:
        try:
            with socket.create_connection((host, port), timeout=timeout):
                return True, ""
        except OSError as exc:
            return False, str(exc)

    def _read_banner(
        self,
        host: str,
        port: int,
        read_bytes: int,
        timeout: float,
        probe: str | None = None,
    ) -> tuple[bool, bytes, str]:
        try:
            with socket.create_connection((host, port), timeout=timeout) as sock:
                sock.settimeout(timeout)
                if probe:
                    sock.sendall(probe.encode("utf-8"))
                data = sock.recv(read_bytes)
                return True, data, ""
        except OSError as exc:
            return False, b"", str(exc)

    def _read_target_file(self, session: LabSession, path: str) -> bytes:
        provider = registry.get_provider(session.provider)
        if session.provider == "docker":
            return provider.read_file(session.vm_id, path)
        if session.provider == "libvirt":
            return provider.read_guest_file(session.vm_id, path)
        raise ProviderError(f"file/account state validation is not supported for provider {session.provider}")

    def _validate_objective(
        self, session: LabSession, objective: Objective, answer: str | None
    ) -> dict[str, Any]:
        validation = objective.validation or {}
        kind = validation.get("type")
        evidence: dict[str, Any] = {"objective": objective.id}
        if kind == "service_check":
            if session.status != "running" or not session.target_ip:
                return {
                    "status": "failed",
                    "validation_method": "backend_tcp_connect",
                    "explanation": "The target environment is not running, so the service cannot be validated.",
                    "trusted_evidence": {**evidence, "target_running": False},
                }
            port = int(validation["port"])
            reachable, error = self._tcp_reachable(
                session.target_ip, port, float(validation.get("timeout_seconds", 3.0))
            )
            evidence.update(
                {
                    "target_ip": session.target_ip,
                    "port": port,
                    "protocol": "tcp",
                    "tcp_reachable": reachable,
                    "probe_timestamp": _now().isoformat(),
                    "error": error[:200] if error else None,
                }
            )
            return {
                "status": "passed" if reachable else "failed",
                "validation_method": "backend_tcp_connect",
                "explanation": (
                    f"TCP port {port} accepted a backend connection: service is reachable at the "
                    "transport level. This is an independent backend probe, not proof that the "
                    "learner ran a scan."
                    if reachable
                    else f"Backend could not connect to TCP port {port}: {error}"
                ),
                "trusted_evidence": evidence,
            }
        if kind == "service_fingerprint":
            if session.status != "running" or not session.target_ip:
                return {
                    "status": "failed",
                    "validation_method": "backend_banner_fingerprint",
                    "explanation": "The target environment is not running, so the service fingerprint cannot be validated.",
                    "trusted_evidence": {**evidence, "target_running": False},
                }
            port = int(validation["port"])
            read_bytes = int(validation.get("read_bytes", 512))
            probe = validation.get("probe")
            ok, banner_bytes, error = self._read_banner(
                session.target_ip,
                port,
                read_bytes,
                float(validation.get("timeout_seconds", 3.0)),
                probe=probe,
            )
            if not ok:
                return {
                    "status": "failed",
                    "validation_method": "backend_banner_fingerprint",
                    "explanation": f"Backend could not read a service banner from TCP port {port}: {error}",
                    "trusted_evidence": {**evidence, "target_ip": session.target_ip, "port": port, "reachable": False},
                }
            banner = _sanitize_banner(banner_bytes)
            pattern = validation["pattern"]
            matched = bool(re.search(pattern, banner))
            evidence.update(
                {
                    "target_ip": session.target_ip,
                    "port": port,
                    "reachable": True,
                    "banner": banner,
                    "fingerprint_matched": matched,
                    "probe_timestamp": _now().isoformat(),
                }
            )
            return {
                "status": "passed" if matched else "failed",
                "validation_method": "backend_banner_fingerprint",
                "explanation": (
                    f"Service fingerprint matched on TCP port {port}: {banner}"
                    if matched
                    else f"TCP port {port} responded but the banner did not match the expected fingerprint: {banner or '<empty>'}"
                ),
                "trusted_evidence": evidence,
            }
        if kind == "flag_check":
            if not answer:
                return {
                    "status": "failed",
                    "validation_method": "flag_hash_check",
                    "explanation": "Enter an answer before submitting.",
                    "trusted_evidence": {**evidence, "hash_checked": False},
                }
            submitted_hash = hashlib.sha256(answer.strip().encode("utf-8")).hexdigest()
            matched = submitted_hash == validation["flag_sha256"]
            return {
                "status": "passed" if matched else "failed",
                "validation_method": "flag_hash_check",
                "explanation": (
                    "Correct answer — objective complete."
                    if matched
                    else "That answer is not correct. Check the command output and try again."
                ),
                "trusted_evidence": {**evidence, "hash_checked": True, "matched": matched},
            }
        if kind == "file_state":
            if not session.vm_id or session.status != "running":
                return {
                    "status": "failed",
                    "validation_method": "trusted_target_file_read",
                    "explanation": "Target is not running; file state could not be inspected.",
                    "trusted_evidence": {**evidence, "target_running": False},
                }
            path = validation["path"]
            try:
                data = self._read_target_file(session, path)
                exists = True
            except ProviderError as exc:
                lower = str(exc).lower()
                if "no such file" in lower or "not found" in lower or "does not exist" in lower:
                    exists = False
                    data = b""
                else:
                    return {
                        "status": "failed",
                        "validation_method": "trusted_target_file_read",
                        "explanation": f"Trusted file inspection is unavailable: {exc}",
                        "trusted_evidence": {**evidence, "path": path, "error": str(exc)[:300]},
                    }
            if exists:
                content_hash = hashlib.sha256(data).hexdigest()
                contains = validation.get("contains")
                contains_ok = True
                if contains is not None:
                    try:
                        contains_ok = contains.encode() in data
                    except Exception:
                        contains_ok = False
                hash_ok = (
                    True
                    if not validation.get("sha256")
                    else content_hash == validation["sha256"]
                )
                matches = contains_ok and hash_ok
                passed = matches if validation.get("exists", True) else False
                explanation = (
                    f"Target file {path} matched the expected state."
                    if passed
                    else f"Target file {path} exists but did not match the expected state."
                )
            else:
                passed = not validation.get("exists", True)
                explanation = (
                    f"Target file {path} is absent as expected."
                    if passed
                    else f"Target file {path} does not exist."
                )
            return {
                "status": "passed" if passed else "failed",
                "validation_method": "trusted_target_file_read",
                "explanation": explanation,
                "trusted_evidence": {
                    **evidence,
                    "path": path,
                    "exists": exists,
                    "matched": passed,
                },
            }
        if kind == "account_state":
            if not session.vm_id or session.status != "running":
                return {
                    "status": "failed",
                    "validation_method": "trusted_target_account_read",
                    "explanation": "Target is not running; account state could not be inspected.",
                    "trusted_evidence": {**evidence, "target_running": False},
                }
            username = validation["username"]
            try:
                passwd = self._read_target_file(session, "/etc/passwd").decode("utf-8", errors="replace")
                users = {
                    line.split(":", 1)[0]
                    for line in passwd.splitlines()
                    if ":" in line and line.strip()
                }
            except ProviderError as exc:
                return {
                    "status": "failed",
                    "validation_method": "trusted_target_account_read",
                    "explanation": f"Trusted account inspection is unavailable: {exc}",
                    "trusted_evidence": {**evidence, "username": username, "error": str(exc)[:300]},
                }
            exists = username in users
            passed = exists == bool(validation.get("exists", True))
            return {
                "status": "passed" if passed else "failed",
                "validation_method": "trusted_target_account_read",
                "explanation": (
                    f"Account '{username}' state matched the expectation (exists={exists})."
                ),
                "trusted_evidence": {
                    **evidence,
                    "username": username,
                    "exists": exists,
                    "matched": passed,
                },
            }
        if kind == "instructor_review":
            return {
                "status": "pending_review",
                "validation_method": "instructor_review",
                "explanation": (
                    "This objective requires instructor review. Submit your explanation as evidence "
                    "and wait for review."
                ),
                "trusted_evidence": {**evidence, "rubric": validation.get("rubric", "")},
            }
        return {
            "status": "failed",
            "validation_method": "unsupported",
            "explanation": f"Unsupported validator type: {kind}",
            "trusted_evidence": evidence,
        }

    def validate_objective(
        self,
        db: Session,
        session: LabSession,
        objective_id: str,
        answer: str | None = None,
    ) -> ValidationResult:
        objective = db.get(Objective, objective_id)
        if objective is None or objective.challenge_id != session.challenge_id:
            raise ValidationError("Objective does not belong to this session's challenge")
        outcome = self._validate_objective(session, objective, answer)
        result = ValidationResult(
            session_id=session.id,
            objective_id=objective.id,
            status=outcome["status"],
            validation_method=outcome["validation_method"],
            explanation=outcome["explanation"],
            trusted_evidence=outcome["trusted_evidence"],
            timestamp=_now(),
        )
        db.add(result)
        progress_row = db.scalar(
            select(ObjectiveProgress).where(
                ObjectiveProgress.session_id == session.id,
                ObjectiveProgress.objective_id == objective.id,
            )
        )
        if progress_row is None:
            progress_row = ObjectiveProgress(
                user_id=session.user_id,
                session_id=session.id,
                challenge_id=session.challenge_id,
                objective_id=objective.id,
            )
            db.add(progress_row)
        if progress_row.status != "passed":
            progress_row.status = outcome["status"]
            progress_row.validation_method = outcome["validation_method"]
            progress_row.explanation = outcome["explanation"]
            progress_row.evidence_json = outcome["trusted_evidence"]
            progress_row.updated_at = _now()
        db.commit()
        db.refresh(result)
        progress_service.recompute_progress(db, session.user_id, session.challenge_id)
        return result

    def review_objective(
        self,
        db: Session,
        session: LabSession,
        objective_id: str,
        approved: bool,
        note: str,
    ) -> ValidationResult:
        objective = db.get(Objective, objective_id)
        if objective is None or objective.challenge_id != session.challenge_id:
            raise ValidationError("Objective does not belong to this session's challenge")
        if (objective.validation or {}).get("type") != "instructor_review":
            raise ValidationError("Objective does not use instructor_review validation")
        status_value = "passed" if approved else "failed"
        result = ValidationResult(
            session_id=session.id,
            objective_id=objective.id,
            status=status_value,
            validation_method="instructor_review",
            explanation=note or ("Approved by instructor" if approved else "Rejected by instructor"),
            trusted_evidence={"objective": objective.id, "reviewer_note": note, "approved": approved},
            timestamp=_now(),
        )
        db.add(result)
        progress_row = db.scalar(
            select(ObjectiveProgress).where(
                ObjectiveProgress.session_id == session.id,
                ObjectiveProgress.objective_id == objective.id,
            )
        )
        if progress_row is None:
            progress_row = ObjectiveProgress(
                user_id=session.user_id,
                session_id=session.id,
                challenge_id=session.challenge_id,
                objective_id=objective.id,
            )
            db.add(progress_row)
        if progress_row.status != "passed":
            progress_row.status = status_value
            progress_row.validation_method = "instructor_review"
            progress_row.explanation = result.explanation
            progress_row.evidence_json = result.trusted_evidence
            progress_row.updated_at = _now()
        db.commit()
        db.refresh(result)
        progress_service.recompute_progress(db, session.user_id, session.challenge_id)
        return result


validation_engine = ValidationEngine()
