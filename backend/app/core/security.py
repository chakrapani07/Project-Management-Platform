# backend\app\core\security.py
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Annotated, Any

import bcrypt
import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings
from app.core.exceptions import AuthenticationError
from app.database.connection import DbSession
from app.models import RevokedToken, User

TOKEN_LEEWAY_SECONDS = 10
BCRYPT_MAX_BYTES = 72

bearer_scheme = HTTPBearer(
    auto_error=False,
    scheme_name="BearerAuth",
    description="Paste the access token returned by POST /api/auth/login",
)


def hash_password(plain: str) -> str:
    rounds = get_settings().bcrypt_rounds
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(rounds=rounds)).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    encoded = plain.encode("utf-8")
    if len(encoded) > BCRYPT_MAX_BYTES:
        return False
    try:
        return bcrypt.checkpw(encoded, hashed.encode("utf-8"))
    except ValueError:
        return False


@lru_cache
def dummy_hash() -> str:
    return hash_password("timing-attack-mitigation")


@dataclass(frozen=True)
class IssuedToken:
    value: str
    expires_in: int


def create_access_token(user_id: int, auth_time: datetime | None = None) -> IssuedToken:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
        "jti": uuid.uuid4().hex,
        "type": "access",
        "auth_time": int((auth_time or now).timestamp()),
    }
    token = jwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)
    return IssuedToken(value=token, expires_in=settings.access_token_expire_minutes * 60)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp", "iat", "sub", "jti"]},
            leeway=TOKEN_LEEWAY_SECONDS,
        )
    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Your session has expired. Please log in again.", code="TOKEN_EXPIRED") from None
    except jwt.InvalidTokenError:
        raise AuthenticationError("Invalid authentication token.", code="INVALID_TOKEN") from None
    if payload.get("type") != "access":
        raise AuthenticationError("Invalid authentication token.", code="INVALID_TOKEN")
    return payload


def get_token_payload(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> dict[str, Any]:
    if credentials is None:
        raise AuthenticationError("Authentication required.")
    payload = decode_access_token(credentials.credentials)
    if db.get(RevokedToken, payload["jti"]) is not None:
        raise AuthenticationError("This token has been revoked. Please log in again.", code="TOKEN_REVOKED")
    return payload


def get_current_user(
    db: DbSession, payload: Annotated[dict[str, Any], Depends(get_token_payload)]
) -> User:
    try:
        user_id = int(payload["sub"])
    except (KeyError, ValueError):
        raise AuthenticationError("Invalid authentication token.", code="INVALID_TOKEN") from None
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise AuthenticationError("User no longer exists or is inactive.", code="INVALID_TOKEN")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]