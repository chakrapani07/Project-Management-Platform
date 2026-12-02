// frontend\src\hooks.js
import { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "./context/AuthContext";
import { ToastContext } from "./context/ToastContext";
import { APP_NAME, themeStore } from "./utils";

export function useDocumentTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    }, [title]);
}

const systemTheme = () =>
    window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";

export function useTheme() {
    const [theme, setTheme] = useState(
        () => themeStore.get() || document.documentElement.dataset.theme || systemTheme()
    );

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    useEffect(() => {
        const query = window.matchMedia?.("(prefers-color-scheme: light)");
        if (!query) return undefined;
        const onChange = (e) => {
            if (!themeStore.get()) setTheme(e.matches ? "light" : "dark");
        };
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);

    const toggle = useCallback(() => {
        const next = theme === "dark" ? "light" : "dark";
        themeStore.set(next);
        setTheme(next);
    }, [theme]);

    return [theme, toggle];
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
    return context;
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used inside <ToastProvider>");
    return context;
}

export function useForm(initialValues) {
    const [values, setValues] = useState(initialValues);

    const onChange = useCallback((e) => {
        const { name, value } = e.target;
        setValues((prev) => ({ ...prev, [name]: value }));
    }, []);

    return { values, onChange };
}