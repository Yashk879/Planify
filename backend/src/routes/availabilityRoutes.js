const express = require("express");

const {
    addAvailability,
    getPlanAvailability,
    updateAvailability,
    deleteAvailability
} = require("../controllers/availabilityController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

// Add an availability slot
router.post("/:planId/availability", addAvailability);

// Get all availability slots for a plan
router.get("/:planId/availability", getPlanAvailability);

// Update an availability slot
router.put("/:planId/availability/:availabilityId", updateAvailability);

// Delete an availability slot
router.delete("/:planId/availability/:availabilityId", deleteAvailability);

module.exports = router;
