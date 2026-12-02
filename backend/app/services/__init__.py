# backend\app\services\__init__.py
from app.services.auth_service import AuthService
from app.services.project_service import ProjectService

__all__ = ["AuthService", "ProjectService"]