// frontend\src\context\ToastContext.jsx
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";

export const ToastContext = createContext(null);

const DEFAULT_DURATION = 4000;
const ERROR_DURATION = 6000;

const TONE_BAR = {
    success: "border-l-[#30a46c]",
    error: "border-l-[#e5484d]",
    info: "border-l-accent",
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const timers = useRef(new Map());
    const nextId = useRef(0);

    const dismiss = useCallback((id) => {
        clearTimeout(timers.current.get(id));
        timers.current.delete(id);
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const notify = useCallback(
        (message, tone = "info", duration = DEFAULT_DURATION) => {
            const id = ++nextId.current;
            setToasts((list) => [...list.slice(-3), { id, message, tone }]);
            if (duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), duration));
            return id;
        },
        [dismiss]
    );

    useEffect(() => {
        const map = timers.current;
        return () => {
            map.forEach((timer) => clearTimeout(timer));
            map.clear();
        };
    }, []);

    const value = useMemo(
        () => ({
            notify,
            dismiss,
            success: (message) => notify(message, "success"),
            error: (message) => notify(message, "error", ERROR_DURATION),
            info: (message) => notify(message, "info"),
        }),
        [notify, dismiss]
    );

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        role={t.tone === "error" ? "alert" : "status"}
                        className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-l-4 border-ink/10 bg-surface px-4 py-3 text-sm text-ink shadow-2xl ${TONE_BAR[t.tone] ?? TONE_BAR.info}`}
                    >
                        <p className="min-w-0 flex-1 break-words">{t.message}</p>
                        <button
                            type="button"
                            onClick={() => dismiss(t.id)}
                            aria-label="Dismiss notification"
                            className="-mr-1 -mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded text-lg leading-none text-ink/60 hover:bg-ink/10 hover:text-ink"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}