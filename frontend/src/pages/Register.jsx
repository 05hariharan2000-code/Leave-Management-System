
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

const Register = () => {
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        department: ""
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            await api.post("/auth/register", form);
            setSuccess("Registration successful! Please log in.");

            setTimeout(() => navigate("/login"), 1200);
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="card auth-card shadow border-0">
                <div className="card-body p-4 p-md-5">
                    <h2 className="fw-bold text-center">Create Account</h2>
                    <p className="text-muted text-center mb-4">
                        Register as a new employee
                    </p>

                    {error && <div className="alert alert-danger">{error}</div>}
                    {success && <div className="alert alert-success">{success}</div>}

                    <form onSubmit={handleRegister}>
                        <label className="form-label">Full name</label>
                        <input
                            className="form-control mb-3"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                        />

                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            className="form-control mb-3"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />

                        <label className="form-label">Department</label>
                        <input
                            className="form-control mb-3"
                            name="department"
                            value={form.department}
                            onChange={handleChange}
                        />

                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-control mb-4"
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            minLength={6}
                            required
                        />

                        <button
                            className="btn btn-primary w-100"
                            disabled={loading}
                        >
                            {loading ? "Creating account..." : "Register"}
                        </button>
                    </form>

                    <p className="text-center mt-4 mb-0">
                        Already registered? <Link to="/login">Login</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
