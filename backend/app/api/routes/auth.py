from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...auth import get_current_user
from ...config import get_settings
from ...core.rate_limit import rate_limit
from ...core.security import create_access_token, hash_password, verify_password
from ...database import get_db
from ...models import User
from ...schemas.api import (
    LocalAuthRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_response(user: User) -> TokenResponse:
    token, expires = create_access_token(user.id, user.username)
    return TokenResponse(
        access_token=token,
        expires_at=expires,
        user=UserOut.model_validate(user),
    )


@router.post(
    "/register",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth", 20, 60))],
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    if payload.username == "local_operator":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Username is reserved for local auth"
        )
    existing = db.scalar(select(User).where(User.username == payload.username))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists")
    user = User(
        username=payload.username,
        display_name=payload.display_name or payload.username,
        password_hash=hash_password(payload.password),
        role="learner",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _token_response(user)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth", 20, 60))],
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.scalar(select(User).where(User.username == payload.username))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password"
        )
    return _token_response(user)


@router.post(
    "/local",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth", 30, 60))],
)
def local_session(
    request: Request,
    payload: LocalAuthRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    settings = get_settings()
    if not settings.allow_local_auth:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local auto-login is disabled (REDRABBIT_ALLOW_LOCAL_AUTH=false)",
        )
    if any(
        header in request.headers
        for header in ("x-forwarded-for", "x-real-ip", "forwarded")
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local auth is refused for proxied requests; use a real login",
        )
    client_host = request.client.host if request.client else ""
    if client_host not in {"127.0.0.1", "::1", "localhost"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local auth endpoint is available only from loopback",
        )
    user = db.scalar(select(User).where(User.username == "local_operator"))
    if user is None:
        import secrets

        user = User(
            username="local_operator",
            display_name=payload.display_name or "Local Operator",
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role="admin",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif payload.display_name and payload.display_name != user.display_name:
        user.display_name = payload.display_name
        db.commit()
        db.refresh(user)
    return _token_response(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(user)
