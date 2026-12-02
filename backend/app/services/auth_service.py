# backend\app\services\auth_service.py
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import schemas
from app.core.exceptions import AuthenticationError, ConflictError
from app.core.security import (
    TOKEN_LEEWAY_SECONDS,
    create_access_token,
    dummy_hash,
    hash_password,
    verify_password,
)
from app.models import RevokedToken, User

logger = logging.getLogger(__name__)

REVOKED_TOKEN_RETENTION = timedelta(seconds=TOKEN_LEEWAY_SECONDS + 60)


def _email_taken() -> ConflictError:
    return ConflictError("A user with this email already exists.", code="EMAIL_ALREADY_REGISTERED")


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def register(self, data: schemas.UserCreate) -> User:
        if self.db.scalar(select(User.id).where(User.email == data.email)) is not None:
            raise _email_taken()
        user = User(name=data.name, email=data.email, password_hash=hash_password(data.password))
        self.db.add(user)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise _email_taken() from None
        logger.info("user registered id=%s", user.id)
        return user

    def login(self, data: schemas.LoginRequest) -> schemas.TokenOut:
        user = self.db.scalar(select(User).where(User.email == data.email))
        password_ok = verify_password(data.password, user.password_hash if user else dummy_hash())
        if user is None or not password_ok or not user.is_active:
            raise AuthenticationError("Invalid email or password.", code="INVALID_CREDENTIALS")
        token = create_access_token(user.id)
        logger.info("user logged in id=%s", user.id)
        return schemas.TokenOut(
            access_token=token.value,
            expires_in=token.expires_in,
            user=schemas.UserOut.model_validate(user),
        )

    def logout(self, payload: dict[str, Any]) -> None:
        now = datetime.now(timezone.utc)
        self.db.execute(delete(RevokedToken).where(RevokedToken.expires_at < now - REVOKED_TOKEN_RETENTION))
        self.db.add(
            RevokedToken(
                jti=payload["jti"],
                user_id=int(payload["sub"]),
                expires_at=datetime.fromtimestamp(payload["exp"], tz=timezone.utc),
            )
        )
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
        logger.info("user logged out id=%s", payload["sub"])
