
import "./PlaceSuggestions.css";
import "./SelectedPlaces.css";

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

    const isCreator = plan?.member_role === "creator";

    // Suggestions and voting are locked when a plan is finalized or cancelled.
    const isPlanLocked = placeStatus !== "planning";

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

    // Initial plan data loading.
    useEffect(() => {
        fetchPlan();
        fetchMembers();
        fetchSuggestions();
    }, [fetchPlan, fetchMembers, fetchSuggestions]);

    // Socket.IO: join the plan room and listen for live voting updates.
    useEffect(() => {
        if (!user?.id || !planId) return;

        const socket = getSocket();

        // Join the plan room after connecting.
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

        // Refresh suggestions when a member votes.
        const handlePlaceVoteUpdated = () => {
            fetchSuggestions();
        };

        socket.on("connect", joinPlanRoom);

        socket.on(
            "place-vote-updated",
            handlePlaceVoteUpdated
        );

        // The socket might already be connected.
        if (socket.connected) {
            joinPlanRoom();
        }

        // Cleanup when leaving the page or changing plans.
        return () => {
            socket.off("connect", joinPlanRoom);

            socket.off(
                "place-vote-updated",
                handlePlaceVoteUpdated
            );

            if (socket.connected) {
                socket.emit("leave-plan", planId);
            }
        };
    }, [planId, user?.id, fetchSuggestions]);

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

            await fetchSuggestions();
        } catch (err) {
            setMembersError(
                err.response?.data?.message ||
                "Unable to remove this member."
            );
        } finally {
            setRemovingMemberId(null);
        }
    };

    // Search for places.
    const handleSearchPlaces = async (event) => {
        event.preventDefault();

        if (!searchQuery.trim()) {
            setSearchError("Please enter a place or activity to search.");
            return;
        }

        try {
            setSearchLoading(true);
            setSearchError("");
            setSearchResults([]);
            setPlaceSuccess("");

            const response = await searchPlaces(searchQuery.trim());

            if (response.success) {
                setSearchResults(response.places || []);

                if (!response.places?.length) {
                    setSearchError(
                        "No places found. Try a different search."
                    );
                }
            } else {
                setSearchError(
                    response.message || "Unable to search places."
                );
            }
        } catch (err) {
            setSearchError(
                err.response?.data?.message ||
                "Unable to search places."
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
    // Selecting a place does not finalize or lock the plan.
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

    const mySuggestionCount = suggestions.filter(
        (suggestion) => suggestion.suggested_by === user?.id
    ).length;

    const hasReachedSuggestionLimit =
        mySuggestionCount >= maxSuggestionsPerMember;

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

                                        {/* Voting progress bar */}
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

            {/* Other plan features */}
            <div className="plan-workspace-heading">
                <div>
                    <h2>More Plan Features</h2>
                    <p>
                        Other tools to help organize your activity together.
                    </p>
                </div>
            </div>

            <div className="plan-workspace-grid">
                <div className="workspace-card">
                    <div className="workspace-card-icon blue">▦</div>
                    <h3>Availability</h3>
                    <p>
                        Find a suitable date and time for everyone.
                    </p>
                    <span className="workspace-coming-soon">
                        Coming next
                    </span>
                </div>
            </div>
        </div>
    );
};

export default PlanDetails;
