
import api from "./api";

// Fetch all plans belonging to the logged-in user
export const getMyPlans = async () => {
    const response = await api.get("/plans");
    return response.data;
};

// Fetch details of a specific plan
export const getPlanById = async (planId) => {
    const response = await api.get(`/plans/${planId}`);
    return response.data;
};

// Create a new plan
export const createPlan = async (planData) => {
    const response = await api.post("/plans", planData);
    return response.data;
};

// Update an existing plan
export const updatePlan = async (planId, planData) => {
    const response = await api.put(`/plans/${planId}`, planData);
    return response.data;
};

// Delete a plan
export const deletePlan = async (planId) => {
    const response = await api.delete(`/plans/${planId}`);
    return response.data;
};
