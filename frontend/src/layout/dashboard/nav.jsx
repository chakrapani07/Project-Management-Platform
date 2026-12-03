// frontend\src\layout\dashboard\nav.jsx
import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Avatar from "../../components/Avatar";
import { Icon } from "../../components/Icon";
import { useAuth } from "../../hooks";
import { cx } from "../../utils";
import { DashboardBrand, ThemeControl, iconBtn, useSignOut } from "./sidebar";
function useBarScroll() {
    const [hidden, setHidden] = useState(false);
    useEffect(() => {
        let last = window.scrollY;
        let ticking = false;
        const update = () => {
            const y = window.scrollY;
            const delta = y - last;
            if (y < 64) {
                setHidden(false);
                last = y;
            } else if (Math.abs(delta) > 8) {
                setHidden(delta > 0);
                last = y;
            }
            ticking = false;
        };
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    return hidden;
}
export default function MobileNav() {
    const { user } = useAuth();
    const { signOut, loading } = useSignOut();
    const { pathname } = useLocation();
    const hidden = useBarScroll();
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const triggerRef = useRef(null);
    const panelId = useId();
    useEffect(() => {
        setOpen(false);
    }, [pathname]);
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            triggerRef.current?.focus();
        };
        const onDown = (event) => {
            if (!wrapRef.current?.contains(event.target)) setOpen(false);
        };
        const query = window.matchMedia("(min-width: 1024px)");
        const onChange = (event) => {
            if (event.matches) setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        query.addEventListener("change", onChange);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
            query.removeEventListener("change", onChange);
        };
    }, [open]);
    return (
        <header
            className={cx(
                "sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur transition-transform duration-300 ease-premium motion-reduce:transition-none lg:hidden",
                hidden && !open && "-translate-y-full"
            )}
        >
            <div ref={wrapRef} className="relative flex h-14 items-center justify-between px-3">
                <DashboardBrand imgClassName="h-8" />
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setOpen((value) => !value)}
                    aria-label="Account menu"
                    aria-expanded={open}
                    aria-controls={panelId}
                    className={cx(
                        "inline-grid size-10 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                        open && "ring-2 ring-accent"
                    )}
                >
                    <Avatar name={user?.name} size={36} />
                </button>
                {open && (
                    <div
                        id={panelId}
                        className="panel animate-pop absolute right-3 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)] origin-top-right space-y-2 p-2 shadow-lg"
                    >
                        <div className="flex items-center gap-3 px-2 py-2">
                            <Avatar name={user?.name} size={44} />
                            <div className="flex min-w-0 flex-col leading-tight">
                                <span className="truncate text-meta font-semibold text-ink">{user?.name}</span>
                                <span className="truncate text-xs text-muted">{user?.email}</span>
                            </div>
                        </div>
                        <div className="space-y-2 border-t border-line pt-2">
                            <ThemeControl />
                            <button
                                type="button"
                                onClick={signOut}
                                disabled={loading}
                                className={iconBtn("md", true, "h-10 w-full justify-start gap-3 px-3 text-sm font-medium", "inline-row")}
                            >
                                <Icon name="logout" size={18} />
                                {loading ? "Signing out" : "Sign out"}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
}