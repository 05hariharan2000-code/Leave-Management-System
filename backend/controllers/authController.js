import pool from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
    try {
        const { name, email, password, department } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please provide name, email and password"
            });
        }

        // Check whether employee already exists
        const existingEmployee = await pool.query(
            "SELECT id FROM employees WHERE email = $1",
            [email]
        );

        if (existingEmployee.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Insert employee
        const result = await pool.query(
            `INSERT INTO employees (name, email, password_hash, department)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, department, role`,
            [name, email, passwordHash, department || null]
        );

        const employee = result.rows[0];

        // Create default leave balance
        await pool.query(
            "INSERT INTO leave_balances (employee_id) VALUES ($1)",
            [employee.id]
        );

        return res.status(201).json({
            message: "Employee registered successfully",
            employee
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find employee
        const result = await pool.query(
            "SELECT * FROM employees WHERE email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const employee = result.rows[0];

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            employee.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token  we ned employee id and role
        const token = jwt.sign(
            {
                id: employee.id,
                role: employee.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            employee: {
                id: employee.id,
                name: employee.name,
                email: employee.email,
                department: employee.department,
                role: employee.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};