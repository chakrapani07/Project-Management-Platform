# backend\app\routers\auth.py
from typing import Annotated, Any

from fastapi import APIRouter, Depends

from app import schemas
from app.core.security import CurrentUser, get_token_payload
from app.database.connection import DbSession
from app.schemas import ERROR_RESPONSES, ApiResponse, ok
from app.services import AuthService

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=ApiResponse[schemas.UserOut],
    status_code=201,
    summary="Register a new user",
    responses={
        409: {"model": schemas.ErrorResponse, "description": "E-mail already registered"},
        422: ERROR_RESPONSES[422],
    },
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