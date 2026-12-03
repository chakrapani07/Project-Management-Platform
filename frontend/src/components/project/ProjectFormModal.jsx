// frontend\src\components\project\ProjectFormModal.jsx
import { useState } from "react";
import { useForm, useToast } from "../../hooks";
import { projectsApi } from "../../services/api";
import { LIMITS, cleanText, maxLength, noop, refreshProjects, validateNameLength } from "../../utils";
import { FormButtons, FormError, Modal, TextField, Textarea } from "../common";

export default function ProjectFormModal({ project, onClose, onSaved }) {
    const toast = useToast();
    const isEdit = Boolean(project);
    const { values, errors, setErrors, set } = useForm({ name: project?.name ?? "", description: project?.description ?? "" });
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);

    const submit = async (ev) => {
        ev.preventDefault();
        if (saving) return;
        const name = cleanText(values.name);
        const description = cleanText(values.description);
        const found = {
            name: validateNameLength(name, LIMITS.projectName),
            description: maxLength("Description", description, LIMITS.projectDescription),
        };
        setErrors(found);
        if (Object.values(found).some(Boolean)) return;
        setSaving(true);
        setFormError(null);
        const payload = { name, description: description || null };
        try {
            const saved = isEdit ? await projectsApi.update(project.id, payload) : await projectsApi.create(payload);
            refreshProjects("project");
            toast.success(isEdit ? "Project updated." : "Project created.");
            onSaved(saved);
        } catch (err) {
            setFormError(err);
            setErrors(err.fieldErrors || {});
            setSaving(false);
        }
    };

    return (
        <Modal title={isEdit ? "Edit project" : "New project"} onClose={saving ? noop : onClose}>
            <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 sm:gap-4 [&>*]:mb-0!">
                <FormError error={formError} />

                <TextField
                    id="p-name"
                    label="Name"
                    autoFocus
                    autoComplete="off"
                    enterKeyHint="next"
                    showCount
                    value={values.name}
                    onChange={set("name")}
                    maxLength={LIMITS.projectName.max}
                    placeholder="e.g. Website redesign"
                    hint={`Between ${LIMITS.projectName.min} and ${LIMITS.projectName.max} characters.`}
                    error={errors.name}
                />
                <TextField
                    as={Textarea}
                    id="p-desc"
                    label="Description"
                    optional
                    showCount
                    rows={3}
                    value={values.description}
                    onChange={set("description")}
                    maxLength={LIMITS.projectDescription}
                    placeholder="What is this project about?"
                    error={errors.description}
                />

                <FormButtons
                    className="mt-1! sm:mt-2!"
                    busy={saving}
                    onCancel={onClose}
                    label={isEdit ? "Save changes" : "Create project"}
                />
            </form>
        </Modal>
    );
}