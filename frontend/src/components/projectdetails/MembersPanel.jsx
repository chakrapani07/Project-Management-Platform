// frontend\src\components\projectdetails\MembersPanel.jsx
import { useState } from "react";
import { useAction, useToast } from "../../hooks";
import { projectsApi } from "../../services/api";
import { NOTE, btn, cleanText, cx, dangerBtn, formatDateTime, pluralize, refreshProjects, validateEmail } from "../../utils";
import { Avatar, Badge, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input } from "../common";

const DIVIDER = "mb-4 border-b border-line pb-4";

export default function MembersPanel({ project, members }) {
    const toast = useToast();
    const canManage = project.permissions?.can_manage_members;
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState(null);
    const [busy, run] = useAction();

    // Owner first; sort is stable so everyone else keeps their order.
    const sorted = [...members].sort((a, b) => Number(Boolean(b.is_owner)) - Number(Boolean(a.is_owner)));

    const add = async (e) => {
        e.preventDefault();
        if (adding) return;
        const value = cleanText(email).toLowerCase();
        const problem = validateEmail(value);
        setEmailError(problem);
        if (problem) return;
        setAdding(true);
        try {
            const member = await projectsApi.addMember(project.id, { email: value });
            refreshProjects("project");
            toast.success(`${member?.user?.name || value} added.`);
            setEmail("");
        } catch (err) {
            setEmailError(err.fieldErrors?.email || err.message);
            if (err.reasons?.length) toast.error(err.reasons.join(" "));
        } finally {
            setAdding(false);
        }
    };

    const confirmRemove = async () => {
        const [ok, result] = await run(() => projectsApi.removeMember(project.id, removing.user.id));
        if (ok) {
            const n = Number(result?.unassigned_tasks) || 0;
            refreshProjects("project", "project-tasks");
            toast.success(`${removing.user.name} removed.${n ? ` ${pluralize(n, "open task")} unassigned.` : ""}`);
        }
        setRemoving(null);
    };

    return (
        <Card>
            <CardHeader title={`Members (${members.length})`} />

            {canManage ? (
                <form className={DIVIDER} onSubmit={add} noValidate>
                    <Field id="member-email" label="Add member by email" error={emailError}>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                                id="member-email"
                                type="email"
                                inputMode="email"
                                enterKeyHint="send"
                                placeholder="teammate@example.com"
                                value={email}
                                maxLength={254}
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setEmailError("");
                                }}
                                aria-invalid={Boolean(emailError)}
                                aria-describedby={emailError ? "member-email-error" : undefined}
                                className="sm:flex-1"
                            />
                            <button type="submit" className={cx(btn("primary"), "w-full shrink-0 sm:w-auto")} disabled={adding}>
                                {adding ? "Adding…" : "Add member"}
                            </button>
                        </div>
                    </Field>
                </form>
            ) : (
                <p className={cx(NOTE, DIVIDER)}>You don't have permission to manage members.</p>
            )}

            {sorted.length === 0 ? (
                <EmptyState bare title="No members yet" icon="users" />
            ) : (
                <ul className="divide-y divide-line" aria-label="Project members">
                    {sorted.map((m) => (
                        <li key={m.user.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                            <Avatar name={m.user.name} size={40} />
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <strong className="truncate font-semibold text-ink">{m.user.name}</strong>
                                    {m.is_owner && <Badge tone="blue" className="shrink-0">Owner</Badge>}
                                </div>
                                <p className={cx(NOTE, "flex flex-wrap gap-x-3")}>
                                    <span className="max-w-full truncate">{m.user.email}</span>
                                    <span>Joined {formatDateTime(m.joined_at)}</span>
                                </p>
                            </div>
                            {canManage && !m.is_owner && (
                                <button
                                    type="button"
                                    className={cx(dangerBtn("sm"), "shrink-0")}
                                    aria-label={`Remove ${m.user.name}`}
                                    onClick={() => setRemoving(m)}
                                >
                                    Remove
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {removing && (
                <ConfirmDialog
                    title="Remove member?"
                    message={`${removing.user.name} will lose access to this project. Their open tasks will be unassigned.`}
                    confirmLabel="Remove"
                    danger
                    busy={busy}
                    onConfirm={confirmRemove}
                    onCancel={() => setRemoving(null)}
                />
            )}
        </Card>
    );
}