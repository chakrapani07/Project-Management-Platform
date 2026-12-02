# backend\app\routers\tasks.py
from dataclasses import replace
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from app import schemas
from app.core.security import CurrentUser
from app.database.connection import DbSession
from app.models import TaskPriority, TaskStatus
from app.schemas import ERROR_RESPONSES, ApiResponse, ok
from app.services import TaskService

router = APIRouter(prefix="/api", tags=["Tasks"], responses={401: ERROR_RESPONSES[401]})


def task_filters(
    search: str | None = Query(None, max_length=100, description="Case-insensitive match on title/description"),
    status: TaskStatus | None = Query(None, description="Todo | In Progress | Completed"),
    priority: TaskPriority | None = Query(None, description="Low | Medium | High"),
    assignee_id: int | None = Query(None, gt=0),
    assigned_to_me: bool = Query(False, description="Only tasks assigned to the current user"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    sort_by: Literal["created_at", "updated_at", "due_date", "title"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
) -> schemas.TaskFilters:
    term = search.strip() if search else None
    return schemas.TaskFilters(
        search=term or None,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        assigned_to_me=assigned_to_me,
        page=page,
        limit=limit,
        sort_by=sort_by,
        order=order,
    )


Filters = Annotated[schemas.TaskFilters, Depends(task_filters)]


@router.post(
    "/projects/{project_id}/tasks",
    response_model=ApiResponse[schemas.TaskOut],
    status_code=201,
    summary="Create a task (project members only)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404], 422: ERROR_RESPONSES[422]},
)
def create_task(project_id: int, payload: schemas.TaskCreate, user: CurrentUser, db: DbSession):
    return ok(TaskService(db).create_task(user, project_id, payload), "Task created successfully.")


@router.get(
    "/projects/{project_id}/tasks",
    response_model=ApiResponse[schemas.Page[schemas.TaskOut]],
    summary="List/search/filter/paginate the tasks of one project",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def list_project_tasks(project_id: int, filters: Filters, user: CurrentUser, db: DbSession):
    return ok(TaskService(db).search_tasks(user, replace(filters, project_id=project_id)))


@router.get(
    "/tasks",
    response_model=ApiResponse[schemas.Page[schemas.TaskOut]],
    summary="Search/filter/paginate tasks across all projects you can access",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def search_tasks(
    filters: Filters,
    user: CurrentUser,
    db: DbSession,
    project_id: int | None = Query(None, gt=0),
):
    return ok(TaskService(db).search_tasks(user, replace(filters, project_id=project_id)))


@router.get(
    "/tasks/{task_id}",
    response_model=ApiResponse[schemas.TaskOut],
    summary="Get a task",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def get_task(task_id: int, user: CurrentUser, db: DbSession):
    return ok(TaskService(db).get_task(user, task_id))


@router.put(
    "/tasks/{task_id}",
    response_model=ApiResponse[schemas.TaskOut],
    summary="Update a task (creator or assignee). Supplied fields only.",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404], 422: ERROR_RESPONSES[422]},
)
@router.patch(
    "/tasks/{task_id}",
    response_model=ApiResponse[schemas.TaskOut],
    summary="Partially update a task (creator or assignee)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404], 422: ERROR_RESPONSES[422]},
)
def update_task(task_id: int, payload: schemas.TaskUpdate, user: CurrentUser, db: DbSession):
    return ok(TaskService(db).update_task(user, task_id, payload), "Task updated successfully.")


@router.delete(
    "/tasks/{task_id}",
    response_model=ApiResponse[None],
    summary="Delete a task (project owner, and only while status is Todo)",
    responses={403: ERROR_RESPONSES[403], 404: ERROR_RESPONSES[404]},
)
def delete_task(task_id: int, user: CurrentUser, db: DbSession):
    TaskService(db).delete_task(user, task_id)
    return ok(None, "Task deleted successfully.")