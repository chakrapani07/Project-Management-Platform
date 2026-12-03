// src/utils.js
export const APP_NAME = "Project Manager";
export const API_URL = String(
    import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8000/api" : "/api")
).replace(/\/+$/, "");
export const API_ORIGIN = (() => {
    try {
        return new URL(API_URL, window.location.origin).origin;
    } catch {
        return window.location.origin;
    }
})();
export const AFTER_AUTH_PATH = "/dashboard";
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const REFRESH_BEFORE_MS = 10 * 60 * 1000;
export const PAGE_SIZE = 10;
export const PROJECT_PAGE_SIZE = 12;
const ACTIVITY_THROTTLE_MS = 10 * 1000;
const CACHE_MAX_AGE_MS = 5 * 60 * 1000;
const CACHE_FRESH_MS = 15 * 1000;
const CACHE_MAX_ENTRIES = 60;
const STORAGE_NAMESPACE = "pm";
const STORAGE_VERSION = 1;
export const STATUSES = ["Todo", "In Progress", "Completed"];
export const STATUS_LABEL = { Todo: "To Do", "In Progress": "In Progress", Completed: "Done" };
export const statusLabel = (status) => STATUS_LABEL[status] ?? status;
export const PRIORITIES = ["Low", "Medium", "High"];
export const SORT_OPTIONS = [
    ["created_at:desc", "Newest first"],
    ["created_at:asc", "Oldest first"],
    ["due_date:asc", "Due date (soonest)"],
    ["due_date:desc", "Due date (latest)"],
    ["updated_at:desc", "Recently updated"],
    ["title:asc", "Title (A–Z)"],
];
export const LIMITS = {
    projectName: { min: 3, max: 120 },
    projectDescription: 2000,
    taskTitle: 200,
    taskDescription: 5000,
    search: 100,
    name: 100,
    email: 254,
    password: 128,
};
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
export const NOTE = "text-xs text-muted";
export const PIN = "pointer-events-none absolute top-1/2 -translate-y-1/2";
export const MOBILE_FULL = "w-full justify-center sm:w-auto";
export const noop = () => { };
export const cx = (...parts) => parts.filter(Boolean).join(" ");
export const pluralize = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
export const btn = (variant = "secondary", size = "md", extra = "") =>
    cx("btn", `btn-${variant}`, `btn-${size}`, extra);
export const dangerBtn = (size = "md", extra = "") =>
    btn("secondary", size, cx("border-danger/30 text-danger hover:bg-danger/10", extra));
export const solidDangerBtn = (size = "md") => btn("primary", size, "bg-danger text-bg hover:bg-danger/90");
export const iconBtn = (size = "md", danger = false, extra, display = "inline-grid") =>
    cx(
        display,
        "shrink-0 place-items-center rounded-control text-muted transition-colors disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none",
        size === "sm" ? "size-9" : "size-10",
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-hover hover:text-ink",
        extra
    );
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
export const isSafeId = (value) => /^[A-Za-z0-9_-]{1,64}$/.test(String(value ?? ""));
export const cleanText = (value) =>
    String(value ?? "")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
        .trim();
export const maxLength = (label, value, max) => (value.length > max ? `${label} must be at most ${max} characters.` : "");
export const validateNameLength = (value, { min, max }) =>
    value.length < min ? `Name must be at least ${min} characters.` : maxLength("Name", value, max);
export const validateEmail = (value) => {
    const email = String(value ?? "").trim();
    if (!email) return "Email is required.";
    if (email.length > LIMITS.email) return "Email is too long.";
    return isEmail(email) ? "" : "Enter a valid email address.";
};
export function formatDateTime(value) {
    const raw = String(value ?? "").trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
    const date = new Date(dateOnly ? `${raw}T00:00:00` : /([zZ]|[+-]\d{2}:?\d{2})$/.test(raw) ? raw : `${raw}Z`);
    if (!raw || Number.isNaN(+date)) return "—";
    return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: dateOnly ? undefined : "short" });
}
export function formatDueDate(value) {
    const [y, m, d] = String(value ?? "").slice(0, 10).split("-").map(Number);
    const date = new Date(y, m - 1, d);
    if (!value || Number.isNaN(+date)) return "No due date";
    const diff = Math.round((date - new Date().setHours(0, 0, 0, 0)) / 86400000);
    return { 0: "Today", 1: "Tomorrow", [-1]: "Yesterday" }[diff] ?? date.toLocaleDateString(undefined, { dateStyle: "medium" });
}
const pad = (value) => String(value).padStart(2, "0");
const todayISO = () => {
    const now = new Date();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
export const isDone = (status) => /^(done|completed)$/i.test(String(status || ""));
export const isOverdue = (task) =>
    Boolean(task?.due_date) && !isDone(task.status) && String(task.due_date).slice(0, 10) < todayISO();
const safe = (fn) => {
    try {
        return fn();
    } catch {
        return null;
    }
};
export const createStore = (legacyKey, area = "localStorage") => {
    const key = `${STORAGE_NAMESPACE}:v${STORAGE_VERSION}:${legacyKey.replace(/^pm_/, "")}`;
    const write = (value) =>
        safe(
            () => (
                window[area].setItem(key, JSON.stringify({ v: STORAGE_VERSION, d: String(value) })), true
            )
        ) === true;
    const read = () => {
        const raw = safe(() => window[area].getItem(key));
        if (raw !== null) {
            const parsed = safe(() => JSON.parse(raw));
            if (parsed && parsed.v === STORAGE_VERSION && typeof parsed.d === "string") return parsed.d;
            safe(() => window[area].removeItem(key));
        }
        const legacy = safe(() => window[area].getItem(legacyKey));
        if (legacy === null) return null;
        write(legacy);
        safe(() => window[area].removeItem(legacyKey));
        return legacy;
    };
    return {
        key,
        get: read,
        set: write,
        clear: () => {
            safe(() => {
                window[area].removeItem(key);
                window[area].removeItem(legacyKey);
            });
        },
    };
};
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
export const isValidToken = (token) => typeof token === "string" && /^[\x21-\x7E]{16,8192}$/.test(token);
export const tokenClaims = (token) => {
    try {
        const b64 = String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "=")));
    } catch {
        return null;
    }
};
export const tokenExpiresAt = (token) => {
    const exp = Number(tokenClaims(token)?.exp);
    return Number.isFinite(exp) ? exp * 1000 : 0;
};
const tokenPref = createStore("pm_token");
export const tokenStore = {
    key: tokenPref.key,
    get() {
        const token = tokenPref.get();
        if (!token) return null;
        if (!isValidToken(token)) {
            tokenPref.clear();
            return null;
        }
        return token;
    },
    set: (token) => isValidToken(token) && tokenPref.set(token),
    clear: () => tokenPref.clear(),
};
const activityPref = createStore("pm_last_active");
let lastTouch = 0;
export const activity = {
    touch(force = false) {
        const now = Date.now();
        if (!force && now - lastTouch < ACTIVITY_THROTTLE_MS) return;
        lastTouch = now;
        activityPref.set(String(now));
    },
    last: () => Math.max(lastTouch, Number(activityPref.get()) || 0),
    clear() {
        lastTouch = 0;
        activityPref.clear();
    },
};
const entries = new Map();
const listeners = new Set();
const marks = new Map();
let clock = 0;
let floor = 0;
const alive = (entry, ttl) => Boolean(entry) && Date.now() - entry.at < ttl;
const copy = (data) => {
    try {
        return structuredClone(data);
    } catch {
        return data;
    }
};
const matches = (key, name) => {
    const quoted = JSON.stringify(name);
    return key === quoted || key.startsWith(`[${quoted},`) || key.startsWith(`[${quoted}]`);
};
const current = (key, stamp) =>
    stamp >= floor && ![...marks].some(([name, at]) => at > stamp && matches(key, name));
const evict = (names) => {
    for (const key of [...entries.keys()]) {
        if (names.some((name) => matches(key, name))) entries.delete(key);
    }
};
export const queryCache = {
    stamp: () => clock,
    valid: current,
    matches,
    has: (key) => alive(entries.get(key), CACHE_MAX_AGE_MS),
    get(key) {
        const entry = entries.get(key);
        if (!alive(entry, CACHE_MAX_AGE_MS)) {
            entries.delete(key);
            return undefined;
        }
        entries.delete(key);
        entries.set(key, entry);
        return copy(entry.data);
    },
    fresh: (key) => alive(entries.get(key), CACHE_FRESH_MS),
    set(key, data, stamp = clock) {
        if (!current(key, stamp)) return;
        entries.delete(key);
        entries.set(key, { data: copy(data), at: Date.now() });
        while (entries.size > CACHE_MAX_ENTRIES) entries.delete(entries.keys().next().value);
    },
    invalidate(...names) {
        clock += 1;
        names.forEach((name) => marks.set(name, clock));
        evict(names);
        listeners.forEach((fn) => fn(names));
    },
    drop: (...names) => evict(names),
    subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    },
    clear() {
        clock += 1;
        floor = clock;
        entries.clear();
    },
};
export const refreshProjects = (...extra) =>
    queryCache.invalidate("projects", "sidebar-projects", "dashboard", "tasks", "task", ...extra);
export const refreshTasks = (...extra) => {
    if (!extra.includes("task")) queryCache.drop("task");
    queryCache.invalidate("tasks", "project-tasks", "project", "projects", "dashboard", ...extra);
};
export function safeRedirect(from, fallback = AFTER_AUTH_PATH) {
    const path = from?.pathname;
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
    if (/[\u0000-\u001F\u007F]/.test(path)) return fallback;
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
    if (typeof data === "string") return data.length < 200 && !/[<>]/.test(data) ? data : fallback;
    const direct = pickMessage(data?.detail ?? data?.message ?? data?.error ?? data?.non_field_errors);
    if (direct) return direct;
    const firstField = data && typeof data === "object" ? pickMessage(Object.values(data)[0]) : "";
    return firstField || fallback;
}