# backend\app\main.py
import logging
import re
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import DataError, IntegrityError, SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.authorization import get_policy_engine
from app.core.config import configure_logging, get_settings
from app.core.exceptions import AppError
from app.core.security import dummy_hash
from app.database.connection import engine
from app.routers import auth, dashboard, projects, tasks

logger = logging.getLogger("app")

REQUEST_ID_PATTERN = re.compile(r"[A-Za-z0-9._-]{1,64}")
HTTP_ERROR_CODES = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}

TAGS_METADATA = [
    {"name": "Auth", "description": "Registration, login, logout and current user."},
    {"name": "Projects", "description": "Project CRUD and membership management."},
    {"name": "Tasks", "description": "Task CRUD, search, filters and pagination."},
    {"name": "Dashboard", "description": "Aggregated statistics."},
    {"name": "Health", "description": "Liveness / readiness."},
]


def error_response(
    status_code: int,
    message: str,
    code: str,
    errors: list[Any] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"success": False, "message": message, "code": code, "errors": errors},
        headers=headers,
    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    get_policy_engine()
    dummy_hash()
    logger.info("application started (env=%s)", get_settings().environment)
    yield
    engine.dispose()


async def request_context_middleware(request: Request, call_next):
    incoming = request.headers.get("X-Request-ID", "")
    request_id = incoming if REQUEST_ID_PATTERN.fullmatch(incoming) else uuid.uuid4().hex
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("unhandled error rid=%s %s %s", request_id, request.method, request.url.path)
        response = error_response(500, "An unexpected error occurred.", "INTERNAL_ERROR")
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "%s %s -> %s %.1fms rid=%s",
        request.method,
        request.url.path,
        response.status_code,
        (time.perf_counter() - started) * 1000,
        request_id,
    )
    return response


def _format_validation_errors(exc: RequestValidationError) -> list[dict[str, Any]]:
    errors = []
    for err in exc.errors():
        loc = list(err["loc"])
        if loc and loc[0] in ("body", "query", "path"):
            loc = loc[1:]
        message = str(err["msg"])
        if message.startswith("Value error, "):
            message = message[len("Value error, "):]
        errors.append({"field": ".".join(str(p) for p in loc) or None, "message": message})
    return errors


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Lightweight Jira/Trello-style project management API.\n\n"
            "Authorization is **Policy-Based (PBAC)** - rules live in `app/core/policies.json`. "
            "Authenticate via `POST /api/auth/login`, then click **Authorize** and paste the token."
        ),
        openapi_tags=TAGS_METADATA,
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.middleware("http")(request_context_middleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError):
        headers = {"WWW-Authenticate": "Bearer"} if exc.status_code == 401 else None
        return error_response(exc.status_code, exc.message, exc.code, exc.details, headers)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError):
        return error_response(422, "Validation failed.", "VALIDATION_ERROR", _format_validation_errors(exc))

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(_request: Request, exc: StarletteHTTPException):
        code = HTTP_ERROR_CODES.get(exc.status_code, f"HTTP_{exc.status_code}")
        return error_response(exc.status_code, str(exc.detail), code, headers=exc.headers)

    @app.exception_handler(IntegrityError)
    async def handle_integrity_error(_request: Request, exc: IntegrityError):
        logger.warning("integrity error: %s", exc.orig)
        return error_response(409, "The operation conflicts with existing data.", "CONFLICT")

    @app.exception_handler(DataError)
    async def handle_data_error(_request: Request, exc: DataError):
        logger.warning("data error: %s", exc.orig)
        return error_response(
            422,
            "Validation failed.",
            "VALIDATION_ERROR",
            [{"field": None, "message": "A supplied value is out of range or contains invalid characters."}],
        )

    @app.exception_handler(SQLAlchemyError)
    async def handle_db_error(_request: Request, exc: SQLAlchemyError):
        logger.exception("database error", exc_info=exc)
        return error_response(500, "A database error occurred.", "DATABASE_ERROR")

    app.include_router(auth.router)
    app.include_router(projects.router)
    app.include_router(tasks.router)
    app.include_router(dashboard.router)

    @app.get("/health", tags=["Health"], summary="Liveness + database connectivity")
    def health():
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
        except Exception:
            logger.exception("health check failed")
            return error_response(503, "Database unavailable.", "SERVICE_UNAVAILABLE")
        return {"status": "ok", "environment": settings.environment, "version": settings.app_version}

    return app


app = create_app()