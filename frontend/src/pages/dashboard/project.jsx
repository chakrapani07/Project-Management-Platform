// frontend\src\pages\dashboard\project.jsx
import { useState } from "react";
import { useForm, useToast } from "../../hooks";
import { tasksApi } from "../../services/api";
import { LIMITS, PRIORITIES, STATUSES, cleanText, maxLength, noop, queryCache } from "../../utils";
import { FormButtons, FormError, Modal, Select, TextField, Textarea } from "../../components/common";

const chipBase =
    "inline-flex h-8 select-none items-center rounded-full border border-line-strong bg-surface-2 px-3.5 text-meta font-medium text-muted transition duration-150 ease-premium active:scale-95 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent [input:not(:checked)+&]:hover:bg-hover [input:not(:checked)+&]:hover:text-ink";

const tones = {
    accent: "peer-checked:border-transparent peer-checked:bg-accent peer-checked:text-white",
    danger: "peer-checked:border-danger peer-checked:bg-danger/15 peer-checked:text-danger",
    warning: "peer-checked:border-warning peer-checked:bg-warning/15 peer-checked:text-warning",
    success: "peer-checked:border-success peer-checked:bg-success/15 peer-checked:text-success",
};

const priorityTone = (name) => {
    const key = String(name).toLowerCase();
    if (/high|urgent|critical/.test(key)) return tones.danger;
    if (/med/.test(key)) return tones.warning;
    if (/low/.test(key)) return tones.success;
    return tones.accent;
};

function ChipGroup({ legend, name, options, value, onChange, tone, error }) {
    return (
        <fieldset className="min-w-0">
            <legend className="mb-1.5 text-meta font-medium text-ink-2">{legend}</legend>
            <div className="flex flex-wrap gap-1.5">
                {options.map((option) => (
                    <label key={option} className="cursor-pointer">
                        <input
                            type="radio"
                            name={name}
                            value={option}
                            checked={value === option}
                            onChange={onChange}
                            className="peer sr-only"
                        />
                        <span className={`${chipBase} ${tone(option)}`}>{option}</span>
                    </label>
                ))}
            </div>
            {error && <p className="mt-1 text-meta text-danger">{error}</p>}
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
            <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
                <FormError error={formError} />

                <div className="flex flex-col gap-3 [&>*]:mb-0!">
                    <TextField
                        id="t-title"
                        label="Title"
                        autoFocus
                        autoComplete="off"
                        maxLength={LIMITS.taskTitle}
                        value={values.title}
                        onChange={set("title")}
                        placeholder="e.g. Design the landing page"
                        error={errors.title}
                    />
                    <TextField
                        as={Textarea}
                        id="t-desc"
                        label="Description (optional)"
                        rows={3}
                        maxLength={LIMITS.taskDescription}
                        value={values.description}
                        onChange={set("description")}
                        error={errors.description}
                    />
                </div>

                <div className="flex flex-col gap-3 rounded-control border border-line bg-surface-2 p-3 sm:p-3.5">
                    <ChipGroup
                        legend="Status"
                        name="t-status"
                        options={STATUSES}
                        value={values.status}
                        onChange={set("status")}
                        tone={() => tones.accent}
                        error={errors.status}
                    />
                    <ChipGroup
                        legend="Priority"
                        name="t-priority"
                        options={PRIORITIES}
                        value={values.priority}
                        onChange={set("priority")}
                        tone={priorityTone}
                        error={errors.priority}
                    />
                </div>

                <div className="grid gap-3 min-[420px]:grid-cols-2 [&>*]:mb-0!">
                    <TextField
                        id="t-due"
                        type="date"
                        label="Due date"
                        value={values.due_date}
                        onChange={set("due_date")}
                        error={errors.due_date}
                    />
                    <TextField
                        as={Select}
                        id="t-assignee"
                        label="Assignee"
                        value={values.assignee_id}
                        onChange={set("assignee_id")}
                        error={errors.assignee_id}
                    >
                        <option value="">Unassigned</option>
                        {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
                    </TextField>
                </div>

                <div className="pt-0.5 [&>*]:mt-0!">
                    <FormButtons busy={saving} onCancel={onClose} label="Create task" />
                </div>
            </form>
        </Modal>
    );
}