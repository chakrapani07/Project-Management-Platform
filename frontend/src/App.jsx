// src/App.jsx
import { lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ErrorState, PageLoader } from "./components/common";
import { useAuth } from "./hooks";
import DashboardShell from "./layout/dashboard/shell";
import Shell from "./layout/Shell";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { createStore, noop, safeRedirect } from "./utils";
const reloadFlag = createStore("pm_chunk_reload", "sessionStorage");
const lazyRoute = (load) =>
    lazy(() =>
        load().then(
            (module) => {
                reloadFlag.clear();
                return module;
            },
            (error) => {
                const alreadyRetried = reloadFlag.get() === "1";
                if (alreadyRetried || !reloadFlag.set("1")) throw error;
                window.location.reload();
                return new Promise(noop);
            }
        )
    );
const Login = lazyRoute(() => import("./pages/auth/Login"));
const Register = lazyRoute(() => import("./pages/auth/Register"));
const Dashboard = lazyRoute(() => import("./pages/dashboard/dashboard"));
const Projects = lazyRoute(() => import("./pages/dashboard/project"));
const ProjectDetails = lazyRoute(() => import("./pages/dashboard/projectdetails"));
const Tasks = lazyRoute(() => import("./pages/dashboard/task"));
const TaskDetail = lazyRoute(() =>
    import("./pages/dashboard/task").then((m) => ({ default: m.TaskDetail }))
);
const SessionLoader = () => <PageLoader label="Checking your session…" fullscreen />;
function ProtectedRoute({ children }) {
    const { status, sessionError, retrySession } = useAuth();
    const location = useLocation();
    if (status === "loading") return <SessionLoader />;
    if (status === "error") return <ErrorState error={sessionError} onRetry={retrySession} backTo="/" fullscreen />;
    if (status === "anonymous") return <Navigate to="/login" replace state={{ from: location }} />;
    return children;
}
function PublicOnlyRoute({ children }) {
    const { status } = useAuth();
    const location = useLocation();
    if (status === "loading") return <SessionLoader />;
    if (status === "authenticated") return <Navigate to={safeRedirect(location.state?.from)} replace />;
    return children;
}
function CatchAll() {
    const { status } = useAuth();
    if (status === "loading") return <SessionLoader />;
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
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:projectId" element={<ProjectDetails />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/tasks/:taskId" element={<TaskDetail />} />
            </Route>
            <Route path="*" element={<CatchAll />} />
        </Routes>
    );
}