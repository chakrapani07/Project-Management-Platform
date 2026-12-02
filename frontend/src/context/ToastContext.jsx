// frontend\src\context\ToastContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { iconBtn } from "../components/form";
import { Icon } from "../components/Icon";
import { cx } from "../utils";
const ToastContext = createContext(null);
const TOAST_STYLE = {
    success: { icon: "checkCircle", tone: "text-success" },
    error: { icon: "alertCircle", tone: "text-danger" },
    info: { icon: "info", tone: "text-accent-ink" },
};
function ToastItem({ toast, onDismiss }) {
    const [paused, setPaused] = useState(false);
    const { icon, tone } = TOAST_STYLE[toast.type];
    useEffect(() => {
        if (paused) return undefined;
        const t = setTimeout(() => onDismiss(toast.id), toast.items.length ? 9000 : 4500);
        return () => clearTimeout(t);
    }, [paused, toast, onDismiss]);
    return (
        <div
            role={toast.type === "error" ? "alert" : "status"}
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
            className="pointer-events-auto flex animate-pop items-start gap-3 rounded-panel border border-line bg-elevated py-3 pl-4 pr-2 text-ink shadow-float"
        >
            <Icon name={icon} size={20} className={cx("mt-2.5", tone)} />
            <div className="min-w-0 flex-1 py-2.5 text-sm">
                <strong className="break-words font-medium">{toast.message}</strong>
                {toast.items.length > 0 && (
                    <ul className="note mt-1.5 list-disc space-y-0.5 pl-4">
                        {toast.items.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                )}
            </div>
            <button type="button" className={iconBtn("sm")} onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
                <Icon name="x" size={16} />
            </button>
        </div>
    );
}
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(0);
    const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
    const push = useCallback((type, message, items = []) => {
        const id = ++nextId.current;
        setToasts((t) => [...t.slice(-2), { id, type, message, items }]);
    }, []);
    const api = useMemo(() => ({
        success: (message) => push("success", message),
        info: (message) => push("info", message),
        fromError: (err, fallback = "Something went wrong.") => {
            const items = err?.reasons?.length ? err.reasons : Object.values(err?.fieldErrors || {});
            push("error", err?.message || fallback, items);
        },
    }), [push]);
    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col gap-2.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]" aria-live="polite">
                {toasts.map((t) => <ToastItem key={t.id} toast={t} onDismiss={dismiss} />)}
            </div>
        </ToastContext.Provider>
    );
}
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
    return ctx;
}