# backend\app\routers\auth.py
from datetime import datetime, timedelta, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends

from app import schemas
from app.core.config import get_settings
from app.core.exceptions import AuthenticationError
from app.core.security import CurrentUser, create_access_token, get_token_payload
from app.database.connection import DbSession
from app.schemas import ERROR_RESPONSES, ApiResponse, ok
from app.services import AuthService

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=ApiResponse[schemas.UserOut],
    status_code=201,
    summary="Register a new user",
    responses={409: {"model": schemas.ErrorResponse, "description": "E-mail already registered"}, 422: ERROR_RESPONSES[422]},
)
def register(payload: schemas.UserCreate, db: DbSession):
    user = AuthService(db).register(payload)
    return ok(schemas.UserOut.model_validate(user), "User registered successfully.")


@router.post(
    "/login",
    response_model=ApiResponse[schemas.TokenOut],
    summary="Log in and obtain a JWT access token",
    responses={401: ERROR_RESPONSES[401], 422: ERROR_RESPONSES[422]},
)
def login(payload: schemas.LoginRequest, db: DbSession):
    return ok(AuthService(db).login(payload), "Login successful.")

@router.post(
    "/refresh",
    response_model=ApiResponse[schemas.TokenOut],
    summary="Exchange a still-valid token for a fresh one (sliding session)",
    responses={401: ERROR_RESPONSES[401]},
)
def refresh(user: CurrentUser, token_payload: Annotated[dict[str, Any], Depends(get_token_payload)]):
    settings = get_settings()
    started = datetime.fromtimestamp(
        int(token_payload.get("auth_time", token_payload["iat"])), tz=timezone.utc
    )
    if datetime.now(timezone.utc) - started > timedelta(minutes=settings.max_session_minutes):
        raise AuthenticationError(
            "Your session has reached its maximum length. Please log in again.",
            code="SESSION_EXPIRED",
        )
    issued = create_access_token(user.id, auth_time=started)
    return ok(
        schemas.TokenOut(
            access_token=issued.value,
            expires_in=issued.expires_in,
            user=schemas.UserOut.model_validate(user),
        ),
        "Token refreshed.",
    )

@router.post(
    "/logout",
    response_model=ApiResponse[None],
    summary="Log out (revokes the presented token server-side)",
    responses={401: ERROR_RESPONSES[401]},
)
def logout(
    db: DbSession,
    _user: CurrentUser,
    token_payload: Annotated[dict[str, Any], Depends(get_token_payload)],
):
    AuthService(db).logout(token_payload)
    return ok(None, "Logged out successfully.")


@router.get(
    "/me",
    response_model=ApiResponse[schemas.UserOut],
    summary="Get the authenticated user",
    responses={401: ERROR_RESPONSES[401]},
)
def me(user: CurrentUser):
    return ok(schemas.UserOut.model_validate(user))