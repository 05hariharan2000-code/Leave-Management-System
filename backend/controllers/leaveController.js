import pool from "../config/db.js";

export const applyLeave = async (req, res) => {
    try {
        const { leave_type_id, start_date, end_date, reason } = req.body;

        // Validate required fields
        if (!leave_type_id || !start_date || !end_date || !reason) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Validate dates
        if (new Date(end_date) < new Date(start_date)) {
            return res.status(400).json({
                message: "End date cannot be before start date"
            });
        }

        // Check leave type
        const leaveType = await pool.query(
            "SELECT id FROM leave_types WHERE id = $1",
            [leave_type_id]
        );

        if (leaveType.rows.length === 0) {
            return res.status(404).json({
                message: "Invalid leave type"
            });
        }

        // Insert leave request
        const result = await pool.query(
            `INSERT INTO leave_requests
            (employee_id, leave_type_id, start_date, end_date, reason)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                req.user.id,
                leave_type_id,
                start_date,
                end_date,
                reason
            ]
        );

        return res.status(201).json({
            message: "Leave applied successfully",
            leave: result.rows[0]
        });

    } catch (error) {
    console.error("Apply leave error:", error);

    return res.status(500).json({
        message: "Internal server error"
    });
    }
};
export const getMyLeaves = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                lr.id,
                lr.employee_id,
                lr.leave_type_id,
                lt.name AS leave_type,
                lr.start_date,
                lr.end_date,
                lr.status,
                lr.reason,
                lr.review_comment,
                lr.reviewed_at
             FROM leave_requests lr
             JOIN leave_types lt
             ON lr.leave_type_id = lt.id
             WHERE lr.employee_id = $1
             ORDER BY lr.id DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            message: "Leave requests fetched successfully",
            leaves: result.rows
        });

    } catch (error) {
        console.error("Get leaves error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};
export const cancelLeave = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE leave_requests
             SET status = 'cancelled'
             WHERE id = $1
             AND employee_id = $2
             AND status = 'pending'
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Leave request not found or cannot be cancelled"
            });
        }

        return res.status(200).json({
            message: "Leave cancelled successfully",
            leave: result.rows[0]
        });

    } catch (error) {
        console.error("Cancel leave error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getAllLeaves = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                lr.id,
                e.name AS employee_name,
                e.email,
                e.department,
                lt.name AS leave_type,
                lr.start_date,
                lr.end_date,
                lr.status,
                lr.reason,
                lr.review_comment,
                lr.reviewed_at
             FROM leave_requests lr
             JOIN employees e
             ON lr.employee_id = e.id
             JOIN leave_types lt
             ON lr.leave_type_id = lt.id
             ORDER BY lr.id DESC`
        );

        return res.status(200).json({
            message: "All leave requests fetched successfully",
            leaves: result.rows
        });

    } catch (error) {
        console.error("Get all leaves error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


export const approveLeave = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id } = req.params;
        const { review_comment } = req.body;

        await client.query("BEGIN");

        // 1. Get the leave request and lock it
        const leaveResult = await client.query(
            `SELECT
                lr.id,
                lr.employee_id,
                lr.status,
                lt.name AS leave_type,
                (lr.end_date - lr.start_date + 1)::int AS total_days
             FROM leave_requests lr
             JOIN leave_types lt
             ON lr.leave_type_id = lt.id
             WHERE lr.id = $1
             FOR UPDATE OF lr`,
            [id]
        );

        if (leaveResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Leave request not found"
            });
        }

        const leave = leaveResult.rows[0];

        // 2. Only pending requests can be approved
        if (leave.status !== "pending") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Only pending leave requests can be approved"
            });
        }

        // 3. Select the correct balance column
        const balanceColumns = {
            Casual: "casual_leave",
            Sick: "sick_leave",
            Annual: "annual_leave"
        };

        const balanceColumn = balanceColumns[leave.leave_type];

        if (!balanceColumn) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Invalid leave type"
            });
        }

        // 4. Get and lock the employee's leave balance
        const balanceResult = await client.query(
            `SELECT * FROM leave_balances
             WHERE employee_id = $1
             FOR UPDATE`,
            [leave.employee_id]
        );

        if (balanceResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Leave balance not found"
            });
        }

        const balance = balanceResult.rows[0];
        const availableDays = balance[balanceColumn];

        // 5. Check available balance
        if (leave.total_days > availableDays) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Insufficient leave balance"
            });
        }

        // 6. Deduct leave days
        await client.query(
            `UPDATE leave_balances
             SET ${balanceColumn} = ${balanceColumn} - $1
             WHERE employee_id = $2`,
            [leave.total_days, leave.employee_id]
        );

        // 7. Update leave request
        const updatedLeave = await client.query(
            `UPDATE leave_requests
             SET status = 'approved',
                 reviewed_by = $1,
                 review_comment = $2,
                 reviewed_at = NOW()
             WHERE id = $3
             RETURNING *`,
            [req.user.id, review_comment || null, id]
        );

        // 8. Save all changes
        await client.query("COMMIT");

        return res.status(200).json({
            message: "Leave approved successfully",
            leave: updatedLeave.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Approve leave error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });

    } finally {
        client.release();
    }
};


export const rejectLeave = async (req, res) => {
    try {
        const { id } = req.params;
        const { review_comment } = req.body;

        if (!review_comment || !review_comment.trim()) {
            return res.status(400).json({
                message: "Please provide a rejection reason"
            });
        }

        const result = await pool.query(
            `UPDATE leave_requests
             SET status = 'rejected',
                 reviewed_by = $1,
                 review_comment = $2,
                 reviewed_at = NOW()
             WHERE id = $3
             AND status = 'pending'
             RETURNING *`,
            [req.user.id, review_comment.trim(), id]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                message: "Leave request not found or already reviewed"
            });
        }

        return res.status(200).json({
            message: "Leave rejected successfully",
            leave: result.rows[0]
        });

    } catch (error) {
        console.error("Reject leave error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getLeaveBalance = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                casual_leave,
                sick_leave,
                annual_leave
             FROM leave_balances
             WHERE employee_id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Leave balance not found"
            });
        }

        return res.status(200).json({
            message: "Leave balance fetched successfully",
            balance: result.rows[0]
        });

    } catch (error) {
        console.error("Get leave balance error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};
