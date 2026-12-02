# backend\app\services\__init__.py
from app.services.auth_service import AuthService
from app.services.dashboard_service import DashboardService
from app.services.project_service import ProjectService
from app.services.task_service import TaskService

__all__ = ["AuthService", "DashboardService", "ProjectService", "TaskService"]