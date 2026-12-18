
import api from "./api";

// Fetch all members of a plan
export const getPlanMembers = async (planId) => {
    const response = await api.get(`/plans/${planId}/members`);
    return response.data;
};

// Generate a shareable invitation link
export const createInvite = async (planId, inviteData = {}) => {
    const response = await api.post(
        `/plans/${planId}/invites`,
        inviteData
    );

    return response.data;
};

// Remove a member from a plan
export const removeMember = async (planId, memberId) => {
    const response = await api.delete(
        `/plans/${planId}/members/${memberId}`
    );

    return response.data;
};

// Revoke an invitation
export const revokeInvite = async (planId, inviteId) => {
    const response = await api.delete(
        `/plans/${planId}/invites/${inviteId}`
    );

    return response.data;
};

// Join a plan using an invitation token
export const joinPlan = async (token) => {
    const response = await api.post("/plans/join", { token });
    return response.data;
};
