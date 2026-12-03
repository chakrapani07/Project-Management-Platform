// src/components/common/Badge.jsx
import { PRIORITY_TONE, STATUS_TONE, TONES, cx, statusLabel } from "../../utils";
export default function Badge({ tone = "gray", className, children }) {
    return (
        <span className={cx("inline-row whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>
            {children}
        </span>
    );
}
export const StatusBadge = ({ status, className }) => (
    <Badge tone={STATUS_TONE[status]} className={className}>
        <i className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        {statusLabel(status)}
    </Badge>
);
export const PriorityBadge = ({ priority, className }) => (
    <Badge tone={PRIORITY_TONE[priority]} className={className}>
        {priority}
    </Badge>
);