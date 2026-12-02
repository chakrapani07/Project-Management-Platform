# backend\app\services\helpers.py
import math


def escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def total_pages(total: int, limit: int) -> int:
    return math.ceil(total / limit) if total else 0