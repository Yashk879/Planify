
import { useEffect, useRef, useState } from "react";
import {
    Link,
    useLocation,
    useNavigate,
    useSearchParams
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { joinPlan } from "../services/inviteService";

const JoinPlan = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();

    const { isAuthenticated, loading: authLoading } = useAuth();

    const [error, setError] = useState("");
    const [joining, setJoining] = useState(false);

    const hasAttempted = useRef(false);

    const token = searchParams.get("token");

    useEffect(() => {
        if (authLoading || hasAttempted.current) {
            return;
        }

        if (!token) {
            setError("This invitation link is invalid.");
            return;
        }

        if (!isAuthenticated) {
            navigate("/login", {
                replace: true,
                state: {
                    from: `${location.pathname}${location.search}`
                }
            });

            return;
        }

        hasAttempted.current = true;

        const joinInvitation = async () => {
            try {
                setJoining(true);
                setError("");

                const response = await joinPlan(token);

                if (!response.success || !response.planId) {
                    throw new Error(
                        response.message || "Unable to join this plan."
                    );
                }

                navigate(`/plans/${response.planId}`, {
                    replace: true
                });
            }
            catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to join the plan. Please try again."
                );
            }
            finally {
                setJoining(false);
            }
        };

        joinInvitation();
    }, [
        authLoading,
        isAuthenticated,
        token,
        navigate,
        location.pathname,
        location.search
    ]);

    return (
        <main className="auth-page">
            <div className="auth-card">
                <div className="auth-brand">
                    <h1>Planify</h1>
                    <p>Make plans together, effortlessly.</p>
                </div>

                <div className="auth-heading">
                    <h2>Join a Plan</h2>

                    {authLoading ? (
                        <p>Checking your account...</p>
                    ) : joining ? (
                        <p>Joining your friend's plan. Please wait...</p>
                    ) : error ? (
                        <p>{error}</p>
                    ) : (
                        <p>Processing your invitation...</p>
                    )}
                </div>

                {(authLoading || joining) && (
                    <div className="auth-form">
                        <button
                            type="button"
                            className="btn btn-primary auth-submit"
                            disabled
                        >
                            {authLoading
                                ? "Checking account..."
                                : "Joining plan..."}
                        </button>
                    </div>
                )}

                {error && (
                    <div className="auth-form">
                        <p className="auth-error" role="alert">
                            {error}
                        </p>

                        <Link
                            to="/plans"
                            className="btn btn-primary auth-submit"
                        >
                            Go to My Plans
                        </Link>
                    </div>
                )}
            </div>
        </main>
    );
};

export default JoinPlan;
