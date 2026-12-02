// frontend\src\layout\Shell.jsx
import { Outlet } from "react-router-dom";
import Footer from "./Footer";
import Nav from "./Nav";

const SkipLink = ({ href }) => (
    <a
        href={href}
        className="absolute left-3 top-3 z-[100] -translate-y-20 rounded-control bg-accent px-4 py-2 text-sm font-medium text-white shadow-float transition-transform duration-200 focus:translate-y-0 motion-reduce:transition-none"
    >
        Skip to content
    </a>
);

export default function Shell() {
    return (
        <div className="min-h-dvh w-full overflow-x-clip bg-bg text-ink">
            <SkipLink href="#main" />
            <Nav />
            <Outlet />
            <Footer />
        </div>
    );
}