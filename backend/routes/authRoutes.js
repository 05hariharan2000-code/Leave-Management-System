import express from "express";
import { register, login } from "../controllers/authController.js";

const router = express.Router();

// Employee registration
router.post("/register", register);

// Employee login
router.post("/login", login);

export default router;