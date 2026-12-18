require("dotenv").config();

const pool = require("./src/db/pool");

console.log("Database Configuration Check:", {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    passwordMatchesExpected:
        process.env.DB_PASSWORD === "planify_password"
});

async function testConnection() {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database_name"
        );

        console.log("Database Connected:", result.rows[0]);
    } catch (err) {
        console.error("Database Error:", err.message);
        console.error("Error Code:", err.code);
    } finally {
        await pool.end();
    }
}

testConnection();
