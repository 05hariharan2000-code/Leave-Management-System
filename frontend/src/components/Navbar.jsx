
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/authSlice";

const Navbar = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const employee = useSelector((state) => state.auth.employee);

    const handleLogout = () => {
        dispatch(logout());
        navigate("/login");
    };

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark px-4">
            <Link className="navbar-brand fw-bold" to="/dashboard">
                LeaveTracker
            </Link>

            <div className="ms-auto d-flex align-items-center gap-3">
                {employee && (
                    <span className="text-white">
                        {employee.name} ({employee.role})
                    </span>
                )}

                <button
                    className="btn btn-outline-light btn-sm"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
