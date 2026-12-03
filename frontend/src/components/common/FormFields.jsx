// frontend\src\components\common\FormFields.jsx
import { PIN, btn, cx } from "../../utils";
import { Icon } from "./Icon";

const control =
    "w-full min-w-0 rounded-xl border border-line-strong bg-surface-2 px-3 text-base text-ink outline-hidden " +
    "transition duration-150 ease-premium motion-reduce:transition-none placeholder:text-muted " +
    "not-aria-invalid:hover:border-control " +
    "focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/15 " +
    "aria-invalid:border-danger aria-invalid:focus:ring-danger/20 " +
    "disabled:cursor-not-allowed disabled:opacity-60 sm:px-3.5 sm:text-body";

const HEIGHT = "h-10";

const DATE_FIX =
    "[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-date-and-time-value]:text-left [&::-webkit-datetime-edit]:p-0";

export const Input = ({ className, icon, ...props }) => {
    const input = <input className={cx(control, HEIGHT, icon && "pl-9 sm:pl-10", DATE_FIX, className)} {...props} />;
    if (!icon) return input;
    return (
        <span className="relative block w-full min-w-0">
            <Icon name={icon} size={16} className={cx(PIN, "left-3 text-muted sm:left-3.5")} />
            {input}
        </span>
    );
};

export const Textarea = ({ className, ...props }) => (
    <textarea className={cx(control, "min-h-20 resize-y py-2 leading-normal sm:min-h-24 sm:py-2.5", className)} {...props} />
);

export const Select = ({ className, wrapperClassName, children, ...props }) => (
    <span className={cx("relative inline-flex w-full min-w-0", wrapperClassName)}>
        <select className={cx(control, HEIGHT, "peer cursor-pointer appearance-none truncate pr-9 sm:pr-10", className)} {...props}>
            {children}
        </select>
        <Icon
            name="chevronDown"
            size={16}
            className={cx(PIN, "right-3 text-muted transition-colors duration-150 peer-focus:text-accent-ink sm:right-3.5")}
        />
    </span>
);

export const Field = ({ id, label, error, hint, optional, counter, className, children }) => (
    <div className={cx("mb-3.5 sm:mb-4", className)}>
        <div className="mb-1 flex items-baseline justify-between gap-3 sm:mb-1.5">
            <label htmlFor={id} className="min-w-0 text-sm font-medium text-ink">
                {label}
            </label>
            {counter ? (
                <span className={cx("shrink-0 text-xs tabular-nums", counter.full ? "text-danger" : "text-muted")} aria-hidden="true">
                    {counter.text}
                </span>
            ) : (
                optional && <span className="shrink-0 text-xs text-muted">Optional</span>
            )}
        </div>
        {children}
        {error ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-danger" id={`${id}-error`} role="alert">
                <Icon name="alertCircle" size={14} className="mt-px shrink-0" />
                <span className="min-w-0 break-words">{error}</span>
            </p>
        ) : (
            hint && (
                <p className="mt-1.5 text-xs text-muted" id={`${id}-hint`}>
                    {hint}
                </p>
            )
        )}
    </div>
);

export const TextField = ({ id, label, error, hint, className, optional, showCount, as: Control = Input, children, ...props }) => {
    const length = String(props.value ?? "").length;
    // The counter only appears once the user starts typing, so an empty field stays clean
    const counter =
        showCount && props.maxLength && length > 0 ? { text: `${length}/${props.maxLength}`, full: length >= props.maxLength } : null;
    return (
        <Field id={id} label={label} error={error} hint={hint} optional={optional && !counter} counter={counter} className={className}>
            <Control
                id={id}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
                {...props}
            >
                {children}
            </Control>
        </Field>
    );
};

export const FormError = ({ error }) => {
    if (!error) return null;
    const message = typeof error === "string" ? error : error.message;
    const reasons = Array.isArray(error.reasons) ? error.reasons : [];
    return (
        <div
            className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-sm text-danger sm:mb-4 sm:gap-3 sm:px-3.5 sm:py-3"
            role="alert"
        >
            <Icon name="alertCircle" size={18} className="mt-0.5 shrink-0" />
            <div className="min-w-0 break-words">
                <p className="font-medium">{message}</p>
                {reasons.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-meta">
                        {reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export const FormActions = ({ children, className }) => (
    <div
        className={cx(
            "mt-5 flex gap-2 border-t border-line pt-4 sm:mt-6 sm:justify-end sm:gap-2.5 sm:pt-5",
            "[&>button]:flex-1 sm:[&>button]:flex-none",
            className
        )}
    >
        {children}
    </div>
);

export const FormButtons = ({ busy, onCancel, label, className }) => (
    <FormActions className={className}>
        <button type="button" className={btn("secondary", "md", "h-10 rounded-full sm:px-5")} onClick={onCancel} disabled={busy}>
            Cancel
        </button>
        <button
            type="submit"
            className={btn("primary", "md", "h-10 rounded-full max-sm:flex-[1.4] sm:min-w-32 sm:px-6")}
            disabled={busy}
            aria-busy={busy}
        >
            {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
            {busy ? "Saving…" : label}
        </button>
    </FormActions>
);