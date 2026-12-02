# backend\app\schemas\project.py
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.schemas.user import UserBrief


class ProjectCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=2000)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("name", mode="before")
    @classmethod
    def _name_not_null(cls, v: Any) -> Any:
        if v is None:
            raise ValueError("Name cannot be null")
        return v


class ProjectPermissions(BaseModel):
    can_update: bool
    can_delete: bool
    can_manage_members: bool
    can_create_task: bool


class ProjectOut(BaseModel):
    id: int
    name: str
    description: str | None
    owner: UserBrief
    member_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime
    permissions: ProjectPermissions


class MemberOut(BaseModel):
    user: UserBrief
    joined_at: datetime
    is_owner: bool


class TaskSummary(BaseModel):
    todo: int = 0
    in_progress: int = 0
    completed: int = 0
    total: int = 0


class ProjectDetail(ProjectOut):
    members: list[MemberOut]
    task_summary: TaskSummary


class MemberAdd(BaseModel):
    user_id: int | None = Field(default=None, gt=0)
    email: EmailStr | None = None

    @model_validator(mode="after")
    def _exactly_one(self) -> "MemberAdd":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of 'user_id' or 'email'")
        return self