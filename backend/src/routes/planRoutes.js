const express = require("express");

const {
    createPlan,
    getMyPlans,
    getPlanById,
    updatePlan,
    deletePlan
} = require("../controllers/planController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

// All plan routes require authentication
router.use(protect);

// Create a plan
router.post("/", createPlan);

// Get all plans of logged-in user
router.get("/", getMyPlans);

// Get a specific plan
router.get("/:planId", getPlanById);

// Update a plan
router.put("/:planId", updatePlan);

// Delete a plan
router.delete("/:planId", deletePlan);

module.exports = router;
