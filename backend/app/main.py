# backend\app\main.py
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.config import get_settings
from app.database.connection import engine

logger = logging.getLogger("app")

TAGS_METADATA = [
    {"name": "Health", "description": "Liveness / readiness."},
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("application started (env=%s)", get_settings().environment)
    yield
    engine.dispose()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Lightweight Jira/Trello-style project management API.",
        openapi_tags=TAGS_METADATA,
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health", tags=["Health"], summary="Liveness + database connectivity")
    def health():
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
        except Exception:
            logger.exception("health check failed")
            return JSONResponse(
                status_code=503,
                content={
                    "success": False,
                    "message": "Database unavailable.",
                    "code": "SERVICE_UNAVAILABLE",
                    "errors": None,
                },
            )
        return {"status": "ok", "environment": settings.environment, "version": settings.app_version}

    return app


app = create_app()