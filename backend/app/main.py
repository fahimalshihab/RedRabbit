from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .api.routes import auth, catalog, infrastructure, learning, sessions
from .config import BASE_DIR, get_settings
from .database import get_session_factory
from .services.challenge_engine import load_valid_challenge_manifests, sync_challenges_to_db
from .services.image_manager import ImageManager
from .services.lab_manager import lab_manager
from .services.network_manager import port_forwarder
from .services.reconciliation import reconcile_state

logger = logging.getLogger(__name__)


def configure_logging() -> None:
    settings = get_settings()
    logging.basicConfig(
        level=getattr(logging, settings.log_level.upper(), logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )


def run_migrations() -> None:
    from alembic import command
    from alembic.config import Config

    settings = get_settings()
    ini_path = BASE_DIR / "backend" / "alembic.ini"
    script_location = BASE_DIR / "backend" / "alembic"
    config = Config(str(ini_path))
    config.set_main_option("script_location", str(script_location))
    config.set_main_option("sqlalchemy.url", settings.resolved_database_url)
    command.upgrade(config, "head")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging()
    settings.ensure_directories()
    run_migrations()
    session = get_session_factory()()
    try:
        manifests = load_valid_challenge_manifests()
        sync_challenges_to_db(session, manifests)
        ImageManager().sync_registry(session)
        if settings.auto_reconcile:
            try:
                cleanup_report = lab_manager.cleanup_stale_resources(session)
                if (
                    cleanup_report["sessions_cleaned"]
                    or cleanup_report["orphan_vms"]
                    or cleanup_report["orphan_networks"]
                    or cleanup_report["errors"]
                ):
                    logger.info("Startup stale-resource cleanup: %s", cleanup_report)
            except Exception as exc:
                logger.error("Startup stale-resource cleanup failed: %s", exc)
            try:
                report = reconcile_state(session)
                logger.info("Startup reconciliation: %s", report)
            except Exception as exc:
                logger.error("Startup reconciliation failed: %s", exc)
    except Exception as exc:
        logger.error("Startup provisioning failed: %s", exc)
    finally:
        session.close()
    yield
    cleanup_session = get_session_factory()()
    try:
        report = lab_manager.cleanup_on_shutdown(cleanup_session)
        logger.info("Shutdown cleanup: %s", report)
    except Exception as exc:
        logger.error("Shutdown cleanup failed: %s", exc)
    finally:
        cleanup_session.close()
        port_forwarder.stop_all()


def create_app() -> FastAPI:
    configure_logging()
    settings = get_settings()
    app = FastAPI(
        title="RedRabbit",
        description=(
            "Local-first cybersecurity learning platform that manages vulnerable target "
            "environments only. The learner operates their own external attack machine."
        ),
        version="0.1.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def limit_request_size(request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > settings.max_request_bytes:
                    return JSONResponse(
                        status_code=413,
                        content={"detail": "Request body too large"},
                    )
            except ValueError:
                pass
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        frame_policy = (
            "SAMEORIGIN" if request.url.path.startswith("/diagrams/") else "DENY"
        )
        response.headers.setdefault("X-Frame-Options", frame_policy)
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        if response.headers.get("content-type", "").startswith("text/html"):
            response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        return response

    api_prefix = "/api/v1"
    app.include_router(auth.router, prefix=api_prefix)
    app.include_router(catalog.router, prefix=api_prefix)
    app.include_router(sessions.router, prefix=api_prefix)
    app.include_router(infrastructure.router, prefix=api_prefix)
    app.include_router(learning.router, prefix=api_prefix)

    frontend_dist = BASE_DIR / "frontend" / "dist"
    if (frontend_dist / "index.html").is_file():
        assets_dir = frontend_dist / "assets"
        if assets_dir.is_dir():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/")
        def root() -> FileResponse:
            return FileResponse(frontend_dist / "index.html")

        @app.get("/{full_path:path}")
        def spa_fallback(full_path: str) -> FileResponse:
            if full_path.startswith("api/") or full_path == "api":
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
            candidate = (frontend_dist / full_path).resolve()
            if (
                full_path
                and candidate.is_file()
                and candidate.is_relative_to(frontend_dist.resolve())
            ):
                return FileResponse(candidate)
            return FileResponse(frontend_dist / "index.html")
    else:

        @app.get("/")
        def root_api() -> dict:
            return {"app": "RedRabbit", "docs": "/docs", "health": "/api/v1/health"}

    return app


app = create_app()
