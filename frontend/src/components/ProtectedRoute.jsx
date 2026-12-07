
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const ProtectedRoute = ({ adminOnly = false }) => {
    const { token, employee } = useSelector(
        (state) => state.auth
    );

    if (!token || !employee) {
        return <Navigate to="/login" replace />;
    }

    if (adminOnly && employee.role !== "admin") {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
