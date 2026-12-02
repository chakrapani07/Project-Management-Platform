# backend\app\services\serializers.py
from app import schemas
from app.core.authorization import can
from app.models import Project, ProjectMember, User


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