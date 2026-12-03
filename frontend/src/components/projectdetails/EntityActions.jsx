// frontend\src\components\projectdetails\EntityActions.jsx
import { btn, dangerBtn } from "../../utils";
import { Icon } from "../common";
export default function EntityActions({ perms, onEdit, onDelete }) {
    return (
        <>
            {perms.can_update && (
                <button type="button" className={btn("secondary")} onClick={onEdit}>
                    <Icon name="edit" size={16} /> Edit
                </button>
            )}
            {perms.can_delete && (
                <button type="button" className={dangerBtn()} onClick={onDelete}>
                    <Icon name="trash" size={16} /> Delete
                </button>
            )}
        </>
    );
}