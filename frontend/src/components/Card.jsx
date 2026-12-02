// frontend\src\components\Card.jsx
import { PRIORITY_TONE, STATUS_TONE, TONES, cx } from "../utils";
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