// src/pages/dashboard/project.jsx
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DeleteDialog, EmptyState, ErrorState, Icon, PageHeader, Pagination, SearchBox } from "../../components/common";
import { ProjectFormModal, ProjectGrid, ProjectGridSkeleton } from "../../components/project";
import { useAction, useClampPage, useDebounce, useFetch, usePage, useToast } from "../../hooks";
import { projectsApi } from "../../services/api";
import { LIMITS, PROJECT_PAGE_SIZE, btn, cleanText, refreshProjects } from "../../utils";
export default function Projects() {
    const toast = useToast();
    const [params, setParams] = useSearchParams();
    const [searchInput, setSearchInput] = useState("");
    const [form, setForm] = useState(null);
    const [target, setTarget] = useState(null);
    const [busy, run] = useAction();
    const search = useDebounce(cleanText(searchInput).slice(0, LIMITS.search));
    const [page, setPage] = usePage(search);
    const { data, error, loading, reload } = useFetch(["projects", search, page], (signal) =>
        projectsApi.list({ search, page, limit: PROJECT_PAGE_SIZE }, signal)
    );
    useClampPage(data, page, setPage);
    useEffect(() => {
        if (params.get("new") !== "1") return;
        setForm({});
        setParams({}, { replace: true });
    }, [params, setParams]);
    const items = Array.isArray(data?.items) ? data.items : [];
    const filtered = Boolean(search);
    const remove = async () => {
        const [ok] = await run(() => projectsApi.remove(target.id));
        if (ok) {
            toast.success(`Project "${target.name}" deleted.`);
            refreshProjects("project", "project-tasks");
        }
        setTarget(null);
    };
    let content;
    if (error && !data) {
        content = <ErrorState error={error} onRetry={reload} />;
    } else if (loading && !data) {
        content = <ProjectGridSkeleton />;
    } else if (items.length === 0) {
        content = (
            <EmptyState
                icon={filtered ? "search" : "folder"}
                title={filtered ? "No projects match your search" : "No projects yet"}
                description={filtered ? "Try a different search term." : "Create your first project to get started."}
                action={
                    filtered ? (
                        <button
                            type="button"
                            className={btn(undefined, undefined, "w-full justify-center rounded-full px-5 sm:w-auto")}
                            onClick={() => setSearchInput("")}
                        >
                            Clear search
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={btn("primary", undefined, "w-full justify-center rounded-full px-5 sm:w-auto")}
                            onClick={() => setForm({})}
                        >
                            Create project
                        </button>
                    )
                }
            />
        );
    } else {
        content = (
            <ProjectGrid
                items={items}
                loading={loading}
                onEdit={(project) => setForm({ project })}
                onDelete={setTarget}
            />
        );
    }
    return (
        <div className="w-full min-w-0">
            <PageHeader
                title="Projects"
                description="Create, search and manage the projects you own or belong to."
            />
            <div className="mb-4 flex w-full items-center gap-2 sm:mb-5 sm:gap-3">
                <SearchBox
                    shortcut
                    className="min-w-0 flex-1 sm:max-w-md"
                    placeholder="Search projects…"
                    aria-label="Search projects"
                    maxLength={LIMITS.search}
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                />
                <button
                    type="button"
                    aria-label="New project"
                    className={btn(
                        "primary",
                        undefined,
                        "h-11 w-11 shrink-0 items-center justify-center whitespace-nowrap !p-0 sm:ml-auto sm:h-auto sm:w-auto sm:!px-4 sm:!py-2"
                    )}
                    onClick={() => setForm({})}
                >
                    <Icon name="plus" size={18} />
                    <span className="hidden sm:ml-1.5 sm:inline">New project</span>
                </button>
            </div>
            {content}
            {data && (
                <div className="mt-4 max-w-full overflow-x-auto sm:mt-6">
                    <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
                </div>
            )}
            {form && <ProjectFormModal project={form.project} onClose={() => setForm(null)} onSaved={() => setForm(null)} />}
            {target && <DeleteDialog kind="project" name={target.name} busy={busy} onConfirm={remove} onCancel={() => setTarget(null)} />}
        </div>
    );
}