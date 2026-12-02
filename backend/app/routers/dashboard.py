# backend\app\routers\dashboard.py
from fastapi import APIRouter

from app import schemas
from app.core.security import CurrentUser
from app.database.connection import DbSession
from app.schemas import ERROR_RESPONSES, ApiResponse, ok
from app.services import DashboardService

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"], responses={401: ERROR_RESPONSES[401]})


@router.get(
    "/stats",
    response_model=ApiResponse[schemas.DashboardStats],
    summary="Statistics scoped to the projects the current user belongs to",
)
def dashboard_stats(user: CurrentUser, db: DbSession):
    return ok(DashboardService(db).stats(user))