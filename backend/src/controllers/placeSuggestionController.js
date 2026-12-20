
const pool = require("../db/pool");
const { getIO } = require("../socket");

const {
    MAX_PLACE_SUGGESTIONS_PER_MEMBER
} = require("../config/planConfig");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Emit events without affecting successful database operations
const emitPlanEvent = (planId, event, data) => {
    try {
        getIO().to(`plan:${planId}`).emit(event, data);
    } catch (err) {
        console.error("Place Suggestion Socket Error:", err);
    }
};

// Check whether the plan is still accepting place suggestions and votes.
// Locking the plan row also prevents concurrent changes from bypassing
// the per-member suggestion limit or plan-status checks.
const checkPlanAvailability = async (client, planId) => {
    const result = await client.query(
        `SELECT id, creator_id, status
         FROM plans
         WHERE id = $1
         FOR UPDATE`,
        [planId]
    );

    if (result.rows.length === 0) {
        return {
            error: "Plan not found.",
            status: 404
        };
    }

    if (result.rows[0].status !== "planning") {
        return {
            error: "This plan is no longer accepting place suggestions or votes.",
            status: 400
        };
    }

    return {
        plan: result.rows[0]
    };
};

// Check plan membership
const checkMembership = async (client, planId, userId) => {
    const result = await client.query(
        `SELECT role
         FROM plan_members
         WHERE plan_id = $1 AND user_id = $2`,
        [planId, userId]
    );

    return result.rows[0] || null;
};

// Get all place suggestions and selected places for a plan
const getPlaceSuggestions = async (req, res) => {
    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const membership = await pool.query(
            `SELECT 1
             FROM plan_members
             WHERE plan_id = $1 AND user_id = $2`,
            [planId, userId]
        );

        if (membership.rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const planResult = await pool.query(
            `SELECT status
             FROM plans
             WHERE id = $1`,
            [planId]
        );

        if (planResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found."
            });
        }

        const result = await pool.query(
            `SELECT
                ps.id,
                ps.plan_id,
                ps.google_place_id,
                ps.name,
                ps.address,
                ps.latitude,
                ps.longitude,
                ps.google_maps_url,
                ps.suggested_by,
                ps.created_at,
                u.name AS suggested_by_name,

                COUNT(DISTINCT pv.id)::INTEGER AS vote_count,

                EXISTS (
                    SELECT 1
                    FROM place_votes my_vote
                    WHERE my_vote.suggestion_id = ps.id
                      AND my_vote.plan_id = ps.plan_id
                      AND my_vote.user_id = $2
                ) AS has_voted,

                EXISTS (
                    SELECT 1
                    FROM plan_selected_places selected
                    WHERE selected.suggestion_id = ps.id
                      AND selected.plan_id = ps.plan_id
                ) AS is_selected

             FROM place_suggestions ps

             JOIN users u
                ON u.id = ps.suggested_by

             LEFT JOIN place_votes pv
                ON pv.suggestion_id = ps.id
               AND pv.plan_id = ps.plan_id

             WHERE ps.plan_id = $1

             GROUP BY ps.id, u.name

             ORDER BY vote_count DESC, ps.created_at ASC`,
            [planId, userId]
        );

        const suggestions = result.rows;

        // Selected places are a separate collection.
        // They are still present in suggestions as well.
        const selectedPlaces = suggestions.filter(
            (suggestion) => suggestion.is_selected
        );

        return res.status(200).json({
            success: true,
            count: suggestions.length,
            suggestions,
            selectedPlaces,
            planStatus: planResult.rows[0].status,
            maxSuggestionsPerMember: MAX_PLACE_SUGGESTIONS_PER_MEMBER
        });
    } catch (err) {
        console.error("Get Place Suggestions Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch place suggestions."
        });
    }
};

// Add a new place suggestion
const addPlaceSuggestion = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        const {
            placeId,
            name,
            address,
            location,
            googleMapsUrl
        } = req.body || {};

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        if (
            typeof placeId !== "string" ||
            !placeId.trim() ||
            placeId.length > 255 ||
            typeof name !== "string" ||
            !name.trim() ||
            name.length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid Google Place ID and place name are required."
            });
        }

        const latitude = location?.latitude;
        const longitude = location?.longitude;

        if (
            (latitude == null) !== (longitude == null) ||
            (latitude != null && (
                typeof latitude !== "number" ||
                !Number.isFinite(latitude) ||
                latitude < -90 ||
                latitude > 90
            )) ||
            (longitude != null && (
                typeof longitude !== "number" ||
                !Number.isFinite(longitude) ||
                longitude < -180 ||
                longitude > 180
            ))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid place coordinates."
            });
        }

        if (
            address != null &&
            (typeof address !== "string" || address.length > 2000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid place address."
            });
        }

        if (
            googleMapsUrl != null &&
            (typeof googleMapsUrl !== "string" ||
                googleMapsUrl.length > 2000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Google Maps URL."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        const membership = await checkMembership(client, planId, userId);

        if (!membership) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const countResult = await client.query(
            `SELECT COUNT(*)::INTEGER AS suggestion_count
             FROM place_suggestions
             WHERE plan_id = $1 AND suggested_by = $2`,
            [planId, userId]
        );

        if (
            countResult.rows[0].suggestion_count >=
            MAX_PLACE_SUGGESTIONS_PER_MEMBER
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: `You can suggest a maximum of ${MAX_PLACE_SUGGESTIONS_PER_MEMBER} places per plan.`
            });
        }

        const result = await client.query(
            `INSERT INTO place_suggestions (
                plan_id,
                suggested_by,
                google_place_id,
                name,
                address,
                latitude,
                longitude,
                google_maps_url
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                planId,
                userId,
                placeId.trim(),
                name.trim(),
                address?.trim() || null,
                latitude ?? null,
                longitude ?? null,
                googleMapsUrl?.trim() || null
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        const suggestion = result.rows[0];

        emitPlanEvent(planId, "place-suggestion-added", {
            suggestion
        });

        return res.status(201).json({
            success: true,
            message: "Place suggestion added successfully.",
            suggestion
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This place has already been suggested for this plan."
            });
        }

        console.error("Add Place Suggestion Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to add place suggestion."
        });
    } finally {
        if (client) client.release();
    }
};

// Delete a place suggestion
// The creator or the person who suggested it can delete it.
const deletePlaceSuggestion = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, suggestionId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(suggestionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan or suggestion ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        const membership = await checkMembership(client, planId, userId);

        if (!membership) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const result = await client.query(
            `DELETE FROM place_suggestions
             WHERE id = $1
               AND plan_id = $2
               AND (
                    suggested_by = $3
                    OR $3 = $4
               )
             RETURNING id`,
            [
                suggestionId,
                planId,
                userId,
                availability.plan.creator_id
            ]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Place suggestion not found or you cannot remove it."
            });
        }

        await client.query("COMMIT");
        transactionStarted = false;

        // Related votes and selected-place entries are deleted
        // automatically through the database foreign keys.
        emitPlanEvent(planId, "place-suggestion-removed", {
            suggestionId
        });

        return res.status(200).json({
            success: true,
            message: "Place suggestion removed successfully."
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Delete Place Suggestion Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to remove place suggestion."
        });
    } finally {
        if (client) client.release();
    }
};

// Vote for a place or change the current user's vote
const voteForPlace = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId } = req.params;
        const { suggestionId } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(suggestionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan or suggestion ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        const membership = await checkMembership(client, planId, userId);

        if (!membership) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const suggestion = await client.query(
            `SELECT id
             FROM place_suggestions
             WHERE id = $1 AND plan_id = $2`,
            [suggestionId, planId]
        );

        if (suggestion.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Place suggestion not found."
            });
        }

        const result = await client.query(
            `INSERT INTO place_votes (
                plan_id,
                suggestion_id,
                user_id
             )
             VALUES ($1, $2, $3)
             ON CONFLICT (plan_id, user_id)
             DO UPDATE SET
                suggestion_id = EXCLUDED.suggestion_id,
                created_at = NOW()
             RETURNING *`,
            [planId, suggestionId, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        emitPlanEvent(planId, "place-vote-updated", {
            suggestionId,
            userId
        });

        return res.status(200).json({
            success: true,
            message: "Your vote has been recorded.",
            vote: result.rows[0]
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Vote For Place Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to record your vote."
        });
    } finally {
        if (client) client.release();
    }
};

// Remove the current user's vote
const removePlaceVote = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        const membership = await checkMembership(client, planId, userId);

        if (!membership) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const result = await client.query(
            `DELETE FROM place_votes
             WHERE plan_id = $1 AND user_id = $2
             RETURNING id`,
            [planId, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        emitPlanEvent(planId, "place-vote-updated", {
            suggestionId: null,
            userId
        });

        return res.status(200).json({
            success: true,
            message: result.rows.length
                ? "Your vote has been removed."
                : "You had not voted for any place."
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Remove Place Vote Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to remove your vote."
        });
    } finally {
        if (client) client.release();
    }
};

// Add a suggestion to the Selected Places list (creator only).
// This does NOT finalize the plan or change its status.
const addSelectedPlace = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId } = req.params;
        const { suggestionId } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(suggestionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan or suggestion ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        if (availability.plan.creator_id !== userId) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "Only the plan creator can select places."
            });
        }

        const suggestion = await client.query(
            `SELECT *
             FROM place_suggestions
             WHERE id = $1 AND plan_id = $2`,
            [suggestionId, planId]
        );

        if (suggestion.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Place suggestion not found."
            });
        }

        const result = await client.query(
            `INSERT INTO plan_selected_places (
                plan_id,
                suggestion_id,
                selected_by
             )
             VALUES ($1, $2, $3)
             ON CONFLICT (plan_id, suggestion_id) DO NOTHING
             RETURNING id, plan_id, suggestion_id, selected_by, selected_at`,
            [planId, suggestionId, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        const selectedPlace = {
            ...suggestion.rows[0],
            ...(result.rows[0] || {
                plan_id: planId,
                suggestion_id: suggestionId,
                selected_by: userId
            }),
            is_selected: true
        };

        emitPlanEvent(planId, "place-selected", {
            planId,
            suggestionId,
            selectedPlace
        });

        return res.status(200).json({
            success: true,
            message: result.rows.length
                ? "Place added to Selected Places."
                : "This place is already selected.",
            selectedPlace
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Add Selected Place Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to select this place."
        });
    } finally {
        if (client) client.release();
    }
};

// Remove a place from Selected Places (creator only).
// The original suggestion and its votes are preserved.
const removeSelectedPlace = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, suggestionId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(suggestionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan or suggestion ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const availability = await checkPlanAvailability(client, planId);

        if (availability.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(availability.status).json({
                success: false,
                message: availability.error
            });
        }

        if (availability.plan.creator_id !== userId) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "Only the plan creator can remove selected places."
            });
        }

        const result = await client.query(
            `DELETE FROM plan_selected_places
             WHERE plan_id = $1 AND suggestion_id = $2
             RETURNING suggestion_id`,
            [planId, suggestionId]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "This place is not in Selected Places."
            });
        }

        await client.query("COMMIT");
        transactionStarted = false;

        emitPlanEvent(planId, "place-unselected", {
            planId,
            suggestionId
        });

        return res.status(200).json({
            success: true,
            message: "Place removed from Selected Places. Its suggestion and votes are unchanged."
        });
    } catch (err) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Remove Selected Place Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to remove selected place."
        });
    } finally {
        if (client) client.release();
    }
};

module.exports = {
    getPlaceSuggestions,
    addPlaceSuggestion,
    deletePlaceSuggestion,
    voteForPlace,
    removePlaceVote,
    addSelectedPlace,
    removeSelectedPlace
};
