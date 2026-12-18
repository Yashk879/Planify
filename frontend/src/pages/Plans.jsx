
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyPlans } from "../services/planService";

const formatDate = (date) => {
    if (!date) return "Date not decided";

    return new Date(date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
};

const formatCategory = (category) => {
    if (!category) return "Activity";

    return category.charAt(0).toUpperCase() + category.slice(1);
};

const PlanCard = ({ plan }) => {
    return (
        <Link to={`/plans/${plan.id}`} className="plan-card">
            <div className="plan-card-header">
                <span className="plan-category">
                    {formatCategory(plan.category)}
                </span>

                <span className={`plan-status ${plan.status}`}>
                    {plan.status}
                </span>
            </div>

            <h3>{plan.title}</h3>

            <p className="plan-description">
                {plan.description || "No description added."}
            </p>

            <div className="plan-card-footer">
                <span>{formatDate(plan.scheduled_at)}</span>
                <span>
                    {plan.member_count}{" "}
                    {plan.member_count === 1 ? "member" : "members"}
                </span>
            </div>
        </Link>
    );
};

const Plans = () => {
    const [plans, setPlans] = useState({
        upcomingPlans: [],
        pastPlans: [],
        unscheduledPlans: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchPlans = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMyPlans();

            setPlans({
                upcomingPlans: response.upcomingPlans || [],
                pastPlans: response.pastPlans || [],
                unscheduledPlans: response.unscheduledPlans || [],
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your plans. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPlans();
    }, [fetchPlans]);

    return (
        <div className="plans-page">
            <div className="page-heading">
                <div>
                    <h1>My Plans</h1>
                    <p>Bring your friends together and make plans.</p>
                </div>

                <Link to="/plans/create" className="btn btn-primary">
                    + Create New Plan
                </Link>
            </div>

            {loading ? (
                <div className="empty-plans">
                    <h3>Loading your plans...</h3>
                    <p>Please wait while we fetch your plans.</p>
                </div>
            ) : error ? (
                <div className="empty-plans">
                    <h3>Something went wrong</h3>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={fetchPlans}
                    >
                        Try Again
                    </button>
                </div>
            ) : (
                <>
                    <section className="plans-section">
                        <div className="section-heading">
                            <div>
                                <h2>Upcoming Plans</h2>
                                <p>Your upcoming activities with friends.</p>
                            </div>
                        </div>

                        {plans.upcomingPlans.length > 0 ? (
                            <div className="plans-grid">
                                {plans.upcomingPlans.map((plan) => (
                                    <PlanCard key={plan.id} plan={plan} />
                                ))}
                            </div>
                        ) : (
                            <div className="empty-plans">
                                <div className="empty-icon">▦</div>
                                <h3>No upcoming plans yet</h3>
                                <p>
                                    Create a plan and invite your friends to
                                    start organizing something together.
                                </p>
                                <Link
                                    to="/plans/create"
                                    className="btn btn-primary"
                                >
                                    Create Your First Plan
                                </Link>
                            </div>
                        )}
                    </section>

                    {plans.unscheduledPlans.length > 0 && (
                        <section className="plans-section">
                            <div className="section-heading">
                                <div>
                                    <h2>Plans Without a Date</h2>
                                    <p>
                                        These plans still need a scheduled date.
                                    </p>
                                </div>
                            </div>

                            <div className="plans-grid">
                                {plans.unscheduledPlans.map((plan) => (
                                    <PlanCard key={plan.id} plan={plan} />
                                ))}
                            </div>
                        </section>
                    )}

                    <section className="plans-section">
                        <div className="section-heading">
                            <div>
                                <h2>Past Plans</h2>
                                <p>
                                    Look back at activities you've completed.
                                </p>
                            </div>
                        </div>

                        {plans.pastPlans.length > 0 ? (
                            <div className="plans-grid">
                                {plans.pastPlans.map((plan) => (
                                    <PlanCard key={plan.id} plan={plan} />
                                ))}
                            </div>
                        ) : (
                            <div className="empty-plans past-empty">
                                <h3>No past plans</h3>
                                <p>
                                    Your past plans will appear here.
                                </p>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default Plans;
