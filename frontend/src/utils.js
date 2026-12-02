// frontend\src\utils.js
export const APP_NAME = "Project Manager";
export const AFTER_AUTH_PATH = "/";
export const STATUSES = ["To Do", "In Progress", "Done"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const TONES = {
    neutral: "bg-ink/10 text-ink/80",
    info: "bg-accent/15 text-accent-ink",
    success: "bg-[#30a46c]/15 text-[#30a46c]",
    warning: "bg-[#f5a524]/15 text-[#c77d00]",
    danger: "bg-[#e5484d]/15 text-[#e5484d]",
};
export const STATUS_TONE = {
    "To Do": "neutral",
    "In Progress": "info",
    Done: "success",
};
export const PRIORITY_TONE = {
    Low: "neutral",
    Medium: "warning",
    High: "danger",
};
export const INPUT_CLASS =
    "w-full rounded-lg border border-ink/15 bg-bg px-3.5 py-2.5 text-base text-ink placeholder:text-ink/40 transition-colors focus:border-accent focus:outline-none aria-[invalid=true]:border-[#e5484d]";
export const cx = (...parts) => parts.filter(Boolean).join(" ");
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
const safe = (fn) => {
    try {
        return fn();
    } catch {
        return null;
    }
};
const storage = {
    get: (key) => safe(() => window.localStorage.getItem(key)),
    set: (key, value) => safe(() => window.localStorage.setItem(key, value)),
    remove: (key) => safe(() => window.localStorage.removeItem(key)),
};
const THEMES = ["dark", "light"];
export const themeStore = {
    get() {
        const value = storage.get("pm_theme");
        return THEMES.includes(value) ? value : null;
    },
    set(theme) {
        if (THEMES.includes(theme)) storage.set("pm_theme", theme);
    },
};
export const tokenStore = {
    get: () => storage.get("pm_token"),
    set: (token) => storage.set("pm_token", token),
    clear: () => storage.remove("pm_token"),
};
const pickMessage = (value) => {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return pickMessage(value[0]);
    if (value && typeof value === "object") return pickMessage(value.msg ?? value.message ?? value.detail);
    return "";
};
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
    if (!error) return fallback;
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