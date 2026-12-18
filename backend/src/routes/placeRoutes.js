
const express = require("express");

const {
    searchPlaces
} = require("../controllers/placeController");

const {
    searchMockPlaces
} = require("../controllers/mockPlaceController");

const {
    getPlaceSuggestions,
    addPlaceSuggestion,
    deletePlaceSuggestion,
    voteForPlace,
    removePlaceVote,
    finalizePlace
} = require("../controllers/placeSuggestionController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

// Use mock search during development if Google Places is not configured
const placeSearchController =
    process.env.NODE_ENV === "development" &&
    !process.env.GOOGLE_PLACES_API_KEY
        ? searchMockPlaces
        : searchPlaces;

router.get("/search", placeSearchController);

router.get("/:planId/suggestions", getPlaceSuggestions);

router.post("/:planId/suggestions", addPlaceSuggestion);

router.delete(
    "/:planId/suggestions/:suggestionId",
    deletePlaceSuggestion
);

router.post("/:planId/vote", voteForPlace);

router.delete("/:planId/vote", removePlaceVote);

router.post("/:planId/finalize", finalizePlace);

module.exports = router;
