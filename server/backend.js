// backend/server.js (Ya backed.js)
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = 3000;

// Middleware Setup
// Sabse pehle middleware aayega
app.use(cors());

app.use(express.json());

// Root endpoint: Bas check karne ke liye ki server chal raha hai ya nahi.
app.get('/', (req, res) => {
    res.send('Backend is running! Access APIs at /api/login etc.');
});

const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);

// 🔥 PostgreSQL Connection Pool (Best practice: APIs se pehle declare karen)
const pool = new Pool({
    // Environment variables (.env file se aayenge)
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Database Connection Test (Highly recommended for debugging)
pool.connect()
    .then(client => {
        console.log('✅ Database connected successfully!');
        client.release();
    })
    .catch(err => {
        console.error('❌ Database connection error:', err.stack);
        // Agar database connect nahi hota to server ko band karna theek rehta hai
        // process.exit(1);
    });

// =======================================================
// 🔥 AUTHENTICATION & KYC ENDPOINTS
// =======================================================

// 1. Registration API
app.post('/api/register', async (req, res) => {
    const { businessName, businessEmail, mobileNumber, password } = req.body;
    
    // Frontend se beje gaye data ki basic validation
    if (!businessEmail || !password || !businessName || !mobileNumber) {
        return res.status(400).json({ message: "All fields are required." });
    }

    try {
        const passwordHash = password; // WARNING: Production mein, bcrypt use karen.
        
        // Transaction use karna best practice hai jab multiple queries chalaani ho
        const client = await pool.connect();

        try {
            await client.query('BEGIN'); // Transaction start
            
            // Step A: User ko 'users' table mein daalna
            const result = await client.query(
                'INSERT INTO users (business_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
                [businessName, businessEmail, passwordHash]
            );
            const userId = result.rows[0].id;

            // Step B: Usi user ke liye 'kyc_details' mein entry banana
            await client.query('INSERT INTO kyc_details (user_id, kyc_step, kyc_status) VALUES ($1, 0, $2)', [userId, 'Not Started']);

            await client.query('COMMIT'); // Transaction successful
            
            res.status(201).json({ message: "Registration successful. Please log in.", userId });

        } catch (txnErr) {
            await client.query('ROLLBACK'); // Agar koi bhi step fail hua to sab kuch undo kar do
            throw txnErr; // Error ko catch block mein bhejo
        } finally {
            client.release();
        }

    } catch (err) {
        if (err.code === '23505') { // Unique violation (Email already exists)
            return res.status(409).json({ message: "Email already registered." });
        }
        console.error("Registration Error:", err);
        res.status(500).json({ message: "Server error during registration." });
    }
});


// 2. Login API (Logic remains the same)
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    try {
        const result = await pool.query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        if (password !== user.password_hash) { // WARNING: Placeholder!
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = `fake-jwt-token-${user.id}`;
        
        res.status(200).json({ message: "Login successful.", token, userId: user.id });

    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ message: "Server error during login." });
    }
});


// 3. KYC Status API (Data fetching for Dashboard/Resume)
app.get('/api/kyc/status/:userId', async (req, res) => {
    // Note: Production mein, JWT token verify karna zaroori hai.
    const userId = req.params.userId; 
    
    try {
        const result = await pool.query('SELECT kyc_status, kyc_step, step1_data, step2_data, step3_data, step4_data FROM kyc_details WHERE user_id = $1', [userId]);
        
        if (result.rows.length === 0) {
            // Agar user hai par KYC entry nahi bani, to initial status bhej do
            return res.json({ kyc_status: 'Not Started', kyc_step: 0 });
        }
        res.json(result.rows[0]);

    } catch (err) {
        console.error("Error fetching KYC status:", err);
        res.status(500).send("Server Error");
    }
});


// 4. Save KYC Step Data API
app.post('/api/kyc/save-step', async (req, res) => {
    const { userId, step, data } = req.body; 

    if (!userId || step === undefined || !data) {
        return res.status(400).json({ message: "Missing required fields (userId, step, data)." });
    }
    
    const newStatus = step === 4 ? 'Submitted' : 'In Progress';
    const stepColumn = `step${step}_data`;
    
    // SQL Query: UPSERT (INSERT OR UPDATE) logic
    // 'kyc_details' table mein 'user_id' par ON CONFLICT (UNIQUE) lagna chahiye.
    const query = `
        INSERT INTO kyc_details (user_id, kyc_step, ${stepColumn}, kyc_status)
        VALUES ($1, $2, $3::jsonb, $4)
        ON CONFLICT (user_id) 
        DO UPDATE SET 
            kyc_step = $2, 
            ${stepColumn} = $3::jsonb, 
            kyc_status = $4, 
            updated_at = NOW()
    `;

    try {
        // $3::jsonb is important because 'data' field is JSONB type
        await pool.query(query, [userId, step, JSON.stringify(data), newStatus]);
        res.status(200).send({ message: `Step ${step} saved successfully! Status: ${newStatus}` });
    } catch (err) {
        console.error("Error saving KYC step:", err);
        res.status(500).json({ message: "Server Error during KYC save." });
    }
});


// Start Server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});