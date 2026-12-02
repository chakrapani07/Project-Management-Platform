// frontend\src\components\form.jsx
import { useEffect, useRef, useState } from "react";
import { cx, pluralize } from "../utils";
import { Icon } from "./Icon";
export const btn = (variant = "secondary", size = "md", extra = "") => cx("btn", `btn-${variant}`, `btn-${size}`, extra);
export const iconBtn = (size = "md", danger = false, extra = "") => cx("icon-btn", size === "sm" && "icon-btn-sm", danger && "icon-btn-danger", extra);
export const linkClass = "font-medium text-accent-ink underline-offset-4 hover:underline";
export const Input = ({ className, ...props }) => <input className={cx("control", className)} {...props} />;
export const Textarea = ({ className, ...props }) => <textarea className={cx("control h-auto min-h-24 resize-y py-2.5 leading-relaxed", className)} {...props} />;
export const Select = ({ className, wrapperClassName, children, ...props }) => (
    <span className={cx("relative inline-flex w-full", wrapperClassName)}>
        <select className={cx("control cursor-pointer appearance-none pr-9", className)} {...props}>{children}</select>
        <Icon name="chevronDown" size={14} className="pin-icon right-3.5 text-muted" />
    </span>
);
export function SearchBox({ className, shortcut = false, ...props }) {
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
        <div className={cx("relative min-w-0", className)}>
            <Icon name="search" size={16} className="pin-icon left-3.5 text-muted" />
            <input ref={ref} type="search" className="control pl-10" {...props} />
            {shortcut && !props.value && (
                <kbd className="pin-icon right-3 hidden rounded-md border border-line-strong px-1.5 text-xs font-medium text-muted sm:block">/</kbd>
            )}
        </div>
    );
}
export function PasswordInput({ className, ...props }) {
    const [show, setShow] = useState(false);
    return (
        <div className="relative">
            <input type={show ? "text" : "password"} className={cx("control pr-12", className)} {...props} />
            <button
                type="button" className={iconBtn("sm", false, "absolute right-0.5 top-1/2 -translate-y-1/2")}
                onClick={() => setShow((s) => !s)} aria-label="Show password" aria-pressed={show}
            >
                <Icon name={show ? "eyeOff" : "eye"} size={18} />
            </button>
        </div>
    );
}
export const Field = ({ id, label, error, hint, className, children }) => (
    <div className={cx("mb-4", className)}>
        <label htmlFor={id} className="mb-1.5 block text-meta font-medium text-ink-2">{label}</label>
        {children}
        {error ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-danger" id={`${id}-error`} role="alert">
                <Icon name="alertCircle" size={14} className="mt-px" />{error}
            </p>
        ) : (
            hint && <p className="mt-1.5 text-xs text-muted" id={`${id}-hint`}>{hint}</p>
        )}
    </div>
);
export const TextField = ({ id, label, error, hint, className, as: Control = Input, children, ...props }) => (
    <Field id={id} label={label} error={error} hint={hint} className={className}>
        <Control id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} {...props}>{children}</Control>
    </Field>
);
export const FormError = ({ error }) =>
    error && (
        <div className="mb-4 rounded-control border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger" role="alert">
            <strong className="font-medium">{typeof error === "string" ? error : error.message}</strong>
            {error.reasons?.length > 0 && (
                <ul className="mt-1 list-disc pl-5">{error.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            )}
        </div>
    );
export const FormActions = ({ children }) => (
    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>
);
export const FormButtons = ({ busy, onCancel, label }) => (
    <FormActions>
        <button type="button" className={btn("ghost")} onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className={btn("primary")} disabled={busy}>{busy ? "Saving…" : label}</button>
    </FormActions>
);
export const Pagination = ({ page, pages, total, onChange }) =>
    total ? (
        <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
            <span className="note">{pluralize(total, "result")}</span>
            {pages > 1 && (
                <div className="flex items-center gap-3">
                    <button type="button" className={btn("secondary", "sm")} disabled={page <= 1} onClick={() => onChange(page - 1)}>
                        <Icon name="chevronLeft" size={15} /> Prev
                    </button>
                    <span className="note" aria-live="polite">Page {page} of {pages}</span>
                    <button type="button" className={btn("secondary", "sm")} disabled={page >= pages} onClick={() => onChange(page + 1)}>
                        Next <Icon name="chevronRight" size={15} />
                    </button>
                </div>
            )}
        </nav>
    ) : null;