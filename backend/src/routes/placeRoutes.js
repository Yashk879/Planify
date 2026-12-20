const express = require("express");

const {
    searchPlaces
} = require("../controllers/placeController");

const {
    getPlaceSuggestions,
    addPlaceSuggestion,
    deletePlaceSuggestion,
    voteForPlace,
    addSelectedPlace,
    removeSelectedPlace
} = require("../controllers/placeSuggestionController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

// Search Google Places
router.get("/search", searchPlaces);

// Get all suggestions and selected places
router.get("/:planId/suggestions", getPlaceSuggestions);

// Add a suggestion
router.post("/:planId/suggestions", addPlaceSuggestion);

// Delete a suggestion
router.delete("/:planId/suggestions/:suggestionId", deletePlaceSuggestion);

// Vote for a suggestion
router.post("/:planId/vote", voteForPlace);

// Add a suggestion to Selected Places (creator only)
router.post("/:planId/selected-places", addSelectedPlace);

// Remove a suggestion from Selected Places (creator only)
router.delete(
    "/:planId/selected-places/:suggestionId",
    removeSelectedPlace
);

module.exports = router;
