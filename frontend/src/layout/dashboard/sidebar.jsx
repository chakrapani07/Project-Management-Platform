// frontend\src\layout\dashboard\sidebar.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import Avatar from "../../components/Avatar";
import { Icon } from "../../components/Icon";
import Skeleton from "../../components/Skeleton";
import { prefetch, useAuth, useFetch, useTheme } from "../../hooks";
import { dashboardApi, projectsApi } from "../../services/api";
import { APP_NAME, NAV_ITEMS, createStore, cx } from "../../utils";
const HIDE = "lg:group-data-[collapsed=true]/sb:hidden";
const LABEL = "lg:group-data-[collapsed=true]/sb:sr-only";
const CENTER = "lg:group-data-[collapsed=true]/sb:justify-center lg:group-data-[collapsed=true]/sb:px-0";
const STACK = "lg:group-data-[collapsed=true]/sb:flex-col lg:group-data-[collapsed=true]/sb:items-center";
const SECTION_LABEL = "px-3 pb-1.5 pt-1 text-xs font-medium tracking-wide text-muted/70";
const ROW =
    "group/item relative flex w-full shrink-0 select-none items-center rounded-control text-left font-medium transition-[background-color,color,transform] duration-150 focus-visible:-outline-offset-2 active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100";
const ITEM = cx(
    ROW,
    "h-10 gap-3 px-2.5 text-sm text-muted hover:bg-hover hover:text-ink",
    "aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent-ink aria-[current=page]:ring-1 aria-[current=page]:ring-inset aria-[current=page]:ring-accent/15",
    CENTER
);
const SUB = cx(
    ROW,
    "h-9 gap-2.5 px-3 text-[13px] text-muted hover:bg-hover hover:text-ink",
    "aria-[current=page]:bg-hover aria-[current=page]:font-semibold aria-[current=page]:text-ink",
    CENTER
);
const NAV_ICON =
    "grid size-7 shrink-0 place-items-center rounded-lg text-current transition-[background-color,color,box-shadow] duration-200 motion-reduce:transition-none group-aria-[current=page]/item:bg-accent group-aria-[current=page]/item:text-white group-aria-[current=page]/item:shadow-card";
const RAIL_DIVIDER = <span aria-hidden="true" className="mx-2 my-2 hidden h-px shrink-0 bg-line lg:group-data-[collapsed=true]/sb:block" />;
const THEMES = [["light", "sun", "Light"], ["dark", "moon", "Dark"]];
const SIDEBAR_PROJECTS = 5;
const collapseStore = createStore("pm_sidebar_collapsed");
const WARM = {
    "/dashboard": () => prefetch("dashboard", dashboardApi.stats),
};
export const warm = (to) => WARM[to]?.();
export const iconBtn = (size = "md", danger = false, extra, display = "inline-grid") =>
    cx(
        display,
        "shrink-0 place-items-center rounded-control text-muted transition-colors disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none",
        size === "sm" ? "size-9" : "size-10",
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-hover hover:text-ink",
        extra
    );
export function DashboardBrand({ className, imgClassName }) {
    return (
        <Link
            to="/dashboard"
            aria-label={`${APP_NAME} dashboard`}
            className={cx("flex shrink-0 items-center overflow-hidden rounded-control lg:group-data-[collapsed=true]/sb:w-9", className)}
        >
            <img
                src="/logo.webp"
                alt={APP_NAME}
                decoding="async"
                draggable={false}
                className={cx("block h-9 w-auto max-w-none shrink-0", imgClassName)}
            />
        </Link>
    );
}
export function ThemeControl() {
    const [theme, toggle] = useTheme();
    const dark = theme === "dark";
    return (
        <>
            <div role="group" aria-label="Theme" className={cx("flex rounded-control bg-hover p-0.5", HIDE)}>
                {THEMES.map(([id, icon, label]) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={theme === id}
                        onClick={() => theme !== id && toggle()}
                        className="inline-row h-9 flex-1 justify-center rounded-md text-xs font-medium text-muted transition duration-150 hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-card motion-reduce:transition-none"
                    >
                        <Icon name={icon} size={14} />
                        {label}
                    </button>
                ))}
            </div>
            <button
                type="button"
                onClick={toggle}
                className={iconBtn("md", false, undefined, "hidden lg:group-data-[collapsed=true]/sb:inline-grid")}
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                title={dark ? "Light mode" : "Dark mode"}
            >
                <Icon name={dark ? "sun" : "moon"} size={18} />
            </button>
        </>
    );
}
export function useSidebarCollapsed() {
    const [collapsed, setCollapsed] = useState(() => collapseStore.get() === "1");
    useEffect(() => {
        collapseStore.set(collapsed ? "1" : "0");
    }, [collapsed]);
    const toggle = useCallback(() => setCollapsed((c) => !c), []);
    return [collapsed, toggle];
}
export function useSignOut() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const signOut = useCallback(async () => {
        setLoading(true);
        navigate("/", { replace: true });
        try {
            await logout();
        } finally {
            setLoading(false);
        }
    }, [logout, navigate]);
    return { signOut, loading };
}
function ProjectLinks({ collapsed }) {
    const { pathname } = useLocation();
    const { data, loading, reload } = useFetch(["sidebar-projects"], (signal) => projectsApi.list({ page: 1, limit: SIDEBAR_PROJECTS }, signal));
    const prev = useRef(pathname);
    useEffect(() => {
        if (prev.current === pathname) return;
        const touched = prev.current.startsWith("/projects") || pathname.startsWith("/projects");
        prev.current = pathname;
        if (touched) reload();
    }, [pathname, reload]);
    if (!data && loading) {
        return (
            <>
                {RAIL_DIVIDER}
                <span className={cx(SECTION_LABEL, "mt-4", HIDE)}>Projects</span>
                {[0, 1, 2].map((i) => (
                    <div key={i} className={cx("flex h-9 items-center gap-2.5 px-3", CENTER)} aria-hidden="true">
                        <Skeleton className="size-5 shrink-0" />
                        <Skeleton className={cx("h-3 flex-1", HIDE)} />
                    </div>
                ))}
            </>
        );
    }
    const items = Array.isArray(data) ? data : data?.items ?? [];
    if (!items.length) return null;
    return (
        <>
            {RAIL_DIVIDER}
            <span className={cx(SECTION_LABEL, "mt-4", HIDE)}>Projects</span>
            {items.map((p) => (
                <NavLink key={p.id} to={`/projects/${encodeURIComponent(p.id)}`} className={SUB} title={collapsed ? p.name : undefined}>
                    <Avatar name={p.name} size={20} square />
                    <span className={cx("truncate", LABEL)}>{p.name}</span>
                </NavLink>
            ))}
        </>
    );
}
export function Sidebar({ collapsed, onToggleCollapse }) {
    const { user } = useAuth();
    const { signOut, loading } = useSignOut();
    const tip = (label) => (collapsed ? label : undefined);
    return (
        <aside
            id="sidebar"
            aria-label="Sidebar"
            data-collapsed={collapsed ? "true" : "false"}
            className="group/sb sticky top-0 hidden h-dvh flex-col overflow-hidden overscroll-contain border-r border-line bg-surface p-3 lg:flex"
        >
            <div className={cx("flex items-center justify-between gap-2 px-1 lg:group-data-[collapsed=true]/sb:gap-1 lg:group-data-[collapsed=true]/sb:px-0", STACK)}>
                <DashboardBrand className="py-1.5" />
                <button
                    type="button"
                    className={iconBtn("sm")}
                    onClick={onToggleCollapse}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    aria-expanded={!collapsed}
                    aria-controls="sidebar"
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <Icon name="panelLeft" size={18} />
                </button>
            </div>
            <nav className="-mx-3 mt-4 flex flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 py-1 [scrollbar-width:thin]" aria-label="Main">
                <span className={cx(SECTION_LABEL, HIDE)}>Workspace</span>
                {NAV_ITEMS.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={ITEM}
                        title={tip(item.label)}
                        onMouseEnter={() => warm(item.to)}
                        onFocus={() => warm(item.to)}
                    >
                        <span className={NAV_ICON}>
                            <Icon name={item.icon} size={17} />
                        </span>
                        <span className={cx("truncate", LABEL)}>{item.label}</span>
                    </NavLink>
                ))}
                <ProjectLinks collapsed={collapsed} />
            </nav>
            <div className="mt-3 flex flex-col gap-2.5 border-t border-line pt-3 lg:group-data-[collapsed=true]/sb:items-center">
                <ThemeControl />
                <div
                    className={cx(
                        "flex w-full items-center gap-2.5 rounded-2xl border border-line bg-surface-2 p-2",
                        "lg:group-data-[collapsed=true]/sb:border-transparent lg:group-data-[collapsed=true]/sb:bg-transparent lg:group-data-[collapsed=true]/sb:p-0",
                        STACK
                    )}
                >
                    <Avatar name={user?.name} size={36} />
                    <div className={cx("flex min-w-0 flex-1 flex-col leading-tight", LABEL)}>
                        <span className="truncate text-meta font-semibold text-ink" title={user?.name}>{user?.name}</span>
                        <span className="truncate text-xs text-muted" title={user?.email}>{user?.email}</span>
                    </div>
                    <button
                        type="button"
                        className={iconBtn("sm", true)}
                        onClick={signOut}
                        disabled={loading}
                        aria-label={loading ? "Signing out" : "Sign out"}
                        title="Sign out"
                    >
                        <Icon name="logout" size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
}