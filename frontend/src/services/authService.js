
import api from "./api";

// Register a new user
export const registerUser = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

// Login an existing user
export const loginUser = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
};

// Logout the currently authenticated user
export const logoutUser = async () => {
    const response = await api.post("/auth/logout");
    return response.data;
};

// Get the currently authenticated user's profile
export const getCurrentUser = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};

// Request password reset OTP
export const requestPasswordReset = async (email) => {
    const response = await api.post("/auth/forgot-password", {
        email
    });

    return response.data;
};

// Verify password reset OTP
export const verifyResetOTP = async (email, otp) => {
    const response = await api.post("/auth/verify-reset-otp", {
        email,
        otp
    });

    return response.data;
};

// Reset password using the reset token
export const resetPassword = async (resetToken, newPassword) => {
    const response = await api.post("/auth/reset-password", {
        resetToken,
        password: newPassword
    });

    return response.data;
};
