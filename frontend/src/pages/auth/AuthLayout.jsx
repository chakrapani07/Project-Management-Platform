// frontend\src\pages\auth\AuthLayout.jsx
import { useState } from "react";
import { Icon } from "../../components/common";
import { INPUT_CLASS } from "../../utils";
const PASSWORD_INPUT_CLASS = INPUT_CLASS.replace("px-3.5", "pl-3.5 pr-12");
const SpinnerIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="animate-spin">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
        <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
);
export function Field({ id, label, error, hint, success, type = "text", onKeyUp, onBlur, ...props }) {
    const [shown, setShown] = useState(false);
    const [capsOn, setCapsOn] = useState(false);
    const isPassword = type === "password";
    const showHint = !error && hint;
    const describedBy =
        [error && `${id}-error`, showHint && `${id}-hint`, capsOn && `${id}-caps`].filter(Boolean).join(" ") ||
        undefined;
    const handleKeyUp = (e) => {
        if (isPassword) setCapsOn(Boolean(e.getModifierState?.("CapsLock")));
        onKeyUp?.(e);
    };
    const handleBlur = (e) => {
        setCapsOn(false);
        onBlur?.(e);
    };
    return (
        <div>
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink-2">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    name={id}
                    type={isPassword && shown ? "text" : type}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={isPassword ? PASSWORD_INPUT_CLASS : INPUT_CLASS}
                    onBlur={handleBlur}
                    onKeyUp={handleKeyUp}
                    {...props}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShown((v) => !v)}
                        aria-label={shown ? "Hide password" : "Show password"}
                        aria-pressed={shown}
                        className="absolute right-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                        <Icon name={shown ? "eyeOff" : "eye"} size={20} />
                    </button>
                )}
            </div>
            {error && (
                <p id={`${id}-error`} className="mt-1 flex items-start gap-1.5 text-sm text-[#e5484d]">
                    <span className="mt-0.5">
                        <Icon name="alertCircle" size={16} />
                    </span>
                    <span>{error}</span>
                </p>
            )}
            {showHint && (
                <div id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
                    {hint}
                </div>
            )}
            {!error && success && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#30a46c]">
                    <Icon name="check" size={16} />
                    <span>{success}</span>
                </p>
            )}
            {capsOn && (
                <p id={`${id}-caps`} className="mt-1 flex items-center gap-1.5 text-sm text-[#c77d00]">
                    <Icon name="alertCircle" size={16} />
                    <span>Caps Lock is on</span>
                </p>
            )}
        </div>
    );
}
export function FormAlert({ children }) {
    return (
        <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-2.5 text-sm text-[#e5484d]"
        >
            <span className="mt-0.5">
                <Icon name="alertCircle" size={16} />
            </span>
            <span>{children}</span>
        </div>
    );
}
export function SubmitButton({ busy, busyLabel, children }) {
    return (
        <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className="btn btn-primary btn-md w-full gap-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
            {busy && <SpinnerIcon />}
            <span>{busy ? busyLabel : children}</span>
        </button>
    );
}
export default function AuthLayout({ title, subtitle, footer, children }) {
    return (
        <main id="main" className="flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
            <section className="w-full max-w-[420px] animate-rise overflow-hidden rounded-2xl border border-line bg-surface shadow-sm motion-reduce:animate-none">
                <div className="p-5 sm:p-6">
                    <header className="text-center">
                        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                        <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
                    </header>
                    {children}
                </div>
                <footer className="border-t border-line bg-hover/40 px-5 py-3 text-center text-sm text-muted sm:px-6">
                    {footer}
                </footer>
            </section>
        </main>
    );
}