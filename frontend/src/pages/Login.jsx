
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import api from "../services/api";
import { loginSuccess } from "../features/authSlice";

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await api.post("/auth/login", {
                email,
                password
            });

            dispatch(loginSuccess(res.data));

            if (res.data.employee.role === "admin") {
                navigate("/admin");
            } else {
                navigate("/dashboard");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="card auth-card shadow border-0">
                <div className="card-body p-4 p-md-5">
                    <h2 className="fw-bold text-center">Welcome Back</h2>
                    <p className="text-muted text-center mb-4">
                        Sign in to your LeaveFlow account
                    </p>

                    {error && (
                        <div className="alert alert-danger">{error}</div>
                    )}

                    <form onSubmit={handleLogin}>
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            className="form-control mb-3"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-control mb-4"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button
                            className="btn btn-primary w-100"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Login"}
                        </button>
                    </form>

                    <p className="text-center mt-4 mb-0">
                        New employee? <Link to="/register">Create account</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
