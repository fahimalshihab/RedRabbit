from __future__ import annotations

import os
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import AppSetting

KEY_PROVIDER = "tutor.provider"
KEY_MODEL = "tutor.model"
KEY_ENDPOINT = "tutor.api_endpoint"
KEY_API_KEY = "tutor.api_key"
KEY_TEMPERATURE = "tutor.temperature"
KEY_MAX_TOKENS = "tutor.max_tokens"


def _fernet() -> Fernet:
    settings = get_settings()
    settings.ensure_directories()
    path = settings.data_dir / ".fernet.key"
    if path.exists():
        key = path.read_bytes().strip()
    else:
        key = Fernet.generate_key()
        path.write_bytes(key)
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass
    return Fernet(key)


def _set(db: Session, key: str, value: str, secret: bool = False) -> None:
    row = db.get(AppSetting, key)
    if row is None:
        row = AppSetting(key=key)
        db.add(row)
    row.value = value
    row.secret = secret


def _get(db: Session, key: str) -> str | None:
    row = db.get(AppSetting, key)
    return row.value if row is not None else None


def get_tutor_config(db: Session) -> dict[str, Any]:
    settings = get_settings()
    provider = _get(db, KEY_PROVIDER) or settings.tutor_provider
    model = _get(db, KEY_MODEL) or settings.tutor_model
    endpoint = _get(db, KEY_ENDPOINT) or settings.tutor_api_endpoint
    temperature_raw = _get(db, KEY_TEMPERATURE)
    max_tokens_raw = _get(db, KEY_MAX_TOKENS)
    try:
        temperature = float(temperature_raw) if temperature_raw is not None else settings.tutor_temperature
    except ValueError:
        temperature = settings.tutor_temperature
    try:
        max_tokens = int(max_tokens_raw) if max_tokens_raw is not None else settings.tutor_max_tokens
    except ValueError:
        max_tokens = settings.tutor_max_tokens
    encrypted_key = _get(db, KEY_API_KEY)
    api_key = ""
    if encrypted_key:
        try:
            api_key = _fernet().decrypt(encrypted_key.encode()).decode()
        except (InvalidToken, ValueError):
            api_key = ""
    if not api_key:
        api_key = settings.tutor_api_key
    return {
        "provider": provider,
        "model": model,
        "api_endpoint": endpoint,
        "api_key": api_key,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }


def get_tutor_public_settings(db: Session) -> dict[str, Any]:
    config = get_tutor_config(db)
    return {
        "provider": config["provider"],
        "model": config["model"],
        "api_endpoint": config["api_endpoint"],
        "temperature": config["temperature"],
        "max_tokens": config["max_tokens"],
        "has_api_key": bool(config["api_key"]),
    }


def update_tutor_settings(db: Session, payload: dict[str, Any]) -> dict[str, Any]:
    _set(db, KEY_PROVIDER, payload.get("provider", ""))
    _set(db, KEY_MODEL, payload.get("model", ""))
    _set(db, KEY_ENDPOINT, payload.get("api_endpoint", ""))
    _set(db, KEY_TEMPERATURE, str(payload.get("temperature", 0.2)))
    _set(db, KEY_MAX_TOKENS, str(payload.get("max_tokens", 800)))
    api_key = payload.get("api_key")
    if api_key is not None:
        if api_key == "":
            row = db.get(AppSetting, KEY_API_KEY)
            if row is not None:
                db.delete(row)
        else:
            encrypted = _fernet().encrypt(api_key.encode()).decode()
            _set(db, KEY_API_KEY, encrypted, secret=True)
    db.commit()
    return get_tutor_public_settings(db)
