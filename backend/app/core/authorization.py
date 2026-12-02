# backend\app\core\authorization.py
import json
import logging
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any, Callable

from sqlalchemy import Select, select

from app.core.config import get_settings
from app.core.exceptions import BusinessRuleViolation, PermissionDenied
from app.models import Project, ProjectMember, Task, User

logger = logging.getLogger(__name__)


class PolicyConfigurationError(RuntimeError):
    pass


@dataclass
class PolicyContext:
    user: User
    resource: Project | Task
    changes: dict[str, Any] = field(default_factory=dict)
    notes: list[str] = field(default_factory=list)

    @property
    def project(self) -> Project:
        return self.resource if isinstance(self.resource, Project) else self.resource.project

    @property
    def task(self) -> Task:
        if not isinstance(self.resource, Task):
            raise PolicyConfigurationError("This predicate requires a task resource")
        return self.resource

    def effective(self, name: str) -> Any:
        if name in self.changes:
            return self.changes[name]
        return getattr(self.task, name)


Predicate = Callable[..., bool]


def _is_blank(value: Any) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())


def is_project_member(ctx: PolicyContext, **_: Any) -> bool:
    return any(m.user_id == ctx.user.id for m in ctx.project.members)


def is_project_owner(ctx: PolicyContext, **_: Any) -> bool:
    return ctx.project.owner_id == ctx.user.id


def is_task_creator(ctx: PolicyContext, **_: Any) -> bool:
    return ctx.task.created_by == ctx.user.id


def is_task_assignee(ctx: PolicyContext, **_: Any) -> bool:
    return ctx.task.assignee_id is not None and ctx.task.assignee_id == ctx.user.id


def task_status_is(ctx: PolicyContext, *, status: str, **_: Any) -> bool:
    return ctx.task.status == status


def task_has_assignee(ctx: PolicyContext, **_: Any) -> bool:
    return ctx.effective("assignee_id") is not None


def task_required_fields_filled(ctx: PolicyContext, *, fields: list[str], **_: Any) -> bool:
    missing = [f for f in fields if _is_blank(ctx.effective(f))]
    if missing:
        ctx.notes.append(f"Missing required fields: {', '.join(missing)}")
    return not missing


PREDICATES: dict[str, Predicate] = {
    "is_project_member": is_project_member,
    "is_project_owner": is_project_owner,
    "is_task_creator": is_task_creator,
    "is_task_assignee": is_task_assignee,
    "task_status_is": task_status_is,
    "task_has_assignee": task_has_assignee,
    "task_required_fields_filled": task_required_fields_filled,
}

RESOURCE_TYPES: dict[str, type] = {"project": Project, "task": Task}


@dataclass(frozen=True)
class Policy:
    resource: str
    on_deny: str
    deny_message: str
    conditions: dict[str, Any]


@dataclass(frozen=True)
class Decision:
    allowed: bool
    reasons: list[str]


def _validate_node(node: Any, action: str) -> None:
    if not isinstance(node, dict):
        raise PolicyConfigurationError(f"[{action}] condition node must be an object")
    keys = {"all", "any", "predicate"} & node.keys()
    if len(keys) != 1:
        raise PolicyConfigurationError(f"[{action}] node needs exactly one of all/any/predicate")
    if "predicate" in node:
        if node["predicate"] not in PREDICATES:
            raise PolicyConfigurationError(f"[{action}] unknown predicate '{node['predicate']}'")
        return
    children = node[keys.pop()]
    if not isinstance(children, list) or not children:
        raise PolicyConfigurationError(f"[{action}] all/any must be a non-empty list")
    for child in children:
        _validate_node(child, action)


class PolicyEngine:
    def __init__(self, policies: dict[str, Policy]) -> None:
        self._policies = policies

    @classmethod
    def from_file(cls, path: Path) -> "PolicyEngine":
        raw = json.loads(path.read_text(encoding="utf-8"))
        policies: dict[str, Policy] = {}
        for action, spec in raw["policies"].items():
            if spec["resource"] not in RESOURCE_TYPES:
                raise PolicyConfigurationError(f"[{action}] unknown resource '{spec['resource']}'")
            _validate_node(spec["conditions"], action)
            policies[action] = Policy(
                resource=spec["resource"],
                on_deny=spec.get("on_deny", "forbidden"),
                deny_message=spec.get("deny_message", "You are not allowed to perform this action."),
                conditions=spec["conditions"],
            )
        return cls(policies)

    def policy(self, action: str) -> Policy:
        try:
            return self._policies[action]
        except KeyError:
            raise PolicyConfigurationError(f"No policy defined for action '{action}'") from None

    def evaluate(
        self, user: User, action: str, resource: Project | Task, changes: dict[str, Any] | None = None
    ) -> Decision:
        policy = self.policy(action)
        expected = RESOURCE_TYPES[policy.resource]
        if not isinstance(resource, expected):
            raise PolicyConfigurationError(
                f"Action '{action}' expects a {expected.__name__}, got {type(resource).__name__}"
            )
        ctx = PolicyContext(user=user, resource=resource, changes=changes or {})
        failures: list[str] = []
        if self._eval(policy.conditions, ctx, failures):
            return Decision(allowed=True, reasons=[])
        return Decision(allowed=False, reasons=failures + ctx.notes)

    def _eval(self, node: dict[str, Any], ctx: PolicyContext, failures: list[str]) -> bool:
        if "all" in node:
            results = [self._eval(child, ctx, failures) for child in node["all"]]
            return all(results)
        if "any" in node:
            local: list[str] = []
            results = [self._eval(child, ctx, local) for child in node["any"]]
            if any(results):
                return True
            failures.extend([node["reason"]] if node.get("reason") else local)
            return False
        result = PREDICATES[node["predicate"]](ctx, **node.get("args", {}))
        if node.get("negate"):
            result = not result
        if not result:
            failures.append(node.get("reason") or f"Condition '{node['predicate']}' was not satisfied")
        return result


@lru_cache
def get_policy_engine() -> PolicyEngine:
    return PolicyEngine.from_file(get_settings().policy_file)


def authorize(
    user: User, action: str, resource: Project | Task, *, changes: dict[str, Any] | None = None
) -> None:
    policy_engine = get_policy_engine()
    decision = policy_engine.evaluate(user, action, resource, changes)
    if decision.allowed:
        return
    policy = policy_engine.policy(action)
    logger.warning(
        "authorization denied user_id=%s action=%s resource=%s:%s reasons=%s",
        user.id,
        action,
        policy.resource,
        getattr(resource, "id", None),
        decision.reasons,
    )
    details = [{"field": None, "message": reason} for reason in decision.reasons]
    if policy.on_deny == "unprocessable":
        raise BusinessRuleViolation(policy.deny_message, code="POLICY_VIOLATION", details=details)
    raise PermissionDenied(policy.deny_message, code="POLICY_DENIED", details=details)


def can(
    user: User, action: str, resource: Project | Task, *, changes: dict[str, Any] | None = None
) -> bool:
    return get_policy_engine().evaluate(user, action, resource, changes).allowed


def visible_project_ids(user: User) -> Select:
    return select(ProjectMember.project_id).where(ProjectMember.user_id == user.id)