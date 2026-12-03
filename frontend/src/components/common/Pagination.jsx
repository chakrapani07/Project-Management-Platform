// frontend\src\components\common\Pagination.jsx
import { NOTE, btn, pluralize } from "../../utils";
import { Icon } from "./Icon";
export default function Pagination({ page, pages, total, onChange }) {
    if (!total) return null;
    return (
        <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
            <span className={NOTE}>{pluralize(total, "result")}</span>
            {pages > 1 && (
                <div className="flex items-center gap-3">
                    <button type="button" className={btn("secondary", "sm")} disabled={page <= 1} onClick={() => onChange(page - 1)}>
                        <Icon name="chevronLeft" size={15} /> Prev
                    </button>
                    <span className={NOTE} aria-live="polite">Page {page} of {pages}</span>
                    <button type="button" className={btn("secondary", "sm")} disabled={page >= pages} onClick={() => onChange(page + 1)}>
                        Next <Icon name="chevronRight" size={15} />
                    </button>
                </div>
            )}
        </nav>
    );
}