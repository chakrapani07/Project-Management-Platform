// frontend\src\hooks.js
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "./context/AuthContext";
import { ToastContext } from "./context/ToastContext";
import { APP_NAME, noop, queryCache, themeStore } from "./utils";
const inflight = new Set();
export function prefetch(key, fetcher) {
    const k = JSON.stringify(key);
    if (queryCache.fresh(k) || inflight.has(k)) return;
    inflight.add(k);
    const epoch = queryCache.epoch();
    Promise.resolve()
        .then(() => fetcher())
        .then((data) => queryCache.set(k, data, epoch))
        .catch(noop)
        .finally(() => inflight.delete(k));
}
const snapshot = (k, prev = null) => {
    const cached = queryCache.get(k);
    return { k, data: cached ?? prev, error: null, loading: cached === undefined };
};
export function useFetch(key, fetcher) {
    const k = JSON.stringify(key);
    const fetcherRef = useRef(fetcher);
    const ctrl = useRef(null);
    const [state, setState] = useState(() => snapshot(k));
    if (state.k !== k) setState(snapshot(k, state.data));
    useEffect(() => {
        fetcherRef.current = fetcher;
    });
    const load = useCallback(
        async (silent) => {
            ctrl.current?.abort();
            const controller = new AbortController();
            ctrl.current = controller;
            const { signal } = controller;
            const epoch = queryCache.epoch();
            if (!silent) setState((s) => (s.loading && !s.error ? s : { ...s, loading: true, error: null }));
            try {
                const data = await fetcherRef.current(signal);
                if (signal.aborted) return;
                if (epoch !== queryCache.epoch()) {
                    load(silent);
                    return;
                }
                queryCache.set(k, data, epoch);
                setState({ k, data, error: null, loading: false });
            } catch (error) {
                if (signal.aborted) return;
                if (epoch !== queryCache.epoch()) {
                    load(silent);
                    return;
                }
                setState((s) => ({ ...s, error, loading: false }));
            }
        },
        [k]
    );
    useEffect(() => {
        if (!queryCache.fresh(k)) load(queryCache.get(k) !== undefined);
        return () => ctrl.current?.abort();
    }, [load, k]);
    const reload = useCallback(() => load(false), [load]);
    const setData = useCallback(
        (updater) =>
            setState((s) => {
                const data = typeof updater === "function" ? updater(s.data) : updater;
                queryCache.set(s.k, data);
                return { ...s, data };
            }),
        []
    );
    return { ...state, reload, setData };
}
export function useDocumentTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    }, [title]);
}
const systemTheme = () =>
    window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
const themeSubscribers = new Set();
const broadcastTheme = (next) => themeSubscribers.forEach((fn) => fn(next));
export function useTheme() {
    const [theme, setTheme] = useState(
        () => themeStore.get() || document.documentElement.dataset.theme || systemTheme()
    );
    useEffect(() => {
        themeSubscribers.add(setTheme);
        return () => {
            themeSubscribers.delete(setTheme);
        };
    }, []);
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);
    useEffect(() => {
        const query = window.matchMedia?.("(prefers-color-scheme: light)");
        if (!query) return undefined;
        const onChange = (e) => {
            if (!themeStore.get()) broadcastTheme(e.matches ? "light" : "dark");
        };
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);
    const toggle = useCallback(() => {
        const next = theme === "dark" ? "light" : "dark";
        themeStore.set(next);
        broadcastTheme(next);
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