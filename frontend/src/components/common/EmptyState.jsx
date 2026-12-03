// frontend\src\components\common\EmptyState.jsx
import { cx } from "../../utils";
import { Icon } from "./Icon";
export default function EmptyState({
    title,
    description,
    action,
    icon = "inbox",
    bare = false,
    danger = false,
    fullscreen = false,
    className,
    children,
    ...rest
}) {
    const Title = fullscreen ? "h1" : "h2";
    return (
        <div
            className={cx(
                "flex flex-col items-center justify-center gap-2 px-4 text-center",
                fullscreen ? "min-h-dvh bg-bg py-14" : bare ? "py-8" : "rounded-panel border border-dashed border-line-strong bg-surface py-14",
                className
            )}
            {...rest}
        >
            <span className={cx("mb-2 grid size-14 place-items-center rounded-panel", danger ? "bg-danger/10 text-danger" : "bg-accent-soft text-accent-ink")}>
                <Icon name={icon} size={26} />
            </span>
            <Title className="heading">{title}</Title>
            {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
            {children}
            {action && <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{action}</div>}
        </div>
    );
}