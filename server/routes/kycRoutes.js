// // Example: kycRoutes.js file ke andar

// const pool = require('../db/db_config'); // Assuming aapka database connection pool yahan hai

// // --- KYC Data Save Karne Wala API ---
// // Jab frontend se POST request aayegi is route par
// router.post('/save-step', async (req, res) => {
    
//     // 1. Frontend se data nikaalo
//     const { userId, stepNumber, stepData } = req.body; 

//     // 2. Dynamic column name banaao (Taki har step ke liye kaam kare)
//     // For example: stepNumber=1 toh stepColumn='step1_data'
//     const stepColumn = `step${stepNumber}_data`; 

//     // Data ko JSON string mein badlo (kyunki database mein JSONB hai)
//     const stepDataJSON = JSON.stringify(stepData); 

//     // 3. SQL Query Tayyar Karo (Yahaan aapka UPDATE query dynamic tareeke se use hoga)
//     // Hum yahan parameterized query use kar rahe hain safety ke liye ($1, $2, $3)
//     const sqlQuery = `
//         UPDATE public.kyc_details
//         SET 
//             kyc_step = $2,
//             ${stepColumn} = $3,
//             updated_at = CURRENT_TIMESTAMP
//         WHERE 
//             user_id = $1;
//     `;
//     // NOTE: ${stepColumn} ko seedhe string interpolation se daalna padega, 
//     // kyunki column names ko parameter ($) se replace nahi kiya ja sakta. 
    
//     try {
//         // 4. Database mein query chalaao
//         const values = [userId, stepNumber, stepDataJSON];
//         await pool.query(sqlQuery, values); 
        
//         // 5. Success response bhej do
//         res.status(200).send({ message: `KYC Step ${stepNumber} data saved successfully.` });

//     } catch (error) {
//         console.error('Data save karte hue error aaya:', error);
//         // Error handling agar user_id nahi mila, ya data galat hai
//         res.status(500).send({ message: 'Data save nahi ho paya.', error: error.message });
//     }
// });