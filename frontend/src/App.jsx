// frontend\src\App.jsx
import { Navigate, Route, Routes } from "react-router-dom";
import Shell from "./layout/Shell";
import Home from "./pages/Home";

export default function App() {
    return (
        <Routes>
            <Route element={<Shell />}>
                <Route path="/" element={<Home />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}