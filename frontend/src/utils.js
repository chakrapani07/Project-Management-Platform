// frontend\src\utils.js
export const APP_NAME = "Project Manager";
export const STATUSES = ["Todo", "In Progress", "Completed"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const TONES = {
    gray: "bg-ink/8 text-ink-2",
    blue: "bg-accent-soft text-accent-ink",
    violet: "bg-violet/12 text-violet",
    green: "bg-success/12 text-success",
    amber: "bg-warning/12 text-warning",
    red: "bg-danger/8 text-danger",
};
export const STATUS_TONE = { Todo: "gray", "In Progress": "blue", Completed: "green" };
export const PRIORITY_TONE = { Low: "gray", Medium: "amber", High: "red" };
export const cx = (...parts) => parts.filter(Boolean).join(" ");
export const pluralize = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const themeStore = {
    get: () => {
        try {
            const value = localStorage.getItem("pm_theme");
            return value === "dark" || value === "light" ? value : null;
        } catch {
            return null;
        }
    },
    set: (value) => {
        try {
            localStorage.setItem("pm_theme", value);
        } catch {
            return;
        }
    },
};