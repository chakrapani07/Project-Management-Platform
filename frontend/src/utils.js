// frontend\src\utils.js
export const APP_NAME = "Project Manager";
export const API_URL = String(import.meta.env.VITE_API_URL ?? "http://localhost:8000/api").replace(/\/+$/, "");
export const API_ORIGIN = (() => {
    try {
        return new URL(API_URL, window.location.origin).origin;
    } catch {
        return window.location.origin;
    }
})();
export const AFTER_AUTH_PATH = "/dashboard";
export const TOKEN_KEY = "pm_token";
export const ACTIVITY_KEY = "pm_last_active";
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const ACTIVITY_THROTTLE_MS = 10 * 1000;
export const CACHE_MAX_AGE_MS = 5 * 60 * 1000;
export const CACHE_FRESH_MS = 15 * 1000;
export const CACHE_MAX_ENTRIES = 60;
export const STATUSES = ["To Do", "In Progress", "Done"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const NAV_ITEMS = [
    { to: "/dashboard", label: "Dashboard", icon: "dashboard", end: true },
    { to: "/projects", label: "Projects", icon: "folder" },
    { to: "/tasks", label: "Tasks", icon: "tasks" },
];
export const TONES = {
    neutral: "bg-ink/10 text-ink/80",
    gray: "bg-ink/10 text-ink-2",
    info: "bg-accent/15 text-accent-ink",
    blue: "bg-accent-soft text-accent-ink",
    violet: "bg-violet/12 text-violet",
    success: "bg-success/12 text-success",
    green: "bg-success/12 text-success",
    warning: "bg-warning/12 text-warning",
    amber: "bg-warning/12 text-warning",
    danger: "bg-danger/10 text-danger",
};
export const STATUS_TONE = {
    "To Do": "neutral",
    Todo: "neutral",
    "In Progress": "info",
    Done: "success",
    Completed: "success",
};
export const PRIORITY_TONE = {
    Low: "neutral",
    Medium: "warning",
    High: "danger",
};
export const INPUT_CLASS =
    "w-full rounded-lg border border-ink/15 bg-bg px-3.5 py-2.5 text-base text-ink placeholder:text-ink/40 transition-colors focus:border-accent focus:outline-none aria-[invalid=true]:border-danger";
export const EYEBROW = "text-xs font-semibold uppercase tracking-widest";
export const CARD_TEXT = "text-sm leading-relaxed text-muted";
export const MOBILE_FULL = "w-full justify-center sm:w-auto";
export const noop = () => { };
export const cx = (...parts) => parts.filter(Boolean).join(" ");
export const pluralize = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
export const btn = (variant = "secondary", size = "md", extra = "") =>
    cx("btn", `btn-${variant}`, `btn-${size}`, extra);
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
const safe = (fn) => {
    try {
        return fn();
    } catch {
        return null;
    }
};
export const createStore = (key) => ({
    get: () => safe(() => window.localStorage.getItem(key)),
    set: (value) => safe(() => (window.localStorage.setItem(key, value), true)) === true,
    clear: () => safe(() => window.localStorage.removeItem(key)),
});
const THEMES = ["dark", "light"];
const themePref = createStore("pm_theme");
export const themeStore = {
    get() {
        const value = themePref.get();
        return THEMES.includes(value) ? value : null;
    },
    set(theme) {
        if (THEMES.includes(theme)) themePref.set(theme);
    },
};
export const isValidToken = (token) => typeof token === "string" && /^[\x21-\x7E]{16,4096}$/.test(token);
export function tokenExpiry(token) {
    const part = String(token ?? "").split(".")[1];
    if (!part) return null;
    try {
        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const json = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "="));
        const exp = JSON.parse(json)?.exp;
        return Number.isFinite(exp) ? exp * 1000 : null;
    } catch {
        return null;
    }
}
const tokenPref = createStore(TOKEN_KEY);
export const tokenStore = {
    get() {
        const token = tokenPref.get();
        if (!token) return null;
        const exp = tokenExpiry(token);
        if (!isValidToken(token) || (exp && exp <= Date.now())) {
            tokenPref.clear();
            return null;
        }
        return token;
    },
    set: (token) => isValidToken(token) && tokenPref.set(token),
    clear: () => tokenPref.clear(),
};
const activityPref = createStore(ACTIVITY_KEY);
let lastTouch = 0;
export const activity = {
    touch(force = false) {
        const now = Date.now();
        if (!force && now - lastTouch < ACTIVITY_THROTTLE_MS) return;
        lastTouch = now;
        activityPref.set(String(now));
    },
    last: () => Math.max(lastTouch, Number(activityPref.get()) || 0),
};
const entries = new Map();
let epoch = 0;
const alive = (entry, ttl) => Boolean(entry) && Date.now() - entry.at < ttl;
export const queryCache = {
    epoch: () => epoch,
    get(key) {
        const entry = entries.get(key);
        if (!alive(entry, CACHE_MAX_AGE_MS)) {
            entries.delete(key);
            return undefined;
        }
        return entry.data;
    },
    fresh: (key) => alive(entries.get(key), CACHE_FRESH_MS),
    set(key, data, forEpoch = epoch) {
        if (forEpoch !== epoch) return;
        entries.delete(key);
        entries.set(key, { data, at: Date.now() });
        while (entries.size > CACHE_MAX_ENTRIES) entries.delete(entries.keys().next().value);
    },
    clear() {
        epoch += 1;
        entries.clear();
    },
};
export function safeRedirect(from, fallback = AFTER_AUTH_PATH) {
    const path = from?.pathname;
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
    if (path === "/login" || path === "/register") return fallback;
    return `${path}${from.search || ""}${from.hash || ""}`;
}
const pickMessage = (value) => {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return pickMessage(value[0]);
    if (value && typeof value === "object") return pickMessage(value.msg ?? value.message ?? value.detail);
    return "";
};
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
    if (!error) return fallback;
    if (error.name === "ApiError") return error.message || fallback;
    if (!error.response) {
        return error.request ? "Cannot reach the server. Check your connection and try again." : error.message || fallback;
    }
    const data = error.response.data;
    if (typeof data === "string") return data.length < 200 ? data : fallback;
    const direct = pickMessage(data?.detail ?? data?.message ?? data?.error ?? data?.non_field_errors);
    if (direct) return direct;
    const firstField = data && typeof data === "object" ? pickMessage(Object.values(data)[0]) : "";
    return firstField || fallback;
}