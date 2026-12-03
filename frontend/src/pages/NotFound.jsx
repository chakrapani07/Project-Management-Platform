// frontend\src\pages\NotFound.jsx
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../components/common";
import { useAuth, useDocumentTitle } from "../hooks";
import { btn } from "../utils";
export default function NotFound() {
    const { isAuthenticated } = useAuth();
    const { pathname, key } = useLocation();
    const navigate = useNavigate();
    useDocumentTitle("Page not found");
    return (
        <section
            aria-labelledby="not-found-title"
            className="mx-auto flex w-full max-w-lg animate-rise flex-col items-center gap-3 py-8 text-center motion-reduce:animate-none sm:py-12"
        >
            <p aria-hidden="true" className="text-7xl font-extrabold leading-none tracking-tighter text-accent-ink tabular-nums sm:text-8xl">
                404
            </p>
            <h1 id="not-found-title" className="mt-2 text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Page not found
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted sm:text-base">
                The page you are looking for doesn't exist or may have been moved.
            </p>
            <code className="max-w-full break-all rounded-control border border-line bg-surface-2 px-3 py-1.5 text-xs text-muted">
                {pathname}
            </code>
            <div className="mt-4 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                <Link to={isAuthenticated ? "/dashboard" : "/"} className={btn("primary", "md", "justify-center")}>
                    <Icon name={isAuthenticated ? "dashboard" : "arrowLeft"} size={16} />
                    {isAuthenticated ? "Back to dashboard" : "Back to home"}
                </Link>
                {key !== "default" && (
                    <button type="button" className={btn("secondary", "md", "justify-center")} onClick={() => navigate(-1)}>
                        Go back
                    </button>
                )}
            </div>
        </section>
    );
}