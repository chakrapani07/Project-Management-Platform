// frontend\src\components\project\ProjectCard.jsx
import { Link } from "react-router-dom";
import { NOTE, cx, iconBtn, pluralize } from "../../utils";
import { Avatar, Card, Icon } from "../common";
const STAT_CHIP = "inline-flex items-center gap-1.5 rounded-full bg-hover px-2.5 py-1 text-xs font-medium text-muted tabular-nums";
export default function ProjectCard({ project, onEdit, onDelete }) {
    const members = Number(project.member_count) || 0;
    const tasks = Number(project.task_count) || 0;
    const actions = [
        ["can_update", "Edit", "edit", onEdit],
        ["can_delete", "Delete", "trash", onDelete],
    ];
    const canAct = actions.some(([perm]) => project.permissions?.[perm]);
    return (
        <Card
            as="article"
            compact
            className="group relative flex flex-col gap-3 transition duration-200 ease-premium hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
            <div className="flex items-start gap-3">
                <Avatar name={project.name} size={48} square />
                <div className="min-w-0 flex-1">
                    <h3 className="min-w-0">
                        <Link
                            to={`/projects/${encodeURIComponent(project.id)}`}
                            className="heading line-clamp-2 block break-words transition-colors duration-150 after:absolute after:inset-0 after:rounded-panel after:content-[''] group-hover:text-accent-ink focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent motion-reduce:transition-none"
                        >
                            {project.name}
                        </Link>
                    </h3>
                    {project.owner?.name && <p className={cx(NOTE, "mt-0.5 truncate")}>Owned by {project.owner.name}</p>}
                </div>
                {canAct && (
                    <div className="relative z-10 -mr-1.5 -mt-1 flex gap-0.5">
                        {actions.map(
                            ([perm, label, icon, act]) =>
                                project.permissions?.[perm] && (
                                    <button
                                        key={perm}
                                        type="button"
                                        className={iconBtn("sm", perm === "can_delete")}
                                        onClick={() => act(project)}
                                        aria-label={`${label} ${project.name}`}
                                        title={label}
                                    >
                                        <Icon name={icon} size={16} />
                                    </button>
                                )
                        )}
                    </div>
                )}
            </div>
            <p className={cx("line-clamp-2 min-h-10 flex-1 break-words text-sm", project.description ? "text-muted" : "text-muted/60")}>
                {project.description || "No description"}
            </p>
            <div className="flex items-center gap-2 border-t border-line pt-3.5">
                <span className={STAT_CHIP}><Icon name="users" size={14} />{pluralize(members, "member")}</span>
                <span className={STAT_CHIP}><Icon name="tasks" size={14} />{pluralize(tasks, "task")}</span>
                <Icon
                    name="chevronRight"
                    size={18}
                    className="ml-auto text-muted transition duration-200 group-hover:translate-x-0.5 group-hover:text-accent-ink motion-reduce:transition-none"
                />
            </div>
        </Card>
    );
}