
import pool from "./config/db.js";

const testConnection = async () => {
    try {
        const result = await pool.query("SELECT NOW()");

        console.log("PostgreSQL connected successfully!");
        console.log("Database time:", result.rows[0].now);
    } catch (error) {
        console.log("Database connection failed:", error.message);
    } finally {
        await pool.end();
    }
};

testConnection();
