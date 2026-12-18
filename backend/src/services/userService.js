
import api from "./api";

// Get the current user's profile
export const getUserProfile = async () => {
    const response = await api.get("/users/profile");
    return response.data;
};

// Update the current user's profile
export const updateUserProfile = async (profileData) => {
    const response = await api.put(
        "/users/profile",
        profileData
    );

    return response.data;
};
