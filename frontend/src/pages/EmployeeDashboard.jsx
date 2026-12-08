
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import api from "../services/api";
import Navbar from "../components/Navbar";
import { setBalance, setLeaves } from "../features/leaveSlice";

const EmployeeDashboard = () => {
    const dispatch = useDispatch();

    const { balance, leaves } = useSelector(
        (state) => state.leave
    );

    const [form, setForm] = useState({
        leave_type_id: "2",
        start_date: "",
        end_date: "",
        reason: ""
    });

    const [loading, setLoading] = useState(false);

    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    // Load employee data
    const loadData = async () => {
        try {
            const [balanceRes, leavesRes] = await Promise.all([
                api.get("/leaves/balance"),
                api.get("/leaves/my-leaves")
            ]);

            dispatch(setBalance(balanceRes.data.balance));
            dispatch(setLeaves(leavesRes.data.leaves));

        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                "Unable to load dashboard"
            );
        }
    };

    useEffect(() => {
        loadData();
    }, []);       //updater function which load new data//

    // Apply for leave
    const handleApply = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            const response = await api.post("/leaves/apply", {
                ...form,
                leave_type_id: Number(form.leave_type_id)
            });

            toast.success(
                `Leave applied successfully! ${response.data.total_working_days} working days requested.`
            );

            setForm({
                leave_type_id: "2",
                start_date: "",
                end_date: "",
                reason: ""
            });

            await loadData();

        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                "Unable to apply for leave"
            );

        } finally {
            setLoading(false);
        }
    };

    // Cancel leave
    const handleCancel = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this leave?")) {
            return;
        }

        try {
            await api.put(`/leaves/cancel/${id}`);

            toast.success("Leave cancelled successfully!");

            await loadData();

        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                "Unable to cancel leave"
            );
        }
    };

    return (
        <>
            <Navbar />

            <main className="container py-4">

                <div className="mb-4">
                    <h2 className="fw-bold">Employee Dashboard</h2>
                    <p className="text-muted">
                        Manage your leave applications and balances.
                    </p>
                </div>

                {/* Leave balance cards */}
                <div className="row g-3 mb-4">
                    {[
                        {
                            name: "Casual Leave",
                            value: balance?.casual_leave
                        },
                        {
                            name: "Sick Leave",
                            value: balance?.sick_leave
                        },
                        {
                            name: "Annual Leave",
                            value: balance?.annual_leave
                        }
                    ].map((item) => (
                        <div className="col-md-4" key={item.name}>
                            <div className="card dashboard-card shadow-sm border-0">
                                <div className="card-body">
                                    <p className="text-muted mb-2">
                                        {item.name}
                                    </p>

                                    <h2 className="fw-bold mb-0">
                                        {item.value ?? "..."}
                                        <small className="fs-6 text-muted">
                                            {" "}days
                                        </small>
                                    </h2>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="row g-4">

                    {/* Apply leave form */}
                    <div className="col-lg-4">
                        <div className="card shadow-sm border-0">
                            <div className="card-body p-4">

                                <h5 className="fw-bold mb-3">
                                    Apply for Leave
                                </h5>

                                <form onSubmit={handleApply}>

                                    <label className="form-label">
                                        Leave type
                                    </label>

                                    <select
                                        className="form-select mb-3"
                                        value={form.leave_type_id}
                                        onChange={(e) => setForm({
                                            ...form,
                                            leave_type_id: e.target.value
                                        })}
                                    >
                                        <option value="2">Casual Leave</option>
                                        <option value="1">Sick Leave</option>
                                        <option value="3">Annual Leave</option>
                                    </select>

                                    <label className="form-label">
                                        Start date
                                    </label>

                                    <input
                                        type="date"
                                        className="form-control mb-3"
                                        value={form.start_date}
                                        min={today}
                                        onChange={(e) => setForm({
                                            ...form,
                                            start_date: e.target.value,
                                            end_date: ""
                                        })}
                                        required
                                    />

                                    <label className="form-label">
                                        End date
                                    </label>

                                    <input
                                        type="date"
                                        className="form-control mb-3"
                                        value={form.end_date}
                                        min={form.start_date || today}
                                        onChange={(e) => setForm({
                                            ...form,
                                            end_date: e.target.value
                                        })}
                                        required
                                    />

                                    <small className="text-muted d-block mb-3">
                                        Weekends and public holidays are excluded
                                        from leave balance deduction.
                                    </small>

                                    <label className="form-label">
                                        Reason
                                    </label>

                                    <textarea
                                        className="form-control mb-3"
                                        rows="3"
                                        value={form.reason}
                                        onChange={(e) => setForm({
                                            ...form,
                                            reason: e.target.value
                                        })}
                                        placeholder="Enter reason for leave"
                                        required
                                    />

                                    <button
                                        className="btn btn-primary w-100"
                                        disabled={loading}
                                    >
                                        {loading
                                            ? "Submitting..."
                                            : "Submit Application"}
                                    </button>

                                </form>
                            </div>
                        </div>
                    </div>

                    {/* Leave history */}
                    <div className="col-lg-8">
                        <div className="card shadow-sm border-0">
                            <div className="card-body p-4">

                                <h5 className="fw-bold mb-3">
                                    My Leave Requests
                                </h5>

                                <div className="table-responsive">
                                    <table className="table align-middle">

                                        <thead>
                                            <tr>
                                                <th>Type</th>
                                                <th>Start</th>
                                                <th>End</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {leaves.map((leave) => (
                                                <tr key={leave.id}>
                                                    <td>{leave.leave_type}</td>

                                                    <td>
                                                        {new Date(leave.start_date)
                                                            .toLocaleDateString("en-IN")}
                                                    </td>

                                                    <td>
                                                        {new Date(leave.end_date)
                                                            .toLocaleDateString("en-IN")}
                                                    </td>

                                                    <td>
                                                        <span className={`badge status-${leave.status}`}>
                                                            {leave.status}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {leave.status === "pending" && (
                                                            <button
                                                                className="btn btn-sm btn-outline-danger"
                                                                onClick={() => handleCancel(leave.id)}
                                                            >
                                                                Cancel
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}

                                            {leaves.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan="5"
                                                        className="text-center text-muted py-4"
                                                    >
                                                        No leave requests found
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>

                                    </table>
                                </div>

                            </div>
                        </div>
                    </div>

                </div>
            </main>
        </>
    );
};

export default EmployeeDashboard;
