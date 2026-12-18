
const pool = require("../db/pool");
const { getIO } = require("../socket");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Validate ISO date/time with an explicit timezone
const parseDateTime = (value) => {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    ) {
        return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date;
};

// Helper to broadcast events to a plan room
const emitPlanEvent = (planId, event, data) => {
    try {
        getIO().to(`plan:${planId}`).emit(event, data);
    }
    catch (err) {
        console.error("Socket Event Error:", err);
    }
};

// Create a poll with multiple options
const createPoll = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId } = req.params;

        const {
            question,
            pollType,
            options,
            allowMultiple,
            expiresAt
        } = req.body || {};

        const userId = req.user.userId;

        const allowedTypes = [
            "activity",
            "destination",
            "time",
            "budget"
        ];

        // Validate plan ID
        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        // Validate question and options
        if (
            typeof question !== "string" ||
            !question.trim() ||
            !allowedTypes.includes(pollType) ||
            !Array.isArray(options) ||
            options.length < 2 ||
            options.some(option =>
                typeof option !== "string" || !option.trim()
            ) ||
            new Set(
                options.map(option => option.trim().toLowerCase())
            ).size !== options.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide a question, valid poll type, and at least two unique options."
            });
        }

        // Time polls support a maximum of three initial options
        if (pollType === "time" && options.length > 3) {
            return res.status(400).json({
                success: false,
                message: "A time poll can have a maximum of three initial options."
            });
        }

        // Time polls must allow only one vote per member
        if (
            allowMultiple !== undefined &&
            typeof allowMultiple !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "allowMultiple must be a boolean."
            });
        }

        if (pollType === "time" && allowMultiple === true) {
            return res.status(400).json({
                success: false,
                message: "Time polls allow only one vote per member."
            });
        }

        // Validate initial time options
        let normalizedOptions = [];

        if (pollType === "time") {
            normalizedOptions = options.map(parseDateTime);

            if (
                normalizedOptions.some(option =>
                    !option || option <= new Date()
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All time options must be valid future date/time values with a timezone."
                });
            }

            const timestamps = normalizedOptions.map(option =>
                option.getTime()
            );

            if (new Set(timestamps).size !== timestamps.length) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate date/time options are not allowed."
                });
            }
        }

        // Validate expiration date
        let normalizedExpiresAt = null;

        if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "") {
            if (typeof expiresAt !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Poll expiry must be a valid future date."
                });
            }

            const expiryDate = new Date(expiresAt);

            if (
                Number.isNaN(expiryDate.getTime()) ||
                expiryDate <= new Date()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Poll expiry must be a valid future date."
                });
            }

            normalizedExpiresAt = expiryDate;
        }

        // Connect only after validation
        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Lock the plan row
        const planResult = await client.query(
            `SELECT id, creator_id
             FROM plans
             WHERE id = $1
             FOR UPDATE`,
            [planId]
        );

        if (planResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Plan not found."
            });
        }

        const plan = planResult.rows[0];

        // Verify plan membership
        const membership = await client.query(
            `SELECT 1 FROM plan_members
             WHERE plan_id = $1 AND user_id = $2`,
            [planId, userId]
        );

        if (membership.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        // Only the plan creator can create the initial time poll
        if (pollType === "time") {
            if (plan.creator_id !== userId) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(403).json({
                    success: false,
                    message: "Only the plan creator can create the time poll."
                });
            }

            // Allow only one time poll per plan
            const existingPoll = await client.query(
                `SELECT id FROM polls
                 WHERE plan_id = $1 AND poll_type = 'time'`,
                [planId]
            );

            if (existingPoll.rows.length > 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: "A time poll already exists for this plan."
                });
            }
        }

        // Create poll
        const pollResult = await client.query(
            `INSERT INTO polls
                (plan_id, created_by, question, poll_type,
                 allow_multiple, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                planId,
                userId,
                question.trim(),
                pollType,
                pollType === "time" ? false : (allowMultiple ?? false),
                normalizedExpiresAt
            ]
        );

        const poll = pollResult.rows[0];

        let optionResult;

        // Create initial time options with proposer information
        if (pollType === "time") {
            optionResult = { rows: [] };

            for (const option of normalizedOptions) {
                const result = await client.query(
                    `INSERT INTO poll_options
                        (poll_id, option_text, proposed_by, proposed_at)
                     VALUES ($1, $2, $3, $4)
                     RETURNING id, option_text, proposed_by, proposed_at`,
                    [
                        poll.id,
                        option.toISOString(),
                        userId,
                        option
                    ]
                );

                optionResult.rows.push(result.rows[0]);
            }
        }
        else {
            // Existing behavior for activity, destination and budget polls
            const optionValues = options.map(option => option.trim());

            optionResult = await client.query(
                `INSERT INTO poll_options (poll_id, option_text)
                 SELECT $1, unnest($2::text[])
                 RETURNING id, option_text`,
                [poll.id, optionValues]
            );
        }

        await client.query("COMMIT");
        transactionStarted = false;

        const createdPoll = {
            ...poll,
            options: optionResult.rows
        };

        // Broadcast only after successful commit
        emitPlanEvent(planId, "poll-created", {
            poll: createdPoll
        });

        return res.status(201).json({
            success: true,
            message: "Poll created successfully.",
            poll: createdPoll
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Create Poll Rollback Error:", rollbackErr);
            }
        }

        console.error("Create Poll Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to create poll."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};

// Get all polls for a plan with options and vote counts
const getPlanPolls = async (req, res) => {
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
            `SELECT 1 FROM plan_members
             WHERE plan_id = $1 AND user_id = $2`,
            [planId, userId]
        );

        if (membership.rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        const result = await pool.query(
            `SELECT
                p.id AS poll_id,
                p.question,
                p.poll_type,
                p.allow_multiple,
                p.status,
                p.expires_at,
                p.created_at,
                p.created_by,
                u.name AS creator_name,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'id', po.id,
                            'option_text', po.option_text,
                            'proposed_at', po.proposed_at,
                            'proposed_by', po.proposed_by,
                            'proposer_name', proposer.name,
                            'vote_count', COALESCE(vote_counts.vote_count, 0),
                            'voted_by_me', EXISTS (
                                SELECT 1 FROM votes my_vote
                                WHERE my_vote.poll_id = p.id
                                AND my_vote.option_id = po.id
                                AND my_vote.user_id = $2
                            )
                        )
                        ORDER BY po.created_at, po.id
                    ) FILTER (WHERE po.id IS NOT NULL),
                    '[]'::json
                ) AS options
             FROM polls p
             JOIN users u ON u.id = p.created_by
             LEFT JOIN poll_options po ON po.poll_id = p.id
             LEFT JOIN users proposer ON proposer.id = po.proposed_by
             LEFT JOIN (
                 SELECT option_id, COUNT(*)::int AS vote_count
                 FROM votes
                 GROUP BY option_id
             ) vote_counts ON vote_counts.option_id = po.id
             WHERE p.plan_id = $1
             GROUP BY p.id, u.name
             ORDER BY p.created_at DESC`,
            [planId, userId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            polls: result.rows
        });
    }
    catch (err) {
        console.error("Get Polls Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch polls."
        });
    }
};

// Suggest an additional time option
const addTimeOption = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, pollId } = req.params;
        const { proposedAt } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(pollId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or poll ID."
            });
        }

        const normalizedDate = parseDateTime(proposedAt);

        if (!normalizedDate || normalizedDate <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid future date/time with a timezone."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Lock the poll so simultaneous suggestions cannot exceed the limit
        const pollResult = await client.query(
            `SELECT p.id, p.poll_type, p.status, p.expires_at,
                    p.created_at, pl.creator_id
             FROM polls p
             JOIN plans pl ON pl.id = p.plan_id
             JOIN plan_members pm ON pm.plan_id = p.plan_id
             WHERE p.id = $1
             AND p.plan_id = $2
             AND pm.user_id = $3
             FOR UPDATE OF p`,
            [pollId, planId, userId]
        );

        if (pollResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Time poll not found or you are not a plan member."
            });
        }

        const poll = pollResult.rows[0];

        if (poll.poll_type !== "time") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This poll does not accept time suggestions."
            });
        }

        if (
            poll.status !== "open" ||
            (poll.expires_at && new Date(poll.expires_at) <= new Date())
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This time poll is closed or has expired."
            });
        }

        // Count only additional suggestions made after initial poll creation
        const suggestionCount = await client.query(
            `SELECT COUNT(*)::int AS count
             FROM poll_options
             WHERE poll_id = $1
             AND proposed_by = $2
             AND created_at > $3`,
            [pollId, userId, poll.created_at]
        );

        if (suggestionCount.rows[0].count >= 2) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "You can suggest a maximum of two additional times."
            });
        }

        // Prevent duplicate date/time options
        const duplicate = await client.query(
            `SELECT 1 FROM poll_options
             WHERE poll_id = $1
             AND proposed_at = $2`,
            [pollId, normalizedDate]
        );

        if (duplicate.rows.length > 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "This date/time has already been suggested."
            });
        }

        // Insert suggestion
        const optionResult = await client.query(
            `INSERT INTO poll_options
                (poll_id, option_text, proposed_by, proposed_at)
             VALUES ($1, $2, $3, $4)
             RETURNING id, option_text, proposed_by, proposed_at`,
            [
                pollId,
                normalizedDate.toISOString(),
                userId,
                normalizedDate
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        const option = optionResult.rows[0];

        emitPlanEvent(planId, "time-option-added", {
            pollId,
            option
        });

        return res.status(201).json({
            success: true,
            message: "Time suggestion added successfully.",
            option
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Add Time Option Rollback Error:", rollbackErr);
            }
        }

        // Handle database unique constraint violations
        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This date/time has already been suggested."
            });
        }

        console.error("Add Time Option Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to add time suggestion."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};

// Vote on a poll option
const votePoll = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, pollId } = req.params;
        const { optionIds } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(pollId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or poll ID."
            });
        }

        if (
            !Array.isArray(optionIds) ||
            optionIds.length === 0 ||
            optionIds.some(id => !isValidUUID(id)) ||
            new Set(optionIds).size !== optionIds.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide one or more unique valid option IDs."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Verify poll and membership, and lock poll during voting
        const pollResult = await client.query(
            `SELECT p.id, p.allow_multiple, p.status, p.expires_at
             FROM polls p
             JOIN plan_members pm ON pm.plan_id = p.plan_id
             WHERE p.id = $1
             AND p.plan_id = $2
             AND pm.user_id = $3
             FOR UPDATE OF p`,
            [pollId, planId, userId]
        );

        if (pollResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Poll not found or you are not a plan member."
            });
        }

        const poll = pollResult.rows[0];

        if (
            poll.status !== "open" ||
            (poll.expires_at && new Date(poll.expires_at) <= new Date())
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This poll is closed or has expired."
            });
        }

        if (!poll.allow_multiple && optionIds.length !== 1) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This poll allows only one option per user."
            });
        }

        // Verify that every option belongs to this poll
        const optionsResult = await client.query(
            `SELECT id FROM poll_options
             WHERE poll_id = $1 AND id = ANY($2::uuid[])`,
            [pollId, optionIds]
        );

        if (optionsResult.rows.length !== optionIds.length) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "One or more options do not belong to this poll."
            });
        }

        // Replace the user's previous selections
        await client.query(
            `DELETE FROM votes
             WHERE poll_id = $1 AND user_id = $2`,
            [pollId, userId]
        );

        const voteResult = await client.query(
            `INSERT INTO votes (poll_id, option_id, user_id)
             SELECT $1, unnest($2::uuid[]), $3
             RETURNING id, poll_id, option_id, user_id`,
            [pollId, optionIds, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        emitPlanEvent(planId, "poll-vote-updated", {
            pollId,
            message: "A vote has been submitted or updated."
        });

        return res.status(200).json({
            success: true,
            message: "Vote submitted successfully.",
            votes: voteResult.rows
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Vote Poll Rollback Error:", rollbackErr);
            }
        }

        console.error("Vote Poll Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to submit vote."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};


// Remove all votes submitted by the current user
const removeVote = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, pollId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(pollId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or poll ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Verify membership and lock the poll row
        const pollResult = await client.query(
            `SELECT p.id, p.status, p.expires_at
             FROM polls p
             JOIN plan_members pm ON pm.plan_id = p.plan_id
             WHERE p.id = $1
             AND p.plan_id = $2
             AND pm.user_id = $3
             FOR UPDATE OF p`,
            [pollId, planId, userId]
        );

        if (pollResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Poll not found or you are not a plan member."
            });
        }

        const poll = pollResult.rows[0];

        // Check whether poll is still open
        if (
            poll.status !== "open" ||
            (poll.expires_at && new Date(poll.expires_at) <= new Date())
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This poll is closed or has expired."
            });
        }

        // Delete the current user's votes
        const result = await client.query(
            `DELETE FROM votes
             WHERE poll_id = $1 AND user_id = $2
             RETURNING id`,
            [pollId, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        if (result.rows.length > 0) {
            emitPlanEvent(planId, "poll-vote-updated", {
                pollId,
                message: "A vote has been removed."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Your vote has been removed.",
            deletedCount: result.rows.length
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Remove Vote Rollback Error:", rollbackErr);
            }
        }

        console.error("Remove Vote Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to remove vote."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};


// Finalize the selected time (only the plan creator)
const finalizeTimePoll = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { planId, pollId } = req.params;
        const { optionId } = req.body || {};
        const userId = req.user.userId;

        if (
            !isValidUUID(planId) ||
            !isValidUUID(pollId) ||
            !isValidUUID(optionId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID, poll ID, or option ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Lock the poll and plan rows
        const pollResult = await client.query(
            `SELECT
                p.id,
                p.poll_type,
                p.status,
                pl.creator_id
             FROM polls p
             JOIN plans pl ON pl.id = p.plan_id
             WHERE p.id = $1
             AND p.plan_id = $2
             FOR UPDATE OF p, pl`,
            [pollId, planId]
        );

        if (pollResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Poll not found."
            });
        }

        const poll = pollResult.rows[0];

        if (poll.creator_id !== userId) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "Only the plan creator can finalize the time."
            });
        }

        if (poll.poll_type !== "time" || poll.status !== "open") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This is not an open time poll."
            });
        }

        // Verify selected option belongs to this time poll
        const optionResult = await client.query(
            `SELECT id, option_text, proposed_at
             FROM poll_options
             WHERE id = $1
             AND poll_id = $2
             AND proposed_at IS NOT NULL`,
            [optionId, pollId]
        );

        if (optionResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "The selected time option is invalid."
            });
        }

        const selectedOption = optionResult.rows[0];

        // Update the plan's scheduled time
        const planUpdate = await client.query(
            `UPDATE plans
             SET scheduled_at = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING id, scheduled_at, updated_at`,
            [selectedOption.proposed_at, planId]
        );

        // Close the time poll
        const closedPoll = await client.query(
            `UPDATE polls
             SET status = 'closed'
             WHERE id = $1
             RETURNING id, status`,
            [pollId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        const plan = planUpdate.rows[0];

        emitPlanEvent(planId, "time-finalized", {
            pollId,
            option: selectedOption,
            plan
        });

        emitPlanEvent(planId, "poll-closed", {
            poll: closedPoll.rows[0]
        });

        emitPlanEvent(planId, "plan-updated", {
            plan
        });

        return res.status(200).json({
            success: true,
            message: "Plan date and time finalized successfully.",
            plan,
            poll: closedPoll.rows[0],
            selectedOption
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Finalize Time Rollback Error:", rollbackErr);
            }
        }

        console.error("Finalize Time Poll Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to finalize plan date and time."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};


// Close a poll (only its creator)
const closePoll = async (req, res) => {
    try {
        const { planId, pollId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(pollId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or poll ID."
            });
        }

        const result = await pool.query(
            `UPDATE polls
             SET status = 'closed'
             WHERE id = $1
             AND plan_id = $2
             AND created_by = $3
             AND status = 'open'
             RETURNING id, question, status`,
            [pollId, planId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Open poll not found, or you are not its creator."
            });
        }

        emitPlanEvent(planId, "poll-closed", {
            poll: result.rows[0]
        });

        return res.status(200).json({
            success: true,
            message: "Poll closed successfully.",
            poll: result.rows[0]
        });
    }
    catch (err) {
        console.error("Close Poll Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to close poll."
        });
    }
};

module.exports = {
    createPoll,
    getPlanPolls,
    addTimeOption,
    votePoll,
    removeVote,
    finalizeTimePoll,
    closePoll
};
