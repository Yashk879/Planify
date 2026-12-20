
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    getMyPlans,
    deletePlan
} from "../services/planService";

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

const PlanCard = ({
    plan,
    onDelete,
    deletingPlanId
}) => {
    const isCreator = plan.member_role === "creator";
    const isDeleting = deletingPlanId === plan.id;

    return (
        <div className="plan-card">
            <Link
                to={`/plans/${plan.id}`}
                className="plan-card-link"
            >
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

            {isCreator && (
                <div className="plan-card-actions">
                    <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onDelete(plan)}
                        disabled={isDeleting}
                    >
                        {isDeleting ? "Deleting..." : "Delete Plan"}
                    </button>
                </div>
            )}
        </div>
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
    const [deleteError, setDeleteError] = useState("");
    const [deletingPlanId, setDeletingPlanId] = useState(null);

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

    const handleDeletePlan = async (plan) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${plan.title}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setDeletingPlanId(plan.id);
            setDeleteError("");

            await deletePlan(plan.id);

            // Remove the deleted plan from every section
            setPlans((previousPlans) => ({
                upcomingPlans: previousPlans.upcomingPlans.filter(
                    (item) => item.id !== plan.id
                ),
                pastPlans: previousPlans.pastPlans.filter(
                    (item) => item.id !== plan.id
                ),
                unscheduledPlans: previousPlans.unscheduledPlans.filter(
                    (item) => item.id !== plan.id
                ),
            }));
        } catch (err) {
            setDeleteError(
                err.response?.data?.message ||
                "Unable to delete this plan. Please try again."
            );
        } finally {
            setDeletingPlanId(null);
        }
    };

    const renderPlanCards = (planList) => (
        <div className="plans-grid">
            {planList.map((plan) => (
                <PlanCard
                    key={plan.id}
                    plan={plan}
                    onDelete={handleDeletePlan}
                    deletingPlanId={deletingPlanId}
                />
            ))}
        </div>
    );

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

            {deleteError && (
                <div className="error-message">
                    {deleteError}
                </div>
            )}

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
                            renderPlanCards(plans.upcomingPlans)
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

                            {renderPlanCards(plans.unscheduledPlans)}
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
                            renderPlanCards(plans.pastPlans)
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
