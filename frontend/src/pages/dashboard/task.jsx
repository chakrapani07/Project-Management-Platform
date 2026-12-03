// src/pages/dashboard/task.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    Avatar,
    BackLink,
    Badge,
    Card,
    CardHeader,
    DeleteDialog,
    EmptyState,
    ErrorState,
    FormButtons,
    FormError,
    Icon,
    Modal,
    PageHeader,
    PageLoader,
    Pagination,
    PriorityBadge,
    SearchBox,
    Select,
    Spinner,
    StatusBadge,
    TextField,
    Textarea,
} from "../../components/common";
import { EntityActions, TaskSkeleton } from "../../components/projectdetails";
import { useAction, useClampPage, useDebounce, useFetch, useForm, usePage, useToast } from "../../hooks";
import { projectsApi, tasksApi } from "../../services/api";
import {
    LIMITS,
    NOTE,
    PAGE_SIZE,
    PIN,
    PRIORITIES,
    SORT_OPTIONS,
    STATUSES,
    STATUS_TONE,
    TONES,
    btn,
    cleanText,
    cx,
    formatDateTime,
    formatDueDate,
    iconBtn,
    isDone,
    isOverdue,
    maxLength,
    noop,
    refreshTasks,
    statusLabel,
} from "../../utils";
const NO_MEMBERS = [];
const DEFAULT_FILTERS = { search: "", status: "", priority: "", mine: false, sort: SORT_OPTIONS[0][0] };
const FILTER_SELECTS = [
    { key: "status", label: "Filter by status", all: "All statuses", options: STATUSES },
    { key: "priority", label: "Filter by priority", all: "All priorities", options: PRIORITIES },
];
const PILL_SELECT = "min-w-0 [&_select]:rounded-full [&_select]:pl-4";
const LINK = "font-medium text-accent-ink hover:underline";
const options = (list, label = (v) => v) => list.map((v) => <option key={v} value={v}>{label(v)}</option>);
function StatusSelect({ task }) {
    const toast = useToast();
    const [saving, run] = useAction();
    const [pending, setPending] = useState(null);
    useEffect(() => {
        setPending(null);
    }, [task.status]);
    if (!task.permissions?.can_update) return <StatusBadge status={task.status} />;
    const shown = pending ?? task.status;
    const change = async (e) => {
        const status = e.target.value;
        if (status === shown) return;
        setPending(status);
        const [ok, updated] = await run(() => tasksApi.update(task.id, { status }), "Could not change the status.");
        if (!ok) {
            setPending(null);
            return;
        }
        refreshTasks("task");
        toast.success(`Status changed to "${statusLabel(updated?.status ?? status)}".`);
    };
    return (
        <span className={cx("relative inline-flex w-full rounded-full", TONES[STATUS_TONE[shown] || "gray"])}>
            <select
                className="h-10 w-full min-w-36 cursor-pointer appearance-none rounded-full border-0 bg-transparent pl-3.5 pr-8 text-meta font-semibold text-inherit transition hover:brightness-95 disabled:opacity-60 sm:h-9 *:bg-surface *:text-ink"
                value={shown}
                onChange={change}
                disabled={saving}
                aria-label={`Status of ${task.title}`}
                aria-busy={saving}
            >
                {options(STATUSES, statusLabel)}
            </select>
            <Icon name="chevronDown" size={13} className={cx(PIN, "right-3")} />
        </span>
    );
}
function TaskEditModal({ task, onClose, onSaved }) {
    const toast = useToast();
    const { data, error, loading } = useFetch(["project", task.project_id], (signal) =>
        projectsApi.get(task.project_id, signal)
    );
    const { values, errors, setErrors, set } = useForm({
        title: task.title ?? "",
        description: task.description ?? "",
        priority: PRIORITIES.includes(task.priority) ? task.priority : PRIORITIES[1],
        due_date: task.due_date ? String(task.due_date).slice(0, 10) : "",
        assignee_id: task.assignee ? String(task.assignee.id) : "",
    });
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);
    const members = Array.isArray(data?.members) ? data.members : NO_MEMBERS;
    const assignees = useMemo(() => {
        const list = members.map((m) => m.user);
        if (task.assignee && !list.some((u) => String(u.id) === String(task.assignee.id))) list.push(task.assignee);
        return list;
    }, [members, task.assignee]);
    const submit = async (ev) => {
        ev.preventDefault();
        if (saving) return;
        const title = cleanText(values.title);
        const description = cleanText(values.description);
        const found = {
            title: title ? maxLength("Title", title, LIMITS.taskTitle) : "Title is required.",
            description: maxLength("Description", description, LIMITS.taskDescription),
            due_date: values.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(values.due_date) ? "Enter a valid date." : "",
        };
        setErrors(found);
        if (Object.values(found).some(Boolean)) return;
        setSaving(true);
        setFormError(null);
        const payload = {
            title,
            description: description || null,
            priority: PRIORITIES.includes(values.priority) ? values.priority : PRIORITIES[1],
            due_date: values.due_date || null,
            assignee_id: values.assignee_id || null,
        };
        try {
            await tasksApi.update(task.id, payload);
            refreshTasks("task");
            toast.success("Task updated.");
            onSaved();
        } catch (err) {
            setFormError(err);
            setErrors(err.fieldErrors || {});
            setSaving(false);
        }
    };
    return (
        <Modal title="Edit task" onClose={saving ? noop : onClose}>
            {loading && !data ? (
                <div className="flex justify-center py-10">
                    <Spinner />
                </div>
            ) : (
                <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 sm:gap-4 [&>*]:mb-0!">
                    <FormError error={formError} />
                    {error && !data && <FormError error="Could not load project members. Assignee choices are limited." />}
                    <TextField
                        id="t-title"
                        label="Title"
                        autoFocus
                        autoComplete="off"
                        enterKeyHint="next"
                        maxLength={LIMITS.taskTitle}
                        value={values.title}
                        onChange={set("title")}
                        placeholder="What needs to be done?"
                        error={errors.title}
                    />
                    <TextField
                        as={Textarea}
                        id="t-desc"
                        label="Description"
                        optional
                        showCount
                        rows={4}
                        maxLength={LIMITS.taskDescription}
                        value={values.description}
                        onChange={set("description")}
                        placeholder="Add context, links or acceptance criteria"
                        hint="Required before a task can be marked Done."
                        error={errors.description}
                    />
                    <div className="grid gap-3.5 min-[420px]:grid-cols-2 sm:gap-4 [&>*]:mb-0!">
                        <TextField
                            as={Select}
                            id="t-assignee"
                            label="Assignee"
                            optional
                            value={values.assignee_id}
                            onChange={set("assignee_id")}
                            error={errors.assignee_id}
                        >
                            <option value="">Unassigned</option>
                            {assignees.map((u) => (
                                <option key={u.id} value={String(u.id)}>
                                    {u.name}
                                </option>
                            ))}
                        </TextField>
                        <TextField
                            as={Select}
                            id="t-priority"
                            label="Priority"
                            value={values.priority}
                            onChange={set("priority")}
                            error={errors.priority}
                        >
                            {options(PRIORITIES)}
                        </TextField>
                    </div>
                    <TextField
                        id="t-due"
                        type="date"
                        label="Due date"
                        optional
                        value={values.due_date}
                        onChange={set("due_date")}
                        error={errors.due_date}
                    />
                    <FormButtons className="mt-1! sm:mt-2!" busy={saving} onCancel={onClose} label="Save changes" />
                </form>
            )}
        </Modal>
    );
}
function TaskList() {
    const toast = useToast();
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [deleting, setDeleting] = useState(null);
    const [busy, run] = useAction();
    const search = useDebounce(cleanText(filters.search).slice(0, LIMITS.search));
    const { status, priority, mine, sort } = filters;
    const [page, setPage] = usePage(JSON.stringify([search, status, priority, mine, sort]));
    const { data, error, loading, reload } = useFetch(["tasks", search, status, priority, mine, sort, page], (signal) =>
        tasksApi.list({ search, status, priority, assigned_to_me: mine, sort, page, limit: PAGE_SIZE }, signal)
    );
    useClampPage(data, page, setPage);
    const items = Array.isArray(data?.items) ? data.items : [];
    const hasFilters = Boolean(search || status || priority || mine);
    const setFilter = (key) => (e) =>
        setFilters((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
    const clearFilters = () => setFilters((f) => ({ ...DEFAULT_FILTERS, sort: f.sort }));
    const confirmDelete = async () => {
        const [ok] = await run(() => tasksApi.remove(deleting.id), "Could not delete the task.");
        if (ok) {
            toast.success("Task deleted.");
            refreshTasks();
        }
        setDeleting(null);
    };
    return (
        <section>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <SearchBox
                    shortcut
                    className="basis-full sm:flex-1 sm:basis-64 sm:max-w-md"
                    placeholder="Search tasks by title or description…"
                    aria-label="Search tasks"
                    maxLength={LIMITS.search}
                    value={filters.search}
                    onChange={setFilter("search")}
                />
                <div className="grid w-full grid-cols-2 gap-2 sm:contents">
                    {FILTER_SELECTS.map(({ key, label, all, options: list }) => (
                        <Select
                            key={key}
                            wrapperClassName={cx(PILL_SELECT, "sm:w-40")}
                            aria-label={label}
                            value={filters[key]}
                            onChange={setFilter(key)}
                        >
                            <option value="">{all}</option>
                            {options(list, key === "status" ? statusLabel : undefined)}
                        </Select>
                    ))}
                    <Select
                        wrapperClassName={cx(PILL_SELECT, "col-span-2 sm:col-span-1 sm:w-52")}
                        aria-label="Sort tasks"
                        value={filters.sort}
                        onChange={setFilter("sort")}
                    >
                        {SORT_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </Select>
                </div>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 whitespace-nowrap px-1 text-sm text-ink-2">
                    <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-accent"
                        checked={filters.mine}
                        onChange={setFilter("mine")}
                    />
                    Assigned to me
                </label>
                {hasFilters && (
                    <button type="button" className={btn("ghost", "sm", "rounded-full")} onClick={clearFilters}>
                        Clear
                    </button>
                )}
            </div>
            {error && !data ? (
                <ErrorState error={error} onRetry={reload} />
            ) : loading && !data ? (
                <TaskSkeleton />
            ) : items.length === 0 ? (
                <EmptyState
                    icon={hasFilters ? "search" : "tasks"}
                    title={hasFilters ? "No tasks match your filters" : "No tasks yet"}
                    description={
                        hasFilters
                            ? "Try adjusting or clearing the filters."
                            : "Tasks you can access will appear here. Create them from inside a project."
                    }
                    action={
                        hasFilters ? (
                            <button type="button" className={btn(undefined, undefined, "rounded-full px-5")} onClick={clearFilters}>
                                Clear filters
                            </button>
                        ) : (
                            <Link to="/projects" className={btn("primary", undefined, "rounded-full px-5")}>
                                Go to projects
                            </Link>
                        )
                    }
                />
            ) : (
                <ul
                    className="panel divide-y divide-line overflow-hidden transition-opacity aria-busy:pointer-events-none aria-busy:opacity-55"
                    aria-busy={loading}
                >
                    {items.map((t) => {
                        const overdue = isOverdue(t);
                        const done = isDone(t.status);
                        return (
                            <li
                                key={t.id}
                                className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_8rem_9.5rem_2.25rem] xl:gap-4 xl:py-3.5"
                            >
                                <div className="w-full min-w-0 xl:w-auto">
                                    <Link
                                        to={`/tasks/${encodeURIComponent(t.id)}`}
                                        className={cx(
                                            "break-words font-semibold tracking-tight transition-colors hover:text-accent-ink",
                                            done ? "text-muted line-through" : "text-ink"
                                        )}
                                    >
                                        {t.title}
                                    </Link>
                                    <div className={cx(NOTE, "mt-1 flex flex-wrap items-center gap-x-2 gap-y-1")}>
                                        {t.project_name && (
                                            <>
                                                <Link
                                                    to={`/projects/${encodeURIComponent(t.project_id)}`}
                                                    className="hover:text-accent-ink"
                                                >
                                                    {t.project_name}
                                                </Link>
                                                <span aria-hidden="true">·</span>
                                            </>
                                        )}
                                        {t.assignee?.name ? (
                                            <span className="inline-row">
                                                <Avatar name={t.assignee.name} size={18} />
                                                {t.assignee.name}
                                            </span>
                                        ) : (
                                            <span>Unassigned</span>
                                        )}
                                    </div>
                                </div>
                                {t.priority ? <PriorityBadge priority={t.priority} /> : <span />}
                                <span className={cx("inline-row whitespace-nowrap text-meta", overdue ? "font-medium text-danger" : "text-muted")}>
                                    <Icon name={overdue ? "alert" : "calendar"} size={14} />
                                    {overdue && <span className="sr-only">Overdue:</span>}
                                    {formatDueDate(t.due_date)}
                                </span>
                                <div className="ml-auto min-w-36 xl:ml-0 xl:min-w-0">
                                    <StatusSelect task={t} />
                                </div>
                                {t.permissions?.can_delete ? (
                                    <button
                                        type="button"
                                        className={iconBtn("sm", true)}
                                        onClick={() => setDeleting(t)}
                                        aria-label={`Delete ${t.title}`}
                                        title="Delete"
                                    >
                                        <Icon name="trash" size={16} />
                                    </button>
                                ) : (
                                    <span className="hidden xl:block" />
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            {data && <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />}
            {deleting && (
                <DeleteDialog kind="task" name={deleting.title} busy={busy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
            )}
        </section>
    );
}
export default function Tasks() {
    return (
        <div className="w-full min-w-0">
            <PageHeader title="Tasks" description="Tasks across all of your projects. Create new tasks from inside a project." />
            <TaskList />
        </div>
    );
}
export function TaskDetail() {
    const { taskId } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const { data, error, reload } = useFetch(["task", taskId], (signal) => tasksApi.get(taskId, signal));
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [busy, run] = useAction();
    const task = data && String(data.id) === String(taskId) ? data : null;
    if (!task && error) return <ErrorState error={error} onRetry={reload} backTo="/tasks" />;
    if (!task) return <PageLoader label="Loading task…" />;
    const perms = task.permissions || {};
    const overdue = isOverdue(task);
    const done = isDone(task.status);
    const projectHref = `/projects/${encodeURIComponent(task.project_id)}`;
    const checks = [
        { ok: Boolean(task.assignee), label: "Task has an assignee" },
        { ok: Boolean(task.description?.trim()), label: "Description is filled in" },
    ];
    const rows = [
        { label: "Project", value: <Link to={projectHref} className={LINK}>{task.project_name || "Project"}</Link> },
        {
            label: "Assignee",
            value: task.assignee?.name ? (
                <span className="inline-row justify-end">
                    <Avatar name={task.assignee.name} size={20} />
                    {task.assignee.name}
                </span>
            ) : (
                <span className="text-muted">Unassigned</span>
            ),
        },
        { label: "Created by", value: task.creator?.name ?? "—" },
        { label: "Due date", value: <span className={overdue ? "text-danger" : ""}>{formatDueDate(task.due_date)}</span> },
        { label: "Created", value: formatDateTime(task.created_at) },
        { label: "Updated", value: formatDateTime(task.updated_at) },
    ];
    const remove = async () => {
        const [ok] = await run(() => tasksApi.remove(task.id), "Could not delete the task.");
        if (!ok) {
            setConfirmDelete(false);
            return;
        }
        toast.success("Task deleted.");
        navigate(projectHref, { replace: true });
        refreshTasks();
    };
    return (
        <div className="w-full min-w-0">
            <BackLink to={projectHref}>{task.project_name || "Project"}</BackLink>
            <PageHeader
                title={task.title}
                extra={
                    <div className="flex flex-wrap items-center gap-2">
                        {task.priority && <PriorityBadge priority={task.priority} />}
                        {overdue && <Badge tone="danger">Overdue</Badge>}
                    </div>
                }
                actions={<EntityActions perms={perms} onEdit={() => setEditing(true)} onDelete={() => setConfirmDelete(true)} />}
            />
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-[2fr_1fr] lg:items-start">
                <Card>
                    <CardHeader title="Description" />
                    <p className="whitespace-pre-wrap break-words text-body text-ink-2">
                        {task.description || <span className="text-muted">No description.</span>}
                    </p>
                </Card>
                <Card as="aside" aria-label="Task details">
                    <dl className="divide-y divide-line">
                        <div className="flex items-center justify-between gap-4 pb-3">
                            <dt className="text-sm text-muted">Status</dt>
                            <dd className="min-w-36">
                                <StatusSelect task={task} />
                            </dd>
                        </div>
                        {rows.map((r) => (
                            <div key={r.label} className="flex items-center justify-between gap-4 py-3 last:pb-0">
                                <dt className="text-sm text-muted">{r.label}</dt>
                                <dd className="min-w-0 break-words text-right text-sm font-medium text-ink">{r.value}</dd>
                            </div>
                        ))}
                    </dl>
                    {!done && (
                        <div className="mt-4 border-t border-line pt-4">
                            <h3 className="mb-2 text-sm font-semibold text-ink">Needed to complete</h3>
                            <ul className="space-y-1">
                                {checks.map((c) => (
                                    <li key={c.label} className={cx("flex items-center gap-2 py-0.5 text-sm", c.ok ? "text-success" : "text-muted")}>
                                        <Icon name={c.ok ? "checkCircle" : "circle"} size={16} />
                                        {c.label}
                                    </li>
                                ))}
                            </ul>
                            <p className={cx(NOTE, "mt-3")}>The server makes the final decision when you change the status.</p>
                        </div>
                    )}
                </Card>
            </div>
            {editing && <TaskEditModal task={task} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            {confirmDelete && (
                <DeleteDialog kind="task" name={task.title} busy={busy} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
            )}
        </div>
    );
}