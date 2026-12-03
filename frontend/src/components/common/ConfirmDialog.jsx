// frontend\src\components\common\ConfirmDialog.jsx
import { btn, noop, solidDangerBtn } from "../../utils";
import { FormActions } from "./FormFields";
import Modal from "./Modal";
const DELETE_NOTE = {
    project: "and all of its tasks will be permanently deleted. This cannot be undone.",
    task: "will be permanently deleted.",
};
export const ConfirmDialog = ({ title, message, confirmLabel = "Confirm", danger, busy, onConfirm, onCancel }) => (
    <Modal title={title} onClose={busy ? noop : onCancel}>
        <p className="text-body text-ink-2">{message}</p>
        <FormActions>
            <button type="button" className={btn()} onClick={onCancel} disabled={busy}>Cancel</button>
            <button type="button" className={danger ? solidDangerBtn() : btn("primary")} onClick={onConfirm} disabled={busy}>
                {busy ? "Working…" : confirmLabel}
            </button>
        </FormActions>
    </Modal>
);
export const DeleteDialog = ({ kind, name, ...props }) => (
    <ConfirmDialog title={`Delete ${kind}?`} message={`"${name}" ${DELETE_NOTE[kind]}`} confirmLabel={`Delete ${kind}`} danger {...props} />
);