import "./PlaceSuggestions.css";
import "./SelectedPlaces.css";
import "./TimePoll.css";

import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getSocket } from "../socket/socket";

import { getPlanById } from "../services/planService";

import {
    getPlanMembers,
    createInvite,
    removeMember,
} from "../services/inviteService";

import {
    searchPlaces,
    getPlaceSuggestions,
    addPlaceSuggestion,
    deletePlaceSuggestion,
    voteForPlace,
    addSelectedPlace,
    removeSelectedPlace,
} from "../services/placeService";

import {
    getPlanPolls,
    createPoll,
    addTimeOption,
    votePoll,
    finalizeTimePoll,
} from "../services/pollService";

const formatDate = (date) => {
    if (!date) return "Not scheduled yet";

    return new Date(date).toLocaleString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
};

const formatCategory = (category) => {
    if (!category) return "Activity";

    return category.charAt(0).toUpperCase() + category.slice(1);
};

// Convert a datetime-local value into an ISO timestamp.
// The browser interprets the input in the user's local timezone.
const toISOString = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Please select a valid date and time.");
    }

    return date.toISOString();
};

// Return the current local date/time in datetime-local format.
const getCurrentLocalDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

    return now.toISOString().slice(0, 16);
};

const formatTimeOption = (option) => {
    const dateValue = option.proposed_at || option.option_text;

    if (!dateValue) return "Date and time unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return option.option_text || "Invalid date and time";
    }

    return date.toLocaleString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
};

const PlanDetails = () => {
    const { planId } = useParams();
    const { user } = useAuth();

    const [plan, setPlan] = useState(null);
    const [members, setMembers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [membersLoading, setMembersLoading] = useState(true);
    const [inviteLoading, setInviteLoading] = useState(false);
    const [removingMemberId, setRemovingMemberId] = useState(null);

    const [error, setError] = useState("");
    const [membersError, setMembersError] = useState("");
    const [inviteError, setInviteError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [inviteLink, setInviteLink] = useState("");

    // Place search states
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState("");
    const [searchPage, setSearchPage] = useState(1);
    const [searchTotalPages, setSearchTotalPages] = useState(null);
    const [searchHasNextPage, setSearchHasNextPage] = useState(false);
    const [searchPageTokens, setSearchPageTokens] = useState({});
    const [searchUsesGooglePagination, setSearchUsesGooglePagination] = useState(false);

    // Suggestions and selected places
    const [suggestions, setSuggestions] = useState([]);
    const [selectedPlaces, setSelectedPlaces] = useState([]);
    const [suggestionsLoading, setSuggestionsLoading] = useState(true);
    const [suggestionsError, setSuggestionsError] = useState("");

    const [addingPlaceId, setAddingPlaceId] = useState(null);
    const [deletingSuggestionId, setDeletingSuggestionId] = useState(null);
    const [votingLoading, setVotingLoading] = useState(false);
    const [selectionLoadingId, setSelectionLoadingId] = useState(null);

    const [placeSuccess, setPlaceSuccess] = useState("");
    const [placeStatus, setPlaceStatus] = useState("planning");
    const [maxSuggestionsPerMember, setMaxSuggestionsPerMember] =
        useState(5);

    // Time poll states
    const [timePoll, setTimePoll] = useState(null);
    const [timePollLoading, setTimePollLoading] = useState(true);
    const [timePollError, setTimePollError] = useState("");
    const [timePollSuccess, setTimePollSuccess] = useState("");

    const [initialTimeOne, setInitialTimeOne] = useState("");
    const [initialTimeTwo, setInitialTimeTwo] = useState("");
    const [suggestedTime, setSuggestedTime] = useState("");

    const [timeActionLoading, setTimeActionLoading] = useState(false);
    const [votingTimeOptionId, setVotingTimeOptionId] = useState(null);
    const [finalizingOptionId, setFinalizingOptionId] = useState(null);

    const isCreator = plan?.member_role === "creator";

    // Suggestions and voting are locked when a plan is finalized or cancelled.
    const isPlanLocked = placeStatus !== "planning";

    const isTimePollOpen =
        timePoll?.status === "open" && !isPlanLocked;

    const fetchPlan = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getPlanById(planId);

            if (response.success) {
                setPlan(response.plan);
            } else {
                setError(response.message || "Unable to find this plan.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load plan details."
            );
        } finally {
            setLoading(false);
        }
    }, [planId]);

    const fetchMembers = useCallback(async () => {
        try {
            setMembersLoading(true);
            setMembersError("");

            const response = await getPlanMembers(planId);

            if (response.success) {
                setMembers(response.members || []);
            } else {
                setMembersError(
                    response.message || "Unable to load members."
                );
            }
        } catch (err) {
            setMembersError(
                err.response?.data?.message ||
                "Unable to load plan members."
            );
        } finally {
            setMembersLoading(false);
        }
    }, [planId]);

    const fetchSuggestions = useCallback(async () => {
        try {
            setSuggestionsLoading(true);
            setSuggestionsError("");

            const response = await getPlaceSuggestions(planId);

            if (response.success) {
                setSuggestions(response.suggestions || []);
                setSelectedPlaces(response.selectedPlaces || []);
                setPlaceStatus(response.planStatus || "planning");

                setMaxSuggestionsPerMember(
                    response.maxSuggestionsPerMember || 5
                );
            } else {
                setSuggestionsError(
                    response.message || "Unable to load suggestions."
                );
            }
        } catch (err) {
            setSuggestionsError(
                err.response?.data?.message ||
                "Unable to load place suggestions."
            );
        } finally {
            setSuggestionsLoading(false);
        }
    }, [planId]);

    // Fetch the time poll for this plan.
    const fetchTimePoll = useCallback(async () => {
        try {
            setTimePollLoading(true);
            setTimePollError("");

            const response = await getPlanPolls(planId);

            if (response.success) {
                const polls = response.polls || [];

                const existingTimePoll = polls.find(
                    (poll) => poll.poll_type === "time"
                );

                setTimePoll(existingTimePoll || null);
            } else {
                setTimePollError(
                    response.message || "Unable to load the time poll."
                );
            }
        } catch (err) {
            setTimePollError(
                err.response?.data?.message ||
                "Unable to load the time poll."
            );
        } finally {
            setTimePollLoading(false);
        }
    }, [planId]);

    // Initial plan data loading.
    useEffect(() => {
        fetchPlan();
        fetchMembers();
        fetchSuggestions();
        fetchTimePoll();
    }, [fetchPlan, fetchMembers, fetchSuggestions, fetchTimePoll]);

    // Socket.IO: join the plan room and listen for live updates.
    useEffect(() => {
        if (!user?.id || !planId) return;

        const socket = getSocket();

        const joinPlanRoom = () => {
            socket.emit("join-plan", planId, (response) => {
                if (!response?.success) {
                    console.error(
                        "Unable to join plan room:",
                        response?.message
                    );
                }
            });
        };

        const handlePlaceVoteUpdated = () => {
            fetchSuggestions();
        };

        const handleTimePollUpdated = () => {
            fetchTimePoll();
        };

        const handlePlanUpdated = () => {
            fetchPlan();
            fetchSuggestions();
            fetchTimePoll();
        };

        socket.on("connect", joinPlanRoom);

        socket.on(
            "place-vote-updated",
            handlePlaceVoteUpdated
        );

        // Time poll events
        socket.on("poll-created", handleTimePollUpdated);
        socket.on("time-option-added", handleTimePollUpdated);
        socket.on("time-vote-updated", handleTimePollUpdated);
        socket.on("poll-vote-updated", handleTimePollUpdated);
        socket.on("time-finalized", handlePlanUpdated);
        socket.on("poll-closed", handleTimePollUpdated);
        socket.on("plan-updated", handlePlanUpdated);

        if (socket.connected) {
            joinPlanRoom();
        }

        return () => {
            socket.off("connect", joinPlanRoom);

            socket.off(
                "place-vote-updated",
                handlePlaceVoteUpdated
            );

            socket.off("poll-created", handleTimePollUpdated);
            socket.off("time-option-added", handleTimePollUpdated);
            socket.off("time-vote-updated", handleTimePollUpdated);
            socket.off("poll-vote-updated", handleTimePollUpdated);
            socket.off("time-finalized", handlePlanUpdated);
            socket.off("poll-closed", handleTimePollUpdated);
            socket.off("plan-updated", handlePlanUpdated);

            if (socket.connected) {
                socket.emit("leave-plan", planId);
            }
        };
    }, [
        planId,
        user?.id,
        fetchSuggestions,
        fetchTimePoll,
        fetchPlan,
    ]);

    // Create an invitation link.
    const handleCreateInvite = async () => {
        try {
            setInviteLoading(true);
            setInviteError("");
            setSuccessMessage("");
            setInviteLink("");

            const response = await createInvite(planId, {
                expiresInHours: 24,
                maxUses: 5,
            });

            if (response.success) {
                setInviteLink(response.inviteLink);
                setSuccessMessage("Invitation link created successfully.");
            } else {
                setInviteError(
                    response.message || "Unable to create invitation."
                );
            }
        } catch (err) {
            setInviteError(
                err.response?.data?.message ||
                "Unable to create invitation."
            );
        } finally {
            setInviteLoading(false);
        }
    };

    // Copy the invitation link.
    const handleCopyInvite = async () => {
        try {
            await navigator.clipboard.writeText(inviteLink);
            setSuccessMessage("Invitation link copied successfully.");
        } catch {
            setInviteError(
                "Unable to copy the link. Please copy it manually."
            );
        }
    };

    // Remove a member from this plan.
    const handleRemoveMember = async (member) => {
        const confirmed = window.confirm(
            `Are you sure you want to remove ${member.name} from this plan?`
        );

        if (!confirmed) return;

        try {
            setRemovingMemberId(member.id);
            setMembersError("");
            setSuccessMessage("");

            await removeMember(planId, member.id);

            setMembers((previousMembers) =>
                previousMembers.filter(
                    (existingMember) => existingMember.id !== member.id
                )
            );

            setPlan((previousPlan) => ({
                ...previousPlan,
                member_count: Math.max(
                    0,
                    Number(previousPlan.member_count) - 1
                ),
            }));

            setSuccessMessage(`${member.name} was removed from the plan.`);

            await Promise.all([
                fetchSuggestions(),
                fetchTimePoll(),
            ]);
        } catch (err) {
            setMembersError(
                err.response?.data?.message ||
                "Unable to remove this member."
            );
        } finally {
            setRemovingMemberId(null);
        }
    };

    // Search for the first page of places (10 results per request).
    const handleSearchPlaces = async (event) => {
        event.preventDefault();

        const query = searchQuery.trim();

        if (!query) {
            setSearchError("Please enter a place or activity to search.");
            return;
        }

        try {
            setSearchLoading(true);
            setSearchError("");
            setSearchResults([]);
            setSearchPage(1);
            setSearchTotalPages(null);
            setSearchHasNextPage(false);
            setSearchPageTokens({});
            setSearchUsesGooglePagination(false);
            setPlaceSuccess("");

            const response = await searchPlaces(query, 1, null);

            if (response.success) {
                const places = response.places || [];
                const pagination = response.pagination || {};

                setSearchResults(places);
                setSearchTotalPages(
                    Number.isInteger(pagination.totalPages)
                        ? pagination.totalPages
                        : null
                );
                setSearchHasNextPage(
                    Boolean(pagination.hasNextPage || response.nextPageToken)
                );
                setSearchUsesGooglePagination(Boolean(response.nextPageToken));

                if (response.nextPageToken) {
                    setSearchPageTokens({ 2: response.nextPageToken });
                }

                if (!places.length) {
                    setSearchError("No places found. Try a different search.");
                }
            } else {
                setSearchError(response.message || "Unable to search places.");
            }
        } catch (err) {
            setSearchError(
                err.response?.data?.message || "Unable to search places."
            );
        } finally {
            setSearchLoading(false);
        }
    };

    // Fetch the requested page from the backend. Google Places uses page tokens;
    // mock results use a normal page number.
    const handleChangeSearchPage = async (direction) => {
        const nextPage = searchPage + direction;

        if (nextPage < 1 || searchLoading) return;
        if (direction > 0 && !searchHasNextPage) return;
        if (direction < 0 && searchPage <= 1) return;

        const pageToken = searchPageTokens[nextPage] || null;

        if (searchUsesGooglePagination && direction > 0 && !pageToken) {
            setSearchError("The next page token is missing. Please search again.");
            return;
        }

        try {
            setSearchLoading(true);
            setSearchError("");

            const response = await searchPlaces(
                searchQuery.trim(),
                nextPage,
                pageToken
            );

            if (!response.success) {
                setSearchError(response.message || "Unable to load more places.");
                return;
            }

            const places = response.places || [];
            const pagination = response.pagination || {};

            setSearchResults(places);
            setSearchPage(nextPage);
            setSearchHasNextPage(
                Boolean(pagination.hasNextPage || response.nextPageToken)
            );

            if (Number.isInteger(pagination.totalPages)) {
                setSearchTotalPages(pagination.totalPages);
            }

            if (response.nextPageToken) {
                setSearchPageTokens((previous) => ({
                    ...previous,
                    [nextPage + 1]: response.nextPageToken,
                }));
            }

            if (!places.length) {
                setSearchHasNextPage(false);
                setSearchError("No more places were returned for this search.");
            }
        } catch (err) {
            setSearchError(
                err.response?.data?.message || "Unable to load more places."
            );
        } finally {
            setSearchLoading(false);
        }
    };

    // Add a place to the shared suggestions list.
    const handleAddSuggestion = async (place) => {
        try {
            setAddingPlaceId(place.placeId);
            setSearchError("");
            setPlaceSuccess("");

            const response = await addPlaceSuggestion(planId, {
                placeId: place.placeId,
                name: place.name,
                address: place.address,
                location: place.location,
                googleMapsUrl: place.googleMapsUrl,
            });

            if (response.success) {
                setPlaceSuccess(
                    `${place.name} added to the suggestions!`
                );

                await fetchSuggestions();

                setSearchResults((previousResults) =>
                    previousResults.filter(
                        (item) => item.placeId !== place.placeId
                    )
                );
            }
        } catch (err) {
            setSearchError(
                err.response?.data?.message ||
                "Unable to add this place."
            );
        } finally {
            setAddingPlaceId(null);
        }
    };

    // Delete a suggestion.
    const handleDeleteSuggestion = async (suggestion) => {
        const confirmed = window.confirm(
            `Remove ${suggestion.name} from the suggestions?`
        );

        if (!confirmed) return;

        try {
            setDeletingSuggestionId(suggestion.id);
            setSuggestionsError("");
            setPlaceSuccess("");

            await deletePlaceSuggestion(planId, suggestion.id);

            setPlaceSuccess("Place suggestion removed.");
            await fetchSuggestions();
        } catch (err) {
            setSuggestionsError(
                err.response?.data?.message ||
                "Unable to remove this suggestion."
            );
        } finally {
            setDeletingSuggestionId(null);
        }
    };

    // Record a vote. A member cannot remove an existing vote.
    const handleVote = async (suggestion) => {
        if (suggestion.has_voted || isPlanLocked) return;

        try {
            setVotingLoading(true);
            setSuggestionsError("");
            setPlaceSuccess("");

            const response = await voteForPlace(planId, suggestion.id);

            if (response.success) {
                setPlaceSuccess("Your vote has been recorded.");
                await fetchSuggestions();
            }
        } catch (err) {
            setSuggestionsError(
                err.response?.data?.message ||
                "Unable to record your vote."
            );
        } finally {
            setVotingLoading(false);
        }
    };

    // Select or unselect a suggestion.
    const handleToggleSelectedPlace = async (suggestion) => {
        const isAlreadySelected = selectedPlaces.some(
            (place) => place.id === suggestion.id
        );

        try {
            setSelectionLoadingId(suggestion.id);
            setSuggestionsError("");
            setPlaceSuccess("");

            if (isAlreadySelected) {
                await removeSelectedPlace(planId, suggestion.id);

                setPlaceSuccess(
                    `${suggestion.name} removed from Selected Places.`
                );
            } else {
                await addSelectedPlace(planId, suggestion.id);

                setPlaceSuccess(
                    `${suggestion.name} added to Selected Places.`
                );
            }

            await fetchSuggestions();
        } catch (err) {
            setSuggestionsError(
                err.response?.data?.message ||
                "Unable to update selected places."
            );
        } finally {
            setSelectionLoadingId(null);
        }
    };

    // Create the time poll with exactly two initial options.
    const handleCreateTimePoll = async (event) => {
        event.preventDefault();

        if (!isCreator) return;

        if (!initialTimeOne || !initialTimeTwo) {
            setTimePollError("Please select both initial date and time options.");
            return;
        }

        try {
            const firstDate = new Date(initialTimeOne);
            const secondDate = new Date(initialTimeTwo);

            if (
                Number.isNaN(firstDate.getTime()) ||
                Number.isNaN(secondDate.getTime())
            ) {
                setTimePollError("Please enter valid date and time options.");
                return;
            }

            if (
                firstDate <= new Date() ||
                secondDate <= new Date()
            ) {
                setTimePollError("Both options must be in the future.");
                return;
            }

            if (firstDate.getTime() === secondDate.getTime()) {
                setTimePollError("Please select two different date and time options.");
                return;
            }

            setTimeActionLoading(true);
            setTimePollError("");
            setTimePollSuccess("");

            await createPoll(planId, {
                question: "When should we meet?",
                pollType: "time",
                options: [
                    toISOString(initialTimeOne),
                    toISOString(initialTimeTwo),
                ],
                allowMultiple: false,
            });

            setInitialTimeOne("");
            setInitialTimeTwo("");

            setTimePollSuccess("Your time poll has been created.");

            await fetchTimePoll();
        } catch (err) {
            setTimePollError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create the time poll."
            );
        } finally {
            setTimeActionLoading(false);
        }
    };

    // Each member can suggest up to two additional time options.
    const handleSuggestTime = async (event) => {
        event.preventDefault();

        if (!timePoll || !isTimePollOpen) return;

        if (!suggestedTime) {
            setTimePollError("Please select a date and time.");
            return;
        }

        const myAdditionalSuggestions = (timePoll.options || []).filter(
            (option) =>
                !option.is_initial &&
                option.proposed_by === user?.id
        ).length;

        if (myAdditionalSuggestions >= 2) {
            setTimePollError(
                "You have already suggested the maximum of 2 additional time options."
            );
            return;
        }

        try {
            const selectedDate = new Date(suggestedTime);

            if (Number.isNaN(selectedDate.getTime())) {
                setTimePollError("Please select a valid date and time.");
                return;
            }

            if (selectedDate <= new Date()) {
                setTimePollError("Please select a future date and time.");
                return;
            }

            setTimeActionLoading(true);
            setTimePollError("");
            setTimePollSuccess("");

            await addTimeOption(
                planId,
                timePoll.poll_id,
                toISOString(suggestedTime)
            );

            setSuggestedTime("");
            setTimePollSuccess("Your time option has been suggested.");

            await fetchTimePoll();
        } catch (err) {
            setTimePollError(
                err.response?.data?.message ||
                err.message ||
                "Unable to suggest this time."
            );
        } finally {
            setTimeActionLoading(false);
        }
    };

    // Vote for one time option. Voting again changes the member's vote.
    const handleVoteTime = async (option) => {
        if (!timePoll || !isTimePollOpen) return;

        const optionId = option.id || option.option_id;

        if (!optionId) {
            setTimePollError("Unable to identify this time option.");
            return;
        }

        try {
            setVotingTimeOptionId(optionId);
            setTimePollError("");
            setTimePollSuccess("");

            await votePoll(
                planId,
                timePoll.poll_id,
                [optionId]
            );

            setTimePollSuccess("Your vote has been recorded.");

            await fetchTimePoll();
        } catch (err) {
            setTimePollError(
                err.response?.data?.message ||
                "Unable to record your vote."
            );
        } finally {
            setVotingTimeOptionId(null);
        }
    };

    // Only the plan creator can finalize the selected time.
    const handleFinalizeTime = async (option) => {
        if (!isCreator || !timePoll || !isTimePollOpen) return;

        const confirmed = window.confirm(
            `Finalize ${formatTimeOption(option)} as the plan date and time?`
        );

        if (!confirmed) return;

        const optionId = option.id || option.option_id;

        if (!optionId) {
            setTimePollError("Unable to identify this time option.");
            return;
        }

        try {
            setFinalizingOptionId(optionId);
            setTimePollError("");
            setTimePollSuccess("");

            await finalizeTimePoll(
                planId,
                timePoll.poll_id,
                optionId
            );

            setTimePollSuccess("The plan date and time have been finalized.");

            await Promise.all([
                fetchPlan(),
                fetchSuggestions(),
                fetchTimePoll(),
            ]);
        } catch (err) {
            setTimePollError(
                err.response?.data?.message ||
                "Unable to finalize this time."
            );
        } finally {
            setFinalizingOptionId(null);
        }
    };

    const mySuggestionCount = suggestions.filter(
        (suggestion) => suggestion.suggested_by === user?.id
    ).length;

    const hasReachedSuggestionLimit =
        mySuggestionCount >= maxSuggestionsPerMember;

    const timeOptions = timePoll?.options || [];

    const myAdditionalTimeSuggestions = timeOptions.filter(
        (option) =>
            !option.is_initial &&
            option.proposed_by === user?.id
    ).length;

    const hasReachedTimeSuggestionLimit =
        myAdditionalTimeSuggestions >= 2;

    if (loading) {
        return (
            <div className="plans-page">
                <div className="plan-details-state">
                    <div className="loading-spinner"></div>
                    <h3>Loading plan details...</h3>
                    <p>Please wait while we fetch your plan.</p>
                </div>
            </div>
        );
    }

    if (error || !plan) {
        return (
            <div className="plans-page">
                <Link to="/plans" className="back-link">
                    ← Back to My Plans
                </Link>

                <div className="plan-details-state">
                    <div className="details-state-icon">!</div>
                    <h3>Unable to load plan</h3>
                    <p>{error || "This plan could not be found."}</p>

                    <Link to="/plans" className="btn btn-primary">
                        Back to My Plans
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="plans-page plan-details-page">
            <Link to="/plans" className="back-link">
                ← Back to My Plans
            </Link>

            {/* Plan overview */}
            <div className="plan-overview-card">
                <div className="plan-overview-top">
                    <span className="plan-category">
                        {formatCategory(plan.category)}
                    </span>

                    <span className={`plan-status ${plan.status}`}>
                        {plan.status}
                    </span>
                </div>

                <div className="plan-overview-content">
                    <h1>{plan.title}</h1>

                    <p className="plan-overview-description">
                        {plan.description ||
                            "No description has been added yet."}
                    </p>
                </div>

                <div className="plan-overview-meta">
                    <div className="overview-meta-item">
                        <div className="overview-meta-icon">▦</div>
                        <div>
                            <span className="overview-meta-label">
                                Date and Time
                            </span>
                            <strong>
                                {formatDate(plan.scheduled_at)}
                            </strong>
                        </div>
                    </div>

                    <div className="overview-meta-item">
                        <div className="overview-meta-icon">♙</div>
                        <div>
                            <span className="overview-meta-label">
                                Members
                            </span>
                            <strong>
                                {members.length}{" "}
                                {members.length === 1 ? "Member" : "Members"}
                            </strong>
                        </div>
                    </div>

                    <div className="overview-meta-item">
                        <div className="overview-meta-icon">✦</div>
                        <div>
                            <span className="overview-meta-label">
                                Your Role
                            </span>
                            <strong>
                                {isCreator ? "Plan Creator" : "Member"}
                            </strong>
                        </div>
                    </div>
                </div>
            </div>

            {/* Plan members */}
            <section className="members-section">
                <div className="members-section-heading">
                    <div>
                        <h2>Plan Members</h2>
                        <p>Everyone participating in this plan.</p>
                    </div>

                    <span className="members-count">
                        {members.length}{" "}
                        {members.length === 1 ? "Member" : "Members"}
                    </span>
                </div>

                {isCreator && (
                    <div className="invite-card">
                        <div className="invite-card-content">
                            <div className="invite-card-icon">↗</div>
                            <div>
                                <h3>Invite your friends</h3>
                                <p>
                                    Create a shareable link so your friends
                                    can join this plan.
                                </p>
                                <span className="invite-expiry-note">
                                    Link expires in 24 hours or after 5 uses.
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleCreateInvite}
                            disabled={inviteLoading}
                        >
                            {inviteLoading
                                ? "Generating..."
                                : "Generate Invite Link"}
                        </button>

                        {inviteError && (
                            <p className="inline-error">{inviteError}</p>
                        )}

                        {inviteLink && (
                            <div className="invite-link-container">
                                <input
                                    type="text"
                                    value={inviteLink}
                                    readOnly
                                    aria-label="Invitation link"
                                />

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={handleCopyInvite}
                                >
                                    Copy Link
                                </button>
                            </div>
                        )}

                        {successMessage && (
                            <p className="inline-success">
                                {successMessage}
                            </p>
                        )}
                    </div>
                )}

                {membersError && (
                    <div className="inline-error members-error">
                        {membersError}
                        <button type="button" onClick={fetchMembers}>
                            Try again
                        </button>
                    </div>
                )}

                {membersLoading ? (
                    <div className="members-loading">
                        <div className="loading-spinner"></div>
                        <p>Loading members...</p>
                    </div>
                ) : members.length === 0 ? (
                    <div className="members-empty">
                        <h3>No members found</h3>
                        <p>Members will appear here when they join.</p>
                    </div>
                ) : (
                    <div className="members-list">
                        {members.map((member) => (
                            <div className="member-item" key={member.id}>
                                <div className="member-avatar">
                                    {member.avatar_url ? (
                                        <img
                                            src={member.avatar_url}
                                            alt={member.name}
                                        />
                                    ) : (
                                        member.name
                                            ?.charAt(0)
                                            .toUpperCase() || "?"
                                    )}
                                </div>

                                <div className="member-information">
                                    <strong>{member.name}</strong>
                                    <span>{member.email}</span>
                                </div>

                                <span
                                    className={`member-role ${
                                        member.role === "creator"
                                            ? "creator-role"
                                            : ""
                                    }`}
                                >
                                    {member.role === "creator"
                                        ? "Creator"
                                        : "Member"}
                                </span>

                                {isCreator && member.role !== "creator" && (
                                    <button
                                        type="button"
                                        className="remove-member-button"
                                        onClick={() =>
                                            handleRemoveMember(member)
                                        }
                                        disabled={
                                            removingMemberId === member.id
                                        }
                                    >
                                        {removingMemberId === member.id
                                            ? "Removing..."
                                            : "Remove"}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Time poll */}
            <section className="time-poll-section">
                <div className="time-poll-heading">
                    <div>
                        <h2>Decide the Date & Time</h2>
                        <p>
                            Vote together to find a suitable time for everyone.
                        </p>
                    </div>

                    {timePoll && (
                        <span
                            className={`time-poll-status ${
                                timePoll.status === "open"
                                    ? "time-poll-status-open"
                                    : "time-poll-status-closed"
                            }`}
                        >
                            {timePoll.status}
                        </span>
                    )}
                </div>

                {timePollError && (
                    <div className="inline-error time-poll-message">
                        {timePollError}
                    </div>
                )}

                {timePollSuccess && (
                    <div className="inline-success time-poll-message">
                        {timePollSuccess}
                    </div>
                )}

                {timePollLoading ? (
                    <div className="members-loading">
                        <div className="loading-spinner"></div>
                        <p>Loading time poll...</p>
                    </div>
                ) : !timePoll ? (
                    isCreator && !isPlanLocked ? (
                        <div className="time-poll-create-card">
                            <div className="time-poll-empty-icon">▦</div>

                            <h3>Create a time poll</h3>
                            <p>
                                Choose two possible dates and times. Your
                                members can vote or suggest two additional
                                options each.
                            </p>

                            <form
                                className="time-poll-create-form"
                                onSubmit={handleCreateTimePoll}
                            >
                                <div className="time-input-group">
                                    <label htmlFor="initial-time-one">
                                        First option
                                    </label>

                                    <input
                                        id="initial-time-one"
                                        type="datetime-local"
                                        value={initialTimeOne}
                                        min={getCurrentLocalDateTime()}
                                        onChange={(event) =>
                                            setInitialTimeOne(event.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <div className="time-input-group">
                                    <label htmlFor="initial-time-two">
                                        Second option
                                    </label>

                                    <input
                                        id="initial-time-two"
                                        type="datetime-local"
                                        value={initialTimeTwo}
                                        min={getCurrentLocalDateTime()}
                                        onChange={(event) =>
                                            setInitialTimeTwo(event.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={timeActionLoading}
                                >
                                    {timeActionLoading
                                        ? "Creating..."
                                        : "Create Time Poll"}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div className="time-poll-empty-card">
                            <h3>No time poll created yet</h3>
                            <p>
                                The plan creator will create a time poll so
                                everyone can choose a suitable date and time.
                            </p>
                        </div>
                    )
                ) : (
                    <>
                        <div className="time-poll-question-card">
                            <div>
                                <span className="time-poll-eyebrow">
                                    TIME POLL
                                </span>
                                <h3>{timePoll.question}</h3>
                                <p>
                                    Select one option. You can change your vote
                                    whenever you want while the poll is open.
                                </p>
                            </div>

                            <div className="time-poll-member-count">
                                <strong>{members.length}</strong>
                                <span>
                                    {members.length === 1
                                        ? "Member"
                                        : "Members"}
                                </span>
                            </div>
                        </div>

                        {isTimePollOpen && !hasReachedTimeSuggestionLimit && (
                            <form
                                className="time-suggest-form"
                                onSubmit={handleSuggestTime}
                            >
                                <div className="time-suggest-form-text">
                                    <h3>Suggest another time</h3>
                                    <p>
                                        You can suggest up to 2 additional
                                        options. You have used{" "}
                                        {myAdditionalTimeSuggestions} of 2.
                                    </p>
                                </div>

                                <div className="time-suggest-controls">
                                    <input
                                        type="datetime-local"
                                        value={suggestedTime}
                                        min={getCurrentLocalDateTime()}
                                        onChange={(event) =>
                                            setSuggestedTime(event.target.value)
                                        }
                                        required
                                        aria-label="Suggest another date and time"
                                    />

                                    <button
                                        type="submit"
                                        className="btn btn-secondary"
                                        disabled={timeActionLoading}
                                    >
                                        {timeActionLoading
                                            ? "Adding..."
                                            : "Suggest Time"}
                                    </button>
                                </div>
                            </form>
                        )}

                        {isTimePollOpen && hasReachedTimeSuggestionLimit && (
                            <p className="time-suggestion-limit">
                                You have used your limit of 2 additional time
                                suggestions.
                            </p>
                        )}

                        {timeOptions.length === 0 ? (
                            <div className="time-poll-empty-card">
                                <h3>No time options available</h3>
                                <p>
                                    There are currently no date and time
                                    options in this poll.
                                </p>
                            </div>
                        ) : (
                            <div className="time-options-list">
                                {timeOptions.map((option) => {
                                    const optionId =
                                        option.id || option.option_id;

                                    const voteCount = Number(
                                        option.vote_count || 0
                                    );

                                    const votePercentage =
                                        members.length > 0
                                            ? Math.min(
                                                100,
                                                Math.round(
                                                    (voteCount / members.length) *
                                                        100
                                                )
                                            )
                                            : 0;

                                    const hasVoted = Boolean(
                                        option.voted_by_me
                                    );

                                    const isInitial = Boolean(
                                        option.is_initial
                                    );

                                    return (
                                        <div
                                            className={`time-option-card ${
                                                hasVoted
                                                    ? "time-option-voted"
                                                    : ""
                                            }`}
                                            key={optionId}
                                        >
                                            <div className="time-option-main">
                                                <div className="time-option-date-icon">
                                                    ▦
                                                </div>

                                                <div className="time-option-details">
                                                    <div className="time-option-title-row">
                                                        <h4>
                                                            {formatTimeOption(
                                                                option
                                                            )}
                                                        </h4>

                                                        {hasVoted && (
                                                            <span className="time-your-vote">
                                                                ✓ Your vote
                                                            </span>
                                                        )}
                                                    </div>

                                                    <span className="time-option-proposer">
                                                        {isInitial
                                                            ? "Initial option"
                                                            : `Suggested by ${
                                                                  option.proposer_name ||
                                                                  "a member"
                                                              }`}
                                                    </span>

                                                    <div className="time-vote-progress">
                                                        <div className="time-vote-progress-track">
                                                            <div
                                                                className="time-vote-progress-fill"
                                                                style={{
                                                                    width: `${votePercentage}%`,
                                                                }}
                                                            />
                                                        </div>

                                                        <div className="time-vote-stats">
                                                            <span>
                                                                {voteCount} of{" "}
                                                                {members.length}{" "}
                                                                {members.length === 1
                                                                    ? "member"
                                                                    : "members"}{" "}
                                                                voted
                                                            </span>

                                                            <strong>
                                                                {votePercentage}%
                                                            </strong>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="time-option-actions">
                                                {isTimePollOpen && (
                                                    <button
                                                        type="button"
                                                        className={
                                                            hasVoted
                                                                ? "btn btn-secondary"
                                                                : "btn btn-primary"
                                                        }
                                                        onClick={() =>
                                                            handleVoteTime(option)
                                                        }
                                                        disabled={
                                                            votingTimeOptionId !==
                                                                null
                                                        }
                                                    >
                                                        {votingTimeOptionId ===
                                                        optionId
                                                            ? "Saving..."
                                                            : hasVoted
                                                                ? "Your Vote"
                                                                : "Vote"}
                                                    </button>
                                                )}

                                                {isCreator && isTimePollOpen && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-finalize"
                                                        onClick={() =>
                                                            handleFinalizeTime(
                                                                option
                                                            )
                                                        }
                                                        disabled={
                                                            finalizingOptionId !==
                                                                null
                                                        }
                                                    >
                                                        {finalizingOptionId ===
                                                        optionId
                                                            ? "Finalizing..."
                                                            : "Finalize"}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {timePoll.status !== "open" && (
                            <div className="time-poll-closed-notice">
                                <strong>Time poll closed</strong>
                                <p>
                                    This poll is no longer accepting votes or
                                    suggestions.
                                </p>
                            </div>
                        )}

                        {isTimePollOpen && (
                            <p className="time-poll-footer-note">
                                {isCreator
                                    ? "As the creator, you can finalize any option. Finalizing will set the plan date and time and close this poll."
                                    : "You can vote for one option. Selecting another option will automatically change your previous vote."}
                            </p>
                        )}
                    </>
                )}
            </section>

            {/* Collaborative place suggestions */}
            <section className="place-section">
                <div className="place-section-heading">
                    <div>
                        <h2>Find Your Destination</h2>
                        <p>
                            Everyone can suggest up to{" "}
                            {maxSuggestionsPerMember} places. Vote together
                            to decide where to go.
                        </p>
                    </div>

                    <span className={`plan-status ${placeStatus}`}>
                        {placeStatus}
                    </span>
                </div>

                {isPlanLocked && (
                    <div className="inline-error">
                        This plan is {placeStatus}. Place suggestions and
                        voting are no longer available.
                    </div>
                )}

                {/* Selected Places section is always visible. */}
                <section className="selected-places-section">
                    <div className="selected-places-heading">
                        <div>
                            <h3>Selected Places</h3>
                            <p>
                                Places selected by the plan creator.
                            </p>
                        </div>

                        <span className="members-count">
                            {selectedPlaces.length} Selected
                        </span>
                    </div>

                    {suggestionsLoading ? (
                        <div className="members-loading">
                            <div className="loading-spinner"></div>
                            <p>Loading selected places...</p>
                        </div>
                    ) : selectedPlaces.length === 0 ? (
                        <div className="members-empty">
                            <h3>No places selected yet</h3>
                            <p>
                                The creator can select multiple places from
                                the suggestions below.
                            </p>
                        </div>
                    ) : (
                        <div className="selected-places-list">
                            {selectedPlaces.map((place) => (
                                <div
                                    className="selected-place-card"
                                    key={place.id}
                                >
                                    <div className="selected-place-content">
                                        <div className="selected-place-icon">
                                            ✓
                                        </div>

                                        <div>
                                            <h4>{place.name}</h4>
                                            <p>
                                                {place.address ||
                                                    "Address unavailable"}
                                            </p>

                                            {place.google_maps_url && (
                                                <a
                                                    href={place.google_maps_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="place-map-link"
                                                >
                                                    View on Google Maps ↗
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {isCreator && !isPlanLocked && (
                                        <button
                                            type="button"
                                            className="remove-member-button"
                                            onClick={() =>
                                                handleToggleSelectedPlace(place)
                                            }
                                            disabled={
                                                selectionLoadingId === place.id
                                            }
                                        >
                                            {selectionLoadingId === place.id
                                                ? "Removing..."
                                                : "Remove Selection"}
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Place search */}
                {!isPlanLocked && (
                    <div className="place-search-card">
                        <h3>Search for places</h3>
                        <p>
                            Search restaurants, cafes, parks, malls and
                            activities.
                        </p>

                        <form
                            className="place-search-form"
                            onSubmit={handleSearchPlaces}
                        >
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(event) =>
                                    setSearchQuery(event.target.value)
                                }
                                placeholder="e.g. Restaurants in Ghaziabad"
                                maxLength={200}
                            />

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={searchLoading}
                            >
                                {searchLoading ? "Searching..." : "Search"}
                            </button>
                        </form>

                        {searchError && (
                            <p className="inline-error">{searchError}</p>
                        )}

                        {placeSuccess && (
                            <p className="inline-success">{placeSuccess}</p>
                        )}

                        {searchResults.length > 0 && (
                            <div className="place-search-results">
                                <h4>Search Results</h4>

                                {searchResults.map((place) => (
                                    <div
                                        className="place-result-item"
                                        key={place.placeId}
                                    >
                                        <div className="place-result-info">
                                            <strong>{place.name}</strong>
                                            <span>
                                                {place.address ||
                                                    "Address unavailable"}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            onClick={() =>
                                                handleAddSuggestion(place)
                                            }
                                            disabled={
                                                addingPlaceId === place.placeId ||
                                                hasReachedSuggestionLimit
                                            }
                                        >
                                            {addingPlaceId === place.placeId
                                                ? "Adding..."
                                                : hasReachedSuggestionLimit
                                                    ? "Limit reached"
                                                    : "Add"}
                                        </button>
                                    </div>
                                ))}

                                <div
                                    className="place-search-pagination"
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: "12px",
                                        marginTop: "18px",
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => handleChangeSearchPage(-1)}
                                        disabled={searchLoading || searchPage <= 1}
                                    >
                                        Previous
                                    </button>

                                    <span aria-live="polite">
                                        {searchTotalPages
                                            ? `Page ${searchPage} of ${searchTotalPages}`
                                            : `Page ${searchPage}`}
                                    </span>

                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => handleChangeSearchPage(1)}
                                        disabled={
                                            searchLoading ||
                                            !searchHasNextPage
                                        }
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}

                        {hasReachedSuggestionLimit && (
                            <p className="suggestion-limit-message">
                                You have reached your limit of{" "}
                                {maxSuggestionsPerMember} suggestions.
                            </p>
                        )}
                    </div>
                )}

                {/* Shared suggestions */}
                <div className="suggestions-heading">
                    <div>
                        <h3>Shared Place Suggestions</h3>
                        <p>
                            All suggestions from your plan members appear
                            here.
                        </p>
                    </div>

                    <span className="members-count">
                        {suggestions.length}{" "}
                        {suggestions.length === 1
                            ? "Suggestion"
                            : "Suggestions"}
                    </span>
                </div>

                {suggestionsError && (
                    <div className="inline-error">
                        {suggestionsError}
                        <button
                            type="button"
                            onClick={fetchSuggestions}
                        >
                            Try again
                        </button>
                    </div>
                )}

                {suggestionsLoading ? (
                    <div className="members-loading">
                        <div className="loading-spinner"></div>
                        <p>Loading place suggestions...</p>
                    </div>
                ) : suggestions.length === 0 ? (
                    <div className="members-empty">
                        <h3>No places suggested yet</h3>
                        <p>
                            Search for a place and add the first suggestion.
                        </p>
                    </div>
                ) : (
                    <div className="place-suggestions-list">
                        {suggestions.map((suggestion) => {
                            const isSelected = selectedPlaces.some(
                                (place) => place.id === suggestion.id
                            );

                            const canDelete =
                                isCreator ||
                                suggestion.suggested_by === user?.id;

                            const voteCount = Number(
                                suggestion.vote_count || 0
                            );

                            const totalMembers = members.length;

                            const votePercentage =
                                totalMembers > 0
                                    ? Math.round(
                                        (voteCount / totalMembers) * 100
                                    )
                                    : 0;

                            return (
                                <div
                                    className={`place-suggestion-card ${
                                        isSelected ? "selected-place" : ""
                                    }`}
                                    key={suggestion.id}
                                >
                                    <div className="place-suggestion-content">
                                        <div className="place-suggestion-top">
                                            <h3>{suggestion.name}</h3>

                                            {isSelected && (
                                                <span className="selected-place-label">
                                                    Selected
                                                </span>
                                            )}
                                        </div>

                                        <p className="place-suggestion-address">
                                            {suggestion.address ||
                                                "Address unavailable"}
                                        </p>

                                        <span className="suggested-by">
                                            Suggested by{" "}
                                            {suggestion.suggested_by_name}
                                        </span>

                                        <div className="place-voting-results">
                                            <div className="place-voting-progress">
                                                <div
                                                    className="place-voting-progress-fill"
                                                    style={{
                                                        width: `${votePercentage}%`,
                                                    }}
                                                ></div>
                                            </div>

                                            <div className="place-voting-info">
                                                <span>
                                                    {voteCount} of {totalMembers}{" "}
                                                    {totalMembers === 1
                                                        ? "member"
                                                        : "members"}{" "}
                                                    voted
                                                </span>

                                                <strong>
                                                    {votePercentage}%
                                                </strong>
                                            </div>

                                            {suggestion.has_voted && (
                                                <span className="your-vote-indicator">
                                                    ✓ Your vote
                                                </span>
                                            )}
                                        </div>

                                        {suggestion.google_maps_url && (
                                            <a
                                                href={suggestion.google_maps_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="place-map-link"
                                            >
                                                View on Google Maps ↗
                                            </a>
                                        )}
                                    </div>

                                    <div className="place-suggestion-actions">
                                        {!isPlanLocked && (
                                            <button
                                                type="button"
                                                className={
                                                    suggestion.has_voted
                                                        ? "btn btn-secondary"
                                                        : "btn btn-primary"
                                                }
                                                onClick={() =>
                                                    handleVote(suggestion)
                                                }
                                                disabled={
                                                    votingLoading ||
                                                    suggestion.has_voted
                                                }
                                            >
                                                {suggestion.has_voted
                                                    ? "✓ Voted"
                                                    : "Vote"}
                                            </button>
                                        )}

                                        {!isPlanLocked && canDelete && (
                                            <button
                                                type="button"
                                                className="remove-member-button"
                                                onClick={() =>
                                                    handleDeleteSuggestion(
                                                        suggestion
                                                    )
                                                }
                                                disabled={
                                                    deletingSuggestionId ===
                                                    suggestion.id
                                                }
                                            >
                                                {deletingSuggestionId ===
                                                suggestion.id
                                                    ? "Removing..."
                                                    : "Remove"}
                                            </button>
                                        )}

                                        {isCreator && !isPlanLocked && (
                                            <button
                                                type="button"
                                                className="btn btn-secondary"
                                                onClick={() =>
                                                    handleToggleSelectedPlace(
                                                        suggestion
                                                    )
                                                }
                                                disabled={
                                                    selectionLoadingId ===
                                                    suggestion.id
                                                }
                                            >
                                                {selectionLoadingId ===
                                                suggestion.id
                                                    ? "Updating..."
                                                    : isSelected
                                                        ? "Remove Selection"
                                                        : "Select Place"}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default PlanDetails;