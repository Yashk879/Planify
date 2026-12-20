import api from "./api";

export const getPlanMembers = async (planId) => {
    const response = await api.get(`/plans/${planId}/members`);
    return response.data;
};

export const createInvite = async (planId, inviteData = {}) => {
    const response = await api.post(
        `/plans/${planId}/invites`,
        inviteData
    );
    return response.data;
};

export const removeMember = async (planId, memberId) => {
    const response = await api.delete(
        `/plans/${planId}/members/${memberId}`
    );
    return response.data;
};

export const revokeInvite = async (planId, inviteId) => {
    const response = await api.delete(
        `/plans/${planId}/invites/${inviteId}`
    );
    return response.data;
};

export const joinPlan = async (token) => {
    const response = await api.post("/plans/join", { token });
    return response.data;
};

export const getPreviouslyInvitedMembers = async () => {
    const response = await api.get("/plans/invited-members");
    return response.data;
};

export const addExistingMember = async (planId, memberId) => {
    const response = await api.post(
        `/plans/${planId}/members`,
        { memberId }
    );
    return response.data;
};