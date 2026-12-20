const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const pool = require("./db/pool");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const inviteRoutes = require("./routes/inviteRoutes");
const planRoutes = require("./routes/planRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const pollRoutes = require("./routes/pollRoutes");
const placeRoutes = require("./routes/placeRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Trust the reverse proxy used by Render.
app.set("trust proxy", 1);

// CORS configuration
const allowedOrigins = [
    "http://localhost:5173",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

// Global middleware
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/plans", inviteRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/plans", availabilityRoutes);
app.use("/api/plans", pollRoutes);
app.use("/api/places", placeRoutes);
app.use("/api/notifications", notificationRoutes);

// Health Check
app.get("/health", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database_name"
        );

        return res.status(200).json({
            success: true,
            message: "Planify backend is healthy",
            database: "Connected",
            database_name: result.rows[0].database_name,
            timestamp: new Date()
        });
    } catch (err) {
        console.error("Health Check Error:", err);

        return res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Handle unknown routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

// Centralized error handler
app.use((err, req, res, next) => {
    console.error("Unhandled Application Error:", err);

    if (res.headersSent) {
        return next(err);
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

module.exports = app;