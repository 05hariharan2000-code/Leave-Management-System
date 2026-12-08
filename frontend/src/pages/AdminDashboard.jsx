
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import api from "../services/api";
import Navbar from "../components/Navbar";

const AdminDashboard = () => {
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);

    // Load all leave requests
    const loadLeaves = async () => {
        try {
            const res = await api.get("/leaves/all");
            setLeaves(res.data.leaves);
        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                "Unable to load requests"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLeaves();
    }, []);

    // Approve or reject leave
    const handleReview = async (id, action) => {
        const review_comment = window.prompt(
            action === "approve"
                ? "Enter approval comment (optional):"
                : "Enter rejection reason:"
        );

        if (review_comment === null) return;

        if (action === "reject" && !review_comment.trim()) {
            toast.warning("Please provide a rejection reason");
            return;
        }

        try {
            const res = await api.put(`/leaves/${action}/${id}`, {
                review_comment
            });

            if (action === "approve") {
                toast.success(
                    `Leave approved successfully! ${res.data.total_days_deducted} working days deducted.`
                );
            } else {
                toast.success("Leave rejected successfully!");
            }

            await loadLeaves();  

        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                `Unable to ${action} leave`
            );
        }
    };

    // Dashboard statistics   display the length //
    const pending = leaves.filter(
        (leave) => leave.status === "pending"
    ).length;

    const approved = leaves.filter(
        (leave) => leave.status === "approved"
    ).length;

    const rejected = leaves.filter(
        (leave) => leave.status === "rejected"
    ).length;

    return (
        <>
            <Navbar />

            <main className="container py-4">

                {/* Dashboard heading */}
                <div className="mb-4">
                    <h2 className="fw-bold">Admin Dashboard</h2>
                    <p className="text-muted">
                        Review and manage employee leave applications.
                    </p>
                </div>

                {/* Dashboard statistics */}
                <div className="row g-3 mb-4">
                    {[
                        { title: "Total Requests", value: leaves.length },
                        { title: "Pending", value: pending },
                        { title: "Approved", value: approved },
                        { title: "Rejected", value: rejected }
                    ].map((item) => (
                        <div className="col-6 col-lg-3" key={item.title}>
                            <div className="card dashboard-card shadow-sm border-0">
                                <div className="card-body">
                                    <p className="text-muted mb-1">
                                        {item.title}
                                    </p>

                                    <h3 className="fw-bold mb-0">
                                        {item.value}
                                    </h3>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Leave applications table */}
                <div className="card shadow-sm border-0">
                    <div className="card-body p-4">

                        <h5 className="fw-bold mb-3">
                            All Leave Applications
                        </h5>

                        {loading ? (
                            <p>Loading leave requests...</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="table align-middle">

                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Department</th>
                                            <th>Type</th>
                                            <th>Dates</th>
                                            <th>Status</th>
                                            <th>Review</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {leaves.map((leave) => (
                                            <tr key={leave.id}>

                                                <td>
                                                    <strong>
                                                        {leave.employee_name}
                                                    </strong>

                                                    <div className="small text-muted">
                                                        {leave.email}
                                                    </div>
                                                </td>

                                                <td>
                                                    {leave.department || "-"}
                                                </td>

                                                <td>
                                                    {leave.leave_type}
                                                </td>

                                                <td>
                                                    {new Date(
                                                        leave.start_date
                                                    ).toLocaleDateString("en-IN")}

                                                    <br />

                                                    {new Date(
                                                        leave.end_date
                                                    ).toLocaleDateString("en-IN")}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`badge status-${leave.status}`}
                                                    >
                                                        {leave.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    {leave.status === "pending" ? (
                                                        <div className="d-flex gap-2">

                                                            <button
                                                                className="btn btn-sm btn-success"
                                                                onClick={() =>
                                                                    handleReview(
                                                                        leave.id,
                                                                        "approve"
                                                                    )
                                                                }
                                                            >
                                                                Approve
                                                            </button>

                                                            <button
                                                                className="btn btn-sm btn-danger"
                                                                onClick={() =>
                                                                    handleReview(
                                                                        leave.id,
                                                                        "reject"
                                                                    )
                                                                }
                                                            >
                                                                Reject
                                                            </button>

                                                        </div>
                                                    ) : (
                                                        <small className="text-muted">
                                                            {leave.review_comment || "-"}
                                                        </small>
                                                    )}
                                                </td>

                                            </tr>
                                        ))}

                                        {!leaves.length && (
                                            <tr>
                                                <td
                                                    colSpan="6"
                                                    className="text-center py-4"
                                                >
                                                    No leave applications found
                                                </td>
                                            </tr>
                                        )}

                                    </tbody>
                                </table>
                            </div>
                        )}

                    </div>
                </div>

            </main>
        </>
    );
};

export default AdminDashboard;
