const pool = require("../db/pool");
const { hashPassword, comparePassword } = require("../utils/passwordUtils");
const { generateToken } = require("../utils/tokenUtils");

// Cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
};

// Register a new user
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate input types
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input."
            });
        }

        // Validate required fields
        if (!name.trim() || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (normalizedName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name cannot exceed 100 characters."
            });
        }

        if (normalizedEmail.length > 255) {
            return res.status(400).json({
                success: false,
                message: "Email cannot exceed 255 characters."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long."
            });
        }

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Password cannot exceed 72 bytes."
            });
        }

        const hashedPassword = await hashPassword(password);

        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, avatar_url, created_at`,
            [normalizedName, normalizedEmail, hashedPassword]
        );

        const user = result.rows[0];
        const token = generateToken(user.id);

        res.cookie("token", token, cookieOptions);

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            user
        });
    }
    catch (err) {
        console.error("Registration Error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// Login an existing user
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input types
        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input."
            });
        }

        if (!email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (normalizedEmail.length > 255) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash, avatar_url
             FROM users
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        const isPasswordValid = await comparePassword(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = generateToken(user.id);

        res.cookie("token", token, cookieOptions);

        delete user.password_hash;

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            user
        });
    }
    catch (err) {
        console.error("Login Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// Logout user
const logout = (req, res) => {
    res.clearCookie("token", cookieOptions);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully."
    });
};

// Get currently logged-in user
const getMe = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, avatar_url, created_at
             FROM users
             WHERE id = $1`,
            [req.user.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            user: result.rows[0]
        });
    }
    catch (err) {
        console.error("Get Current User Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

module.exports = {
    register,
    login,
    logout,
    getMe
};
