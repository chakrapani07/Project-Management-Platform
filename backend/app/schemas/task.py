# backend\app\schemas\task.py
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.models import TaskPriority, TaskStatus
from app.schemas.common import ensure_aware
from app.schemas.user import UserBrief


class TaskCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    assignee_id: int | None = Field(default=None, gt=0)
    priority: TaskPriority = TaskPriority.MEDIUM
    due_date: datetime | None = None

    @field_validator("due_date")
    @classmethod
    def _utc(cls, v: datetime | None) -> datetime | None:
        return ensure_aware(v)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    assignee_id: int | None = Field(default=None, gt=0)
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    due_date: datetime | None = None

    @field_validator("title", "priority", "status", mode="before")
    @classmethod
    def _not_null(cls, v: Any) -> Any:
        if v is None:
            raise ValueError("This field cannot be null")
        return v

    @field_validator("due_date")
    @classmethod
    def _utc(cls, v: datetime | None) -> datetime | None:
        return ensure_aware(v)


class TaskPermissions(BaseModel):
    can_update: bool
    can_delete: bool


class TaskOut(BaseModel):
    id: int
    project_id: int
    project_name: str
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    due_date: datetime | None
    creator: UserBrief
    assignee: UserBrief | None
    created_at: datetime
    updated_at: datetime
    permissions: TaskPermissions


    @field_serializer("due_date", when_used="json")
    def _due_utc(self, v: datetime | None) -> str | None:
        if v is None:
            return None
        return ensure_aware(v).astimezone(timezone.utc).isoformat().replace("+00:00", "Z")

@dataclass
class TaskFilters:
    search: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    project_id: int | None = None
    assignee_id: int | None = None
    assigned_to_me: bool = False
    page: int = 1
    limit: int = 10
    sort_by: Literal["created_at", "updated_at", "due_date", "title"] = "created_at"
    order: Literal["asc", "desc"] = "desc"