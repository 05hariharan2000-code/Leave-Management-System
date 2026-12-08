import pool from "../config/db.js";




export const applyLeave = async (req, res) => {
    try {
        const { leave_type_id, start_date, end_date, reason } = req.body;

        // 1. Validate required fields  tocheck all field are there
        if (!leave_type_id || !start_date || !end_date || !reason?.trim()) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // 2. Validate date format
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        const isValidDate = (date) => {
            if (!dateRegex.test(date)) return false;

            const parsed = new Date(`${date}T00:00:00Z`);

            return !Number.isNaN(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === date;
        };

        if (!isValidDate(start_date) || !isValidDate(end_date)) {
            return res.status(400).json({
                message: "Please provide valid dates"
            });
        }

        // 3. Prevent past dates
        const today = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata"
        });

        if (start_date < today) {
            return res.status(400).json({
                message: "You cannot apply for leave for past dates"
            });
        }

        // 4. Validate date range
        if (end_date < start_date) {
            return res.status(400).json({
                message: "End date cannot be before start date"
            });
        }

        // 5. Check leave type  
        const leaveType = await pool.query(
            "SELECT id, name FROM leave_types WHERE id = $1",
            [leave_type_id]
        );

        if (leaveType.rows.length === 0) {
            return res.status(404).json({
                message: "Invalid leave type"
            });
        }

        // 6. Calculate working days
        const daysResult = await pool.query(
            `SELECT COUNT(*)::int AS total_days
             FROM generate_series(
                 $1::date,
                 $2::date,
                 INTERVAL '1 day'
             ) AS dates(work_date)
             WHERE EXTRACT(ISODOW FROM dates.work_date) NOT IN (6, 7)
             AND NOT EXISTS (
                 SELECT 1
                 FROM holidays h
                 WHERE h.holiday_date = dates.work_date::date
             )`,
            [start_date, end_date]
        );

        const totalDays = daysResult.rows[0].total_days;

        if (totalDays === 0) {
            return res.status(400).json({
                message: "Selected dates contain only weekends or public holidays"
            });
        }

        // 7. Check available leave balance
        const balanceColumn = {
            Casual: "casual_leave",
            Sick: "sick_leave",
            Annual: "annual_leave"
        };

        const column = balanceColumn[leaveType.rows[0].name];

        if (!column) {
            return res.status(400).json({
                message: "Invalid leave type"
            });
        }

        const balanceResult = await pool.query(
            `SELECT ${column}
             FROM leave_balances
             WHERE employee_id = $1`,
            [req.user.id]
        );

        if (balanceResult.rows.length === 0) {
            return res.status(404).json({
                message: "Leave balance not found"
            });
        }

        const availableBalance = balanceResult.rows[0][column];

        // 8. Calculate already pending leave days
        const pendingResult = await pool.query(
            `SELECT COALESCE(SUM(
                (
                    SELECT COUNT(*)::int
                    FROM generate_series(
                        lr.start_date::timestamp,
                        lr.end_date::timestamp,
                        INTERVAL '1 day'
                    ) AS dates(work_date)
                    WHERE EXTRACT(ISODOW FROM dates.work_date) NOT IN (6, 7)
                    AND NOT EXISTS (
                        SELECT 1
                        FROM holidays h
                        WHERE h.holiday_date = dates.work_date::date
                    )
                )
            ), 0)::int AS pending_days
            FROM leave_requests lr
            WHERE lr.employee_id = $1
            AND lr.leave_type_id = $2
            AND lr.status = 'pending'`,
            [req.user.id, leave_type_id]
        );

        const pendingDays = pendingResult.rows[0].pending_days;

        // 9. Check total required balance
        const totalRequired = totalDays + pendingDays;

        if (totalRequired > availableBalance) {
            return res.status(400).json({
                message: `Insufficient leave balance. Available: ${availableBalance} days, Already pending: ${pendingDays} days, Requested: ${totalDays} days`
            });
        }

        // 10. Prevent overlapping pending or approved requests
        const overlapResult = await pool.query(
            `SELECT id
             FROM leave_requests
             WHERE employee_id = $1
             AND status IN ('pending', 'approved')
             AND start_date <= $3
             AND end_date >= $2`,
            [req.user.id, start_date, end_date]
        );

        if (overlapResult.rows.length > 0) {
            return res.status(409).json({
                message: "You already have a pending or approved leave request for these dates"
            });
        }

        // 11. Insert leave request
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
                reason.trim()
            ]
        );

        return res.status(201).json({
            message: "Leave applied successfully",
            total_working_days: totalDays,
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
  //---------------------------------------- function need for  admin (router.get("/all", verifyToken, verifyAdmin, getAllLeaves); )--------------///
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
        const { review_comment } = req.body || {};

        await client.query("BEGIN");

        // 1. Get the leave request and lock it
        const leaveResult = await client.query(
            `SELECT
                lr.id,
                lr.employee_id,
                lr.status,
                lt.name AS leave_type,

                (
                    SELECT COUNT(*)::int
                    FROM generate_series(
                        lr.start_date::timestamp,
                        lr.end_date::timestamp,
                        INTERVAL '1 day'
                    ) AS dates(work_date)
                    WHERE EXTRACT(ISODOW FROM dates.work_date) NOT IN (6, 7)
                    AND NOT EXISTS (
                        SELECT 1
                        FROM holidays h
                        WHERE h.holiday_date = dates.work_date::date
                    )
                ) AS total_days   

             FROM leave_requests lr
             JOIN leave_types lt
             ON lr.leave_type_id = lt.id

             WHERE lr.id = $1
             FOR UPDATE OF lr`,
            [id]
        );
//total_days for deduction transaction 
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

        // 3. Check working days
        if (leave.total_days === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Selected dates contain only weekends or public holidays"
            });
        }

        // 4. Select the correct balance column  means When the admin approves it, we need to deduct days from casual_leave, not from sick_leave or annual_leave.
        const balanceColumns = {
            Casual: "casual_leave",
            Sick: "sick_leave",
            Annual: "annual_leave"
        };

        const balanceColumn = balanceColumns[leave.leave_type];   //actual coloum user ask for 

        if (!balanceColumn) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid leave type"
            });
        }

        // 5. Get and lock employee's leave balance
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

        // 6. Check available balance
        if (leave.total_days > availableDays) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Insufficient leave balance"
            });
        }

        // 7. Deduct working days only
        await client.query(
            `UPDATE leave_balances
             SET ${balanceColumn} = ${balanceColumn} - $1
             WHERE employee_id = $2`,
            [leave.total_days, leave.employee_id]
        );

        // 8. Update leave request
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

        // 9. Commit transaction
        await client.query("COMMIT");

        return res.status(200).json({
            message: "Leave approved successfully",
            total_days_deducted: leave.total_days,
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
            leave: result.rows[0]    // leav which contain dettail about application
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
