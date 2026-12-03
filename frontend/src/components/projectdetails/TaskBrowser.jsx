// src/components/projectdetails/TaskBrowser.jsx
import { useState } from "react";
import { useClampPage, useDebounce, useFetch, usePage } from "../../hooks";
import { tasksApi } from "../../services/api";
import { LIMITS, PAGE_SIZE, SORT_OPTIONS, STATUSES, btn, cleanText, statusLabel } from "../../utils";
import { EmptyState, ErrorState, Icon, Pagination, SearchBox, Select } from "../common";
import TaskFormModal from "./TaskFormModal";
import TaskListItem from "./TaskListItem";
import TaskSkeleton from "./TaskSkeleton";

const pillSelect =
    "min-w-0 max-sm:h-9 [&_select]:rounded-full [&_select]:pl-4 max-sm:[&_select]:h-9 max-sm:[&_select]:text-meta";

export default function TaskBrowser({ projectId, members, canCreate }) {
    const [searchInput, setSearchInput] = useState("");
    const [status, setStatus] = useState("");
    const [sort, setSort] = useState(SORT_OPTIONS[0][0]);
    const [creating, setCreating] = useState(false);
    const search = useDebounce(cleanText(searchInput).slice(0, LIMITS.search));
    const [page, setPage] = usePage(`${search}|${status}|${sort}`);
    const { data, error, loading, reload } = useFetch(["project-tasks", projectId, search, status, sort, page], (signal) =>
        tasksApi.listForProject(projectId, { search, status, sort, page, limit: PAGE_SIZE }, signal)
    );
    useClampPage(data, page, setPage);
    const items = Array.isArray(data?.items) ? data.items : [];
    const filtered = Boolean(search || status);

    const clearFilters = () => {
        setSearchInput("");
        setStatus("");
    };

    return (
        <>
            <div className="mb-3 flex flex-col gap-1.5 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
                <div className="flex items-center gap-1.5 sm:contents">
                    <SearchBox
                        className="min-w-0 flex-1 max-sm:h-9 max-sm:text-meta max-sm:[&_input]:h-9 max-sm:[&_input]:text-meta sm:min-w-56 sm:max-w-xs"
                        placeholder="Search tasks…"
                        aria-label="Search tasks"
                        maxLength={LIMITS.search}
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    {canCreate && (
                        <button
                            type="button"
                            className={btn(
                                "primary",
                                "md",
                                "w-9 shrink-0 rounded-full px-0 max-sm:h-9 sm:order-last sm:ml-auto sm:w-auto sm:px-5"
                            )}
                            onClick={() => setCreating(true)}
                        >
                            <Icon name="plus" size={16} />
                            <span className="sr-only sm:not-sr-only">New task</span>
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:contents">
                    <Select
                        wrapperClassName={`${pillSelect} sm:w-44`}
                        aria-label="Filter by status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                    >
                        <option value="">All statuses</option>
                        {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                    </Select>
                    <Select
                        wrapperClassName={`${pillSelect} sm:w-52`}
                        aria-label="Sort tasks"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </Select>
                </div>
            </div>

            {filtered && data && items.length > 0 && (
                <div className="mb-2 flex items-center justify-between gap-3 px-1 text-xs text-muted sm:mb-3 sm:text-meta">
                    <span aria-live="polite">
                        {data.total} {data.total === 1 ? "task" : "tasks"} found
                    </span>
                    <button
                        type="button"
                        className="inline-row rounded-full px-2.5 py-0.5 font-medium text-accent-ink transition duration-150 ease-premium hover:bg-accent-soft sm:px-3 sm:py-1"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </button>
                </div>
            )}

            {error && !data ? (
                <ErrorState error={error} onRetry={reload} />
            ) : loading && !data ? (
                <TaskSkeleton />
            ) : items.length === 0 ? (
                <EmptyState
                    icon={filtered ? "search" : "tasks"}
                    title={filtered ? "No tasks match your filters" : "No tasks yet"}
                    description={filtered ? "Try a different search or status." : "Tasks added to this project will show up here."}
                    action={
                        filtered ? (
                            <button type="button" className={btn(undefined, undefined, "rounded-full px-5")} onClick={clearFilters}>
                                Clear filters
                            </button>
                        ) : (
                            canCreate && (
                                <button
                                    type="button"
                                    className={btn("primary", undefined, "rounded-full px-5")}
                                    onClick={() => setCreating(true)}
                                >
                                    Create task
                                </button>
                            )
                        )
                    }
                />
            ) : (
                <ul
                    className="panel divide-y divide-line overflow-hidden transition-opacity aria-busy:pointer-events-none aria-busy:opacity-55"
                    aria-busy={loading}
                >
                    {items.map((task) => (
                        <TaskListItem key={task.id} task={task} />
                    ))}
                </ul>
            )}
            {data && <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />}
            {creating && <TaskFormModal projectId={projectId} members={members} onClose={() => setCreating(false)} />}
        </>
    );
}