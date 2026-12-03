// src/context/ToastContext.jsx
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";

export const ToastContext = createContext(null);

const DEFAULT_DURATION = 4000;
const ERROR_DURATION = 6000;
const MAX_TOASTS = 4;

const ICON_PROPS = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
};

const TONES = {
    success: {
        color: "text-success",
        icon: (
            <svg {...ICON_PROPS}>
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 12.5l2.5 2.5 4.5-5" />
            </svg>
        ),
    },
    error: {
        color: "text-danger",
        icon: (
            <svg {...ICON_PROPS}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16h.01" />
            </svg>
        ),
    },
    info: {
        color: "text-accent",
        icon: (
            <svg {...ICON_PROPS}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8h.01" />
            </svg>
        ),
    },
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
            setToasts((list) => [...list.slice(-(MAX_TOASTS - 1)), { id, message, tone }]);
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
            <div className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[100] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:top-[max(1rem,env(safe-area-inset-top))] sm:w-96">
                {toasts.map((t) => {
                    const tone = TONES[t.tone] ?? TONES.info;
                    return (
                        <div
                            key={t.id}
                            role={t.tone === "error" ? "alert" : "status"}
                            className="pointer-events-auto flex animate-fade items-center gap-3 rounded-xl border border-ink/10 bg-surface px-4 py-3 text-sm text-ink shadow-lg motion-reduce:animate-none"
                        >
                            <span className={`shrink-0 ${tone.color}`}>{tone.icon}</span>
                            <p className="min-w-0 flex-1 break-words font-medium">{t.message}</p>
                            <button
                                type="button"
                                onClick={() => dismiss(t.id)}
                                aria-label="Dismiss notification"
                                className="-mr-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-ink/40 transition-colors hover:bg-ink/10 hover:text-ink"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                    <path d="M6 6l12 12M18 6L6 18" />
                                </svg>
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}