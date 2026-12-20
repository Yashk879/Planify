
const pool = require("../db/pool");
const { getIO } = require("../socket");
const { createNotification } = require("../services/notificationService");

const {
    generateInviteToken,
    hashInviteToken
} = require("../utils/inviteUtils");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Broadcast events to a plan room
const emitPlanEvent = (planId, event, data) => {
    try {
        getIO().to(`plan:${planId}`).emit(event, data);
    } catch (err) {
        console.error("Socket Event Error:", err);
    }
};

// Create an invitation link (plan creator only)
const createInvite = async (req, res) => {
    try {
        const { planId } = req.params;
        const { expiresInHours, maxUses } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        if (
            expiresInHours !== undefined &&
            (!Number.isSafeInteger(expiresInHours) || expiresInHours <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Expiration hours must be a positive integer."
            });
        }

        if (
            maxUses !== undefined &&
            (!Number.isSafeInteger(maxUses) ||
                maxUses <= 0 ||
                maxUses > 2147483647)
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum uses must be a positive valid integer."
            });
        }

        const planResult = await pool.query(
            `SELECT id
             FROM plans
             WHERE id = $1 AND creator_id = $2`,
            [planId, userId]
        );

        if (planResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or you are not the creator."
            });
        }

        const token = generateInviteToken();
        const tokenHash = hashInviteToken(token);

        const expiresAt = expiresInHours !== undefined
            ? new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
            : null;

        if (expiresAt && !Number.isFinite(expiresAt.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid invitation expiration time."
            });
        }

        const result = await pool.query(
            `INSERT INTO plan_invites
                (plan_id, token_hash, created_by, expires_at, max_uses)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, plan_id, expires_at, max_uses, created_at`,
            [planId, tokenHash, userId, expiresAt, maxUses ?? null]
        );

        const frontendUrl = (
            process.env.FRONTEND_URL || "http://localhost:5173"
        ).replace(/\/+$/, "");

        const inviteLink = `${frontendUrl}/join?token=${token}`;

        return res.status(201).json({
            success: true,
            message: "Invitation created successfully.",
            invite: result.rows[0],
            inviteLink
        });
    } catch (err) {
        console.error("Create Invite Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to create invitation."
        });
    }
};

// Join a plan using an invitation token
const joinPlan = async (req, res) => {
    let client;
    let transactionStarted = false;

    const rollback = async () => {
        if (client && transactionStarted) {
            await client.query("ROLLBACK");
            transactionStarted = false;
        }
    };

    try {
        const { token } = req.body || {};
        const userId = req.user.userId;

        if (
            typeof token !== "string" ||
            !/^[a-f0-9]{64}$/i.test(token)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid invitation token."
            });
        }

        const tokenHash = hashInviteToken(token);

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Lock invitation row to prevent concurrent overuse
        const inviteResult = await client.query(
            `SELECT *
             FROM plan_invites
             WHERE token_hash = $1
             FOR UPDATE`,
            [tokenHash]
        );

        if (inviteResult.rows.length === 0) {
            await rollback();

            return res.status(404).json({
                success: false,
                message: "Invalid invitation link."
            });
        }

        const invite = inviteResult.rows[0];

        if (
            invite.expires_at &&
            new Date(invite.expires_at) <= new Date()
        ) {
            await rollback();

            return res.status(410).json({
                success: false,
                message: "This invitation has expired."
            });
        }

        if (
            invite.max_uses !== null &&
            invite.use_count >= invite.max_uses
        ) {
            await rollback();

            return res.status(410).json({
                success: false,
                message: "This invitation has reached its usage limit."
            });
        }

        const memberResult = await client.query(
            `SELECT id
             FROM plan_members
             WHERE plan_id = $1 AND user_id = $2`,
            [invite.plan_id, userId]
        );

        if (memberResult.rows.length > 0) {
            await rollback();

            return res.status(409).json({
                success: false,
                message: "You are already a member of this plan."
            });
        }

        // Add the user to the plan
        await client.query(
            `INSERT INTO plan_members (plan_id, user_id, role)
             VALUES ($1, $2, 'member')`,
            [invite.plan_id, userId]
        );

        // Save permanent invite history.
        // This is only done when joining through an invitation link.
        await client.query(
            `INSERT INTO plan_invite_history
                (plan_id, invited_by, user_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (plan_id, user_id) DO NOTHING`,
            [invite.plan_id, invite.created_by, userId]
        );

        // Increment invitation usage count
        await client.query(
            `UPDATE plan_invites
             SET use_count = use_count + 1
             WHERE id = $1`,
            [invite.id]
        );

        const detailsResult = await client.query(
            `SELECT
                p.creator_id,
                u.name AS member_name
             FROM plans p
             JOIN users u ON u.id = $2
             WHERE p.id = $1`,
            [invite.plan_id, userId]
        );

        if (detailsResult.rows.length === 0) {
            throw new Error("Plan or joining user not found.");
        }

        const {
            creator_id: creatorId,
            member_name: memberName
        } = detailsResult.rows[0];

        await client.query("COMMIT");
        transactionStarted = false;

        emitPlanEvent(invite.plan_id, "member-joined", {
            planId: invite.plan_id,
            userId
        });

        try {
            await createNotification({
                userId: creatorId,
                planId: invite.plan_id,
                type: "member_joined",
                title: "New member joined",
                message: `${memberName} joined your plan.`
            });
        } catch (notificationErr) {
            console.error("Join Notification Error:", notificationErr);
        }

        return res.status(200).json({
            success: true,
            message: "You joined the plan successfully.",
            planId: invite.plan_id
        });
    } catch (err) {
        if (client && transactionStarted) {
            try {
                await rollback();
            } catch (rollbackErr) {
                console.error("Join Plan Rollback Error:", rollbackErr);
            }
        }

        console.error("Join Plan Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to join plan."
        });
    } finally {
        if (client) {
            client.release();
        }
    }
};

// Get all members of a plan
const getPlanMembers = async (req, res) => {
    try {
        const { planId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const membershipResult = await pool.query(
            `SELECT 1
             FROM plan_members
             WHERE plan_id = $1 AND user_id = $2`,
            [planId, userId]
        );

        if (membershipResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or access denied."
            });
        }

        const result = await pool.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                u.avatar_url,
                pm.role,
                pm.joined_at
             FROM plan_members pm
             JOIN users u ON u.id = pm.user_id
             WHERE pm.plan_id = $1
             ORDER BY pm.joined_at ASC`,
            [planId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            members: result.rows
        });
    } catch (err) {
        console.error("Get Plan Members Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch plan members."
        });
    }
};

// Get users who previously joined any of the current creator's plans
// through an invitation link created by that creator.
const getPreviouslyInvitedMembers = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                u.avatar_url,
                MAX(h.joined_at) AS last_joined_at,
                COUNT(DISTINCT h.plan_id)::INTEGER AS joined_plans_count
             FROM plan_invite_history h
             JOIN users u ON u.id = h.user_id
             WHERE h.invited_by = $1
             GROUP BY
                u.id,
                u.name,
                u.email,
                u.avatar_url
             ORDER BY last_joined_at DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            members: result.rows
        });
    } catch (err) {
        console.error("Get Previously Invited Members Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch previously invited members."
        });
    }
};

// Add a previously invited user to another plan (creator only).
// This direct addition deliberately does NOT create invite history.
const addExistingMember = async (req, res) => {
    try {
        const { planId } = req.params;
        const { memberId } = req.body || {};
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or member ID."
            });
        }

        if (memberId === userId) {
            return res.status(400).json({
                success: false,
                message: "You are already the creator of this plan."
            });
        }

        // Only the creator can add members.
        // ON CONFLICT protects against duplicate additions.
        const insertResult = await pool.query(
            `INSERT INTO plan_members (plan_id, user_id, role)
             SELECT p.id, u.id, 'member'
             FROM plans p
             CROSS JOIN users u
             WHERE p.id = $1
               AND p.creator_id = $2
               AND u.id = $3
             ON CONFLICT (plan_id, user_id) DO NOTHING
             RETURNING user_id`,
            [planId, userId, memberId]
        );

        if (insertResult.rows.length === 0) {
            const planResult = await pool.query(
                `SELECT id
                 FROM plans
                 WHERE id = $1 AND creator_id = $2`,
                [planId, userId]
            );

            if (planResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Plan not found or you are not the creator."
                });
            }

            const userResult = await pool.query(
                `SELECT id FROM users WHERE id = $1`,
                [memberId]
            );

            if (userResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            return res.status(409).json({
                success: false,
                message: "This user is already a member of the plan."
            });
        }

        emitPlanEvent(planId, "member-joined", {
            planId,
            userId: memberId
        });

        try {
            const creatorResult = await pool.query(
                `SELECT name FROM users WHERE id = $1`,
                [userId]
            );

            const creatorName = creatorResult.rows[0]?.name || "The plan creator";

            await createNotification({
                userId: memberId,
                planId,
                type: "member_added",
                title: "Added to a plan",
                message: `${creatorName} added you to a plan.`
            });
        } catch (notificationErr) {
            console.error("Add Member Notification Error:", notificationErr);
        }

        return res.status(201).json({
            success: true,
            message: "Member added to the plan successfully.",
            memberId
        });
    } catch (err) {
        console.error("Add Existing Member Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to add member to the plan."
        });
    }
};

// Remove a member (creator only)
const removeMember = async (req, res) => {
    try {
        const { planId, memberId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or member ID."
            });
        }

        if (memberId === userId) {
            return res.status(400).json({
                success: false,
                message: "You cannot remove yourself as the creator."
            });
        }

        const result = await pool.query(
            `DELETE FROM plan_members pm
             USING plans p
             WHERE pm.plan_id = p.id
             AND pm.plan_id = $1
             AND pm.user_id = $2
             AND p.creator_id = $3
             AND pm.role = 'member'
             RETURNING pm.user_id`,
            [planId, memberId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Member not found or you are not the creator."
            });
        }

        emitPlanEvent(planId, "member-removed", {
            planId,
            memberId
        });

        try {
            getIO().to(`user:${memberId}`).emit("member-removed", {
                planId,
                memberId
            });

            await getIO()
                .in(`user:${memberId}`)
                .socketsLeave(`plan:${planId}`);
        } catch (err) {
            console.error("Socket Member Removal Error:", err);
        }

        try {
            await createNotification({
                userId: memberId,
                planId,
                type: "member_removed",
                title: "Removed from plan",
                message: "You have been removed from a plan."
            });
        } catch (notificationErr) {
            console.error("Removal Notification Error:", notificationErr);
        }

        // Do not delete plan_invite_history.
        // The user must remain in the creator's Invited Members list.

        return res.status(200).json({
            success: true,
            message: "Member removed successfully."
        });
    } catch (err) {
        console.error("Remove Member Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to remove member."
        });
    }
};

// Revoke an invitation (creator only)
const revokeInvite = async (req, res) => {
    try {
        const { planId, inviteId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(planId) || !isValidUUID(inviteId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID or invitation ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM plan_invites pi
             USING plans p
             WHERE pi.plan_id = p.id
             AND pi.plan_id = $1
             AND pi.id = $2
             AND p.creator_id = $3
             RETURNING pi.id`,
            [planId, inviteId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Invitation not found or you are not the creator."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Invitation revoked successfully."
        });
    } catch (err) {
        console.error("Revoke Invite Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to revoke invitation."
        });
    }
};

module.exports = {
    createInvite,
    joinPlan,
    getPlanMembers,
    getPreviouslyInvitedMembers,
    addExistingMember,
    removeMember,
    revokeInvite
};
