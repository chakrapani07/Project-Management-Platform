// src/layout/Shell.jsx
import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { PageLoader } from "../components/common";
import Footer from "./Footer";
import Nav from "./Nav";
function SkipLink() {
    return (
        <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
            Skip to content
        </a>
    );
}
export default function Shell({ footer = true, children }) {
    return (
        <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-bg text-ink">
            <SkipLink />
            <Nav />
            <Suspense fallback={<PageLoader />}>{children ?? <Outlet />}</Suspense>
            {footer && <Footer />}
        </div>
    );
}