
const express = require("express");

const {
    createPoll,
    getPlanPolls,
    addTimeOption,
    votePoll,
    removeVote,
    finalizeTimePoll,
    closePoll
} = require("../controllers/pollController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/:planId/polls", createPoll);
router.get("/:planId/polls", getPlanPolls);

router.post("/:planId/polls/:pollId/options", addTimeOption);

router.post("/:planId/polls/:pollId/vote", votePoll);
router.delete("/:planId/polls/:pollId/vote", removeVote);

router.post("/:planId/polls/:pollId/finalize-time", finalizeTimePoll);

router.patch("/:planId/polls/:pollId/close", closePoll);

module.exports = router;
