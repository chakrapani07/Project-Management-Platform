# backend\app\schemas\dashboard.py
from pydantic import BaseModel

from app.schemas.project import ProjectOut
from app.schemas.task import TaskOut


class DashboardStats(BaseModel):
    total_projects: int
    active_projects: int
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    todo_tasks: int
    in_progress_tasks: int
    overdue_tasks: int
    recent_projects: list[ProjectOut]
    recent_tasks: list[TaskOut]