// frontend\src\components\common\PageHeader.jsx
import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { useDocumentTitle } from "../../hooks";
import { cx } from "../../utils";
import { Icon } from "./Icon";

const LONG_DESCRIPTION = 160;

export function PageHeader({ title, description, leading, extra, actions, className }) {
    useDocumentTitle(typeof title === "string" ? title : "");
    const descId = useId();
    // Remember which description was expanded, so navigating to another project starts collapsed
    const [expandedFor, setExpandedFor] = useState(null);
    const collapsible = typeof description === "string" && description.length > LONG_DESCRIPTION;
    const open = collapsible && expandedFor === description;
    // With a leading element: full width on mobile, beside it from sm up
    const body = leading ? "col-span-2 sm:col-span-1" : "";

    return (
        <header className={cx("mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-start sm:justify-between sm:gap-6", className)}>
            <div className={cx("grid min-w-0 gap-x-3 sm:gap-x-4", leading ? "grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-1")}>
                {leading && <div className="shrink-0 self-start sm:row-span-3">{leading}</div>}

                <h1
                    className={cx(
                        "min-w-0 text-balance break-words text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl",
                        leading && "self-center sm:self-start"
                    )}
                >
                    {title}
                </h1>

                {description && (
                    <div className={cx("mt-3 min-w-0 sm:mt-1.5", body)}>
                        <p
                            id={descId}
                            className={cx(
                                "max-w-2xl text-pretty break-words text-body text-muted",
                                collapsible && !open && "line-clamp-2 sm:line-clamp-3"
                            )}
                        >
                            {description}
                        </p>
                        {collapsible && (
                            <button
                                type="button"
                                aria-expanded={open}
                                aria-controls={descId}
                                onClick={() => setExpandedFor(open ? null : description)}
                                className="-ml-1 mt-0.5 min-h-9 rounded-lg px-1 text-meta font-medium text-accent-ink hover:underline"
                            >
                                {open ? "Show less" : "Show more"}
                            </button>
                        )}
                    </div>
                )}

                {extra && <div className={cx("mt-3 min-w-0", body)}>{extra}</div>}
            </div>

            {actions && (
                <div className="flex flex-wrap items-center gap-2 max-sm:[&>*]:flex-1 sm:shrink-0 sm:justify-end sm:pt-1">{actions}</div>
            )}
        </header>
    );
}

export const BackLink = ({ to, children }) => (
    <Link
        to={to}
        className="group -ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted transition-colors hover:text-accent-ink sm:mb-3 sm:min-h-10"
    >
        <Icon name="arrowLeft" size={16} className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
        {children}
    </Link>
);