const pool = require("../db/pool");
const crypto = require("crypto");
const {hashPassword,comparePassword} = require("../utils/passwordUtils");
const { generateToken } = require("../utils/tokenUtils");
const { sendPasswordResetOTP } = require("../utils/mailer");

// Cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
};

// Password reset configuration
const OTP_EXPIRY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MINUTES = 10;

const genericResetMessage =
    "If an account exists with that email, a verification code has been sent.";

// Hash OTP using a server-side secret
const hashOTP = (otp) => {
    return crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update(otp)
        .digest("hex");
};

// Hash password reset token
const hashResetToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

// Register a new user
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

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

        if (!name.trim() || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (
            normalizedName.length > 100 ||
            normalizedEmail.length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input."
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
             RETURNING id, name, email, avatar_url,
                       created_at, token_version`,
            [normalizedName, normalizedEmail, hashedPassword]
        );

        const user = result.rows[0];

        const token = generateToken(
            user.id,
            user.token_version
        );

        res.cookie("token", token, cookieOptions);

        delete user.token_version;

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            user
        });
    } catch (err) {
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

        if (
            normalizedEmail.length > 255 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash,
                    avatar_url, token_version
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

        const token = generateToken(
            user.id,
            user.token_version
        );

        res.cookie("token", token, cookieOptions);

        delete user.password_hash;
        delete user.token_version;

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            user
        });
    } catch (err) {
        console.error("Login Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// Request a password reset OTP
const forgotPassword = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { email } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            email.trim().length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid email is required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Lock the user row to serialize reset requests.
        const userResult = await client.query(
            `SELECT id
             FROM users
             WHERE email = $1
             FOR UPDATE`,
            [normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(200).json({
                success: true,
                message: genericResetMessage
            });
        }

        const userId = userResult.rows[0].id;

        const otp = crypto
            .randomInt(100000, 1000000)
            .toString();

        const otpHash = hashOTP(otp);

        // Remove previous reset requests.
        await client.query(
            `DELETE FROM password_resets
             WHERE user_id = $1`,
            [userId]
        );

        const resetResult = await client.query(
            `INSERT INTO password_resets
                (user_id, otp_hash, expires_at)
             VALUES
                ($1, $2, NOW() + ($3 * INTERVAL '1 minute'))
             RETURNING id`,
            [userId, otpHash, OTP_EXPIRY_MINUTES]
        );

        const resetId = resetResult.rows[0].id;

        await client.query("COMMIT");
        transactionStarted = false;

        // Send email after the database transaction commits.
        try {
            await sendPasswordResetOTP(
                normalizedEmail,
                otp
            );
        } catch (emailError) {
            console.error(
                "Password Reset Email Error:",
                emailError
            );

            await pool.query(
                `DELETE FROM password_resets
                 WHERE id = $1`,
                [resetId]
            );
        }

        return res.status(200).json({
            success: true,
            message: genericResetMessage
        });
    } catch (err) {
        if (transactionStarted && client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Forgot Password Error:", err);

        return res.status(500).json({
            success: false,
            message: "Unable to process your request right now."
        });
    } finally {
        if (client) {
            client.release();
        }
    }
};

// Verify password reset OTP
const verifyResetOTP = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { email, otp } = req.body;

        if (
            typeof email !== "string" ||
            typeof otp !== "string" ||
            !email.trim() ||
            email.trim().length > 255 ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or verification code."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const result = await client.query(
            `SELECT pr.*
             FROM password_resets pr
             JOIN users u ON u.id = pr.user_id
             WHERE u.email = $1
             ORDER BY pr.created_at DESC
             LIMIT 1
             FOR UPDATE OF pr`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code."
            });
        }

        const reset = result.rows[0];

        if (
            reset.consumed_at ||
            reset.verified_at ||
            new Date(reset.expires_at) <= new Date() ||
            reset.attempts >= MAX_OTP_ATTEMPTS
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code."
            });
        }

        const submittedHash = hashOTP(otp);

        const storedBuffer = Buffer.from(
            reset.otp_hash,
            "hex"
        );

        const submittedBuffer = Buffer.from(
            submittedHash,
            "hex"
        );

        const isValid =
            storedBuffer.length === submittedBuffer.length &&
            crypto.timingSafeEqual(
                storedBuffer,
                submittedBuffer
            );

        if (!isValid) {
            await client.query(
                `UPDATE password_resets
                 SET attempts = attempts + 1
                 WHERE id = $1`,
                [reset.id]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code."
            });
        }

        const resetToken = crypto
            .randomBytes(32)
            .toString("hex");

        const resetTokenHash = hashResetToken(resetToken);

        await client.query(
            `UPDATE password_resets
             SET verified_at = NOW(),
                 reset_token_hash = $1,
                 reset_token_expires_at =
                    NOW() + ($2 * INTERVAL '1 minute')
             WHERE id = $3`,
            [
                resetTokenHash,
                RESET_TOKEN_EXPIRY_MINUTES,
                reset.id
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
            success: true,
            message: "Email verified successfully.",
            resetToken
        });
    } catch (err) {
        if (transactionStarted && client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Verify Reset OTP Error:", err);

        return res.status(500).json({
            success: false,
            message: "Unable to verify the code right now."
        });
    } finally {
        if (client) {
            client.release();
        }
    }
};

// Reset password
const resetPassword = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { resetToken, newPassword } = req.body;

        if (
            typeof resetToken !== "string" ||
            !/^[a-f0-9]{64}$/i.test(resetToken) ||
            typeof newPassword !== "string" ||
            !newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid reset token or password."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long."
            });
        }

        if (Buffer.byteLength(newPassword, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Password cannot exceed 72 bytes."
            });
        }

        const resetTokenHash = hashResetToken(resetToken);
        const newPasswordHash = await hashPassword(newPassword);

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const result = await client.query(
            `SELECT id, user_id
             FROM password_resets
             WHERE reset_token_hash = $1
               AND verified_at IS NOT NULL
               AND reset_token_expires_at > NOW()
               AND consumed_at IS NULL
             FOR UPDATE`,
            [resetTokenHash]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset session."
            });
        }

        const reset = result.rows[0];

        const updateResult = await client.query(
            `UPDATE users
             SET password_hash = $1,
                 token_version = token_version + 1,
                 updated_at = NOW()
             WHERE id = $2
             RETURNING id`,
            [newPasswordHash, reset.user_id]
        );

        if (updateResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        // Consume all outstanding reset requests.
        await client.query(
            `UPDATE password_resets
             SET consumed_at = NOW()
             WHERE user_id = $1
               AND consumed_at IS NULL`,
            [reset.user_id]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        res.clearCookie("token", cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in with your new password."
        });
    } catch (err) {
        if (transactionStarted && client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Reset Password Error:", err);

        return res.status(500).json({
            success: false,
            message: "Unable to reset your password right now."
        });
    } finally {
        if (client) {
            client.release();
        }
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
    } catch (err) {
        console.error("Get Current User Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

module.exports = {register,login,logout,getMe,forgotPassword,verifyResetOTP,resetPassword};