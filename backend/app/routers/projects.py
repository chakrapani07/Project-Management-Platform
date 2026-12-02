# backend\app\routers\projects.py
from fastapi import APIRouter, Query

from app import schemas
from app.core.security import CurrentUser
from app.database.connection import DbSession
from app.schemas import ERROR_RESPONSES, ApiResponse, ok
from app.services import ProjectService

router = APIRouter(prefix="/api/projects", tags=["Projects"], responses={401: ERROR_RESPONSES[401]})


@router.post("", response_model=ApiResponse[schemas.ProjectDetail], status_code=201, summary="Create a project")
def create_project(payload: schemas.ProjectCreate, user: CurrentUser, db: DbSession):
    return ok(ProjectService(db).create_project(user, payload), "Project created successfully.")


@router.get(
    "",
    response_model=ApiResponse[schemas.Page[schemas.ProjectOut]],
    summary="List projects the current user is a member of",
)
def list_projects(
    user: CurrentUser,
    db: DbSession,
    search: str | None = Query(None, max_length=100, description="Search in name/description"),
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=100),
):
    term = search.strip() if search else None
    return ok(ProjectService(db).list_projects(user, page=page, limit=limit, search=term or None))


@router.get(
    "/{project_id}",
    response_model=ApiResponse[schemas.ProjectDetail],
    summary="Get project details (members + task summary)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def get_project(project_id: int, user: CurrentUser, db: DbSession):
    return ok(ProjectService(db).get_project(user, project_id))


@router.put(
    "/{project_id}",
    response_model=ApiResponse[schemas.ProjectDetail],
    summary="Update a project (owner only)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def update_project(project_id: int, payload: schemas.ProjectUpdate, user: CurrentUser, db: DbSession):
    return ok(ProjectService(db).update_project(user, project_id, payload), "Project updated successfully.")


@router.delete(
    "/{project_id}",
    response_model=ApiResponse[None],
    summary="Delete a project and everything in it (owner only)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def delete_project(project_id: int, user: CurrentUser, db: DbSession):
    ProjectService(db).delete_project(user, project_id)
    return ok(None, "Project deleted successfully.")


@router.get(
    "/{project_id}/members",
    response_model=ApiResponse[list[schemas.MemberOut]],
    summary="List project members",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def list_members(project_id: int, user: CurrentUser, db: DbSession):
    return ok(ProjectService(db).list_members(user, project_id))


@router.post(
    "/{project_id}/members",
    response_model=ApiResponse[schemas.MemberOut],
    status_code=201,
    summary="Add a member by user_id or e-mail (owner only)",
    responses={
        403: ERROR_RESPONSES[403],
        404: ERROR_RESPONSES[404],
        409: {"model": schemas.ErrorResponse, "description": "Already a member"},
    },
)
def add_member(project_id: int, payload: schemas.MemberAdd, user: CurrentUser, db: DbSession):
    return ok(ProjectService(db).add_member(user, project_id, payload), "Member added successfully.")


@router.delete(
    "/{project_id}/members/{user_id}",
    response_model=ApiResponse[dict],
    summary="Remove a member (owner only). Their open tasks become unassigned.",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def remove_member(project_id: int, user_id: int, user: CurrentUser, db: DbSession):
    unassigned = ProjectService(db).remove_member(user, project_id, user_id)
    return ok({"unassigned_tasks": unassigned}, "Member removed successfully.")