import { useState } from "react";
import {
    Link,
    useLocation,
    useNavigate
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import {
    requestPasswordReset,
    verifyResetOTP,
    resetPassword
} from "../../services/authService";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [stage, setStage] = useState("login");

    const [otp, setOtp] = useState("");
    const [resetToken, setResetToken] = useState("");

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const redirectTo = location.state?.from;

    const destination =
        typeof redirectTo === "string" &&
        redirectTo.startsWith("/") &&
        !redirectTo.startsWith("//")
            ? redirectTo
            : "/plans";

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const clearMessages = () => {
        setError("");
        setSuccess("");
    };

    // Login
    const handleSubmit = async (e) => {
        e.preventDefault();
        clearMessages();

        const email = formData.email.trim().toLowerCase();

        if (!email || !formData.password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            await login({
                email,
                password: formData.password
            });

            navigate(destination, { replace: true });
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please try again."
            );
        }
        finally {
            setLoading(false);
        }
    };

    // Request password reset OTP
    const handleRequestOTP = async (e) => {
        e.preventDefault();
        clearMessages();

        const email = formData.email.trim().toLowerCase();

        if (!email) {
            setError("Please enter your email address.");
            return;
        }

        try {
            setLoading(true);

            await requestPasswordReset(email);

            setFormData((prev) => ({
                ...prev,
                email
            }));

            setStage("verify");
            setSuccess(
                "If an account exists with this email, a verification code has been sent."
            );
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to process your request. Please try again."
            );
        }
        finally {
            setLoading(false);
        }
    };

    // Verify OTP
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        clearMessages();

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid six-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const response = await verifyResetOTP(
                formData.email,
                otp
            );

            if (!response.resetToken) {
                throw new Error("Reset token was not received.");
            }

            setResetToken(response.resetToken);
            setStage("reset");
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "OTP verification failed. Please try again."
            );
        }
        finally {
            setLoading(false);
        }
    };

    // Set new password
    const handleResetPassword = async (e) => {
        e.preventDefault();
        clearMessages();

        if (newPassword.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (new TextEncoder().encode(newPassword).length > 72) {
            setError("Password must not exceed 72 bytes.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            await resetPassword(resetToken, newPassword);

            setStage("login");
            setFormData((prev) => ({
                ...prev,
                password: ""
            }));

            setOtp("");
            setResetToken("");
            setNewPassword("");
            setConfirmPassword("");

            setSuccess(
                "Your password has been reset successfully. Please log in with your new password."
            );
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reset your password. Please request a new OTP."
            );
        }
        finally {
            setLoading(false);
        }
    };

    const goToLogin = () => {
        setStage("login");
        setOtp("");
        setResetToken("");
        setNewPassword("");
        setConfirmPassword("");
        clearMessages();
    };

    return (
        <main className="auth-page">
            <div className="auth-card">

                <div className="auth-brand">
                    <h1>Planify</h1>
                    <p>Make plans together, effortlessly.</p>
                </div>

                {/* LOGIN */}
                {stage === "login" && (
                    <>
                        <div className="auth-heading">
                            <h2>Welcome back</h2>
                            <p>
                                Log in to continue planning with your friends.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="auth-form"
                        >
                            <div className="form-group">
                                <label
                                    htmlFor="email"
                                    className="form-label"
                                >
                                    Email address
                                </label>

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    placeholder="you@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="password"
                                    className="form-label"
                                >
                                    Password
                                </label>

                                <input
                                    id="password"
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                />

                                <div className="forgot-password-row">
                                    <button
                                        type="button"
                                        className="text-link"
                                        onClick={() => {
                                            clearMessages();
                                            setStage("request");
                                        }}
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <p className="auth-error" role="alert">
                                    {error}
                                </p>
                            )}

                            {success && (
                                <p className="auth-success" role="status">
                                    {success}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary auth-submit"
                                disabled={loading}
                            >
                                {loading ? "Logging in..." : "Log in"}
                            </button>
                        </form>

                        <p className="auth-footer">
                            Don't have an account?{" "}
                            <Link
                                to="/register"
                                state={{ from: destination }}
                            >
                                Create an account
                            </Link>
                        </p>
                    </>
                )}

                {/* REQUEST OTP */}
                {stage === "request" && (
                    <>
                        <div className="auth-heading">
                            <h2>Forgot password?</h2>
                            <p>
                                Enter your registered email address and
                                we'll send you a verification code.
                            </p>
                        </div>

                        <form
                            onSubmit={handleRequestOTP}
                            className="auth-form"
                        >
                            <div className="form-group">
                                <label
                                    htmlFor="reset-email"
                                    className="form-label"
                                >
                                    Email address
                                </label>

                                <input
                                    id="reset-email"
                                    type="email"
                                    className="form-input"
                                    placeholder="you@example.com"
                                    value={formData.email}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            email: e.target.value
                                        }))
                                    }
                                    autoComplete="email"
                                    required
                                />
                            </div>

                            {error && (
                                <p className="auth-error" role="alert">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary auth-submit"
                                disabled={loading}
                            >
                                {loading ? "Sending code..." : "Send OTP"}
                            </button>
                        </form>

                        <p className="auth-footer">
                            <button
                                type="button"
                                className="text-link"
                                onClick={goToLogin}
                            >
                                Back to login
                            </button>
                        </p>
                    </>
                )}

                {/* VERIFY OTP */}
                {stage === "verify" && (
                    <>
                        <div className="auth-heading">
                            <h2>Verify your email</h2>
                            <p>
                                Enter the six-digit verification code sent
                                to <strong>{formData.email}</strong>.
                            </p>
                        </div>

                        <form
                            onSubmit={handleVerifyOTP}
                            className="auth-form"
                        >
                            <div className="form-group">
                                <label
                                    htmlFor="otp"
                                    className="form-label"
                                >
                                    Verification code
                                </label>

                                <input
                                    id="otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    className="form-input otp-input"
                                    placeholder="Enter 6-digit OTP"
                                    value={otp}
                                    onChange={(e) => {
                                        const value = e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 6);

                                        setOtp(value);
                                    }}
                                    maxLength={6}
                                    required
                                />

                                <p className="field-hint">
                                    The code expires in 5 minutes.
                                </p>
                            </div>

                            {success && (
                                <p className="auth-success" role="status">
                                    {success}
                                </p>
                            )}

                            {error && (
                                <p className="auth-error" role="alert">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary auth-submit"
                                disabled={loading || otp.length !== 6}
                            >
                                {loading ? "Verifying..." : "Verify OTP"}
                            </button>
                        </form>

                        <p className="auth-footer">
                            Didn't receive the code?{" "}
                            <button
                                type="button"
                                className="text-link"
                                onClick={() => {
                                    setOtp("");
                                    setSuccess("");
                                    setError("");
                                    setStage("request");
                                }}
                            >
                                Request another
                            </button>
                        </p>

                        <p className="auth-footer auth-footer-secondary">
                            <button
                                type="button"
                                className="text-link"
                                onClick={goToLogin}
                            >
                                Back to login
                            </button>
                        </p>
                    </>
                )}

                {/* RESET PASSWORD */}
                {stage === "reset" && (
                    <>
                        <div className="auth-heading">
                            <h2>Create new password</h2>
                            <p>
                                Choose a strong password for your Planify
                                account.
                            </p>
                        </div>

                        <form
                            onSubmit={handleResetPassword}
                            className="auth-form"
                        >
                            <div className="form-group">
                                <label
                                    htmlFor="new-password"
                                    className="form-label"
                                >
                                    New password
                                </label>

                                <input
                                    id="new-password"
                                    type="password"
                                    className="form-input"
                                    placeholder="Enter new password"
                                    value={newPassword}
                                    onChange={(e) =>
                                        setNewPassword(e.target.value)
                                    }
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />

                                <p className="field-hint">
                                    Password must contain at least 8
                                    characters.
                                </p>
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="confirm-password"
                                    className="form-label"
                                >
                                    Confirm new password
                                </label>

                                <input
                                    id="confirm-password"
                                    type="password"
                                    className="form-input"
                                    placeholder="Enter password again"
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    autoComplete="new-password"
                                    required
                                />
                            </div>

                            {error && (
                                <p className="auth-error" role="alert">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary auth-submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Resetting password..."
                                    : "Reset password"}
                            </button>
                        </form>

                        <p className="auth-footer">
                            <button
                                type="button"
                                className="text-link"
                                onClick={goToLogin}
                            >
                                Back to login
                            </button>
                        </p>
                    </>
                )}

            </div>
        </main>
    );
};

export default Login;
