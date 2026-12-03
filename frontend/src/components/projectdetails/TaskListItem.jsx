// frontend\src\components\projectdetails\TaskListItem.jsx
import { Link } from "react-router-dom";
import { NOTE, cx, formatDueDate, isDone, isOverdue } from "../../utils";
import { Icon, PriorityBadge, StatusBadge } from "../common";
export default function TaskListItem({ task }) {
    const done = isDone(task.status);
    const overdue = isOverdue(task);
    return (
        <li>
            <Link
                to={`/tasks/${encodeURIComponent(task.id)}`}
                className="group flex items-start gap-3 px-5 py-4 transition-colors duration-150 hover:bg-hover focus-visible:-outline-offset-2 sm:items-center"
            >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span
                        className={cx(
                            "truncate text-sm font-semibold transition-colors group-hover:text-accent-ink",
                            done ? "text-muted line-through" : "text-ink"
                        )}
                    >
                        {task.title}
                    </span>
                    <span className={cx(NOTE, "flex flex-wrap items-center gap-x-3 gap-y-0.5")}>
                        {task.due_date && (
                            <span className={cx("inline-row", overdue && "font-semibold text-danger")}>
                                <Icon name="calendar" size={12} />
                                {formatDueDate(task.due_date)}
                            </span>
                        )}
                        {task.assignee?.name && (
                            <span className="inline-row">
                                <Icon name="users" size={12} />
                                {task.assignee.name}
                            </span>
                        )}
                    </span>
                </span>
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    {task.priority && <PriorityBadge priority={task.priority} />}
                    {task.status && <StatusBadge status={task.status} />}
                </span>
            </Link>
        </li>
    );
}