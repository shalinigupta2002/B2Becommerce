const express = require("express");
const router = express.Router();
const { Pool } = require("pg");

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// =============================
// GET ALL KYC SUBMISSIONS
// =============================
router.get("/kyc/list", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                u.id AS user_id,
                u.business_name,
                u.email,
                k.kyc_step,
                k.kyc_status,
                k.rejection_note,
                k.updated_at
            FROM users u
            JOIN kyc_details k ON u.id = k.user_id
            ORDER BY k.updated_at DESC;
        `);

        res.status(200).json(result.rows);

    } catch (err) {
        console.error("Error fetching KYC list:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// =============================
// APPROVE KYC
// =============================
router.post("/kyc/approve", async (req, res) => {
    const { userId } = req.body;

    try {
        await pool.query(
            `UPDATE kyc_details
             SET kyc_status = 'Approved', rejection_note = NULL, updated_at = NOW()
             WHERE user_id = $1`,
            [userId]
        );

        res.json({ message: "KYC Approved Successfully" });

    } catch (err) {
        console.error("Error approving:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// =============================
// REJECT KYC
// =============================
router.post("/kyc/reject", async (req, res) => {
    const { userId, note } = req.body;

    try {
        await pool.query(
            `UPDATE kyc_details
             SET kyc_status = 'Rejected', rejection_note = $2, updated_at = NOW()
             WHERE user_id = $1`,
            [userId, note]
        );

        res.json({ message: "KYC Rejected Successfully" });

    } catch (err) {
        console.error("Error rejecting:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// =============================
// REOPEN KYC
// =============================
router.post("/kyc/reopen", async (req, res) => {
    const { userId } = req.body;

    try {
        await pool.query(
            `UPDATE kyc_details
             SET kyc_status = 'Reopened', rejection_note = NULL, updated_at = NOW()
             WHERE user_id = $1`,
            [userId]
        );

        res.json({ message: "KYC Reopened" });

    } catch (err) {
        console.error("Error reopening:", err);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
