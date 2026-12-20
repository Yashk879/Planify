
import { useCallback, useEffect, useState } from "react";

import {
    getPreviouslyInvitedMembers,
    addExistingMember
} from "../services/inviteService";

import { getMyPlans } from "../services/planService";

import "./InvitedMembers.css";

const InvitedMembers = () => {
    const [members, setMembers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedPlans, setSelectedPlans] = useState({});
    const [addingMemberId, setAddingMemberId] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");
    const [actionError, setActionError] = useState("");

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [membersResponse, plansResponse] = await Promise.all([
                getPreviouslyInvitedMembers(),
                getMyPlans()
            ]);

            if (!membersResponse.success) {
                throw new Error(
                    membersResponse.message || "Unable to fetch invited members."
                );
            }

            if (!plansResponse.success) {
                throw new Error(
                    plansResponse.message || "Unable to fetch your plans."
                );
            }

            setMembers(membersResponse.members || []);

            const creatorPlans = (plansResponse.plans || []).filter(
                (plan) =>
                    plan.member_role === "creator" ||
                    plan.creator_id === plan.user_id
            );

            setPlans(creatorPlans);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load invited members."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handlePlanChange = (memberId, planId) => {
        setSelectedPlans((previous) => ({
            ...previous,
            [memberId]: planId
        }));

        setSuccessMessage("");
        setActionError("");
    };

    const handleAddMember = async (member) => {
        const planId = selectedPlans[member.id];

        if (!planId) {
            setActionError("Please select a plan first.");
            return;
        }

        try {
            setAddingMemberId(member.id);
            setActionError("");
            setSuccessMessage("");

            await addExistingMember(planId, member.id);

            setSuccessMessage(
                `${member.name} has been added to the selected plan.`
            );
        } catch (err) {
            setActionError(
                err.response?.data?.message ||
                "Unable to add this member."
            );
        } finally {
            setAddingMemberId(null);
        }
    };

    if (loading) {
        return (
            <div className="invited-members-page">
                <div className="invited-members-state">
                    <div className="loading-spinner" />
                    <p>Loading invited members...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="invited-members-page">
            <div className="invited-members-header">
                <div>
                    <span className="invited-members-eyebrow">
                        YOUR NETWORK
                    </span>

                    <h1>Previously Invited Members</h1>

                    <p>
                        People who joined your plans through your
                        invitation links appear here.
                    </p>
                </div>

                <button
                    type="button"
                    className="invited-refresh-button"
                    onClick={fetchData}
                >
                    Refresh
                </button>
            </div>

            {error && (
                <div className="invited-alert invited-alert-error">
                    {error}
                    <button type="button" onClick={fetchData}>
                        Try again
                    </button>
                </div>
            )}

            {successMessage && (
                <div className="invited-alert invited-alert-success">
                    {successMessage}
                </div>
            )}

            {actionError && (
                <div className="invited-alert invited-alert-error">
                    {actionError}
                </div>
            )}

            {!error && members.length === 0 ? (
                <div className="invited-empty">
                    <div className="invited-empty-icon">👥</div>
                    <h2>No invited members yet</h2>
                    <p>
                        When someone joins one of your plans through
                        an invitation link, they will appear here.
                    </p>
                </div>
            ) : (
                <div className="invited-members-list">
                    <div className="invited-list-heading">
                        <div>
                            <h2>Your invited members</h2>
                            <p>
                                {members.length}{" "}
                                {members.length === 1 ? "person" : "people"}
                            </p>
                        </div>
                    </div>

                    {members.map((member) => (
                        <article
                            className="invited-member-card"
                            key={member.id}
                        >
                            <div className="invited-member-profile">
                                <div className="invited-member-avatar">
                                    {member.avatar_url ? (
                                        <img
                                            src={member.avatar_url}
                                            alt={member.name}
                                        />
                                    ) : (
                                        member.name?.charAt(0).toUpperCase() || "?"
                                    )}
                                </div>

                                <div className="invited-member-info">
                                    <h3>{member.name}</h3>
                                    <p>{member.email}</p>

                                    <span>
                                        Joined through your invites in{" "}
                                        {Number(member.joined_plans_count || 0)}{" "}
                                        {Number(member.joined_plans_count || 0) === 1
                                            ? "plan"
                                            : "plans"}
                                    </span>
                                </div>
                            </div>

                            <div className="invited-member-actions">
                                <select
                                    value={selectedPlans[member.id] || ""}
                                    onChange={(event) =>
                                        handlePlanChange(
                                            member.id,
                                            event.target.value
                                        )
                                    }
                                    disabled={plans.length === 0}
                                >
                                    <option value="">
                                        Select one of your plans
                                    </option>

                                    {plans.map((plan) => (
                                        <option key={plan.id} value={plan.id}>
                                            {plan.title}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    type="button"
                                    className="invited-add-button"
                                    onClick={() => handleAddMember(member)}
                                    disabled={
                                        !selectedPlans[member.id] ||
                                        addingMemberId === member.id ||
                                        plans.length === 0
                                    }
                                >
                                    {addingMemberId === member.id
                                        ? "Adding..."
                                        : "Add to plan"}
                                </button>
                            </div>
                        </article>
                    ))}

                    {plans.length === 0 && members.length > 0 && (
                        <p className="invited-no-plans">
                            You do not have any plans created by you
                            that can accept members.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default InvitedMembers;
