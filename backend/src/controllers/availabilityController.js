const pool = require("../db/pool");
const { getIO } = require("../socket");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Validate availability dates
const validateAvailabilityTimes = (startTime, endTime) => {
    if (
        typeof startTime !== "string" ||
        typeof endTime !== "string" ||
        !startTime.trim() ||
        !endTime.trim()
    ) {
        return null;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        return null;
    }

    return { start, end };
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

// Add an availability slot
const addAvailability = async (req, res) => {
    try {
        const { planId } = req.params;
        const { startTime, endTime } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const times = validateAvailabilityTimes(startTime, endTime);

        if (!times) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid start and end dates, with end time after start time."
            });
        }

        // Insert only if the user belongs to this plan
        const result = await pool.query(
            `INSERT INTO availability
                (plan_id, user_id, start_time, end_time)
             SELECT $1, $2, $3, $4
             WHERE EXISTS (
                 SELECT 1 FROM plan_members
                 WHERE plan_id = $1 AND user_id = $2
             )
             RETURNING *`,
            [planId, userId, times.start, times.end]
        );

        if (result.rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this plan."
            });
        }

        // Broadcast only after successful insertion
        emitPlanEvent(planId, "availability-updated", {
            action: "created",
            availability: result.rows[0]
        });

        return res.status(201).json({
            success: true,
            message: "Availability added successfully.",
            availability: result.rows[0]
        });
    }
    catch (err) {
        console.error("Add Availability Error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This availability slot already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to add availability."
        });
    }
};

// Get all availability slots for a plan
const getPlanAvailability = async (req, res) => {
    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        // Verify membership before fetching availability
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
                a.id,
                a.plan_id,
                a.user_id,
                u.name AS user_name,
                a.start_time,
                a.end_time,
                a.created_at,
                a.updated_at
             FROM availability a
             JOIN users u ON u.id = a.user_id
             WHERE a.plan_id = $1
             ORDER BY a.start_time ASC`,
            [planId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            availability: result.rows
        });
    }
    catch (err) {
        console.error("Get Availability Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch availability."
        });
    }
};

// Update your own availability slot
const updateAvailability = async (req, res) => {
    try {
        const { planId, availabilityId } = req.params;
        const { startTime, endTime } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(availabilityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or availability ID."
            });
        }

        const times = validateAvailabilityTimes(startTime, endTime);

        if (!times) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid start and end dates, with end time after start time."
            });
        }

        const result = await pool.query(
            `UPDATE availability
             SET start_time = $1,
                 end_time = $2,
                 updated_at = NOW()
             WHERE id = $3
             AND plan_id = $4
             AND user_id = $5
             RETURNING *`,
            [times.start, times.end, availabilityId, planId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Availability slot not found."
            });
        }

        // Broadcast only after successful update
        emitPlanEvent(planId, "availability-updated", {
            action: "updated",
            availability: result.rows[0]
        });

        return res.status(200).json({
            success: true,
            message: "Availability updated successfully.",
            availability: result.rows[0]
        });
    }
    catch (err) {
        console.error("Update Availability Error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This availability slot already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update availability."
        });
    }
};

// Delete your own availability slot
const deleteAvailability = async (req, res) => {
    try {
        const { planId, availabilityId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(availabilityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or availability ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM availability
             WHERE id = $1
             AND plan_id = $2
             AND user_id = $3
             RETURNING id`,
            [availabilityId, planId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Availability slot not found."
            });
        }

        // Broadcast only after successful deletion
        emitPlanEvent(planId, "availability-updated", {
            action: "deleted",
            availabilityId: result.rows[0].id
        });

        return res.status(200).json({
            success: true,
            message: "Availability deleted successfully."
        });
    }
    catch (err) {
        console.error("Delete Availability Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to delete availability."
        });
    }
};

module.exports = {
    addAvailability,
    getPlanAvailability,
    updateAvailability,
    deleteAvailability
};
