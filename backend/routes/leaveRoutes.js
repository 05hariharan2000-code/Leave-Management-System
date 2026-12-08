import express from "express";

import {
     applyLeave,
    getMyLeaves,
    cancelLeave,
    getAllLeaves,
    approveLeave,
    rejectLeave,
    getLeaveBalance
} from "../controllers/leaveController.js";

import {
    verifyToken,
    verifyAdmin
    
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Apply for leave
router.post("/apply", verifyToken, applyLeave);

// Get logged-in employee's leaves
router.get("/my-leaves", verifyToken, getMyLeaves);

// Cancel pending leave request
router.put("/cancel/:id", verifyToken, cancelLeave);

// Admin: Get all employee leave requests
router.get("/all", verifyToken, verifyAdmin, getAllLeaves);   //which send all leaves

router.put("/approve/:id", verifyToken, verifyAdmin, approveLeave);    //res to frontend approve

router.put("/reject/:id", verifyToken, verifyAdmin, rejectLeave);

router.get("/balance", verifyToken, getLeaveBalance);

export default router;