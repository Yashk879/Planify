
import api from "./api";

// Search for places
export const searchPlaces = async (query) => {
    const response = await api.get("/places/search", {
        params: { query }
    });

    return response.data;
};

// Get all suggestions for a plan
export const getPlaceSuggestions = async (planId) => {
    const response = await api.get(
        `/places/${planId}/suggestions`
    );

    return response.data;
};

// Add a place suggestion
export const addPlaceSuggestion = async (planId, placeData) => {
    const response = await api.post(
        `/places/${planId}/suggestions`,
        placeData
    );

    return response.data;
};

// Delete a place suggestion
export const deletePlaceSuggestion = async (planId, suggestionId) => {
    const response = await api.delete(
        `/places/${planId}/suggestions/${suggestionId}`
    );

    return response.data;
};

// Vote for a suggested place
export const voteForPlace = async (planId, suggestionId) => {
    const response = await api.post(
        `/places/${planId}/vote`,
        { suggestionId }
    );

    return response.data;
};

// Remove the current user's vote
export const removePlaceVote = async (planId) => {
    const response = await api.delete(
        `/places/${planId}/vote`
    );

    return response.data;
};

// Finalize the selected destination
export const finalizePlace = async (planId, suggestionId) => {
    const response = await api.post(
        `/places/${planId}/finalize`,
        { suggestionId }
    );

    return response.data;
};
