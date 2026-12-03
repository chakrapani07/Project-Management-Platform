from datetime import datetime, time, timezone

from sqlalchemy import and_, case, func, select
from sqlalchemy.orm import Session

from app import schemas
from app.core.authorization import visible_project_ids
from app.models import ProjectMember, Task, TaskStatus, User
from app.services.project_service import ProjectService
from app.services.task_service import TaskService


class DashboardService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def stats(self, user: User) -> schemas.DashboardStats:
        total_projects = (
            self.db.scalar(
                select(func.count()).select_from(ProjectMember).where(ProjectMember.user_id == user.id)
            )
            or 0
        )
        not_done = Task.status != TaskStatus.COMPLETED
        start_of_today = datetime.combine(datetime.now(timezone.utc).date(), time.min, tzinfo=timezone.utc)
        total_tasks, todo, in_progress, completed, overdue, active_projects = self.db.execute(
            select(
                func.count(Task.id),
                func.count(case((Task.status == TaskStatus.TODO, 1))),
                func.count(case((Task.status == TaskStatus.IN_PROGRESS, 1))),
                func.count(case((Task.status == TaskStatus.COMPLETED, 1))),
                func.count(case((and_(not_done, Task.due_date < start_of_today), 1))),
                func.count(func.distinct(case((not_done, Task.project_id)))),
            ).where(Task.project_id.in_(visible_project_ids(user)))
        ).one()
        recent_projects = ProjectService(self.db).list_projects(user, page=1, limit=5, search=None).items
        recent_tasks = (
            TaskService(self.db).search_tasks(user, schemas.TaskFilters(limit=5, sort_by="updated_at")).items
        )
        return schemas.DashboardStats(
            total_projects=total_projects,
            active_projects=active_projects,
            total_tasks=total_tasks,
            completed_tasks=completed,
            pending_tasks=total_tasks - completed,
            todo_tasks=todo,
            in_progress_tasks=in_progress,
            overdue_tasks=overdue,
            recent_projects=recent_projects,
            recent_tasks=recent_tasks,
        )