// frontend\src\pages\dashboard\projectdetails.jsx
import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Avatar, BackLink, DeleteDialog, ErrorState, Icon, PageHeader, PageLoader } from "../../components/common";
import { ProjectFormModal } from "../../components/project";
import { EntityActions, MembersPanel, SummaryBar, Tabs, TaskBrowser } from "../../components/projectdetails";
import { useAction, useFetch, useToast } from "../../hooks";
import { projectsApi } from "../../services/api";
import { formatDateTime, pluralize, refreshProjects } from "../../utils";

const CHIP = "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-meta text-muted sm:gap-2 sm:px-3";
const CHIP_VALUE = "font-medium text-ink-2";

// Avatar only takes a numeric size, so render both sizes and let CSS pick one
const ProjectAvatar = ({ name }) => (
    <>
        <span className="block sm:hidden">
            <Avatar name={name} size={44} square />
        </span>
        <span className="hidden sm:block">
            <Avatar name={name} size={56} square />
        </span>
    </>
);

export default function ProjectDetails() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [params, setParams] = useSearchParams();
    const { data, error, reload } = useFetch(["project", projectId], (signal) => projectsApi.get(projectId, signal));
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [busy, run] = useAction();

    const tab = params.get("tab") === "members" ? "members" : "tasks";
    const setTab = (id) => setParams(id === "tasks" ? {} : { tab: id }, { replace: true });
    const project = data && String(data.id) === String(projectId) ? data : null;

    if (!project && error) return <ErrorState error={error} onRetry={reload} backTo="/projects" />;
    if (!project) return <PageLoader label="Loading project…" />;

    const perms = project.permissions || {};
    const members = Array.isArray(project.members) ? project.members : [];
    const ownerName = project.owner?.name;
    const tabs = [
        { id: "tasks", label: "Tasks" },
        { id: "members", label: `Members (${members.length})` },
    ];

    const remove = async () => {
        const [ok] = await run(() => projectsApi.remove(project.id));
        if (!ok) {
            setConfirmDelete(false);
            return;
        }
        toast.success(`Project "${project.name}" deleted.`);
        navigate("/projects", { replace: true });
        refreshProjects("project", "project-tasks");
    };

    return (
        <>
            <BackLink to="/projects">All projects</BackLink>
            <PageHeader
                leading={<ProjectAvatar name={project.name} />}
                title={project.name}
                description={project.description || "No description provided."}
                extra={
                    <ul role="list" className="flex flex-wrap items-center gap-2">
                        <li className={CHIP}>
                            {ownerName && <Avatar name={ownerName} size={20} />}
                            <span className="min-w-0 truncate">
                                Admin <span className={CHIP_VALUE}>{ownerName ?? "—"}</span>
                            </span>
                        </li>
                        <li className={CHIP}>
                            <Icon name="calendar" size={14} className="shrink-0" />
                            <span className="min-w-0 truncate">
                                Created <span className={CHIP_VALUE}>{formatDateTime(project.created_at)}</span>
                            </span>
                        </li>
                        <li className={CHIP}>
                            <span className={CHIP_VALUE}>{pluralize(members.length, "member")}</span>
                        </li>
                    </ul>
                }
                actions={<EntityActions perms={perms} onEdit={() => setEditing(true)} onDelete={() => setConfirmDelete(true)} />}
            />
            <SummaryBar summary={project.task_summary} />
            <Tabs value={tab} onChange={setTab} items={tabs} />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === "tasks" ? (
                    <TaskBrowser projectId={project.id} members={members} canCreate={Boolean(perms.can_create_task)} />
                ) : (
                    <MembersPanel project={project} members={members} />
                )}
            </div>
            {editing && <ProjectFormModal project={project} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            {confirmDelete && (
                <DeleteDialog kind="project" name={project.name} busy={busy} onConfirm={remove} onCancel={() => setConfirmDelete(false)} />
            )}
        </>
    );
}