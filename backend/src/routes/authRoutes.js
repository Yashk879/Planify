const express = require("express");
const { rateLimit } = require("express-rate-limit");
const {register,login,logout,getMe,forgotPassword,verifyResetOTP,resetPassword} = require("../controllers/authController");
const { protect } = require("../middlewares/authMiddleware");
const router = express.Router();

// Limit password-reset requests by IP address.
const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many password reset requests. Please try again later."
    }
});

const verifyOTPLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many verification attempts. Please try again later."
    }
});

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many reset attempts. Please try again later."
    }
});

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password",forgotPasswordLimiter,forgotPassword);
router.post("/verify-reset-otp",verifyOTPLimiter,verifyResetOTP);
router.post("/reset-password",resetPasswordLimiter,resetPassword);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

module.exports = router;