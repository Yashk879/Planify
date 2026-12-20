
const express = require("express");

const {
    createInvite,
    joinPlan,
    getPlanMembers,
    getPreviouslyInvitedMembers,
    addExistingMember,
    removeMember,
    revokeInvite
} = require("../controllers/inviteController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

// Join a plan using an invitation link
router.post("/join", joinPlan);

// Previously invited users across plans created by the logged-in user
router.get("/invited-members", getPreviouslyInvitedMembers);

// Create an invitation link
router.post("/:planId/invites", createInvite);

// Get current members of a plan
router.get("/:planId/members", getPlanMembers);

// Add an existing invited user directly to a plan
router.post("/:planId/members", addExistingMember);

// Remove a member from a plan
router.delete("/:planId/members/:memberId", removeMember);

// Revoke an invitation link
router.delete("/:planId/invites/:inviteId", revokeInvite);

module.exports = router;
