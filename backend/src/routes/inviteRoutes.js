const express = require("express");

const {
    createInvite,
    joinPlan,
    getPlanMembers,
    removeMember,
    revokeInvite
} = require("../controllers/inviteController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

// All invitation and membership routes require authentication
router.use(protect);

// Join a plan using an invitation token
router.post("/join", joinPlan);

// Create an invitation
router.post("/:planId/invites", createInvite);

// Get plan members
router.get("/:planId/members", getPlanMembers);

// Remove a member
router.delete("/:planId/members/:memberId", removeMember);

// Revoke an invitation
router.delete("/:planId/invites/:inviteId", revokeInvite);

module.exports = router;
