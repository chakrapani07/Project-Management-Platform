// frontend\src\App.jsx
import { Navigate, Route, Routes } from "react-router-dom";
import Shell from "./layout/Shell";
import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

export default function App() {
    return (
        <Routes>
            <Route element={<Shell />}>
                <Route path="/" element={<Home />} />
            </Route>
            <Route element={<Shell footer={false} />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}