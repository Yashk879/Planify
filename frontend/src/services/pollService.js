
import api from "./api";

// Get all polls belonging to a plan.
export const getPlanPolls = async (planId) => {
    const response = await api.get(`/plans/${planId}/polls`);
    return response.data;
};

// Create a poll.
export const createPoll = async (planId, pollData) => {
    const response = await api.post(
        `/plans/${planId}/polls`,
        pollData
    );

    return response.data;
};

// Suggest an additional date/time option.
export const addTimeOption = async (planId, pollId, proposedAt) => {
    const response = await api.post(
        `/plans/${planId}/polls/${pollId}/options`,
        { proposedAt }
    );

    return response.data;
};

// Vote for one or more poll options.
export const votePoll = async (planId, pollId, optionIds) => {
    const response = await api.post(
        `/plans/${planId}/polls/${pollId}/vote`,
        { optionIds }
    );

    return response.data;
};

// Remove the current user's votes.
export const removeVote = async (planId, pollId) => {
    const response = await api.delete(
        `/plans/${planId}/polls/${pollId}/vote`
    );

    return response.data;
};

// Finalize the selected date/time (creator only).
export const finalizeTimePoll = async (
    planId,
    pollId,
    optionId
) => {
    const response = await api.post(
        `/plans/${planId}/polls/${pollId}/finalize-time`,
        { optionId }
    );

    return response.data;
};

// Close a poll.
export const closePoll = async (planId, pollId) => {
    const response = await api.patch(
        `/plans/${planId}/polls/${pollId}/close`
    );

    return response.data;
};
