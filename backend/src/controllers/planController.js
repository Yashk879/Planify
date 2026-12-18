
const pool = require("../db/pool");
const { getIO } = require("../socket");
const { createNotification } = require("../services/notificationService");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Validate scheduled date
const isValidScheduledAt = (value) => {
    return value === null ||
        (
            typeof value === "string" &&
            value.trim() !== "" &&
            !Number.isNaN(Date.parse(value))
        );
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

// Create a new plan
const createPlan = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const {
            title,
            description,
            category,
            scheduled_at
        } = req.body || {};

        const userId = req.user.userId;

        if (!title || !category) {
            return res.status(400).json({
                success: false,
                message: "Title and category are required."
            });
        }

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Plan title cannot be empty."
            });
        }

        if (title.trim().length > 120) {
            return res.status(400).json({
                success: false,
                message: "Plan title cannot exceed 120 characters."
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string."
            });
        }

        const allowedCategories = [
            "trip",
            "outing",
            "movie",
            "dinner",
            "sports",
            "celebration",
            "other"
        ];

        if (
            typeof category !== "string" ||
            !allowedCategories.includes(category)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan category."
            });
        }

        if (
            scheduled_at !== undefined &&
            !isValidScheduledAt(scheduled_at)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid scheduled date and time."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Create the plan
        const planResult = await client.query(
            `INSERT INTO plans
                (creator_id, title, description, category, scheduled_at)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                userId,
                title.trim(),
                description?.trim() || null,
                category,
                scheduled_at ?? null
            ]
        );

        const plan = planResult.rows[0];

        // Add creator as the first plan member
        await client.query(
            `INSERT INTO plan_members (plan_id, user_id, role)
             VALUES ($1, $2, 'creator')`,
            [plan.id, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        // Notify creator through personal room
        try {
            getIO().to(`user:${userId}`).emit("plan-created", {
                plan
            });
        }
        catch (err) {
            console.error("Socket Plan Creation Error:", err);
        }

        return res.status(201).json({
            success: true,
            message: "Plan created successfully.",
            plan
        });
    }
    catch (err) {
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            }
            catch (rollbackErr) {
                console.error("Create Plan Rollback Error:", rollbackErr);
            }
        }

        console.error("Create Plan Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to create plan."
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
};

// Get all plans belonging to the logged-in user
const getMyPlans = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT
                p.*,
                pm.role AS member_role,
                COUNT(DISTINCT all_members.user_id)::INTEGER
                    AS member_count
             FROM plan_members pm
             JOIN plans p ON p.id = pm.plan_id
             LEFT JOIN plan_members all_members
                ON all_members.plan_id = p.id
             WHERE pm.user_id = $1
             GROUP BY p.id, pm.role
             ORDER BY
                p.scheduled_at ASC NULLS LAST,
                p.created_at DESC`,
            [userId]
        );

        const plans = result.rows;
        const now = Date.now();

        const upcomingPlans = plans.filter(plan =>
            plan.scheduled_at &&
            new Date(plan.scheduled_at).getTime() >= now
        );

        const pastPlans = plans.filter(plan =>
            plan.scheduled_at &&
            new Date(plan.scheduled_at).getTime() < now
        );

        const unscheduledPlans = plans.filter(plan =>
            !plan.scheduled_at
        );

        return res.status(200).json({
            success: true,
            count: plans.length,
            plans,
            upcomingPlans,
            pastPlans,
            unscheduledPlans
        });
    }
    catch (err) {
        console.error("Get My Plans Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch plans."
        });
    }
};

// Get a particular plan
const getPlanById = async (req, res) => {
    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const result = await pool.query(
            `SELECT
                p.*,
                pm.role AS member_role,
                COUNT(DISTINCT all_members.user_id)::INTEGER
                    AS member_count
             FROM plans p
             JOIN plan_members pm ON pm.plan_id = p.id
             LEFT JOIN plan_members all_members
                ON all_members.plan_id = p.id
             WHERE p.id = $1 AND pm.user_id = $2
             GROUP BY p.id, pm.role`,
            [planId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or access denied."
            });
        }

        return res.status(200).json({
            success: true,
            plan: result.rows[0]
        });
    }
    catch (err) {
        console.error("Get Plan Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch plan."
        });
    }
};

// Update a plan (creator only)
const updatePlan = async (req, res) => {
    try {
        const { planId } = req.params;

        const {
            title,
            description,
            category,
            status,
            scheduled_at
        } = req.body || {};

        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        if (
            title === undefined &&
            description === undefined &&
            category === undefined &&
            status === undefined &&
            scheduled_at === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required."
            });
        }

        if (
            title !== undefined &&
            (typeof title !== "string" || !title.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Plan title cannot be empty."
            });
        }

        if (
            title !== undefined &&
            title.trim().length > 120
        ) {
            return res.status(400).json({
                success: false,
                message: "Plan title cannot exceed 120 characters."
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string."
            });
        }

        const allowedCategories = [
            "trip",
            "outing",
            "movie",
            "dinner",
            "sports",
            "celebration",
            "other"
        ];

        const allowedStatuses = [
            "planning",
            "finalized",
            "cancelled"
        ];

        if (
            category !== undefined &&
            (typeof category !== "string" ||
                !allowedCategories.includes(category))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan category."
            });
        }

        if (
            status !== undefined &&
            (typeof status !== "string" ||
                !allowedStatuses.includes(status))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan status."
            });
        }

        if (
            scheduled_at !== undefined &&
            !isValidScheduledAt(scheduled_at)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid scheduled date and time."
            });
        }

        const result = await pool.query(
            `UPDATE plans
             SET title = COALESCE($1, title),
                 description = CASE
                    WHEN $2 THEN $3
                    ELSE description
                 END,
                 category = COALESCE($4, category),
                 status = COALESCE($5, status),
                 scheduled_at = CASE
                    WHEN $6 THEN $7::TIMESTAMPTZ
                    ELSE scheduled_at
                 END,
                 updated_at = NOW()
             WHERE id = $8 AND creator_id = $9
             RETURNING *`,
            [
                title === undefined ? null : title.trim(),
                description !== undefined,
                description === null
                    ? null
                    : description === undefined
                        ? null
                        : description.trim(),
                category ?? null,
                status ?? null,
                scheduled_at !== undefined,
                scheduled_at ?? null,
                planId,
                userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or you are not the creator."
            });
        }

        const updatedPlan = result.rows[0];

        // Broadcast plan update
        emitPlanEvent(planId, "plan-updated", {
            plan: updatedPlan
        });

        // Notify all other members
        try {
            const membersResult = await pool.query(
                `SELECT user_id
                 FROM plan_members
                 WHERE plan_id = $1
                 AND user_id != $2`,
                [planId, userId]
            );

            await Promise.allSettled(
                membersResult.rows.map(member =>
                    createNotification({
                        userId: member.user_id,
                        planId,
                        type: "plan_updated",
                        title: "Plan updated",
                        message: `The plan "${updatedPlan.title}" has been updated.`
                    })
                )
            );
        }
        catch (notificationErr) {
            console.error("Plan Update Notification Error:", notificationErr);
        }

        return res.status(200).json({
            success: true,
            message: "Plan updated successfully.",
            plan: updatedPlan
        });
    }
    catch (err) {
        console.error("Update Plan Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to update plan."
        });
    }
};

// Delete a plan (creator only)
const deletePlan = async (req, res) => {
    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        // Delete only if requester is the creator
        const result = await pool.query(
            `DELETE FROM plans
             WHERE id = $1 AND creator_id = $2
             RETURNING id`,
            [planId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or you are not the creator."
            });
        }

        // Broadcast deletion before removing sockets
        emitPlanEvent(planId, "plan-deleted", {
            planId
        });

        // Remove connected sockets from deleted plan room
        try {
            await getIO()
                .in(`plan:${planId}`)
                .socketsLeave(`plan:${planId}`);
        }
        catch (err) {
            console.error("Socket Plan Deletion Error:", err);
        }

        return res.status(200).json({
            success: true,
            message: "Plan deleted successfully."
        });
    }
    catch (err) {
        console.error("Delete Plan Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to delete plan."
        });
    }
};

module.exports = {
    createPlan,
    getMyPlans,
    getPlanById,
    updatePlan,
    deletePlan
};
