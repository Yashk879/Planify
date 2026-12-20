const sendPasswordResetOTP = async (email, otp) => {
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
        throw new Error("Email configuration is missing.");
    }

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: process.env.EMAIL_FROM,
            to: [email],
            subject: "Planify - Password Reset OTP",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
                    <h2>Reset Your Planify Password</h2>

                    <p>We received a request to reset your password.</p>

                    <p>Your verification code is:</p>

                    <h1 style="letter-spacing: 8px;">${otp}</h1>

                    <p>This code expires in 5 minutes.</p>

                    <p>If you did not request this, please ignore this email.</p>
                </div>
            `
        })
    });

    const result = await response.json();

    if (!response.ok) {
        console.error("Resend email error:", result);
        throw new Error("Unable to send password reset email.");
    }

    return result;
};

module.exports = {
    sendPasswordResetOTP
};
