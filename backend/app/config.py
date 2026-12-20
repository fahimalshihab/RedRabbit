from __future__ import annotations

import os
import secrets
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_prefix="REDRABBIT_",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "RedRabbit"
    environment: str = "development"
    log_level: str = "INFO"

    data_dir: Path = BASE_DIR / "data"
    database_url: str | None = None
    challenges_dir: Path = BASE_DIR / "challenges"
    image_manifests_dir: Path = BASE_DIR / "images"
    images_dir: Path = BASE_DIR / "data" / "images"
    import_dir: Path = BASE_DIR / "data" / "inbox"
    image_source_roots: str = ""
    max_import_size_bytes: int = 8 * 1024 * 1024 * 1024
    max_evidence_bytes: int = 64 * 1024
    max_request_bytes: int = 1024 * 1024

    libvirt_uri: str = "qemu:///system"
    libvirt_storage_pool: str = "default"
    lab_network_name: str = "redrabbit-lab"
    network_candidate_start: int = 170
    network_candidate_end: int = 230
    target_ip_timeout_seconds: int = 90
    service_ready_timeout_seconds: int = 90

    connectivity_mode: str = "port_forward"
    public_host: str | None = None
    port_forward_bind: str = "0.0.0.0"
    port_forward_range_start: int = 22000
    port_forward_range_end: int = 22999

    jwt_secret: str | None = None
    jwt_expire_minutes: int = 24 * 60
    allow_local_auth: bool = True
    cors_origins: str = (
        "http://localhost:5174,http://127.0.0.1:5174,"
        "http://localhost:5173,http://127.0.0.1:5173"
    )

    tutor_provider: str = ""
    tutor_model: str = ""
    tutor_api_endpoint: str = ""
    tutor_api_key: str = ""
    tutor_temperature: float = 0.2
    tutor_max_tokens: int = 800
    tutor_timeout_seconds: int = 30

    auto_reconcile: bool = True

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        return f"sqlite:///{(self.data_dir / 'redrabbit.db').as_posix()}"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def source_roots(self) -> list[Path]:
        roots: list[Path] = [self.import_dir]
        if self.image_source_roots:
            for raw in self.image_source_roots.split(":"):
                if raw.strip():
                    roots.append(Path(raw.strip()))
        else:
            roots.append(BASE_DIR)
        deduped: list[Path] = []
        for root in (r.resolve() for r in roots):
            if root not in deduped:
                deduped.append(root)
        return deduped

    def ensure_directories(self) -> None:
        for path in (self.data_dir, self.images_dir, self.import_dir):
            path.mkdir(parents=True, exist_ok=True)

    def get_jwt_secret(self) -> str:
        if self.jwt_secret:
            return self.jwt_secret
        self.ensure_directories()
        secret_path = self.data_dir / ".jwt_secret"
        if secret_path.exists():
            value = secret_path.read_text().strip()
            if value:
                return value
        value = secrets.token_urlsafe(48)
        secret_path.write_text(value)
        try:
            os.chmod(secret_path, 0o600)
        except OSError:
            pass
        return value


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


def clear_settings_cache() -> None:
    get_settings.cache_clear()
