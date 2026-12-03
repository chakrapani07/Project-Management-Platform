// src/hooks.js
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "./context/AuthContext";
import { ToastContext } from "./context/ToastContext";
import { APP_NAME, getErrorMessage, noop, queryCache, themeStore } from "./utils";
const inflight = new Set();
export function prefetch(key, fetcher) {
    const k = JSON.stringify(key);
    if (queryCache.fresh(k) || inflight.has(k)) return;
    inflight.add(k);
    const stamp = queryCache.stamp();
    Promise.resolve()
        .then(() => fetcher())
        .then((data) => queryCache.set(k, data, stamp))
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
            const stamp = queryCache.stamp();
            if (!silent) setState((s) => (s.loading && !s.error ? s : { ...s, loading: true, error: null }));
            try {
                const data = await fetcherRef.current(signal);
                if (signal.aborted) return;
                if (!queryCache.valid(k, stamp)) {
                    load(silent);
                    return;
                }
                queryCache.set(k, data, stamp);
                setState({ k, data, error: null, loading: false });
            } catch (error) {
                if (signal.aborted) return;
                if (!queryCache.valid(k, stamp)) {
                    load(silent);
                    return;
                }
                setState((s) => ({ ...s, error, loading: false }));
            }
        },
        [k]
    );
    useEffect(() => {
        if (!queryCache.fresh(k)) load(queryCache.has(k));
        return () => ctrl.current?.abort();
    }, [load, k]);
    useEffect(
        () =>
            queryCache.subscribe((names) => {
                if (names.some((name) => queryCache.matches(k, name))) load(true);
            }),
        [load, k]
    );
    useEffect(() => {
        const revalidate = () => {
            if (document.visibilityState === "visible" && !queryCache.fresh(k)) load(true);
        };
        document.addEventListener("visibilitychange", revalidate);
        window.addEventListener("online", revalidate);
        return () => {
            document.removeEventListener("visibilitychange", revalidate);
            window.removeEventListener("online", revalidate);
        };
    }, [load, k]);
    const reload = useCallback(() => load(false), [load]);
    return { ...state, reload };
}
export function useDebounce(value, delay = 350) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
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
export function useAction() {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const run = useCallback(
        async (fn, fallback) => {
            setBusy(true);
            try {
                return [true, await fn()];
            } catch (error) {
                toast.error([getErrorMessage(error, fallback), ...(error?.reasons ?? [])].join(" "));
                return [false];
            } finally {
                setBusy(false);
            }
        },
        [toast]
    );
    return [busy, run];
}
export function useForm(initialValues) {
    const [values, setValues] = useState(initialValues);
    const [errors, setErrors] = useState({});
    const onChange = useCallback((e) => {
        const { name, value } = e.target;
        setValues((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
    }, []);
    const set = useCallback((name) => (e) => onChange({ target: { name, value: e.target.value } }), [onChange]);
    return { values, errors, setErrors, onChange, set };
}
export function usePage(resetKey) {
    const [state, setState] = useState({ page: 1, key: resetKey });
    const page = state.key === resetKey ? state.page : 1;
    const setPage = useCallback((next) => setState({ page: next, key: resetKey }), [resetKey]);
    return [page, setPage];
}
export function useClampPage(data, page, setPage) {
    useEffect(() => {
        if (data && data.pages >= 1 && page > data.pages) setPage(data.pages);
    }, [data, page, setPage]);
}