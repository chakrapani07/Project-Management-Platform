// frontend\src\pages\dashboard\dashboard.jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../../components/Avatar";
import { PriorityBadge, StatusBadge } from "../../components/Badge";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { Icon } from "../../components/Icon";
import Skeleton from "../../components/Skeleton";
import { useAuth, useDocumentTitle, useFetch } from "../../hooks";
import { dashboardApi } from "../../services/api";
import { TONES, btn, cx, pluralize } from "../../utils";
const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const ratio = (part, whole) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);
const greeting = (hour) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
const today = () => new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
const stagger = (i) => ({ animationDelay: `${i * 50}ms`, animationFillMode: "backwards" });
const isDone = (status) => /^(done|completed)$/i.test(String(status || ""));
const isActive = (status) => /^in[\s_-]?progress$/i.test(String(status || ""));
const ENTER = "animate-fade motion-reduce:animate-none";
const CARD = "panel min-w-0 p-4 sm:p-6";
const ROW_LINK =
    "group -mx-2 flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition-colors duration-150 hover:bg-hover active:bg-hover focus-visible:-outline-offset-2 sm:-mx-3 sm:gap-3.5 sm:px-3";
const ROW_TITLE = "truncate text-sm font-semibold text-ink transition-colors group-hover:text-accent-ink";
const NOTE = "truncate text-xs text-muted";
const CHEVRON = "shrink-0 text-muted transition-colors group-hover:text-ink";
const MOBILE_BTN = "w-full justify-center min-h-11 sm:w-auto sm:min-h-0";
const STAT_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4 2xl:grid-cols-5";
const STAT_SPAN = [
    "sm:col-span-2 2xl:col-span-1",
    "sm:col-span-2 2xl:col-span-1",
    "sm:col-span-2 2xl:col-span-1",
    "sm:col-span-3 2xl:col-span-1",
    "col-span-2 sm:col-span-3 2xl:col-span-1",
];
const SPLIT = "grid gap-4 sm:gap-5 xl:grid-cols-3";
const STATS = [
    { key: "total_projects", label: "Total projects", tone: "violet", icon: "folder", to: "/projects" },
    { key: "active_projects", label: "Active projects", tone: "blue", icon: "dashboard", to: "/projects" },
    { key: "total_tasks", label: "Total tasks", tone: "gray", icon: "layers", to: "/tasks" },
    { key: "completed_tasks", label: "Completed", tone: "green", icon: "checkCircle", to: "/tasks" },
    { key: "pending_tasks", label: "Pending", tone: "amber", icon: "clock", to: "/tasks" },
];
const SEGMENTS = [
    { key: "completed_tasks", label: "Completed", dot: "bg-success", stroke: "stroke-success" },
    { key: "in_progress_tasks", label: "In progress", dot: "bg-accent", stroke: "stroke-accent" },
    { key: "todo_tasks", label: "To do", dot: "bg-muted", stroke: "stroke-muted" },
];
const ACTIONS = [
    { to: "/projects?new=1", label: "New project", note: "Start a fresh workspace", icon: "plus", tone: "violet" },
    { to: "/tasks", label: "Browse tasks", note: "Everything you can access", icon: "tasks", tone: "blue" },
    { to: "/projects", label: "All projects", note: "Manage and organise", icon: "folder", tone: "green" },
];
const IconTile = ({ icon, tone, size = "size-9", className }) => (
    <span className={cx("grid shrink-0 place-items-center rounded-xl", size, TONES[tone], className)}>
        <Icon name={icon} size={18} />
    </span>
);
const CardHeader = ({ title, subtitle, to }) => (
    <div className="mb-3 flex items-start justify-between gap-3 sm:mb-4">
        <div className="min-w-0">
            <h2 className="heading">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {to && (
            <Link
                to={to}
                className="inline-row -my-1.5 -mr-2 min-h-9 shrink-0 rounded-lg px-2 text-sm font-medium text-accent-ink hover:underline active:bg-hover"
            >
                View all
                <Icon name="arrowRight" size={14} />
            </Link>
        )}
    </div>
);
function PageHeader({ title, description, actions }) {
    return (
        <header className={cx("mb-5 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between", ENTER)}>
            <div className="min-w-0">
                <p className="mb-1.5 inline-row text-[11px] font-semibold uppercase tracking-wider text-muted sm:text-xs">
                    <Icon name="calendar" size={14} />
                    {today()}
                </p>
                <h1 className="text-balance break-words text-2xl font-bold tracking-tight text-ink sm:text-3xl lg:text-4xl">{title}</h1>
                <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">{description}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">{actions}</div>
        </header>
    );
}
function StatCard({ stat, value, index }) {
    const { label, tone, icon, to } = stat;
    return (
        <Link
            to={to}
            style={stagger(index + 1)}
            className={cx(
                "panel flex min-w-0 flex-col items-start gap-3 p-4 transition-colors duration-200 hover:border-line-strong active:bg-hover focus-visible:-outline-offset-2 motion-reduce:transition-none",
                "md:flex-row md:items-center md:gap-4 sm:p-5",
                STAT_SPAN[index],
                ENTER
            )}
        >
            <IconTile icon={icon} tone={tone} size="size-10 md:size-11" />
            <span className="flex w-full min-w-0 flex-col gap-1">
                <strong className="text-2xl font-bold leading-none tracking-tight text-ink tabular-nums sm:text-3xl">{value}</strong>
                <span className="truncate text-xs font-medium text-muted sm:text-sm">{label}</span>
            </span>
        </Link>
    );
}
function Donut({ segments, sum, activeKey, center, label }) {
    const live = segments.filter((s) => s.value > 0).length;
    const gap = live > 1 ? 2 : 0;
    let offset = 0;
    return (
        <div role="img" aria-label={label} className="relative size-32 shrink-0 sm:size-36">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" className="stroke-hover" />
                {segments.map((s) => {
                    const len = sum ? (s.value / sum) * 100 : 0;
                    const start = offset;
                    offset += len;
                    if (len <= 0) return null;
                    const dash = Math.max(len - gap, 0.01);
                    return (
                        <circle
                            key={s.key}
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            strokeWidth="8"
                            pathLength="100"
                            strokeDasharray={`${dash} ${100 - dash}`}
                            strokeDashoffset={-start}
                            className={cx(
                                s.stroke,
                                "transition-opacity duration-200 motion-reduce:transition-none",
                                activeKey && activeKey !== s.key && "opacity-25"
                            )}
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center" aria-hidden="true">
                <span className="text-2xl font-bold leading-none tracking-tight text-ink tabular-nums">
                    {center.pct}
                    <small className="text-sm font-semibold text-muted">%</small>
                </span>
                <span className="mt-1 max-w-[4.5rem] truncate text-[10px] font-medium uppercase tracking-wide text-muted">{center.label}</span>
            </div>
        </div>
    );
}
function Overview({ data }) {
    const [activeKey, setActiveKey] = useState(null);
    const segments = SEGMENTS.map((s) => ({ ...s, value: num(data[s.key]) }));
    const sum = segments.reduce((n, s) => n + s.value, 0);
    const total = num(data.total_tasks) || sum;
    const pct = ratio(segments[0].value, total);
    const overdue = num(data.overdue_tasks);
    const hovered = segments.find((s) => s.key === activeKey);
    const center = hovered ? { pct: ratio(hovered.value, total), label: hovered.label } : { pct, label: "Complete" };
    const facts = [
        { label: "Total", icon: "layers", value: total },
        { label: "Open", icon: "clock", value: num(data.pending_tasks) },
        { label: "Overdue", icon: "alert", value: overdue, danger: overdue > 0 },
    ];
    return (
        <section style={stagger(6)} className={cx(CARD, "flex flex-col xl:col-span-2", ENTER)} aria-label="Task overview">
            <CardHeader title="Task overview" subtitle="Tasks by status" to="/tasks" />
            {total === 0 ? (
                <div className="flex flex-1 items-center justify-center">
                    <EmptyState bare icon="tasks" title="No tasks yet" description="Add tasks to a project to see progress here." />
                </div>
            ) : (
                <div className="flex flex-1 flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:gap-6">
                    <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
                        <Donut segments={segments} sum={sum} activeKey={activeKey} center={center} label={`${pct}% of tasks completed`} />
                        <ul className="w-full min-w-0 space-y-1 sm:max-w-xs sm:flex-1">
                            {segments.map((s) => (
                                <li
                                    key={s.key}
                                    tabIndex={0}
                                    onMouseEnter={() => setActiveKey(s.key)}
                                    onMouseLeave={() => setActiveKey(null)}
                                    onFocus={() => setActiveKey(s.key)}
                                    onBlur={() => setActiveKey(null)}
                                    className={cx(
                                        "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150 focus-visible:-outline-offset-2 motion-reduce:transition-none",
                                        activeKey === s.key ? "bg-hover" : "hover:bg-hover"
                                    )}
                                >
                                    <span className="inline-flex min-w-0 items-center gap-2.5 text-sm font-medium text-ink-2">
                                        <i className={cx("size-2.5 shrink-0 rounded-full", s.dot)} aria-hidden="true" />
                                        <span className="truncate">{s.label}</span>
                                    </span>
                                    <span className="flex shrink-0 items-center gap-2.5 tabular-nums">
                                        <strong className="text-sm font-semibold text-ink">{s.value}</strong>
                                        <span className="w-11 rounded-md bg-surface-2 py-0.5 text-center text-xs font-medium text-muted">
                                            {ratio(s.value, total)}%
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <dl className="grid grid-cols-3 gap-2 lg:w-44 lg:shrink-0 lg:grid-cols-1">
                        {facts.map((f) => (
                            <div
                                key={f.label}
                                className={cx(
                                    "flex min-w-0 flex-col gap-1 rounded-xl border px-2.5 py-2.5 sm:px-3 lg:flex-row lg:items-center lg:justify-between lg:gap-3",
                                    f.danger ? "border-danger/25 bg-danger/10" : "border-line bg-surface-2"
                                )}
                            >
                                <dt className={cx("inline-flex min-w-0 items-center gap-1.5 text-xs font-medium", f.danger ? "text-danger" : "text-muted")}>
                                    <Icon name={f.icon} size={14} className="hidden shrink-0 min-[400px]:block" />
                                    <span className="truncate">{f.label}</span>
                                </dt>
                                <dd className={cx("text-lg font-bold leading-none tracking-tight tabular-nums", f.danger ? "text-danger" : "text-ink")}>
                                    {f.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}
        </section>
    );
}
function QuickActions() {
    return (
        <section style={stagger(7)} className={cx(CARD, ENTER)} aria-label="Quick actions">
            <CardHeader title="Quick actions" subtitle="Jump straight to what matters" />
            <ul className="divide-y divide-line">
                {ACTIONS.map((a) => (
                    <li key={a.label}>
                        <Link to={a.to} className={ROW_LINK}>
                            <IconTile icon={a.icon} tone={a.tone} size="size-10" />
                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className={ROW_TITLE}>{a.label}</span>
                                <span className={NOTE}>{a.note}</span>
                            </span>
                            <Icon name="chevronRight" size={16} className={CHEVRON} />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
function TaskBadges({ task, className }) {
    if (!task.priority && !task.status) return null;
    return (
        <span className={className}>
            {task.priority && <PriorityBadge priority={task.priority} />}
            {task.status && <StatusBadge status={task.status} />}
        </span>
    );
}
function TaskRow({ task }) {
    const done = isDone(task.status);
    const active = isActive(task.status);
    return (
        <li>
            <Link to={`/tasks/${encodeURIComponent(task.id)}`} className={cx(ROW_LINK, "items-start sm:items-center")}>
                <span
                    className={cx(
                        "grid size-9 shrink-0 place-items-center rounded-full",
                        done ? "bg-success/10 text-success" : active ? "bg-accent-soft text-accent" : "bg-hover text-muted"
                    )}
                    aria-hidden="true"
                >
                    <Icon name={done ? "checkCircle" : active ? "clock" : "circle"} size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cx(ROW_TITLE, done && "text-muted line-through")}>{task.title}</span>
                    {task.project_name && <span className={NOTE}>{task.project_name}</span>}
                    <TaskBadges task={task} className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden" />
                </span>
                <TaskBadges task={task} className="hidden shrink-0 items-center gap-1.5 sm:flex" />
            </Link>
        </li>
    );
}
function ProjectRow({ project }) {
    return (
        <li>
            <Link to={`/projects/${encodeURIComponent(project.id)}`} className={ROW_LINK}>
                <Avatar name={project.name} size={40} square />
                <span className="flex min-w-0 flex-1 flex-col">
                    <span className={ROW_TITLE}>{project.name}</span>
                    {project.task_count !== undefined && <span className={NOTE}>{pluralize(num(project.task_count), "task")}</span>}
                </span>
                <Icon name="chevronRight" size={16} className={CHEVRON} />
            </Link>
        </li>
    );
}
const RecentCard = ({ title, subtitle, to, items, empty, render, className, index }) => (
    <section style={stagger(index)} className={cx(CARD, ENTER, className)} aria-label={title}>
        <CardHeader title={title} subtitle={subtitle} to={to} />
        {items.length ? <ul className="divide-y divide-line">{items.map(render)}</ul> : <EmptyState bare {...empty} />}
    </section>
);
function DashboardSkeleton() {
    return (
        <div role="status" aria-label="Loading dashboard">
            <Skeleton className="mb-3 h-4 w-40 max-w-full" />
            <Skeleton className="mb-3 h-8 w-72 max-w-full sm:h-10 sm:w-80" />
            <Skeleton className="mb-5 h-4 w-80 max-w-full sm:mb-8 sm:w-96" />
            <Skeleton className="mb-5 h-11 w-full rounded-xl sm:hidden" />
            <div className={cx(STAT_GRID, "mb-5")}>
                {STATS.map((s, i) => <Skeleton key={s.key} className={cx("h-28 rounded-panel md:h-[88px]", STAT_SPAN[i])} />)}
            </div>
            <div className={cx(SPLIT, "mb-5")}>
                <Skeleton className="h-[26rem] rounded-panel sm:h-80 xl:col-span-2" />
                <Skeleton className="h-72 rounded-panel sm:h-80" />
            </div>
            <div className={SPLIT}>
                <Skeleton className="h-96 rounded-panel xl:col-span-2" />
                <Skeleton className="h-72 rounded-panel sm:h-96" />
            </div>
        </div>
    );
}
export default function Dashboard() {
    useDocumentTitle("Dashboard");
    const { user } = useAuth();
    const { data, error, loading, reload } = useFetch("dashboard", dashboardApi.stats);
    if (error && !data) return <ErrorState error={error} onRetry={reload} />;
    if (!data || typeof data !== "object") return <DashboardSkeleton />;
    const name = user?.name?.trim().split(/\s+/)[0];
    const projects = Array.isArray(data.recent_projects) ? data.recent_projects : [];
    const tasks = Array.isArray(data.recent_tasks) ? data.recent_tasks : [];
    const pending = num(data.pending_tasks);
    const active = num(data.active_projects);
    const overdue = num(data.overdue_tasks);
    const summary =
        num(data.total_tasks) === 0 && num(data.total_projects) === 0
            ? "Create your first project to get your workspace moving."
            : `${pluralize(pending, "task")} pending across ${pluralize(active, "active project")}.`;
    return (
        <div className="min-w-0 overflow-x-clip" aria-busy={loading}>
            <PageHeader
                title={`${greeting(new Date().getHours())}${name ? `, ${name}` : ""}`}
                description={summary}
                actions={
                    <>
                        <button type="button" className={cx(btn("secondary"), MOBILE_BTN)} onClick={reload} disabled={loading}>
                            <Icon name="refresh" size={16} className={loading ? "animate-spin" : ""} />
                            {loading ? "Refreshing…" : "Refresh"}
                        </button>
                        <Link to="/projects?new=1" className={cx(btn("primary"), MOBILE_BTN)}>
                            <Icon name="plus" size={16} /> New project
                        </Link>
                    </>
                }
            />
            {error && (
                <div role="alert" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger sm:mb-5">
                    <Icon name="alertCircle" size={16} className="shrink-0" />
                    <span className="min-w-0 flex-1">Couldn't refresh. Showing the last loaded data.</span>
                    <button type="button" onClick={reload} className="-my-2 min-h-11 rounded-lg px-2 font-semibold underline sm:min-h-9">
                        Retry
                    </button>
                </div>
            )}
            {overdue > 0 && (
                <Link
                    to="/tasks"
                    className={cx(
                        "group mb-4 flex min-h-14 items-center gap-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-3 text-sm transition-colors hover:bg-danger/15 active:bg-danger/15 sm:mb-5 sm:px-4",
                        ENTER
                    )}
                >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-danger/15 text-danger">
                        <Icon name="alert" size={16} />
                    </span>
                    <span className="min-w-0 flex-1 font-medium text-ink">
                        <strong className="font-semibold text-danger">{pluralize(overdue, "task")}</strong> overdue and waiting on you
                    </span>
                    <span className="inline-row shrink-0 font-semibold text-danger">
                        <span className="hidden sm:inline">Review</span>
                        <Icon name="arrowRight" size={16} />
                    </span>
                </Link>
            )}
            <section className={cx(STAT_GRID, "mb-4 sm:mb-5")} aria-label="Key statistics">
                {STATS.map((stat, i) => <StatCard key={stat.key} stat={stat} value={num(data[stat.key])} index={i} />)}
            </section>
            <div className={cx(SPLIT, "mb-4 sm:mb-5")}>
                <Overview data={data} />
                <QuickActions />
            </div>
            <div className={SPLIT}>
                <RecentCard
                    index={8}
                    className="xl:col-span-2"
                    title="Recent tasks"
                    subtitle="The latest activity on your tasks"
                    to="/tasks"
                    items={tasks}
                    empty={{ icon: "tasks", title: "No tasks yet", description: "Tasks you can access will show up here." }}
                    render={(t, i) => <TaskRow key={t.id ?? i} task={t} />}
                />
                <RecentCard
                    index={9}
                    title="Recent projects"
                    subtitle="Pick up where you left off"
                    to="/projects"
                    items={projects}
                    empty={{
                        icon: "folder",
                        title: "No projects yet",
                        description: "Create your first project to get started.",
                        action: <Link className={btn("primary")} to="/projects?new=1">Create a project</Link>,
                    }}
                    render={(p, i) => <ProjectRow key={p.id ?? i} project={p} />}
                />
            </div>
        </div>
    );
}