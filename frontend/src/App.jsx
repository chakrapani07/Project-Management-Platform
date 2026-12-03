// frontend\src\App.jsx
import { lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import ErrorState from "./components/ErrorState";
import PageLoader from "./components/Loader";
import { useAuth } from "./hooks";
import DashboardShell from "./layout/dashboard/shell";
import Shell from "./layout/Shell";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import { safeRedirect } from "./utils";
const Dashboard = lazy(() => import("./pages/dashboard/dashboard"));
function ProtectedRoute({ children }) {
    const { status, sessionError, retrySession } = useAuth();
    const location = useLocation();
    if (status === "loading") return <PageLoader label="Checking your session…" fullscreen />;
    if (status === "error") return <ErrorState error={sessionError} onRetry={retrySession} backTo="/" fullscreen />;
    if (status === "anonymous") return <Navigate to="/login" replace state={{ from: location }} />;
    return children;
}
function PublicOnlyRoute({ children }) {
    const { status } = useAuth();
    const location = useLocation();
    if (status === "loading") return <PageLoader label="Checking your session…" fullscreen />;
    if (status === "authenticated") return <Navigate to={safeRedirect(location.state?.from)} replace />;
    return children;
}
function CatchAll() {
    const { status } = useAuth();
    if (status === "loading") return <PageLoader label="Checking your session…" fullscreen />;
    return (
        <Shell footer={false}>
            <main id="main" tabIndex={-1} className="flex flex-1 items-center justify-center px-4 py-12 outline-none">
                <NotFound />
            </main>
        </Shell>
    );
}
export default function App() {
    return (
        <Routes>
            <Route element={<Shell />}>
                <Route path="/" element={<Home />} />
            </Route>
            <Route
                element={
                    <PublicOnlyRoute>
                        <Shell footer={false} />
                    </PublicOnlyRoute>
                }
            >
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
            </Route>
            <Route
                element={
                    <ProtectedRoute>
                        <DashboardShell />
                    </ProtectedRoute>
                }
            >
                <Route path="/dashboard" element={<Dashboard />} />
            </Route>
            <Route path="*" element={<CatchAll />} />
        </Routes>
    );
}