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

// Upload profile picture
export const uploadProfileAvatar = async (image) => {
    const formData = new FormData();

    formData.append("avatar", image);

    const response = await api.post(
        "/users/profile/avatar",
        formData
    );

    return response.data;
};