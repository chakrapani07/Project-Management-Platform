# backend\app\services\project_service.py
import logging
from typing import Any

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app import schemas
from app.core.authorization import authorize, visible_project_ids
from app.core.exceptions import BadRequestError, ConflictError, NotFoundError
from app.models import Project, ProjectMember, Task, TaskStatus, User
from app.services.helpers import escape_like, total_pages
from app.services.serializers import serialize_member, serialize_project

logger = logging.getLogger(__name__)


class ProjectService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_entity(self, project_id: int, *, lock: bool = False) -> Project:
        stmt = (
            select(Project)
            .where(Project.id == project_id)
            .options(
                joinedload(Project.owner),
                selectinload(Project.members).joinedload(ProjectMember.user),
            )
            .execution_options(populate_existing=True)
        )
        if lock:
            stmt = stmt.with_for_update(of=Project)
        project = self.db.execute(stmt).scalars().first()
        if project is None:
            raise NotFoundError("Project not found.")
        return project

    def _task_counts(self, project_ids: list[int]) -> dict[int, int]:
        if not project_ids:
            return {}
        rows = self.db.execute(
            select(Task.project_id, func.count(Task.id))
            .where(Task.project_id.in_(project_ids))
            .group_by(Task.project_id)
        ).all()
        return dict(rows)

    @staticmethod
    def _serialize_members(project: Project) -> list[schemas.MemberOut]:
        members = sorted(project.members, key=lambda m: (m.joined_at, m.id))
        return [serialize_member(m, project) for m in members]

    def create_project(self, user: User, data: schemas.ProjectCreate) -> schemas.ProjectDetail:
        project = Project(name=data.name, description=data.description, owner_id=user.id)
        project.members.append(ProjectMember(user_id=user.id))
        self.db.add(project)
        self.db.commit()
        logger.info("project created id=%s owner=%s", project.id, user.id)
        return self.get_project(user, project.id)

    def list_projects(
        self, user: User, *, page: int, limit: int, search: str | None
    ) -> schemas.Page[schemas.ProjectOut]:
        conditions: list[Any] = [Project.id.in_(visible_project_ids(user))]
        if search:
            pattern = f"%{escape_like(search)}%"
            conditions.append(
                or_(Project.name.ilike(pattern, escape="\\"), Project.description.ilike(pattern, escape="\\"))
            )
        total = self.db.scalar(select(func.count(Project.id)).where(*conditions)) or 0
        stmt = (
            select(Project)
            .where(*conditions)
            .options(joinedload(Project.owner), selectinload(Project.members))
            .order_by(Project.created_at.desc(), Project.id.desc())
            .limit(limit)
            .offset((page - 1) * limit)
        )
        projects = list(self.db.execute(stmt).scalars().all())
        counts = self._task_counts([p.id for p in projects])
        return schemas.Page[schemas.ProjectOut](
            items=[serialize_project(p, user, counts.get(p.id, 0)) for p in projects],
            page=page,
            limit=limit,
            total=total,
            pages=total_pages(total, limit),
        )

    def get_project(self, user: User, project_id: int) -> schemas.ProjectDetail:
        project = self.get_entity(project_id)
        authorize(user, "project:view", project)
        rows = self.db.execute(
            select(Task.status, func.count(Task.id)).where(Task.project_id == project.id).group_by(Task.status)
        ).all()
        counts = dict(rows)
        summary = schemas.TaskSummary(
            todo=counts.get(TaskStatus.TODO, 0),
            in_progress=counts.get(TaskStatus.IN_PROGRESS, 0),
            completed=counts.get(TaskStatus.COMPLETED, 0),
            total=sum(counts.values()),
        )
        base = serialize_project(project, user, summary.total)
        return schemas.ProjectDetail(
            **dict(base),
            members=self._serialize_members(project),
            task_summary=summary,
        )

    def update_project(self, user: User, project_id: int, data: schemas.ProjectUpdate) -> schemas.ProjectDetail:
        project = self.get_entity(project_id)
        authorize(user, "project:update", project)
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(project, key, value)
        self.db.commit()
        logger.info("project updated id=%s by=%s", project.id, user.id)
        return self.get_project(user, project_id)

    def delete_project(self, user: User, project_id: int) -> None:
        project = self.get_entity(project_id)
        authorize(user, "project:delete", project)
        self.db.delete(project)
        self.db.commit()
        logger.info("project deleted id=%s by=%s", project_id, user.id)

    def list_members(self, user: User, project_id: int) -> list[schemas.MemberOut]:
        project = self.get_entity(project_id)
        authorize(user, "project:view", project)
        return self._serialize_members(project)

    def add_member(self, user: User, project_id: int, data: schemas.MemberAdd) -> schemas.MemberOut:
        project = self.get_entity(project_id)
        authorize(user, "project:manage_members", project)
        if data.user_id is not None:
            target = self.db.get(User, data.user_id)
        else:
            target = self.db.scalar(select(User).where(User.email == str(data.email).lower()))
        if target is None or not target.is_active:
            raise NotFoundError("No registered user matches the supplied identifier.", code="USER_NOT_FOUND")
        if any(m.user_id == target.id for m in project.members):
            raise ConflictError("This user is already a member of the project.", code="ALREADY_MEMBER")
        member = ProjectMember(project_id=project.id, user_id=target.id)
        self.db.add(member)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError("This user is already a member of the project.", code="ALREADY_MEMBER") from None
        logger.info("member added project=%s user=%s by=%s", project.id, target.id, user.id)
        return schemas.MemberOut(
            user=schemas.UserBrief.model_validate(target),
            joined_at=member.joined_at,
            is_owner=target.id == project.owner_id,
        )

    def remove_member(self, user: User, project_id: int, member_user_id: int) -> int:
        project = self.get_entity(project_id, lock=True)
        authorize(user, "project:manage_members", project)
        if member_user_id == project.owner_id:
            raise BadRequestError("The project owner cannot be removed from the project.", code="OWNER_NOT_REMOVABLE")
        membership = next((m for m in project.members if m.user_id == member_user_id), None)
        if membership is None:
            raise NotFoundError("This user is not a member of the project.", code="MEMBER_NOT_FOUND")
        result = self.db.execute(
            update(Task)
            .where(
                Task.project_id == project.id,
                Task.assignee_id == member_user_id,
                Task.status != TaskStatus.COMPLETED,
            )
            .values(assignee_id=None)
            .execution_options(synchronize_session=False)
        )
        self.db.delete(membership)
        self.db.commit()
        logger.info("member removed project=%s user=%s by=%s", project.id, member_user_id, user.id)
        return result.rowcount or 0