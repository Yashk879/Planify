import api from "./api";

export const searchPlaces = async (query) => {
    const response = await api.get("/places/search", {
        params: { query }
    });
    return response.data;
};

export const getPlaceSuggestions = async (planId) => {
    const response = await api.get(
        `/places/${planId}/suggestions`
    );
    return response.data;
};

export const addPlaceSuggestion = async (planId, placeData) => {
    const response = await api.post(
        `/places/${planId}/suggestions`,
        placeData
    );
    return response.data;
};

export const deletePlaceSuggestion = async (
    planId,
    suggestionId
) => {
    const response = await api.delete(
        `/places/${planId}/suggestions/${suggestionId}`
    );
    return response.data;
};

export const voteForPlace = async (planId, suggestionId) => {
    const response = await api.post(
        `/places/${planId}/vote`,
        { suggestionId }
    );
    return response.data;
};

export const removePlaceVote = async (planId) => {
    const response = await api.delete(
        `/places/${planId}/vote`
    );
    return response.data;
};

export const addSelectedPlace = async (
    planId,
    suggestionId
) => {
    const response = await api.post(
        `/places/${planId}/selected-places`,
        { suggestionId }
    );
    return response.data;
};

export const removeSelectedPlace = async (
    planId,
    suggestionId
) => {
    const response = await api.delete(
        `/places/${planId}/selected-places/${suggestionId}`
    );
    return response.data;
};