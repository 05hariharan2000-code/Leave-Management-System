
import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";

import Login from "./pages/Login";
import Register from "./pages/Register";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
    const { token, employee } = useSelector((state) => state.auth);

    return (
        <Routes>
            <Route
                path="/"
                element={
                    !token ? (
                        <Navigate to="/login" replace />
                    ) : employee?.role === "admin" ? (
                        <Navigate to="/admin" replace />
                    ) : (
                        <Navigate to="/dashboard" replace />
                    )
                }
            />

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
                <Route
                    path="/dashboard"
                    element={<EmployeeDashboard />}
                />
            </Route>

            <Route element={<ProtectedRoute adminOnly />}>
                <Route
                    path="/admin"
                    element={<AdminDashboard />}
                />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
