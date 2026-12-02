// frontend\src\components\Card.jsx
import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks";
import { PRIORITY_TONE, STATUS_TONE, TONES, cx } from "../utils";
import { btn } from "./form";
import { Icon } from "./Icon";
export const Card = ({ as: Tag = "section", compact = false, className, ...props }) => (
    <Tag className={cx("panel", compact ? "p-5" : "p-5 sm:p-6", className)} {...props} />
);
export const CardHeader = ({ title, children }) => (
    <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="heading">{title}</h2>
        {children}
    </div>
);
export const Badge = ({ tone = "gray", className, children }) => (
    <span className={cx("inline-row whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>{children}</span>
);
export const StatusBadge = ({ status, className }) => (
    <Badge tone={STATUS_TONE[status]} className={className}>
        <i className="size-1.5 rounded-full bg-current" aria-hidden="true" />{status}
    </Badge>
);
export const PriorityBadge = ({ priority, className }) => (
    <Badge tone={PRIORITY_TONE[priority]} className={className}>{priority}</Badge>
);
export function Avatar({ name = "", size = 36, square = false }) {
    const label = String(name || "").trim();
    const hue = [...(label || "?")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % 360;
    return (
        <span
            className={cx("inline-grid shrink-0 select-none place-items-center font-semibold text-white", square ? "rounded-[28%]" : "rounded-full")}
            aria-hidden="true"
            style={{ width: size, height: size, fontSize: Math.round(size * 0.42), backgroundColor: `oklch(0.52 0.13 ${hue})` }}
        >
            {[...label][0]?.toUpperCase() || "?"}
        </span>
    );
}
export function PageHeader({ title, description, leading, extra, actions }) {
    useDocumentTitle(typeof title === "string" ? title : "");
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
                {leading}
                <div className="min-w-0">
                    <h1 className="break-words text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{title}</h1>
                    {description && <p className="mt-1 text-body text-muted">{description}</p>}
                    {extra}
                </div>
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
export const EntityActions = ({ perms, onEdit, onDelete }) => (
    <>
        {[["can_update", "edit", "Edit", "secondary", onEdit], ["can_delete", "trash", "Delete", "dangerOutline", onDelete]].map(
            ([perm, icon, label, variant, onClick]) =>
                perms[perm] && (
                    <button key={perm} type="button" className={btn(variant)} onClick={onClick}>
                        <Icon name={icon} size={16} /> {label}
                    </button>
                )
        )}
    </>
);
export const BackLink = ({ to, children }) => (
    <Link to={to} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-accent-ink">
        <Icon name="arrowLeft" size={16} /> {children}
    </Link>
);