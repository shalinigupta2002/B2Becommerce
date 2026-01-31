// // File: db/db_config.js

// const { Pool } = require('pg');

// // *— Database Connection Details (Aapke liye yeh details badalni hongi) —*
// const pool = new Pool({
//     user: 'postgres',           // 💡 Aam taur par default username 'postgres' hota hai
//     host: 'localhost',          // 💡 Agar database server same computer par hai
//     database: 'sql', // 💡 Jis database mein aapne users aur kyc_details table banayi hai
//     password: 'jaimaakali', // 💡 Aapke PostgreSQL ka password
//     port: 5433,                 // 💡 PostgreSQL ka default port
//     // max: 20,                 // Optional: Kitne maximum connection allow karne hain
//     // idleTimeoutMillis: 30000, // Optional: Connection kitni der baad disconnect ho jaye agar use na ho
// });

// // Connection check karne ke liye (Optional, but good practice)
// pool.on('connect', () => {
//     console.log('Database se successfully connect ho gaya!');
// });

// pool.on('error', (err) => {
//     console.error('Unexpected error on idle client', err);
//     process.exit(-1);
// });


// module.exports = pool; // Is pool ko hum dusri files mein use karenge