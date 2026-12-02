# backend\app\services\task_service.py
import logging
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app import schemas
from app.core.authorization import authorize, visible_project_ids
from app.core.exceptions import BusinessRuleViolation, NotFoundError
from app.models import Project, Task, TaskStatus, User
from app.services.helpers import escape_like, total_pages
from app.services.project_service import ProjectService
from app.services.serializers import serialize_task

logger = logging.getLogger(__name__)

SORT_COLUMNS = {
    "created_at": Task.created_at,
    "updated_at": Task.updated_at,
    "due_date": Task.due_date,
    "title": Task.title,
}


def _task_options() -> tuple[Any, ...]:
    return (
        joinedload(Task.creator),
        joinedload(Task.assignee),
        joinedload(Task.project).selectinload(Project.members),
    )


class TaskService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.projects = ProjectService(db)

    def _load(self, task_id: int) -> Task:
        stmt = (
            select(Task)
            .where(Task.id == task_id)
            .options(*_task_options())
            .execution_options(populate_existing=True)
        )
        task = self.db.execute(stmt).scalars().first()
        if task is None:
            raise NotFoundError("Task not found.")
        return task

    @staticmethod
    def _ensure_assignable(project: Project, assignee_id: int | None) -> None:
        if assignee_id is None:
            return
        if not any(m.user_id == assignee_id for m in project.members):
            raise BusinessRuleViolation(
                "The assignee must be a member of the project.",
                code="ASSIGNEE_NOT_MEMBER",
                details=[{"field": "assignee_id", "message": "User is not a member of this project."}],
            )

    def create_task(self, user: User, project_id: int, data: schemas.TaskCreate) -> schemas.TaskOut:
        project = self.projects.get_entity(project_id, lock=data.assignee_id is not None)
        authorize(user, "task:create", project)
        self._ensure_assignable(project, data.assignee_id)
        task = Task(
            project_id=project.id,
            title=data.title,
            description=data.description,
            created_by=user.id,
            assignee_id=data.assignee_id,
            priority=data.priority,
            status=TaskStatus.TODO,
            due_date=data.due_date,
        )
        self.db.add(task)
        self.db.commit()
        logger.info("task created id=%s project=%s by=%s", task.id, project.id, user.id)
        return serialize_task(self._load(task.id), user)

    def get_task(self, user: User, task_id: int) -> schemas.TaskOut:
        task = self._load(task_id)
        authorize(user, "task:view", task)
        return serialize_task(task, user)

    def update_task(self, user: User, task_id: int, data: schemas.TaskUpdate) -> schemas.TaskOut:
        task = self._load(task_id)
        authorize(user, "task:update", task)
        changes = data.model_dump(exclude_unset=True)
        if not changes:
            return serialize_task(task, user)
        if changes.get("assignee_id") is not None:
            project = self.projects.get_entity(task.project_id, lock=True)
            self._ensure_assignable(project, changes["assignee_id"])
        if changes.get("status", task.status) == TaskStatus.COMPLETED:
            authorize(user, "task:complete", task, changes=changes)
        for key, value in changes.items():
            setattr(task, key, value)
        self.db.commit()
        logger.info("task updated id=%s by=%s fields=%s", task_id, user.id, sorted(changes))
        return serialize_task(self._load(task_id), user)

    def delete_task(self, user: User, task_id: int) -> None:
        task = self._load(task_id)
        authorize(user, "task:delete", task)
        self.db.delete(task)
        self.db.commit()
        logger.info("task deleted id=%s by=%s", task_id, user.id)

    def search_tasks(self, user: User, f: schemas.TaskFilters) -> schemas.Page[schemas.TaskOut]:
        conditions: list[Any] = [Task.project_id.in_(visible_project_ids(user))]
        if f.project_id is not None:
            project = self.projects.get_entity(f.project_id)
            authorize(user, "project:view", project)
            conditions.append(Task.project_id == project.id)
        if f.search:
            pattern = f"%{escape_like(f.search)}%"
            conditions.append(
                or_(Task.title.ilike(pattern, escape="\\"), Task.description.ilike(pattern, escape="\\"))
            )
        if f.status is not None:
            conditions.append(Task.status == f.status)
        if f.priority is not None:
            conditions.append(Task.priority == f.priority)
        if f.assignee_id is not None:
            conditions.append(Task.assignee_id == f.assignee_id)
        if f.assigned_to_me:
            conditions.append(Task.assignee_id == user.id)

        total = self.db.scalar(select(func.count(Task.id)).where(*conditions)) or 0
        column = SORT_COLUMNS[f.sort_by]
        ordering = column.asc().nulls_last() if f.order == "asc" else column.desc().nulls_last()
        stmt = (
            select(Task)
            .where(*conditions)
            .options(*_task_options())
            .order_by(ordering, Task.id.desc())
            .limit(f.limit)
            .offset((f.page - 1) * f.limit)
        )
        tasks = self.db.execute(stmt).scalars().all()
        return schemas.Page[schemas.TaskOut](
            items=[serialize_task(t, user) for t in tasks],
            page=f.page,
            limit=f.limit,
            total=total,
            pages=total_pages(total, f.limit),
        )