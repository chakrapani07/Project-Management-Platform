// frontend\src\components\common\SearchBox.jsx
import { useEffect, useRef } from "react";
import { PIN, cx } from "../../utils";
import { Icon } from "./Icon";

const PILL_INPUT =
    "h-11 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-base text-ink shadow-card placeholder:text-muted " +
    "transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none " +
    "hover:border-control focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15 " +
    "sm:h-10 sm:text-sm";

export default function SearchBox({ className, shortcut = false, ...props }) {
    const ref = useRef(null);
    useEffect(() => {
        if (!shortcut) return undefined;
        const onKey = (e) => {
            const t = e.target;
            const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
            if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || typing || document.querySelector('[role="dialog"]')) return;
            e.preventDefault();
            ref.current?.focus();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [shortcut]);
    return (
        <div className={cx("group relative min-w-0", className)}>
            <Icon
                name="search"
                size={16}
                className={cx(PIN, "left-4 text-muted transition-colors group-focus-within:text-accent")}
            />
            <input
                ref={ref}
                type="search"
                autoComplete="off"
                className={cx(PILL_INPUT, shortcut && !props.value && "sm:pr-12")}
                {...props}
            />
            {shortcut && !props.value && (
                <kbd
                    className={cx(
                        PIN,
                        "right-4 hidden rounded-md border border-line-strong px-1.5 text-xs font-medium text-muted group-focus-within:hidden sm:block"
                    )}
                >
                    /
                </kbd>
            )}
        </div>
    );
}