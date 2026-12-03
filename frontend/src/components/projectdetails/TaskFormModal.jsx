// frontend\src\components\projectdetails\TaskFormModal.jsx
import { useState } from "react";
import { useForm, useToast } from "../../hooks";
import { tasksApi } from "../../services/api";
import { LIMITS, PRIORITIES, STATUSES, cleanText, cx, maxLength, noop, queryCache } from "../../utils";
import { FormButtons, FormError, Modal, Select, TextField, Textarea } from "../common";

const TONES = {
    accent: { on: "peer-checked:bg-accent peer-checked:text-white", dot: "bg-accent" },
    danger: { on: "peer-checked:bg-danger/15 peer-checked:text-danger peer-checked:ring-1 peer-checked:ring-inset peer-checked:ring-danger/40", dot: "bg-danger" },
    warning: { on: "peer-checked:bg-warning/15 peer-checked:text-warning peer-checked:ring-1 peer-checked:ring-inset peer-checked:ring-warning/40", dot: "bg-warning" },
    success: { on: "peer-checked:bg-success/15 peer-checked:text-success peer-checked:ring-1 peer-checked:ring-inset peer-checked:ring-success/40", dot: "bg-success" },
};

const priorityTone = (name) => {
    const key = String(name).toLowerCase();
    if (/high|urgent|critical/.test(key)) return TONES.danger;
    if (/med/.test(key)) return TONES.warning;
    if (/low/.test(key)) return TONES.success;
    return TONES.accent;
};

const statusTone = () => TONES.accent;

function Segmented({ legend, name, options, value, onChange, tone, dots = false, error }) {
    return (
        <fieldset className="min-w-0">
            <legend className="mb-1 text-sm font-medium text-ink sm:mb-1.5">{legend}</legend>
            <div
                className="grid gap-0.5 rounded-full border border-line bg-hover p-0.5 sm:gap-1 sm:p-1"
                style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
            >
                {options.map((option) => {
                    const t = tone(option);
                    return (
                        <label key={option} className="block min-w-0 cursor-pointer">
                            <input type="radio" name={name} value={option} checked={value === option} onChange={onChange} className="peer sr-only" />
                            <span
                                className={cx(
                                    "flex h-8 select-none items-center justify-center gap-1 rounded-full px-1.5 text-xs font-medium text-muted sm:h-8 sm:gap-1.5 sm:px-2 sm:text-meta",
                                    "transition duration-150 ease-premium motion-reduce:transition-none",
                                    "hover:text-ink peer-checked:shadow-card active:scale-[.97]",
                                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                                    t.on
                                )}
                            >
                                {dots && <i className={cx("size-1.5 shrink-0 rounded-full", t.dot)} aria-hidden="true" />}
                                <span className="truncate">{option}</span>
                            </span>
                        </label>
                    );
                })}
            </div>
            {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
        </fieldset>
    );
}

export default function TaskFormModal({ projectId, members, onClose }) {
    const toast = useToast();
    const { values, errors, setErrors, set } = useForm({
        title: "",
        description: "",
        status: STATUSES[0],
        priority: PRIORITIES[1],
        due_date: "",
        assignee_id: "",
    });
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);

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
            status: STATUSES.includes(values.status) ? values.status : STATUSES[0],
            priority: PRIORITIES.includes(values.priority) ? values.priority : PRIORITIES[1],
            due_date: values.due_date || null,
            assignee_id: values.assignee_id || null,
        };
        try {
            await tasksApi.create(projectId, payload);
            queryCache.invalidate("project-tasks", "project", "projects", "dashboard");
            toast.success("Task created.");
            onClose();
        } catch (err) {
            setFormError(err);
            setErrors(err.fieldErrors || {});
            setSaving(false);
        }
    };

    return (
        <Modal title="New task" onClose={saving ? noop : onClose}>
            <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 sm:gap-4 [&>*]:mb-0!">
                <FormError error={formError} />

                <TextField
                    id="t-title"
                    label="Title"
                    autoFocus
                    autoComplete="off"
                    enterKeyHint="next"
                    maxLength={LIMITS.taskTitle}
                    value={values.title}
                    onChange={set("title")}
                    placeholder="e.g. Design the landing page"
                    error={errors.title}
                />
                <TextField
                    as={Textarea}
                    id="t-desc"
                    label="Description"
                    optional
                    showCount
                    rows={3}
                    maxLength={LIMITS.taskDescription}
                    value={values.description}
                    onChange={set("description")}
                    placeholder="Add details, links or acceptance criteria"
                    error={errors.description}
                />

                <Segmented
                    legend="Status"
                    name="t-status"
                    options={STATUSES}
                    value={values.status}
                    onChange={set("status")}
                    tone={statusTone}
                    error={errors.status}
                />
                <Segmented
                    legend="Priority"
                    name="t-priority"
                    options={PRIORITIES}
                    value={values.priority}
                    onChange={set("priority")}
                    tone={priorityTone}
                    dots
                    error={errors.priority}
                />

                <div className="grid gap-3.5 min-[420px]:grid-cols-2 sm:gap-4 [&>*]:mb-0!">
                    <TextField
                        id="t-due"
                        type="date"
                        label="Due date"
                        optional
                        value={values.due_date}
                        onChange={set("due_date")}
                        error={errors.due_date}
                    />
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
                        {members.map((m) => (
                            <option key={m.user.id} value={m.user.id}>
                                {m.user.name}
                            </option>
                        ))}
                    </TextField>
                </div>

                <FormButtons className="mt-1! sm:mt-2!" busy={saving} onCancel={onClose} label="Create task" />
            </form>
        </Modal>
    );
}