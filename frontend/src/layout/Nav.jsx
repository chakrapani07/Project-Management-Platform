// src/layout/Nav.jsx
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Icon } from "../components/common";
import { useTheme } from "../hooks";
import { APP_NAME, btn, cx } from "../utils";
export const CONTAINER = "mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10 2xl:px-16";
export const NAV_LINKS = [["#features", "Features"], ["#how-it-works", "How it works"]];
export const CTA = { to: "/register", label: "Get started", secondary: { to: "/login", label: "Sign in" } };
export const BrandLink = ({ to, size = 32, loading = "eager", className }) => (
    <Link to={to} className={cx("flex min-w-0 shrink-0 items-center rounded-control", className)} aria-label={APP_NAME}>
        <img
            src="/logo.webp" alt={APP_NAME} height={size} loading={loading} decoding="async" draggable="false"
            style={{ height: size }}
            className="block w-auto max-w-full select-none object-contain"
        />
    </Link>
);
export function NavAnchor({ to, ...props }) {
    const { pathname } = useLocation();
    if (!to.startsWith("#")) return <Link to={to} {...props} />;
    return pathname === "/" ? <a href={to} {...props} /> : <Link to={`/${to}`} {...props} />;
}
const ICON_BUTTON = "grid size-10 place-items-center rounded-control text-muted transition-colors hover:bg-hover hover:text-ink";
const MENU_ITEM = "flex w-full items-center rounded-control px-3 py-3 text-sm font-medium leading-5 text-ink-2 transition-colors hover:bg-hover hover:text-ink";
function ThemeToggle({ dark, onToggle, className }) {
    return (
        <button
            type="button" onClick={onToggle} className={cx(ICON_BUTTON, className)}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}
        >
            <Icon name={dark ? "sun" : "moon"} size={19} />
        </button>
    );
}
export default function Nav() {
    const [open, setOpen] = useState(false);
    const [theme, toggleTheme] = useTheme();
    const dark = theme === "dark";
    const ref = useRef(null);
    const close = () => setOpen(false);
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
        const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [open]);
    return (
        <header ref={ref} className="sticky top-0 z-30 w-full bg-bg/90 backdrop-blur-xl">
            <div className={cx(CONTAINER, "flex items-center justify-between gap-3 py-3.5")}>
                <BrandLink to="/" />
                <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
                    {NAV_LINKS.map(([to, label]) => (
                        <NavAnchor
                            key={to} to={to}
                            className="rounded-control px-3.5 py-2 text-sm font-medium leading-5 text-muted transition-colors hover:bg-hover hover:text-ink"
                        >
                            {label}
                        </NavAnchor>
                    ))}
                </nav>
                <div className="flex items-center gap-1.5 2xl:gap-2">
                    <ThemeToggle dark={dark} onToggle={toggleTheme} className="hidden md:grid" />
                    <Link to={CTA.secondary.to} className={btn("ghost", "sm", "hidden sm:inline-flex")}>{CTA.secondary.label}</Link>
                    <Link to={CTA.to} className={btn("primary", "sm", "hidden sm:inline-flex")}>{CTA.label}</Link>
                    <button
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        aria-expanded={open}
                        aria-controls="mobile-menu"
                        aria-label={open ? "Close menu" : "Open menu"}
                        className={cx(ICON_BUTTON, "md:hidden")}
                    >
                        <Icon name={open ? "x" : "menu"} size={20} />
                    </button>
                </div>
            </div>
            {open && (
                <div id="mobile-menu" className="absolute right-2 top-full mt-1 w-44 sm:right-3 md:hidden">
                    <nav
                        aria-label="Mobile"
                        className="animate-rise rounded-2xl border border-line bg-surface p-1.5 shadow-xl shadow-black/40 motion-reduce:animate-none"
                    >
                        {NAV_LINKS.map(([to, label]) => (
                            <NavAnchor key={to} to={to} onClick={close} className={MENU_ITEM}>
                                {label}
                            </NavAnchor>
                        ))}
                        <Link to={CTA.secondary.to} onClick={close} className={cx(MENU_ITEM, "sm:hidden")}>
                            {CTA.secondary.label}
                        </Link>
                        <Link to={CTA.to} onClick={close} className={cx(MENU_ITEM, "font-semibold text-accent-ink sm:hidden")}>
                            {CTA.label}
                        </Link>
                        <div className="my-1.5 border-t border-line" role="separator" />
                        <button
                            type="button"
                            onClick={toggleTheme}
                            className={MENU_ITEM}
                            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                        >
                            {dark ? "Light" : "Dark"}
                        </button>
                    </nav>
                </div>
            )}
        </header>
    );
}