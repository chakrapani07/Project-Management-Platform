# backend\app\services\serializers.py
from app import schemas
from app.core.authorization import can
from app.models import Project, ProjectMember, Task, User


def serialize_project(project: Project, user: User, task_count: int) -> schemas.ProjectOut:
    return schemas.ProjectOut(
        id=project.id,
        name=project.name,
        description=project.description,
        owner=schemas.UserBrief.model_validate(project.owner),
        member_count=len(project.members),
        task_count=task_count,
        created_at=project.created_at,
        updated_at=project.updated_at,
        permissions=schemas.ProjectPermissions(
            can_update=can(user, "project:update", project),
            can_delete=can(user, "project:delete", project),
            can_manage_members=can(user, "project:manage_members", project),
            can_create_task=can(user, "task:create", project),
        ),
    )


def serialize_member(member: ProjectMember, project: Project) -> schemas.MemberOut:
    return schemas.MemberOut(
        user=schemas.UserBrief.model_validate(member.user),
        joined_at=member.joined_at,
        is_owner=member.user_id == project.owner_id,
    )


def serialize_task(task: Task, user: User) -> schemas.TaskOut:
    return schemas.TaskOut(
        id=task.id,
        project_id=task.project_id,
        project_name=task.project.name,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        creator=schemas.UserBrief.model_validate(task.creator),
        assignee=schemas.UserBrief.model_validate(task.assignee) if task.assignee else None,
        created_at=task.created_at,
        updated_at=task.updated_at,
        permissions=schemas.TaskPermissions(
            can_update=can(user, "task:update", task),
            can_delete=can(user, "task:delete", task),
        ),
    )