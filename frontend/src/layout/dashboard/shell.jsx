// frontend\src\layout\dashboard\shell.jsx
import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import ErrorBoundary from "../../components/ErrorBoundary";
import PageLoader from "../../components/Loader";
import BottomNav from "./bottomnav";
import MobileNav from "./nav";
import { Sidebar, useSidebarCollapsed } from "./sidebar";
export default function DashboardShell({ children }) {
    const { pathname } = useLocation();
    const [collapsed, toggleCollapsed] = useSidebarCollapsed();
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname]);
    return (
        <div
            className="min-h-dvh bg-bg text-ink lg:grid lg:transition-[grid-template-columns] lg:duration-300 lg:ease-premium motion-reduce:transition-none"
            style={{ gridTemplateColumns: collapsed ? "72px minmax(0,1fr)" : "264px minmax(0,1fr)" }}
        >
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-body focus:font-medium focus:text-ink focus:shadow-lg"
            >
                Skip to content
            </a>
            <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
            <div className="flex min-w-0 flex-col">
                <MobileNav />
                <main
                    id="main"
                    tabIndex={-1}
                    className="flex-1 px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:px-10 lg:py-8 lg:pb-8"
                >
                    <div className="mx-auto w-full max-w-7xl">
                        <ErrorBoundary resetKey={pathname}>
                            <Suspense fallback={<PageLoader />}>
                                {children ?? <Outlet />}
                            </Suspense>
                        </ErrorBoundary>
                    </div>
                </main>
            </div>
            <BottomNav />
        </div>
    );
}