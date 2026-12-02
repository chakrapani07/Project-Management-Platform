// frontend\src\hooks.js
import { useCallback, useEffect, useState } from "react";
import { APP_NAME, themeStore } from "./utils";

const currentTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export const useDocumentTitle = (title) =>
    useEffect(() => {
        if (title) document.title = `${title} · ${APP_NAME}`;
    }, [title]);

export function useTheme() {
    const [theme, setTheme] = useState(currentTheme);

    const apply = useCallback((next, persist) => {
        document.documentElement.dataset.theme = next;
        if (persist) themeStore.set(next);
        setTheme(next);
    }, []);

    const toggle = useCallback(() => apply(currentTheme() === "dark" ? "light" : "dark", true), [apply]);

    useEffect(() => {
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = (e) => {
            if (!themeStore.get()) apply(e.matches ? "dark" : "light", false);
        };
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, [apply]);

    return [theme, toggle];
}